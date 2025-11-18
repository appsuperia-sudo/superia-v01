#!/bin/bash
# Script d'installation APK Superia sur Mi 15
# V1.1.48 - Bug Fix Build

echo "📱 Installation SUPERIA V1.1.48 sur Mi 15"
echo "=========================================="

# Vérifier connexion ADB
echo ""
echo "🔍 Vérification connexion Mi 15..."
export ANDROID_HOME=/home/superia/Android/Sdk
export PATH=$PATH:$ANDROID_HOME/platform-tools

DEVICE=$(adb devices | grep "9438c942" | awk '{print $1}')

if [ -z "$DEVICE" ]; then
    echo "❌ Mi 15 non connecté (9438c942)"
    echo "📌 Connecte le téléphone et réessaye"
    exit 1
fi

echo "✅ Mi 15 détecté: $DEVICE"

# Chemin APK
APK_PATH="/home/superia/appsia/superia-v01/android/app/build/outputs/apk/debug/app-debug.apk"

# Vérifier APK existe
if [ ! -f "$APK_PATH" ]; then
    echo "❌ APK non trouvé: $APK_PATH"
    echo "📌 Lance 'npm run build:apk' d'abord"
    exit 1
fi

echo "✅ APK trouvé: $(du -h "$APK_PATH" | awk '{print $1}')"

# Installer APK
echo ""
echo "📦 Installation APK sur Mi 15..."
adb install -r "$APK_PATH"

INSTALL_STATUS=$?

if [ $INSTALL_STATUS -eq 0 ]; then
    echo ""
    echo "✅ Installation réussie!"
    echo ""
    echo "📊 Vérification installation..."
    adb shell pm list packages | grep com.superia

    echo ""
    echo "🚀 Lancement app..."
    adb shell am start -n com.superia.com2000/.MainActivity

    echo ""
    echo "✅ SUPERIA V1.1.48 installé et lancé sur Mi 15"
    echo ""
    echo "📝 Prochaines étapes:"
    echo "   1. Vérifie l'app se lance sans crash"
    echo "   2. Teste navigation Dashboard"
    echo "   3. Teste feature OCR (scan pièce)"

else
    echo ""
    echo "❌ Erreur installation (code: $INSTALL_STATUS)"
    echo "📌 Vérifications:"
    echo "   - Mi 15 connecté en mode USB debug"
    echo "   - Autorisation installation apps tierces"
    echo "   - Espace disponible sur téléphone"
    exit 1
fi
