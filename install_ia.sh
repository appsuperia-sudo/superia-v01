#!/bin/bash

# SCRIPT INSTALLATION AUTOMATIQUE SYSTÈME IA
# ===========================================
# Exécute les 3 étapes: Migration DB + Build Android + Install Xiaomi 15
# Durée estimée: 10 minutes

set -e  # Arrêter si erreur

echo "🚀 INSTALLATION SYSTÈME IA SUPERIA V1.1"
echo "========================================"
echo ""

# Couleurs
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Vérifier SUPABASE_DB_URL
if [ -z "$SUPABASE_DB_URL" ]; then
    echo -e "${RED}❌ ERREUR: Variable SUPABASE_DB_URL non définie${NC}"
    echo ""
    echo "Exécutez d'abord:"
    echo "export SUPABASE_DB_URL='votre_url_supabase'"
    exit 1
fi

# ===================================
# ÉTAPE 1: MIGRATION BASE DE DONNÉES
# ===================================
echo -e "${BLUE}📊 ÉTAPE 1/3: Migration Base de Données${NC}"
echo "─────────────────────────────────────────"
echo ""

echo "Exécution migration SQL..."
psql "$SUPABASE_DB_URL" -f supabase/migrations/ai_tables.sql

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Migration réussie !${NC}"
else
    echo -e "${RED}❌ Erreur migration${NC}"
    exit 1
fi

echo ""
echo -e "${GREEN}Tables créées:${NC}"
psql "$SUPABASE_DB_URL" -c "\dt" | grep -E "(voice_notes|sms_analysis|vision_scans|predictive_analysis|ai_prompts_cache)" || true

echo ""
read -p "Appuyez sur Entrée pour continuer vers l'étape 2..."

# ===================================
# ÉTAPE 2: BUILD ANDROID
# ===================================
echo ""
echo -e "${BLUE}🔨 ÉTAPE 2/3: Build Android${NC}"
echo "─────────────────────────────────────"
echo ""

echo "Build frontend TypeScript..."
npm run build

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Build frontend réussi !${NC}"
else
    echo -e "${RED}❌ Erreur build frontend${NC}"
    exit 1
fi

echo ""
echo "Synchronisation Capacitor..."
npx cap sync android

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Sync Capacitor réussi !${NC}"
else
    echo -e "${RED}❌ Erreur sync Capacitor${NC}"
    exit 1
fi

echo ""
echo "Build APK Android (peut prendre 2-3 minutes)..."
cd android
./gradlew assembleDebug

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Build APK réussi !${NC}"
    APK_PATH="app/build/outputs/apk/debug/app-debug.apk"
    APK_SIZE=$(du -h "$APK_PATH" | cut -f1)
    echo -e "${GREEN}📦 APK généré: $APK_PATH ($APK_SIZE)${NC}"
else
    echo -e "${RED}❌ Erreur build APK${NC}"
    exit 1
fi

cd ..
echo ""
read -p "Appuyez sur Entrée pour continuer vers l'étape 3..."

# ===================================
# ÉTAPE 3: INSTALLATION XIAOMI 15
# ===================================
echo ""
echo -e "${BLUE}📱 ÉTAPE 3/3: Installation Xiaomi 15${NC}"
echo "──────────────────────────────────────"
echo ""

# Vérifier ADB
if ! command -v adb &> /dev/null; then
    echo -e "${RED}❌ ADB non installé${NC}"
    echo ""
    echo "Installez ADB avec:"
    echo "sudo apt install adb"
    exit 1
fi

# Vérifier device connecté
echo "Vérification device connecté..."
ADB_DEVICES=$(adb devices | grep -w "device" | wc -l)

if [ "$ADB_DEVICES" -eq 0 ]; then
    echo -e "${YELLOW}⚠️  Aucun device Android connecté${NC}"
    echo ""
    echo "Connectez votre Xiaomi 15 en USB avec:"
    echo "1. Activez 'Options développeur'"
    echo "2. Activez 'Débogage USB'"
    echo "3. Autorisez la connexion sur le téléphone"
    echo ""
    read -p "Appuyez sur Entrée quand le téléphone est connecté..."

    # Re-vérifier
    ADB_DEVICES=$(adb devices | grep -w "device" | wc -l)
    if [ "$ADB_DEVICES" -eq 0 ]; then
        echo -e "${RED}❌ Toujours aucun device détecté${NC}"
        exit 1
    fi
fi

echo -e "${GREEN}✅ Device détecté !${NC}"
echo ""

# Installation APK
echo "Installation APK..."
adb install -r android/app/build/outputs/apk/debug/app-debug.apk

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Installation réussie !${NC}"
else
    echo -e "${RED}❌ Erreur installation${NC}"
    exit 1
fi

# ===================================
# SUCCÈS
# ===================================
echo ""
echo -e "${GREEN}╔══════════════════════════════════════╗${NC}"
echo -e "${GREEN}║  🎉 INSTALLATION TERMINÉE ! 🎉      ║${NC}"
echo -e "${GREEN}╚══════════════════════════════════════╝${NC}"
echo ""

echo -e "${GREEN}✅ Base de données migrée${NC}"
echo -e "${GREEN}✅ APK compilé${NC}"
echo -e "${GREEN}✅ App installée sur Xiaomi 15${NC}"
echo ""

echo -e "${YELLOW}⚠️  IMPORTANT: Au premier lancement, acceptez TOUTES les permissions !${NC}"
echo ""

echo "Permissions requises:"
echo "  • RECORD_AUDIO (VoiceRecorder)"
echo "  • CAMERA (Scan pièces)"
echo "  • READ_CONTACTS (Identification)"
echo "  • READ_SMS, RECEIVE_SMS (SMS Intelligence)"
echo "  • READ_PHONE_STATE, READ_CALL_LOG (Appels)"
echo ""

echo -e "${BLUE}📖 Prochaines étapes:${NC}"
echo ""
echo "1. Lancer SUPERIA sur le Xiaomi 15"
echo "2. Accepter toutes les permissions"
echo "3. Tester workflow appel (appeler l'app)"
echo "4. Tester SMS Intelligence (page SMS)"
echo "5. Tester Scan Pièce (page /scan-piece)"
echo "6. Tester Analyse Prédictive (fiche client)"
echo ""

echo -e "${BLUE}📚 Documentation:${NC}"
echo "  • DEMARRAGE_RAPIDE.md         (Quick start 10 min)"
echo "  • QUICK_START_IA.md           (Guide détaillé)"
echo "  • RAPPORT_FINAL_IA_INTEGRATION.md  (Intégrations UI)"
echo "  • AI_SYSTEM_COMPLETE.md       (Doc technique)"
echo ""

echo -e "${GREEN}🚀 Système IA Android 15 pour SUPERIA - PRÊT ! 🚀${NC}"
echo ""
