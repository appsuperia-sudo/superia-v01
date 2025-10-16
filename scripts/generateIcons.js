/**
 * 🎨 Générateur Icons PWA - SUPERIA V1.0
 * Crée icons 192x192 et 512x512 depuis SVG
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// SVG Icon SUPERIA (⚡ avec gradient)
const iconSVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#6366f1;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#8b5cf6;stop-opacity:1" />
    </linearGradient>
  </defs>

  <!-- Background -->
  <rect width="512" height="512" fill="#0f172a" rx="80"/>

  <!-- Lightning bolt ⚡ -->
  <path d="M 280 80 L 180 280 L 240 280 L 200 432 L 360 240 L 300 240 L 340 80 Z"
        fill="url(#grad)"
        stroke="#fbbf24"
        stroke-width="8"/>

  <!-- Text SUPERIA -->
  <text x="256" y="480"
        font-family="Arial, sans-serif"
        font-size="48"
        font-weight="bold"
        fill="#ffffff"
        text-anchor="middle">SUPERIA</text>
</svg>
`.trim();

console.log('🎨 Génération icons PWA SUPERIA...\n');

// Sauvegarder SVG
const svgPath = path.join(__dirname, '../public/icon.svg');
fs.writeFileSync(svgPath, iconSVG);
console.log('✅ SVG créé:', svgPath);

// Message instructions
console.log('\n📋 Prochaines étapes:\n');
console.log('Option 1 - Utiliser service en ligne (RECOMMANDÉ):');
console.log('  1. Aller sur: https://realfavicongenerator.net/');
console.log('  2. Upload public/icon.svg');
console.log('  3. Télécharger package');
console.log('  4. Copier icon-192.png et icon-512.png dans public/\n');

console.log('Option 2 - Utiliser Inkscape/GIMP:');
console.log('  1. Ouvrir public/icon.svg');
console.log('  2. Export PNG 192x192 → public/icon-192.png');
console.log('  3. Export PNG 512x512 → public/icon-512.png\n');

console.log('Option 3 - Utiliser sharp (npm package):');
console.log('  npm install --save-dev sharp');
console.log('  node scripts/generateIconsSharp.js\n');

console.log('💡 En attendant, je crée des placeholders simples...\n');

// Créer SVG placeholders pour 192 et 512
const sizes = [192, 512];

sizes.forEach(size => {
  const placeholderSVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="grad${size}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#6366f1;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#8b5cf6;stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" fill="#0f172a" rx="${size * 0.15}"/>
  <text x="${size / 2}" y="${size / 2 + 20}"
        font-family="Arial"
        font-size="${size * 0.3}"
        font-weight="bold"
        fill="url(#grad${size})"
        text-anchor="middle">⚡</text>
  <text x="${size / 2}" y="${size * 0.85}"
        font-family="Arial"
        font-size="${size * 0.1}"
        font-weight="bold"
        fill="#ffffff"
        text-anchor="middle">SUPERIA</text>
</svg>
  `.trim();

  const outputPath = path.join(__dirname, `../public/icon-${size}.svg`);
  fs.writeFileSync(outputPath, placeholderSVG);
  console.log(`✅ SVG ${size}x${size} créé:`, outputPath);
});

console.log('\n⚠️ ATTENTION: Les .svg ne sont PAS supportés par tous les navigateurs pour PWA!');
console.log('   Convertir en PNG pour compatibilité maximale.\n');

console.log('🚀 Pour tester PWA maintenant:');
console.log('   1. Renommer icon-192.svg → icon-192.png (temporaire)');
console.log('   2. Renommer icon-512.svg → icon-512.png (temporaire)');
console.log('   3. npm run build && npm run preview');
console.log('   4. Tester sur téléphone via ngrok/localtunnel (HTTPS requis)\n');

console.log('✨ Done! Icons prêts pour PWA (SVG temporaires)');
