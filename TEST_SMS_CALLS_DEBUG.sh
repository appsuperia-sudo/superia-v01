#!/bin/bash

# 🔥 SCRIPT DE TEST - SMS & APPELS SUPERIA 🔥
# Ultra debugging avec logs en temps réel

echo "=========================================="
echo "🔥 TEST SMS/APPELS - MODE DEBUG ULTRA 🔥"
echo "=========================================="
echo ""

# Vérifier adb
if ! command -v adb &> /dev/null; then
    echo "❌ ADB non trouvé. Install: sudo apt install adb"
    exit 1
fi

# Vérifier device
if ! adb devices | grep -q "device$"; then
    echo "❌ Aucun appareil Android connecté"
    echo "Connecte ton téléphone en USB et active le débogage USB"
    exit 1
fi

echo "✅ Appareil Android détecté"
echo ""

# Fonction affichage logs
show_logs() {
    echo "=========================================="
    echo "📱 LOGS EN TEMPS RÉEL"
    echo "=========================================="
    echo ""
    echo "🔴 ATTENTE SMS/APPELS..."
    echo "👉 Envoie un SMS ou appelle le téléphone"
    echo "👉 Les logs s'afficheront ici en direct"
    echo ""
    echo "Appuie CTRL+C pour arrêter"
    echo ""

    adb logcat -c  # Clear logs

    # Filtrer uniquement nos tags
    adb logcat -v time \
        SMSStaticReceiver:D \
        PhoneStaticReceiver:D \
        SMSReceiverPlugin:D \
        CallManagerPlugin:D \
        chromium:I \
        *:S
}

# Menu
echo "CHOISIR L'ACTION :"
echo "1. Vérifier si l'app est installée"
echo "2. Afficher logs en temps réel"
echo "3. Tester permissions"
echo "4. Rebuild + Installer + Logs"
echo ""
read -p "Choix (1-4): " choice

case $choice in
    1)
        echo ""
        echo "📱 Vérification installation..."
        if adb shell pm list packages | grep -q "com.superia.com2000"; then
            echo "✅ SUPERIA installé"
            adb shell dumpsys package com.superia.com2000 | grep "versionName"
        else
            echo "❌ SUPERIA non installé"
            echo "Lance: adb install android/app/build/outputs/apk/debug/app-debug.apk"
        fi
        ;;

    2)
        show_logs
        ;;

    3)
        echo ""
        echo "🔐 Vérification permissions..."
        adb shell dumpsys package com.superia.com2000 | grep "permission" | grep -E "(SMS|PHONE|CALL)"
        ;;

    4)
        echo ""
        echo "🏗️ BUILD COMPLET EN COURS..."
        echo ""

        # Build
        npm run build || { echo "❌ Build failed"; exit 1; }

        # Sync Capacitor
        npx cap sync android || { echo "❌ Sync failed"; exit 1; }

        # Compile APK
        cd android && ./gradlew assembleDebug || { echo "❌ Gradle failed"; exit 1; }
        cd ..

        echo ""
        echo "✅ Build terminé !"
        echo ""

        # Désinstaller ancienne version
        echo "🗑️ Désinstallation ancienne version..."
        adb uninstall com.superia.com2000 2>/dev/null

        # Installer nouvelle
        echo "📲 Installation nouvelle version..."
        adb install android/app/build/outputs/apk/debug/app-debug.apk

        echo ""
        echo "✅ Installation terminée !"
        echo ""

        # Lancer app
        echo "🚀 Lancement SUPERIA..."
        adb shell am start -n com.superia.com2000/.MainActivity

        sleep 2

        # Afficher logs
        show_logs
        ;;

    *)
        echo "❌ Choix invalide"
        exit 1
        ;;
esac
