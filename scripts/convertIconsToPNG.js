/**
 * 🎨 Convertisseur SVG → PNG pour PWA
 * Nécessite: npm install --save-dev sharp
 */

import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, '../public');

async function convertIcons() {
  console.log('🎨 Conversion SVG → PNG pour PWA...\n');

  const svgPath = path.join(publicDir, 'icon.svg');

  if (!fs.existsSync(svgPath)) {
    console.error('❌ icon.svg introuvable. Exécuter generateIcons.js d\'abord.');
    process.exit(1);
  }

  const sizes = [192, 512];

  for (const size of sizes) {
    try {
      const outputPath = path.join(publicDir, `icon-${size}.png`);

      await sharp(svgPath)
        .resize(size, size)
        .png()
        .toFile(outputPath);

      const stats = fs.statSync(outputPath);
      console.log(`✅ icon-${size}.png créé (${(stats.size / 1024).toFixed(1)} KB)`);
    } catch (error) {
      console.error(`❌ Erreur conversion ${size}x${size}:`, error.message);
    }
  }

  console.log('\n✨ Icons PNG prêts pour PWA!');
  console.log('\n📋 Vérification manifest.json...');

  // Vérifier manifest
  const manifestPath = path.join(publicDir, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  console.log('   Icons déclarés:');
  manifest.icons.forEach(icon => {
    const exists = fs.existsSync(path.join(publicDir, icon.src.replace('/', '')));
    console.log(`   ${exists ? '✅' : '❌'} ${icon.src} (${icon.sizes})`);
  });

  console.log('\n🚀 Prochaines étapes:');
  console.log('   1. npm run build');
  console.log('   2. Deploy sur Vercel/Netlify (HTTPS obligatoire)');
  console.log('   3. Ouvrir app sur téléphone via navigateur');
  console.log('   4. Menu → "Ajouter à l\'écran d\'accueil"');
  console.log('\n✨ Done!');
}

convertIcons().catch(console.error);
