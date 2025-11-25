#!/usr/bin/env node

/**
 * Script pour retirer console.log en production
 * Utilisé automatiquement dans le build
 *
 * GARDE :
 * - console.error
 * - console.warn
 * - logger.* (notre service logger)
 *
 * RETIRE :
 * - console.log
 * - console.info
 * - console.debug
 */

import { readFile, writeFile } from 'fs/promises';
import { glob } from 'glob';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(__dirname, '..');

const stats = {
  filesProcessed: 0,
  consolesRemoved: 0,
  filesWith Console: []
};

/**
 * Retire console.log, console.info, console.debug d'un fichier
 * GARDE console.error et console.warn
 */
async function removeConsolesFromFile(filePath) {
  try {
    let content = await readFile(filePath, 'utf-8');
    const originalContent = content;

    // Pattern pour matcher console.log/info/debug avec arguments
    // Gère multiligne et nested parentheses
    const patterns = [
      // console.log(...) simple
      /console\.(log|info|debug)\([^;]*\);?/g,

      // console.log avec chaînes multiligne et objets
      /console\.(log|info|debug)\([^)]*\);?/g,
    ];

    let removed = 0;

    patterns.forEach(pattern => {
      const matches = content.match(pattern) || [];
      removed += matches.length;
      content = content.replace(pattern, '');
    });

    // Nettoyer lignes vides multiples résultantes
    content = content.replace(/\n\s*\n\s*\n/g, '\n\n');

    if (content !== originalContent) {
      await writeFile(filePath, content, 'utf-8');
      stats.consolesRemoved += removed;
      stats.filesWithConsole.push({
        file: filePath.replace(PROJECT_ROOT, ''),
        removed
      });
      return removed;
    }

    return 0;
  } catch (error) {
    console.error(`Erreur traitement ${filePath}:`, error.message);
    return 0;
  }
}

/**
 * Process all TypeScript files
 */
async function main() {
  console.log('🧹 Nettoyage console.log pour production...\n');

  // Trouver tous fichiers TS/TSX sauf node_modules et dist
  const files = await glob('src/**/*.{ts,tsx}', {
    cwd: PROJECT_ROOT,
    absolute: true,
    ignore: ['**/node_modules/**', '**/dist/**', '**/*.test.{ts,tsx}', '**/__tests__/**']
  });

  console.log(`📁 ${files.length} fichiers à traiter\n`);

  // Process files
  for (const file of files) {
    const removed = await removeConsolesFromFile(file);
    stats.filesProcessed++;

    if (removed > 0) {
      process.stdout.write('.');
    }
  }

  console.log('\n');
  console.log('='.repeat(60));
  console.log('📊 RÉSUMÉ');
  console.log('='.repeat(60));
  console.log(`Fichiers traités: ${stats.filesProcessed}`);
  console.log(`Fichiers modifiés: ${stats.filesWithConsole.length}`);
  console.log(`Console.log retirés: ${stats.consolesRemoved}\n`);

  if (stats.filesWithConsole.length > 0 && stats.filesWithConsole.length <= 20) {
    console.log('Fichiers modifiés:');
    stats.filesWithConsole.forEach(({ file, removed }) => {
      console.log(`  ${file}: ${removed} console(s)`);
    });
  }

  console.log('\n✅ Nettoyage terminé\n');
}

main().catch(console.error);
