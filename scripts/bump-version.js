#!/usr/bin/env node
/**
 * Script d'incrémentation automatique de version SUPERIA
 * Incrémente le patch (1.1.0 -> 1.1.1 -> 1.1.2)
 * Met à jour:
 * - package.json
 * - capacitor.config.ts (versionCode Android)
 * - Layout.tsx (affichage UI)
 * - MobileNavDrawer.tsx (affichage UI)
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// Couleurs console
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  blue: '\x1b[34m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

// 1. Lire version actuelle depuis package.json
const packageJsonPath = path.join(rootDir, 'package.json');
const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
const currentVersion = packageJson.version;

// 2. Incrémenter le patch (1.1.0 -> 1.1.1)
const versionParts = currentVersion.split('.');
const major = parseInt(versionParts[0]);
const minor = parseInt(versionParts[1]);
const patch = parseInt(versionParts[2]);
const newPatch = patch + 1;
const newVersion = `${major}.${minor}.${newPatch}`;

log(`\n🔄 Incrémentation de version SUPERIA`, 'blue');
log(`   Ancienne: ${currentVersion}`, 'yellow');
log(`   Nouvelle: ${newVersion}`, 'green');

// 3. Mettre à jour package.json
packageJson.version = newVersion;
fs.writeFileSync(packageJsonPath, JSON.stringify(packageJson, null, 2) + '\n');
log(`✅ package.json mis à jour`, 'green');

// 4. Mettre à jour capacitor.config.ts (versionCode Android)
const capacitorConfigPath = path.join(rootDir, 'capacitor.config.ts');
let capacitorConfig = fs.readFileSync(capacitorConfigPath, 'utf8');

// Incrémenter versionCode pour Android (nécessaire pour update APK)
const versionCodeMatch = capacitorConfig.match(/versionCode:\s*(\d+)/);
if (versionCodeMatch) {
  const currentVersionCode = parseInt(versionCodeMatch[1]);
  const newVersionCode = currentVersionCode + 1;
  capacitorConfig = capacitorConfig.replace(
    /versionCode:\s*\d+/,
    `versionCode: ${newVersionCode}`
  );
  log(`✅ capacitor.config.ts versionCode: ${currentVersionCode} -> ${newVersionCode}`, 'green');
}

// Mettre à jour version string
capacitorConfig = capacitorConfig.replace(
  /version:\s*['"][\d.]+['"]/,
  `version: '${newVersion}'`
);

fs.writeFileSync(capacitorConfigPath, capacitorConfig);
log(`✅ capacitor.config.ts version mis à jour`, 'green');

// 5. Mettre à jour Layout.tsx
const layoutPath = path.join(rootDir, 'src', 'components', 'Layout.tsx');
let layoutContent = fs.readFileSync(layoutPath, 'utf8');
layoutContent = layoutContent.replace(
  /SUPERIA V[\d.]+/g,
  `SUPERIA V${newVersion}`
);
fs.writeFileSync(layoutPath, layoutContent);
log(`✅ Layout.tsx mis à jour`, 'green');

// 6. Mettre à jour MobileNavDrawer.tsx
const mobileNavPath = path.join(rootDir, 'src', 'components', 'MobileNavDrawer.tsx');
let mobileNavContent = fs.readFileSync(mobileNavPath, 'utf8');
mobileNavContent = mobileNavContent.replace(
  /SUPERIA V[\d.]+/g,
  `SUPERIA V${newVersion}`
);
fs.writeFileSync(mobileNavPath, mobileNavContent);
log(`✅ MobileNavDrawer.tsx mis à jour`, 'green');

log(`\n🎉 Version incrémentée avec succès: ${newVersion}\n`, 'green');
