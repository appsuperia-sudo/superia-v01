#!/usr/bin/env node

/**
 * Script de test automatique post-build
 * Lance un serveur dev temporaire et exécute les tests automatiquement
 *
 * Usage:
 *   node scripts/auto-test.js
 *   npm run test:auto
 */

import { spawn } from 'child_process';
import http from 'http';

console.log('\n');
console.log('='.repeat(80));
console.log('🧪 LANCEMENT TESTS AUTOMATIQUES SUPERIA');
console.log('='.repeat(80));
console.log('\n');

const DEV_SERVER_PORT = 5173;
const DEV_SERVER_URL = `http://localhost:${DEV_SERVER_PORT}`;
const MAX_WAIT_TIME = 60000; // 60 secondes max pour démarrage serveur
const TEST_WAIT_TIME = 10000; // 10 secondes pour stabilisation après tests

let devServer = null;
let testsPassed = false;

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
 * Lance les tests via Playwright
 */
async function runTests() {
  console.log('\n');
  console.log('='.repeat(80));
  console.log('🧪 EXÉCUTION DES TESTS');
  console.log('='.repeat(80));
  console.log('\n');

  return new Promise((resolve, reject) => {
    // Utiliser Playwright pour naviguer et exécuter les tests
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
        console.log('\n✅ Tests terminés avec succès !');
        testsPassed = true;
        resolve();
      } else {
        console.error(`\n❌ Tests échoués (code ${code})`);
        testsPassed = false;
        reject(new Error(`Tests failed with code ${code}`));
      }
    });

    playwright.on('error', (error) => {
      console.error('❌ Erreur exécution tests:', error);
      reject(error);
    });
  });
}

/**
 * Génère le rapport de test
 */
function generateReport() {
  console.log('\n');
  console.log('='.repeat(80));
  console.log('📊 RÉSUMÉ DES TESTS');
  console.log('='.repeat(80));

  if (testsPassed) {
    console.log('\n✅ TOUS LES TESTS SONT PASSÉS\n');
    console.log('   • Toutes les pages accessibles');
    console.log('   • Aucun bouton sans action détecté');
    console.log('   • Aucune erreur console');
    console.log('   • Accessibilité OK\n');
  } else {
    console.log('\n❌ CERTAINS TESTS ONT ÉCHOUÉ\n');
    console.log('   Consultez les détails ci-dessus\n');
  }

  console.log('='.repeat(80));
  console.log('\n');
}

/**
 * Main
 */
async function main() {
  let exitCode = 0;

  try {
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

    // 4. Lancer les tests
    await runTests();

    // 5. Générer le rapport
    generateReport();

  } catch (error) {
    console.error('\n❌ ERREUR GLOBALE:', error.message);
    exitCode = 1;
  } finally {
    // 6. Arrêter le serveur
    stopDevServer();

    // 7. Attendre un peu avant de quitter
    await new Promise(resolve => setTimeout(resolve, 2000));

    // 8. Quitter avec le code approprié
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
