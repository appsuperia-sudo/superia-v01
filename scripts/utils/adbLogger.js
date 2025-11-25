/**
 * Utilitaire pour capturer les logs Android via adb
 * Permet de monitorer l'app en temps réel
 */

import { spawn } from 'child_process';
import { extractErrors, generateErrorReport } from './logParser.js';

/**
 * Vérifie si un device Android est connecté
 */
export async function checkDeviceConnected() {
  return new Promise((resolve) => {
    const adb = spawn('~/Android/Sdk/platform-tools/adb', ['devices'], {
      shell: true
    });

    let output = '';

    adb.stdout.on('data', (data) => {
      output += data.toString();
    });

    adb.on('close', () => {
      const lines = output.split('\n');
      const devices = lines
        .slice(1) // Skip header
        .filter(line => line.trim() && line.includes('device'))
        .map(line => line.split('\t')[0]);

      resolve({
        connected: devices.length > 0,
        devices,
        count: devices.length
      });
    });

    adb.on('error', () => {
      resolve({ connected: false, devices: [], count: 0 });
    });
  });
}

/**
 * Capture les logs pendant une durée donnée
 */
export async function captureLogs(options = {}) {
  const {
    duration = 30000,        // 30 secondes par défaut
    filters = ['*:E', '*:W'], // Errors et Warnings par défaut
    tags = ['Superia', 'chromium', 'Console', 'capacitor'],
    clearBefore = true       // Nettoyer les logs avant
  } = options;

  console.log(`📱 Capture logs Android (${duration / 1000}s)...`);

  // Vérifier device connecté
  const deviceStatus = await checkDeviceConnected();
  if (!deviceStatus.connected) {
    console.error('❌ Aucun device Android connecté');
    return {
      success: false,
      error: 'No device connected',
      logs: [],
      errors: []
    };
  }

  console.log(`✅ Device connecté: ${deviceStatus.devices.join(', ')}`);

  // Nettoyer les logs si demandé
  if (clearBefore) {
    await clearLogs();
  }

  return new Promise((resolve) => {
    const logLines = [];
    let processEnded = false;

    // Construire la commande adb logcat avec filtres
    const args = ['logcat'];

    // Ajouter les tags si spécifiés
    if (tags && tags.length > 0) {
      args.push('-s');
      tags.forEach(tag => {
        args.push(`${tag}:*`);
      });
      // Ajouter les filtres de niveau
      filters.forEach(filter => {
        if (!filter.includes(':')) {
          args.push(filter);
        }
      });
    } else {
      // Pas de tags spécifiques, utiliser les filtres seulement
      args.push(...filters);
    }

    const adb = spawn('~/Android/Sdk/platform-tools/adb', args, {
      shell: true
    });

    adb.stdout.on('data', (data) => {
      const lines = data.toString().split('\n');
      lines.forEach(line => {
        if (line.trim()) {
          logLines.push(line);
        }
      });
    });

    adb.stderr.on('data', (data) => {
      console.error(`⚠️ adb stderr: ${data}`);
    });

    adb.on('error', (error) => {
      if (!processEnded) {
        processEnded = true;
        console.error('❌ Erreur adb:', error);
        resolve({
          success: false,
          error: error.message,
          logs: logLines,
          errors: []
        });
      }
    });

    // Timeout après la durée spécifiée
    const timeout = setTimeout(() => {
      if (!processEnded) {
        processEnded = true;
        adb.kill('SIGTERM');

        // Analyser les logs capturés
        console.log(`📊 ${logLines.length} lignes de logs capturées`);
        const errors = extractErrors(logLines);
        const report = generateErrorReport(errors);

        console.log(`🔍 ${errors.length} erreurs détectées`);

        resolve({
          success: true,
          logs: logLines,
          errors,
          report
        });
      }
    }, duration);

    // Cleanup
    process.on('exit', () => {
      clearTimeout(timeout);
      if (adb && !adb.killed) {
        adb.kill();
      }
    });
  });
}

/**
 * Nettoie les logs Android
 */
export async function clearLogs() {
  return new Promise((resolve) => {
    console.log('🧹 Nettoyage logs Android...');

    const adb = spawn('~/Android/Sdk/platform-tools/adb', ['logcat', '-c'], {
      shell: true
    });

    adb.on('close', (code) => {
      if (code === 0) {
        console.log('✅ Logs nettoyés');
        resolve(true);
      } else {
        console.error('❌ Erreur nettoyage logs');
        resolve(false);
      }
    });

    adb.on('error', () => {
      resolve(false);
    });
  });
}

/**
 * Monitore les logs en temps réel
 */
export function monitorLogs(callback, options = {}) {
  const {
    filters = ['*:E', '*:W'],
    tags = ['Superia', 'chromium', 'Console']
  } = options;

  console.log('👀 Monitoring logs en temps réel...');

  const args = ['logcat'];
  if (tags && tags.length > 0) {
    args.push('-s');
    tags.forEach(tag => args.push(`${tag}:*`));
    filters.forEach(filter => {
      if (!filter.includes(':')) args.push(filter);
    });
  }

  const adb = spawn('~/Android/Sdk/platform-tools/adb', args, {
    shell: true
  });

  adb.stdout.on('data', (data) => {
    const lines = data.toString().split('\n');
    lines.forEach(line => {
      if (line.trim()) {
        callback(line);
      }
    });
  });

  adb.stderr.on('data', (data) => {
    console.error(`⚠️ Monitor stderr: ${data}`);
  });

  adb.on('error', (error) => {
    console.error('❌ Erreur monitoring:', error);
  });

  // Retourner fonction pour arrêter le monitoring
  return () => {
    console.log('🛑 Arrêt monitoring');
    adb.kill('SIGTERM');
  };
}

/**
 * Capture les logs pendant l'exécution des tests Playwright
 */
export async function captureLogsForTests(testDuration = 60000) {
  console.log('\n');
  console.log('='.repeat(80));
  console.log('📱 CAPTURE LOGS ANDROID PENDANT TESTS');
  console.log('='.repeat(80));
  console.log('\n');

  const result = await captureLogs({
    duration: testDuration,
    tags: ['Superia', 'chromium', 'Console', 'capacitor', 'ReactNativeJS'],
    filters: ['*:E', '*:W', '*:I'],
    clearBefore: true
  });

  if (!result.success) {
    console.error('❌ Échec capture logs');
    return result;
  }

  console.log('\n📊 ANALYSE DES LOGS');
  console.log('─'.repeat(80));

  if (result.errors.length === 0) {
    console.log('✅ Aucune erreur détectée dans les logs Android\n');
    return result;
  }

  const { report } = result;

  console.log(`\n📈 Statistiques:`);
  console.log(`   Total erreurs: ${report.total}`);
  console.log(`   🔴 Critique: ${report.critical}`);
  console.log(`   🟠 Haute: ${report.high}`);
  console.log(`   🟡 Moyenne: ${report.medium}`);
  console.log(`   🟢 Basse: ${report.low}`);
  console.log(`   🔧 Auto-fixables: ${report.autoFixable}\n`);

  // Afficher les erreurs par type
  console.log('📋 Erreurs par type:\n');
  report.byType.forEach(({ type, count, errors }) => {
    console.log(`   ${type}: ${count} erreur(s)`);
    errors.slice(0, 3).forEach(err => {
      const icon = {
        critical: '🔴',
        high: '🟠',
        medium: '🟡',
        low: '🟢',
        info: 'ℹ️'
      }[err.severity] || '⚠️';

      console.log(`      ${icon} ${err.message.substring(0, 80)}...`);
      if (err.suggestion?.description) {
        console.log(`         💡 ${err.suggestion.description}`);
      }
    });
    if (errors.length > 3) {
      console.log(`      ... et ${errors.length - 3} autre(s)`);
    }
    console.log('');
  });

  return result;
}
