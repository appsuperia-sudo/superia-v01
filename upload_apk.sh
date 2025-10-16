#!/bin/bash

APK_PATH="/home/superia/appsia/superia-v01/android/app/build/outputs/apk/debug/app-debug.apk"
APK_NAME="SUPERIA-V1.1-AI-$(date +%Y%m%d).apk"

echo "🚀 UPLOAD APK SUPERIA V1.1"
echo "=========================="
echo ""
echo "📦 Fichier: $APK_PATH"
echo "📏 Taille: $(du -h "$APK_PATH" | cut -f1)"
echo ""

# Copier avec nom explicite
cp "$APK_PATH" "/tmp/$APK_NAME"

echo "📤 Upload en cours..."
echo ""

# Option 1: transfer.sh (gratuit, 14 jours)
echo "🌐 Upload vers transfer.sh..."
TRANSFER_URL=$(curl --upload-file "/tmp/$APK_NAME" "https://transfer.sh/$APK_NAME" 2>/dev/null)

if [ $? -eq 0 ]; then
    echo "✅ Transfer.sh: $TRANSFER_URL"
    echo "   Valide: 14 jours"
    echo ""
fi

# Option 2: 0x0.st (gratuit, 365 jours)
echo "🌐 Upload vers 0x0.st..."
OXOST_URL=$(curl -F "file=@/tmp/$APK_NAME" https://0x0.st 2>/dev/null)

if [ $? -eq 0 ]; then
    echo "✅ 0x0.st: $OXOST_URL"
    echo "   Valide: 365 jours"
    echo ""
fi

# Résumé
echo "=========================="
echo "📲 LIENS DE TÉLÉCHARGEMENT"
echo "=========================="
echo ""
echo "1️⃣  $TRANSFER_URL"
echo "2️⃣  $OXOST_URL"
echo ""
echo "💡 TIP: Copie un lien et ouvre-le sur ton Xiaomi 15"
echo "   Ou scan le QR code avec l'app Google Drive"
echo ""

# Générer QR code si disponible
if command -v qrencode &> /dev/null; then
    echo "📱 QR CODE (Transfer.sh):"
    qrencode -t ANSIUTF8 "$TRANSFER_URL"
    echo ""
fi

# Cleanup
rm "/tmp/$APK_NAME"

echo "✅ Upload terminé!"
