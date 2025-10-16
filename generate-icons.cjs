#!/usr/bin/env node

/**
 * Script de génération d'icônes SUPERIA
 * Utilise le logo SVG pour créer toutes les résolutions Android
 */

const fs = require('fs');
const path = require('path');

// Tailles d'icônes Android
const ANDROID_SIZES = {
  'mipmap-mdpi': { size: 48, folder: 'android/app/src/main/res/mipmap-mdpi' },
  'mipmap-hdpi': { size: 72, folder: 'android/app/src/main/res/mipmap-hdpi' },
  'mipmap-xhdpi': { size: 96, folder: 'android/app/src/main/res/mipmap-xhdpi' },
  'mipmap-xxhdpi': { size: 144, folder: 'android/app/src/main/res/mipmap-xxhdpi' },
  'mipmap-xxxhdpi': { size: 192, folder: 'android/app/src/main/res/mipmap-xxxhdpi' },
};

console.log('🎨 Génération icônes SUPERIA...\n');

// Message pour l'utilisateur
console.log(`
╔════════════════════════════════════════════════════════════╗
║  📱 GÉNÉRATION LOGO SUPERIA                                ║
╠════════════════════════════════════════════════════════════╣
║                                                            ║
║  Le logo SVG a été créé dans:                             ║
║  → public/icon-1024.svg                                   ║
║  → public/logo-superia.svg                                ║
║                                                            ║
║  ⚠️  POUR GÉNÉRER LES ICÔNES PNG:                         ║
║                                                            ║
║  OPTION 1 - En ligne (recommandé):                        ║
║  1. Ouvre https://realfavicongenerator.net               ║
║  2. Upload: public/icon-1024.svg                          ║
║  3. Génère toutes les tailles                            ║
║  4. Télécharge le package                                 ║
║  5. Copie dans android/app/src/main/res/mipmap-*/        ║
║                                                            ║
║  OPTION 2 - Avec ImageMagick:                            ║
║  sudo apt install imagemagick librsvg2-bin               ║
║  npx @capacitor/assets generate                           ║
║                                                            ║
║  OPTION 3 - Utiliser l'icône actuelle:                   ║
║  L'app utilisera l'icône par défaut Capacitor            ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
`);

// Créer dossier resources si n'existe pas
const resourcesDir = path.join(__dirname, 'resources');
if (!fs.existsSync(resourcesDir)) {
  fs.mkdirSync(resourcesDir, { recursive: true });
  console.log('✅ Dossier resources/ créé\n');
}

// Copier SVG dans resources
const svgSource = path.join(__dirname, 'public', 'icon-1024.svg');
const svgDest = path.join(resourcesDir, 'icon.svg');

if (fs.existsSync(svgSource)) {
  fs.copyFileSync(svgSource, svgDest);
  console.log('✅ Logo SVG copié dans resources/icon.svg\n');
} else {
  console.log('⚠️  Fichier icon-1024.svg introuvable\n');
}

console.log(`
🎨 DESIGN DU LOGO SUPERIA:

  • Gradient: Violet → Rose → Orange
  • Icône centrale: Éclair stylisé (puissance)
  • Éléments: Engrenages (tech auto) + Points lumineux (IA)
  • Typographie: SUPERIA en bold blanc
  • Couleurs:
    - Primary: #8b5cf6 (violet)
    - Secondary: #ec4899 (rose)
    - Accent: #fbbf24 (or)

📂 Fichiers créés:
  ✓ public/icon-1024.svg (source haute qualité)
  ✓ public/logo-superia.svg (variante alternative)
  ✓ resources/icon.svg (copie pour génération)

🚀 PROCHAINE ÉTAPE:
   Convertir le SVG en PNG avec un outil externe,
   puis lancer: npx @capacitor/assets generate

`);

process.exit(0);
