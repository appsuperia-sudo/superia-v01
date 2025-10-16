# 🎨 RESSOURCES LOGO SUPERIA

Ce dossier contient les assets sources pour générer automatiquement toutes les icônes et splash screens.

## 📁 Structure

- `icon.png` → Source 1024x1024px pour icônes app
- `splash.png` → Source 2732x2732px pour splash screen
- `icon-foreground.png` → Foreground adaptive icon Android
- `icon-background.png` → Background adaptive icon Android

## 🚀 Génération automatique

```bash
# Générer toutes les icônes pour iOS et Android
npx capacitor-assets generate --iconBackgroundColor '#8b5cf6'
```

Cela génère automatiquement :
- **Android** : mipmap-{m,h,xh,xxh,xxxh}dpi/ic_launcher*
- **iOS** : Assets.xcassets/AppIcon.appiconset/*
- **PWA** : icons web dans public/

## 🎨 Design actuel

**Logo SUPERIA** :
- Gradient violet → rose → orange
- Éclair central (puissance + rapidité)
- Engrenages subtils (tech automobile COM2000)
- Points lumineux animés (IA)
- Typographie bold "SUPERIA"

**Couleurs** :
- Primary: #8b5cf6 (violet)
- Secondary: #ec4899 (rose)
- Accent: #fbbf24 (or)
