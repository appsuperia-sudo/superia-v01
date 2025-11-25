#!/usr/bin/env node

/**
 * Script de test automatique post-build
 * Lance un serveur dev temporaire et exécute les tests automatiquement
 * Capture automatiquement les logs Android et applique les fixes
 *
 * Usage:
 *   node scripts/auto-test.js
 *   npm run test:auto
 *   npm run test:auto -- --capture-logs  (avec capture logs Android)
 *   npm run test:auto -- --auto-fix      (avec fixes automatiques)
 */

import { spawn } from 'child_process';
import http from 'http';
import { checkDeviceConnected, captureLogsForTests } from './utils/adbLogger.js';
import { getAutoFixableSuggestions } from './utils/logParser.js';
import { applyAllAutoFixes, generateFixReport } from './utils/autoFixer.js';
import { writeFile } from 'fs/promises';
import { resolve } from 'path';

console.log('\n');
console.log('='.repeat(80));
console.log('🧪 LANCEMENT TESTS AUTOMATIQUES SUPERIA');
console.log('='.repeat(80));
console.log('\n');

const DEV_SERVER_PORT = 5173;
const DEV_SERVER_URL = `http://localhost:${DEV_SERVER_PORT}`;
const MAX_WAIT_TIME = 60000; // 60 secondes max pour démarrage serveur
const TEST_WAIT_TIME = 10000; // 10 secondes pour stabilisation après tests

// Parse arguments
const args = process.argv.slice(2);
const CAPTURE_LOGS = args.includes('--capture-logs') || args.includes('-l');
const AUTO_FIX = args.includes('--auto-fix') || args.includes('-f');

let devServer = null;
let testsPassed = false;
let androidLogs = null;
let fixResults = null;

/**
 * Vérifie si le serveur dev est prêt
 */
async function waitForDevServer() {
  console.log('⏳ Attente démarrage serveur dev...');

  const startTime = Date.now();

  while (Date.now() - startTime < MAX_WAIT_TIME) {
    try {
      await new Promise((resolve, reject) => {
        const req = http.get(DEV_SERVER_URL, (res) => {
          if (res.statusCode === 200) {
            resolve();
          } else {
            reject(new Error(`Status: ${res.statusCode}`));
          }
        });

        req.on('error', reject);
        req.setTimeout(1000, () => {
          req.destroy();
          reject(new Error('Timeout'));
        });
      });

      console.log('✅ Serveur dev prêt !');
      return true;
    } catch (error) {
      // Attendre 1 seconde avant de réessayer
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  console.error('❌ Timeout: Serveur dev non démarré après 60s');
  return false;
}

/**
 * Démarre le serveur dev
 */
function startDevServer() {
  return new Promise((resolve, reject) => {
    console.log('🚀 Démarrage serveur dev...');

    devServer = spawn('npm', ['run', 'dev'], {
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: true
    });

    let output = '';

    devServer.stdout.on('data', (data) => {
      output += data.toString();

      // Afficher la sortie du serveur
      const lines = data.toString().split('\n').filter(l => l.trim());
      lines.forEach(line => {
        if (line.includes('Local:') || line.includes('ready in')) {
          console.log(`   ${line.trim()}`);
        }
      });

      // Vérifier si le serveur est prêt
      if (output.includes('Local:') && output.includes(DEV_SERVER_PORT)) {
        resolve();
      }
    });

    devServer.stderr.on('data', (data) => {
      const msg = data.toString();
      if (!msg.includes('DeprecationWarning')) {
        console.error(`   ⚠️ ${msg.trim()}`);
      }
    });

    devServer.on('error', (error) => {
      console.error('❌ Erreur démarrage serveur:', error);
      reject(error);
    });

    devServer.on('close', (code) => {
      if (code !== 0 && code !== null) {
        console.error(`❌ Serveur terminé avec code: ${code}`);
      }
    });

    // Timeout si le serveur ne démarre pas
    setTimeout(() => {
      if (devServer && !output.includes('Local:')) {
        console.error('❌ Timeout: Serveur non démarré');
        reject(new Error('Server start timeout'));
      }
    }, 30000);
  });
}

/**
 * Arrête le serveur dev
 */
function stopDevServer() {
  if (devServer) {
    console.log('\n🛑 Arrêt serveur dev...');
    devServer.kill('SIGTERM');

    // Force kill après 5s si pas terminé
    setTimeout(() => {
      if (devServer) {
        devServer.kill('SIGKILL');
      }
    }, 5000);
  }
}

/**
 * Lance les tests via Playwright avec capture logs optionnelle
 */
async function runTests() {
  console.log('\n');
  console.log('='.repeat(80));
  console.log('🧪 EXÉCUTION DES TESTS');
  console.log('='.repeat(80));
  console.log('\n');

  // Vérifier si device Android connecté pour capture logs
  let deviceConnected = false;
  if (CAPTURE_LOGS) {
    const deviceStatus = await checkDeviceConnected();
    deviceConnected = deviceStatus.connected;

    if (deviceConnected) {
      console.log('📱 Device Android détecté - Capture logs activée');
    } else {
      console.log('⚠️ Aucun device Android - Capture logs désactivée');
    }
  }

  // Lancer capture logs en parallèle si device connecté
  let logCapturePromise = null;
  if (CAPTURE_LOGS && deviceConnected) {
    logCapturePromise = captureLogsForTests(90000); // 90 secondes
  }

  // Lancer les tests Playwright
  const testPromise = new Promise((resolve, reject) => {
    const playwright = spawn('npx', [
      'playwright',
      'test',
      '--config=playwright.auto-test.config.ts'
    ], {
      stdio: 'inherit',
      shell: true
    });

    playwright.on('close', (code) => {
      if (code === 0) {
        console.log('\n✅ Tests Playwright terminés avec succès !');
        testsPassed = true;
        resolve();
      } else {
        console.error(`\n❌ Tests Playwright échoués (code ${code})`);
        testsPassed = false;
        // Ne pas rejeter, continuer pour les logs
        resolve();
      }
    });

    playwright.on('error', (error) => {
      console.error('❌ Erreur exécution tests:', error);
      resolve(); // Résoudre quand même pour continuer
    });
  });

  // Attendre les tests et logs en parallèle
  await testPromise;

  if (logCapturePromise) {
    androidLogs = await logCapturePromise;
  }
}

/**
 * Applique les fixes automatiques si activés
 */
async function applyFixes() {
  if (!AUTO_FIX || !androidLogs || !androidLogs.errors || androidLogs.errors.length === 0) {
    return;
  }

  const suggestions = getAutoFixableSuggestions(androidLogs.errors);

  if (suggestions.length === 0) {
    console.log('\nℹ️ Aucun fix automatique disponible pour les erreurs détectées\n');
    return;
  }

  fixResults = await applyAllAutoFixes(suggestions);

  // Sauvegarder le rapport de fixes
  const fixReport = generateFixReport(fixResults);
  const reportPath = resolve(process.cwd(), '.auto-test-fixes.json');

  try {
    await writeFile(reportPath, JSON.stringify(fixReport, null, 2));
    console.log(`💾 Rapport fixes sauvegardé: ${reportPath}\n`);
  } catch (error) {
    console.error('❌ Erreur sauvegarde rapport fixes:', error.message);
  }
}

/**
 * Génère le rapport de test
 */
function generateReport() {
  console.log('\n');
  console.log('='.repeat(80));
  console.log('📊 RÉSUMÉ FINAL');
  console.log('='.repeat(80));

  // Tests Playwright
  console.log('\n🧪 Tests Playwright:');
  if (testsPassed) {
    console.log('   ✅ TOUS LES TESTS SONT PASSÉS');
    console.log('   • Toutes les pages accessibles');
    console.log('   • Aucun bouton sans action détecté');
    console.log('   • Aucune erreur console');
    console.log('   • Accessibilité OK');
  } else {
    console.log('   ❌ CERTAINS TESTS ONT ÉCHOUÉ');
    console.log('   Consultez les détails ci-dessus');
  }

  // Logs Android
  if (androidLogs && androidLogs.success) {
    console.log('\n📱 Logs Android:');
    if (androidLogs.errors.length === 0) {
      console.log('   ✅ Aucune erreur détectée dans les logs');
    } else {
      const { report } = androidLogs;
      console.log(`   ⚠️ ${report.total} erreur(s) détectée(s):`);
      console.log(`      • Critique: ${report.critical}`);
      console.log(`      • Haute: ${report.high}`);
      console.log(`      • Moyenne: ${report.medium}`);
      console.log(`      • Basse: ${report.low}`);

      if (report.autoFixable > 0) {
        console.log(`      • Auto-fixables: ${report.autoFixable}`);
      }
    }
  }

  // Fixes appliqués
  if (fixResults) {
    console.log('\n🔧 Fixes Automatiques:');
    if (fixResults.applied > 0) {
      console.log(`   ✅ ${fixResults.applied} fix(es) appliqué(s) avec succès`);
      if (fixResults.failed > 0) {
        console.log(`   ⚠️ ${fixResults.failed} fix(es) échoué(s)`);
      }
    } else {
      console.log('   ❌ Aucun fix appliqué');
    }
  }

  // Options disponibles
  console.log('\n💡 Options:');
  console.log('   npm run test:auto              - Tests basiques');
  console.log('   npm run test:auto -- -l        - Tests + capture logs Android');
  console.log('   npm run test:auto -- -l -f     - Tests + logs + fixes auto');

  console.log('\n' + '='.repeat(80));
  console.log('\n');
}

/**
 * Main
 */
async function main() {
  let exitCode = 0;

  try {
    // Afficher les options actives
    if (CAPTURE_LOGS || AUTO_FIX) {
      console.log('⚙️ Options actives:');
      if (CAPTURE_LOGS) console.log('   📱 Capture logs Android: OUI');
      if (AUTO_FIX) console.log('   🔧 Fixes automatiques: OUI');
      console.log('\n');
    }

    // 1. Démarrer le serveur dev
    await startDevServer();

    // 2. Attendre que le serveur soit prêt
    const serverReady = await waitForDevServer();
    if (!serverReady) {
      throw new Error('Dev server not ready');
    }

    // 3. Attendre stabilisation
    console.log('⏳ Attente stabilisation (2s)...');
    await new Promise(resolve => setTimeout(resolve, 2000));

    // 4. Lancer les tests (avec capture logs si activé)
    await runTests();

    // 5. Appliquer les fixes automatiques si activés
    if (AUTO_FIX) {
      await applyFixes();
    }

    // 6. Générer le rapport
    generateReport();

    // 7. Sauvegarder rapport complet JSON
    if (androidLogs || fixResults) {
      const fullReport = {
        timestamp: new Date().toISOString(),
        testsPassed,
        androidLogs: androidLogs ? {
          success: androidLogs.success,
          errorsCount: androidLogs.errors?.length || 0,
          report: androidLogs.report
        } : null,
        fixes: fixResults
      };

      const reportPath = resolve(process.cwd(), '.auto-test-report.json');
      try {
        await writeFile(reportPath, JSON.stringify(fullReport, null, 2));
        console.log(`💾 Rapport complet sauvegardé: ${reportPath}\n`);
      } catch (error) {
        console.error('❌ Erreur sauvegarde rapport:', error.message);
      }
    }

  } catch (error) {
    console.error('\n❌ ERREUR GLOBALE:', error.message);
    exitCode = 1;
  } finally {
    // 8. Arrêter le serveur
    stopDevServer();

    // 9. Attendre un peu avant de quitter
    await new Promise(resolve => setTimeout(resolve, 2000));

    // 10. Quitter avec le code approprié
    process.exit(exitCode);
  }
}

// Gérer les signaux de fermeture
process.on('SIGINT', () => {
  console.log('\n\n⚠️ Interruption utilisateur (Ctrl+C)');
  stopDevServer();
  process.exit(130);
});

process.on('SIGTERM', () => {
  console.log('\n\n⚠️ Signal TERM reçu');
  stopDevServer();
  process.exit(143);
});

// Lancer le script
main();
