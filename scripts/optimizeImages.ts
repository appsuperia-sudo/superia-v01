/**
 * 🖼️ SCRIPT OPTIMISATION IMAGES
 *
 * Optimise les images volumineuses du projet
 * - Réduit dimensions si trop grandes
 * - Compresse PNG/JPG
 * - Génère versions WebP
 */

import sharp from 'sharp';
import { promises as fs } from 'fs';
import path from 'path';

interface ImageOptimization {
  input: string;
  output: string;
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  format?: 'png' | 'jpeg' | 'webp';
}

const optimizations: ImageOptimization[] = [
  {
    input: 'public/assets/circuit-background.png',
    output: 'public/assets/circuit-background.png',
    maxWidth: 1920,
    maxHeight: 1080,
    quality: 80,
    format: 'png'
  },
  {
    input: 'public/assets/carte-visite.jpg',
    output: 'public/assets/carte-visite.jpg',
    maxWidth: 1200,
    quality: 85,
    format: 'jpeg'
  }
];

async function optimizeImage(config: ImageOptimization) {
  console.log(`📸 Optimisation: ${config.input}`);

  try {
    // Lire image originale
    const inputPath = path.resolve(process.cwd(), config.input);
    const outputPath = path.resolve(process.cwd(), config.output);

    // Backup original
    const backupPath = inputPath + '.backup';
    try {
      await fs.access(backupPath);
      console.log(`   ⚠️  Backup existe déjà: ${backupPath}`);
    } catch {
      await fs.copyFile(inputPath, backupPath);
      console.log(`   💾 Backup créé: ${backupPath}`);
    }

    // Obtenir infos image originale
    const originalStats = await fs.stat(inputPath);
    const originalImage = sharp(inputPath);
    const originalMetadata = await originalImage.metadata();

    console.log(`   📏 Original: ${originalMetadata.width}x${originalMetadata.height}, ${(originalStats.size / 1024 / 1024).toFixed(2)}MB`);

    // Optimiser
    let processor = sharp(inputPath);

    // Resize si nécessaire
    if (config.maxWidth || config.maxHeight) {
      processor = processor.resize({
        width: config.maxWidth,
        height: config.maxHeight,
        fit: 'inside',
        withoutEnlargement: true
      });
    }

    // Appliquer format et qualité
    switch (config.format) {
      case 'png':
        processor = processor.png({
          quality: config.quality || 80,
          compressionLevel: 9,
          adaptiveFiltering: true,
          force: true
        });
        break;
      case 'jpeg':
        processor = processor.jpeg({
          quality: config.quality || 85,
          mozjpeg: true,
          force: true
        });
        break;
      case 'webp':
        processor = processor.webp({
          quality: config.quality || 80,
          effort: 6,
          force: true
        });
        break;
    }

    // Sauvegarder
    await processor.toFile(outputPath + '.tmp');

    // Remplacer original
    await fs.rename(outputPath + '.tmp', outputPath);

    // Stats optimisée
    const optimizedStats = await fs.stat(outputPath);
    const optimizedImage = sharp(outputPath);
    const optimizedMetadata = await optimizedImage.metadata();

    const reduction = ((originalStats.size - optimizedStats.size) / originalStats.size * 100).toFixed(1);

    console.log(`   ✅ Optimisé: ${optimizedMetadata.width}x${optimizedMetadata.height}, ${(optimizedStats.size / 1024 / 1024).toFixed(2)}MB (${reduction}% réduit)`);

  } catch (error: any) {
    console.error(`   ❌ Erreur:`, error.message);
    throw error;
  }
}

async function main() {
  console.log('🎨 OPTIMISATION IMAGES SUPERIA\n');

  for (const config of optimizations) {
    await optimizeImage(config);
    console.log('');
  }

  console.log('✅ Optimisation terminée !');
  console.log('💡 Les originaux sont backupés avec extension .backup');
}

main().catch(console.error);
