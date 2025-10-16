#!/usr/bin/env node

/**
 * 📦 IMPORT STOCK RÉEL - Électro Services 35
 * Script Node.js pour importer le stock dans Supabase
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Configuration Supabase
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'YOUR_SUPABASE_URL';
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'YOUR_SUPABASE_KEY';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Chargement données
const stockData = JSON.parse(
  readFileSync(join(__dirname, 'stock-data.json'), 'utf-8')
);

async function importStock() {
  console.log('📦 DÉBUT IMPORT STOCK RÉEL\n');
  console.log(`📊 ${stockData.pieces.length} références à importer\n`);

  let success = 0;
  let errors = 0;

  for (const piece of stockData.pieces) {
    try {
      const { data, error } = await supabase
        .from('pieces')
        .insert([piece])
        .select()
        .single();

      if (error) {
        console.error(`❌ ${piece.reference}: ${error.message}`);
        errors++;
      } else {
        console.log(`✅ ${piece.reference} - ${piece.nom} (${piece.stock_actuel} pcs)`);
        success++;
      }
    } catch (err) {
      console.error(`❌ Exception ${piece.reference}:`, err.message);
      errors++;
    }
  }

  // Récapitulatif
  console.log('\n' + '='.repeat(60));
  console.log('📊 RÉCAPITULATIF IMPORT');
  console.log('='.repeat(60));
  console.log(`✅ Succès: ${success}/${stockData.pieces.length}`);
  console.log(`❌ Erreurs: ${errors}`);
  console.log(`📦 Stock total: ${stockData.stats.total_stock} pièces`);
  console.log(`💰 Valeur achat: ${stockData.stats.valeur_achat.toFixed(2)}€`);
  console.log(`💵 Valeur vente: ${stockData.stats.valeur_vente.toFixed(2)}€`);
  console.log(`📈 Marge théorique: ${stockData.stats.marge_theorique.toFixed(2)}€ (+${stockData.stats.marge_pourcentage.toFixed(1)}%)`);
  
  console.log('\n⚠️  ALERTES STOCK FAIBLE:');
  stockData.stats.alertes_stock_faible.forEach(alerte => {
    console.log(`   - ${alerte}`);
  });
  
  console.log('\n✅ Import terminé!');
}

importStock().catch(err => {
  console.error('💥 ERREUR FATALE:', err);
  process.exit(1);
});
