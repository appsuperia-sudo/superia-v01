/**
 * Système de correction automatique des erreurs détectées
 * Applique les fixes suggérés par l'analyseur de logs
 */

import { readFile, writeFile } from 'fs/promises';
import { existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { glob } from 'glob';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(__dirname, '../..');

/**
 * Applique un fix automatique
 */
export async function applyAutoFix(suggestion) {
  console.log(`\n🔧 Application fix: ${suggestion.action}`);
  console.log(`   ${suggestion.description}`);

  try {
    switch (suggestion.action) {
      case 'FIX_PERPLEXITY_MODEL':
        return await fixPerplexityModel(suggestion);

      case 'FIX_SERVICE_WORKER_CACHE':
        return await fixServiceWorkerCache(suggestion);

      case 'ADD_ACCESSIBILITY_DESCRIPTION':
        return await addAccessibilityDescription(suggestion);

      default:
        console.log(`   ⚠️ Fix non implémenté: ${suggestion.action}`);
        return {
          success: false,
          reason: 'Fix not implemented',
          manual: true
        };
    }
  } catch (error) {
    console.error(`   ❌ Erreur application fix:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Fix: Modèle Perplexity invalide
 */
async function fixPerplexityModel(suggestion) {
  console.log('   🔍 Recherche fichiers Perplexity...');

  const filesToCheck = [
    'src/lib/perplexity.ts',
    'src/lib/perplexityClient.ts',
    'src/components/AIAssistant.tsx',
    'src/services/perplexityService.ts'
  ];

  let filesModified = [];

  for (const relativePath of filesToCheck) {
    const filePath = resolve(PROJECT_ROOT, relativePath);

    if (!existsSync(filePath)) {
      continue;
    }

    try {
      let content = await readFile(filePath, 'utf-8');
      const originalContent = content;

      // Remplacer tous les anciens modèles
      const oldModels = [
        'sonar-large-online',
        'sonar-medium-online',
        'sonar-small-online'
      ];

      let modified = false;
      for (const oldModel of oldModels) {
        if (content.includes(oldModel)) {
          content = content.replaceAll(oldModel, 'sonar-pro');
          modified = true;
          console.log(`      ✏️ ${relativePath}: ${oldModel} → sonar-pro`);
        }
      }

      if (modified) {
        await writeFile(filePath, content, 'utf-8');
        filesModified.push({
          file: relativePath,
          changes: content.length - originalContent.length
        });
      }
    } catch (error) {
      console.error(`      ❌ Erreur lecture/écriture ${relativePath}:`, error.message);
    }
  }

  if (filesModified.length > 0) {
    console.log(`   ✅ ${filesModified.length} fichier(s) modifié(s)`);
    return {
      success: true,
      filesModified,
      message: 'Modèle Perplexity mis à jour vers sonar-pro'
    };
  } else {
    console.log('   ℹ️ Aucun fichier à modifier (déjà à jour)');
    return {
      success: true,
      filesModified: [],
      message: 'Déjà à jour'
    };
  }
}

/**
 * Fix: Cache Service Worker avec POST
 */
async function fixServiceWorkerCache(suggestion) {
  console.log('   🔍 Recherche Service Worker...');

  const swPaths = [
    'public/sw.js',
    'public/service-worker.js',
    'src/sw.js'
  ];

  let swPath = null;
  for (const path of swPaths) {
    const fullPath = resolve(PROJECT_ROOT, path);
    if (existsSync(fullPath)) {
      swPath = fullPath;
      break;
    }
  }

  if (!swPath) {
    console.log('   ℹ️ Aucun Service Worker trouvé (OK si non utilisé)');
    return {
      success: true,
      message: 'Pas de Service Worker à corriger'
    };
  }

  try {
    let content = await readFile(swPath, 'utf-8');

    // Vérifier si le fix est déjà appliqué
    if (content.includes('event.request.method') && content.includes('!== \'GET\'')) {
      console.log('   ✅ Service Worker déjà corrigé');
      return {
        success: true,
        message: 'Déjà corrigé'
      };
    }

    // Trouver le event listener fetch
    const fetchListenerPattern = /self\.addEventListener\s*\(\s*['"]fetch['"]\s*,\s*\(?\s*event\s*\)?\s*=>\s*\{/;

    if (!fetchListenerPattern.test(content)) {
      console.log('   ⚠️ Pattern fetch listener non trouvé');
      return {
        success: false,
        manual: true,
        message: 'Service Worker non standard, correction manuelle requise'
      };
    }

    // Ajouter le check GET après le début du listener
    const fixCode = `
  // Ne cacher que les requêtes GET
  if (event.request.method !== 'GET') {
    return;
  }
`;

    content = content.replace(
      fetchListenerPattern,
      (match) => match + fixCode
    );

    await writeFile(swPath, content, 'utf-8');

    console.log('   ✅ Service Worker corrigé');
    return {
      success: true,
      filesModified: [{ file: swPath }],
      message: 'Service Worker mis à jour pour ignorer les POST'
    };
  } catch (error) {
    console.error('   ❌ Erreur:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Fix: Accessibilité - Description manquante
 */
async function addAccessibilityDescription(suggestion) {
  console.log('   🔍 Recherche composants avec problèmes accessibilité...');

  // Trouver tous les fichiers TSX
  const files = await glob('src/**/*.tsx', {
    cwd: PROJECT_ROOT,
    absolute: true
  });

  let filesModified = [];

  for (const file of files) {
    try {
      let content = await readFile(file, 'utf-8');
      const originalContent = content;

      // Chercher DialogContent sans aria-describedby
      const dialogPattern = /<DialogContent(?![^>]*aria-describedby)/g;

      if (dialogPattern.test(content)) {
        // Ajouter aria-describedby
        content = content.replace(
          /<DialogContent/g,
          '<DialogContent aria-describedby="dialog-description"'
        );

        await writeFile(file, content, 'utf-8');
        filesModified.push(file);
        console.log(`      ✏️ ${file.replace(PROJECT_ROOT, '')}`);
      }
    } catch (error) {
      // Ignorer les erreurs de lecture
    }
  }

  if (filesModified.length > 0) {
    console.log(`   ✅ ${filesModified.length} fichier(s) corrigé(s)`);
    return {
      success: true,
      filesModified,
      message: `Accessibilité améliorée dans ${filesModified.length} composant(s)`
    };
  } else {
    console.log('   ℹ️ Aucun problème d\'accessibilité trouvé');
    return {
      success: true,
      message: 'Pas de problème détecté'
    };
  }
}

/**
 * Applique tous les fixes automatiques possibles
 */
export async function applyAllAutoFixes(suggestions) {
  console.log('\n');
  console.log('='.repeat(80));
  console.log('🔧 APPLICATION DES FIXES AUTOMATIQUES');
  console.log('='.repeat(80));

  const autoFixable = suggestions.filter(s => s.autoFixable);

  if (autoFixable.length === 0) {
    console.log('\nℹ️ Aucun fix automatique disponible\n');
    return {
      total: 0,
      applied: 0,
      failed: 0,
      results: []
    };
  }

  console.log(`\n${autoFixable.length} fix(es) automatique(s) disponible(s)\n`);

  const results = [];

  for (const suggestion of autoFixable) {
    const result = await applyAutoFix(suggestion);
    results.push({
      action: suggestion.action,
      description: suggestion.description,
      ...result
    });

    // Petit délai entre chaque fix
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  const applied = results.filter(r => r.success).length;
  const failed = results.filter(r => !r.success).length;

  console.log('\n📊 RÉSUMÉ FIXES');
  console.log('─'.repeat(80));
  console.log(`   Total: ${results.length}`);
  console.log(`   ✅ Appliqués: ${applied}`);
  console.log(`   ❌ Échoués: ${failed}\n`);

  return {
    total: results.length,
    applied,
    failed,
    results
  };
}

/**
 * Génère un rapport des fixes pour log
 */
export function generateFixReport(fixResults) {
  const report = {
    timestamp: new Date().toISOString(),
    summary: {
      total: fixResults.total,
      applied: fixResults.applied,
      failed: fixResults.failed
    },
    fixes: fixResults.results.map(r => ({
      action: r.action,
      description: r.description,
      success: r.success,
      filesModified: r.filesModified?.length || 0,
      message: r.message || r.error
    }))
  };

  return report;
}
