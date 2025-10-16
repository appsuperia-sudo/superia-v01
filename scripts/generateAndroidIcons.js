/**
 * 🎨 GÉNÉRATEUR D'ICÔNES ANDROID - SUPERIA V1.0
 *
 * Génère toutes les icônes Android requises depuis le SVG source
 * - Mipmap: hdpi, mdpi, xhdpi, xxhdpi, xxxhdpi
 * - Adaptive icon: foreground + background
 * - Format PNG optimisé
 */

import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ===========================
// CONFIGURATION
// ===========================

const ANDROID_ICONS_CONFIG = {
  // Standard launcher icons
  mipmap: {
    'mipmap-mdpi': { size: 48, folder: 'mipmap-mdpi' },
    'mipmap-hdpi': { size: 72, folder: 'mipmap-hdpi' },
    'mipmap-xhdpi': { size: 96, folder: 'mipmap-xhdpi' },
    'mipmap-xxhdpi': { size: 144, folder: 'mipmap-xxhdpi' },
    'mipmap-xxxhdpi': { size: 192, folder: 'mipmap-xxxhdpi' }
  },

  // Adaptive icons (Android 8.0+)
  adaptive: {
    'mipmap-mdpi': { size: 108, folder: 'mipmap-mdpi' },
    'mipmap-hdpi': { size: 162, folder: 'mipmap-hdpi' },
    'mipmap-xhdpi': { size: 216, folder: 'mipmap-xhdpi' },
    'mipmap-xxhdpi': { size: 324, folder: 'mipmap-xxhdpi' },
    'mipmap-xxxhdpi': { size: 432, folder: 'mipmap-xxxhdpi' }
  }
};

const COLORS = {
  primary: '#8b5cf6',      // Violet SUPERIA
  secondary: '#10b981',    // Vert COM2000
  background: '#0f172a',   // Bleu foncé
  accent: '#f59e0b'        // Orange éclair
};

// ===========================
// SVG TEMPLATES
// ===========================

const generateIconSVG = (size) => `
<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:${COLORS.primary};stop-opacity:1" />
      <stop offset="100%" style="stop-color:${COLORS.secondary};stop-opacity:1" />
    </linearGradient>
    <filter id="glow">
      <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
      <feMerge>
        <feMergeNode in="coloredBlur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>

  <!-- Background circle avec gradient -->
  <circle cx="${size/2}" cy="${size/2}" r="${size/2.2}" fill="url(#grad1)"/>

  <!-- Lightning bolt (éclair) -->
  <g transform="translate(${size/2}, ${size/2})" filter="url(#glow)">
    <path
      d="M 0,-${size/4} L -${size/8},0 L ${size/12},0 L 0,${size/4} L ${size/8},0 L -${size/12},0 Z"
      fill="${COLORS.accent}"
      stroke="white"
      stroke-width="${size/80}"
    />
  </g>

  <!-- Letter S stylisée -->
  <text
    x="${size/2}"
    y="${size/1.5}"
    font-family="Arial, sans-serif"
    font-size="${size/3}"
    font-weight="bold"
    fill="white"
    text-anchor="middle"
  >S</text>
</svg>
`.trim();

const generateAdaptiveForegroundSVG = (size) => `
<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <filter id="glow">
      <feGaussianBlur stdDeviation="4" result="coloredBlur"/>
      <feMerge>
        <feMergeNode in="coloredBlur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>

  <!-- Lightning bolt (éclair) centré -->
  <g transform="translate(${size/2}, ${size/2})" filter="url(#glow)">
    <path
      d="M 0,-${size/5} L -${size/10},0 L ${size/15},0 L 0,${size/5} L ${size/10},0 L -${size/15},0 Z"
      fill="${COLORS.accent}"
      stroke="white"
      stroke-width="${size/60}"
    />
  </g>

  <!-- Letter S stylisée -->
  <text
    x="${size/2}"
    y="${size/1.4}"
    font-family="Arial, sans-serif"
    font-size="${size/2.5}"
    font-weight="bold"
    fill="white"
    text-anchor="middle"
  >S</text>
</svg>
`.trim();

const generateAdaptiveBackgroundSVG = (size) => `
<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:${COLORS.primary};stop-opacity:1" />
      <stop offset="100%" style="stop-color:${COLORS.secondary};stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" fill="url(#grad)"/>
</svg>
`.trim();

// ===========================
// FONCTIONS UTILITAIRES
// ===========================

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`📁 Créé: ${dir}`);
  }
}

async function generatePNGFromSVG(svgContent, outputPath, size) {
  const buffer = Buffer.from(svgContent);

  await sharp(buffer)
    .resize(size, size)
    .png({ quality: 100, compressionLevel: 9 })
    .toFile(outputPath);

  const stats = fs.statSync(outputPath);
  const sizeKB = (stats.size / 1024).toFixed(2);
  console.log(`✅ ${path.basename(outputPath)} (${size}x${size}) - ${sizeKB} KB`);
}

// ===========================
// GÉNÉRATION ICÔNES
// ===========================

async function generateAllIcons() {
  console.log('🎨 GÉNÉRATION ICÔNES ANDROID - SUPERIA V1.0\n');

  const resDir = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'res');

  // 1. Générer icônes standard (ic_launcher.png)
  console.log('📱 1. Icônes launcher standard...');
  for (const [name, config] of Object.entries(ANDROID_ICONS_CONFIG.mipmap)) {
    const folder = path.join(resDir, config.folder);
    ensureDir(folder);

    const iconSVG = generateIconSVG(config.size);
    const iconPath = path.join(folder, 'ic_launcher.png');

    await generatePNGFromSVG(iconSVG, iconPath, config.size);
  }

  // 2. Générer icônes round (ic_launcher_round.png)
  console.log('\n🔵 2. Icônes launcher round...');
  for (const [name, config] of Object.entries(ANDROID_ICONS_CONFIG.mipmap)) {
    const folder = path.join(resDir, config.folder);
    const iconSVG = generateIconSVG(config.size);
    const iconPath = path.join(folder, 'ic_launcher_round.png');

    await generatePNGFromSVG(iconSVG, iconPath, config.size);
  }

  // 3. Générer foreground adaptive icons
  console.log('\n🎯 3. Icônes adaptive foreground...');
  for (const [name, config] of Object.entries(ANDROID_ICONS_CONFIG.adaptive)) {
    const folder = path.join(resDir, config.folder);
    const foregroundSVG = generateAdaptiveForegroundSVG(config.size);
    const foregroundPath = path.join(folder, 'ic_launcher_foreground.png');

    await generatePNGFromSVG(foregroundSVG, foregroundPath, config.size);
  }

  // 4. Générer background adaptive icons
  console.log('\n🌈 4. Icônes adaptive background...');
  for (const [name, config] of Object.entries(ANDROID_ICONS_CONFIG.adaptive)) {
    const folder = path.join(resDir, config.folder);
    const backgroundSVG = generateAdaptiveBackgroundSVG(config.size);
    const backgroundPath = path.join(folder, 'ic_launcher_background.png');

    await generatePNGFromSVG(backgroundSVG, backgroundPath, config.size);
  }

  console.log('\n✨ ICÔNES ANDROID GÉNÉRÉES AVEC SUCCÈS !');
  console.log(`📂 Emplacement: ${resDir}`);
  console.log(`📊 Total: ${Object.keys(ANDROID_ICONS_CONFIG.mipmap).length * 4} icônes`);
}

// ===========================
// EXÉCUTION
// ===========================

generateAllIcons().catch(error => {
  console.error('❌ Erreur génération icônes:', error);
  process.exit(1);
});
