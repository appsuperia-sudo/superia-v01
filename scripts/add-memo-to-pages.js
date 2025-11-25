#!/usr/bin/env node

/**
 * Script pour ajouter React.memo sur toutes les pages
 * Améliore performance en évitant re-renders inutiles
 *
 * MODIFICATIONS:
 * - Ajoute import { memo } depuis 'react'
 * - Wrapper component avec memo()
 * - Ajoute displayName
 *
 * GARDE:
 * - Pages déjà avec memo (Dashboard, Clients, Layout)
 * - Syntaxe existante
 */

import { readFile, writeFile } from 'fs/promises';
import { glob } from 'glob';
import { resolve, dirname, basename } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(__dirname, '..');

const stats = {
  filesProcessed: 0,
  filesModified: 0,
  filesSkipped: 0,
  errors: []
};

/**
 * Vérifie si le fichier utilise déjà memo
 */
function hasMemo(content) {
  return /import.*\bmemo\b.*from ['"]react['"]/.test(content) ||
         /React\.memo\(/.test(content) ||
         /export default memo\(/.test(content) ||
         /const \w+ = memo\(/.test(content);
}

/**
 * Ajoute memo à une page React
 */
async function addMemoToPage(filePath) {
  try {
    let content = await readFile(filePath, 'utf-8');
    const originalContent = content;

    // Skip si déjà memo
    if (hasMemo(content)) {
      console.log(`⏭️  Déjà optimisé: ${basename(filePath)}`);
      stats.filesSkipped++;
      return false;
    }

    // Pattern 1: export default function ComponentName()
    const pattern1 = /export default function (\w+)\(\)/;
    const match1 = content.match(pattern1);

    if (match1) {
      const componentName = match1[1];

      // 1. Ajouter memo dans imports React
      const reactImportPattern = /import\s+\{([^}]+)\}\s+from\s+['"]react['"]/;
      const reactImportMatch = content.match(reactImportPattern);

      if (reactImportMatch) {
        const imports = reactImportMatch[1];
        if (!imports.includes('memo')) {
          content = content.replace(
            reactImportPattern,
            `import { memo,$1} from 'react'`
          );
        }
      } else {
        // Pas d'import React destructuré, chercher import React complet
        const reactFullImportPattern = /import\s+React\s+from\s+['"]react['"]/;
        if (content.match(reactFullImportPattern)) {
          // Ajouter import destructuré en plus
          content = content.replace(
            reactFullImportPattern,
            `import React from 'react';\nimport { memo } from 'react'`
          );
        } else {
          // Ajouter import React destructuré au début
          content = `import { memo } from 'react';\n${content}`;
        }
      }

      // 2. Wrapper component avec memo
      content = content.replace(
        pattern1,
        `const ${componentName} = memo(() =>`
      );

      // 3. Trouver la fin de la fonction et ajouter displayName
      // Chercher le dernier return dans la fonction ou le dernier }
      const lines = content.split('\n');
      let braceCount = 0;
      let inComponent = false;
      let componentEndIndex = -1;

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        if (line.includes(`const ${componentName} = memo`)) {
          inComponent = true;
          braceCount = 0;
          continue;
        }

        if (inComponent) {
          // Compter les accolades
          for (const char of line) {
            if (char === '{') braceCount++;
            if (char === '}') braceCount--;
          }

          // Si braceCount revient à 0, on a trouvé la fin
          if (braceCount === -1) {
            componentEndIndex = i;
            break;
          }
        }
      }

      if (componentEndIndex !== -1) {
        // Ajouter }); et displayName
        lines[componentEndIndex] = lines[componentEndIndex].replace(
          /^(\s*)}$/,
          `$1}\n});\n\n${componentName}.displayName = '${componentName}';\n\nexport default ${componentName};`
        );

        content = lines.join('\n');
      }
    }

    // Si changement effectué
    if (content !== originalContent) {
      await writeFile(filePath, content, 'utf-8');
      console.log(`✅ Optimisé: ${basename(filePath)}`);
      stats.filesModified++;
      return true;
    }

    stats.filesSkipped++;
    return false;

  } catch (error) {
    console.error(`❌ Erreur ${basename(filePath)}:`, error.message);
    stats.errors.push({ file: filePath, error: error.message });
    return false;
  }
}

/**
 * Main
 */
async function main() {
  console.log('⚡ Ajout React.memo sur toutes les pages...\n');

  // Trouver toutes les pages
  const files = await glob('src/pages/*.tsx', {
    cwd: PROJECT_ROOT,
    absolute: true,
    ignore: ['**/node_modules/**', '**/dist/**']
  });

  console.log(`📁 ${files.length} pages trouvées\n`);

  // Traiter chaque page
  for (const file of files) {
    stats.filesProcessed++;
    await addMemoToPage(file);
  }

  console.log('\n' + '='.repeat(60));
  console.log('📊 RÉSUMÉ');
  console.log('='.repeat(60));
  console.log(`Fichiers traités:  ${stats.filesProcessed}`);
  console.log(`Fichiers modifiés: ${stats.filesModified}`);
  console.log(`Fichiers skippés:  ${stats.filesSkipped}`);

  if (stats.errors.length > 0) {
    console.log(`\n❌ Erreurs: ${stats.errors.length}`);
    stats.errors.forEach(({ file, error }) => {
      console.log(`  - ${basename(file)}: ${error}`);
    });
  }

  console.log('\n✅ Optimisation React.memo terminée\n');
}

main().catch(console.error);
