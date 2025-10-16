/**
 * Migration AI Tables via API Supabase
 * Exécute la migration SQL en utilisant les credentials .env
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Charger .env manuellement
const envContent = readFileSync(join(__dirname, '.env'), 'utf-8');
const env = {};
envContent.split('\n').forEach(line => {
  const match = line.match(/^([^=]+)=(.*)$/);
  if (match) {
    env[match[1]] = match[2].replace(/^["']|["']$/g, '');
  }
});

const SUPABASE_URL = env.VITE_SUPABASE_URL;
const SUPABASE_KEY = env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('❌ Variables SUPABASE manquantes dans .env');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Lire fichier SQL
const sqlContent = readFileSync(join(__dirname, 'supabase/migrations/ai_tables.sql'), 'utf-8');

// Découper en statements individuels (séparer par ";" hors strings)
function parseSQLStatements(sql) {
  const statements = [];
  let current = '';
  let inString = false;
  let stringChar = null;

  for (let i = 0; i < sql.length; i++) {
    const char = sql[i];
    const prev = sql[i - 1];

    // Gérer strings
    if ((char === "'" || char === '"') && prev !== '\\') {
      if (!inString) {
        inString = true;
        stringChar = char;
      } else if (char === stringChar) {
        inString = false;
        stringChar = null;
      }
    }

    // Séparer statements
    if (char === ';' && !inString) {
      current += char;
      const trimmed = current.trim();
      if (trimmed && !trimmed.startsWith('--')) {
        statements.push(trimmed);
      }
      current = '';
    } else {
      current += char;
    }
  }

  // Dernier statement
  if (current.trim() && !current.trim().startsWith('--')) {
    statements.push(current.trim());
  }

  return statements;
}

async function executeMigration() {
  console.log('🚀 MIGRATION AI TABLES\n');
  console.log('📡 Supabase:', SUPABASE_URL);
  console.log('📄 Fichier: supabase/migrations/ai_tables.sql\n');

  const statements = parseSQLStatements(sqlContent);
  console.log(`📊 ${statements.length} statements SQL à exécuter\n`);

  let success = 0;
  let errors = 0;

  for (let i = 0; i < statements.length; i++) {
    const statement = statements[i];

    // Extraire le type de statement (CREATE TABLE, CREATE INDEX, etc.)
    const type = statement.match(/^(CREATE|ALTER|GRANT|INSERT|DO|COMMENT)/i)?.[0] || 'SQL';
    const name = statement.match(/(?:TABLE|INDEX|POLICY|FUNCTION)\s+(?:IF NOT EXISTS\s+)?(\w+)/i)?.[1] || '';

    process.stdout.write(`[${i + 1}/${statements.length}] ${type} ${name}... `);

    try {
      const { error } = await supabase.rpc('exec_sql', { query: statement });

      if (error) {
        // Certaines erreurs sont OK (ex: "already exists")
        if (error.message?.includes('already exists') ||
            error.message?.includes('does not exist')) {
          console.log('⚠️  SKIP');
        } else {
          console.log('❌ ERREUR');
          console.error('   ', error.message);
          errors++;
        }
      } else {
        console.log('✅');
        success++;
      }
    } catch (err) {
      console.log('❌ EXCEPTION');
      console.error('   ', err.message);
      errors++;
    }

    // Pause pour éviter rate limiting
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  console.log('\n' + '='.repeat(50));
  console.log(`✅ Succès: ${success}`);
  console.log(`❌ Erreurs: ${errors}`);
  console.log('='.repeat(50));

  if (errors > 0) {
    console.log('\n⚠️  ATTENTION: Certaines erreurs peuvent être normales');
    console.log('   (tables existantes, policies déjà créées, etc.)');
  }

  // Vérifier tables créées
  console.log('\n📋 Vérification tables créées...');

  const tables = [
    'voice_notes',
    'sms_analysis',
    'vision_scans',
    'predictive_analysis',
    'ai_prompts_cache'
  ];

  for (const table of tables) {
    const { data, error } = await supabase.from(table).select('id').limit(0);
    if (error) {
      console.log(`   ❌ ${table}: ${error.message}`);
    } else {
      console.log(`   ✅ ${table}`);
    }
  }

  console.log('\n🎉 MIGRATION TERMINÉE!\n');
}

executeMigration().catch(err => {
  console.error('\n❌ ERREUR FATALE:', err);
  process.exit(1);
});
