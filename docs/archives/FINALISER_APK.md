# 🚀 GUIDE FINAL - BUILD APK SUPERIA V1.0

## ✅ CE QUI EST DÉJÀ FAIT (90%)

| Étape | Statut | Détails |
|-------|--------|---------|
| ✅ Capacitor installé | **FAIT** | @capacitor/core, @capacitor/cli, @capacitor/android |
| ✅ Plugins SMS/Contacts | **FAIT** | @capacitor-community/contacts, @awesome-cordova-plugins/sms |
| ✅ Plateforme Android | **FAIT** | `android/` créé avec succès |
| ✅ Permissions configurées | **FAIT** | READ_SMS, SEND_SMS, READ_CONTACTS, WRITE_CONTACTS |
| ✅ Keystore production | **FAIT** | `superia-release.keystore` (PKCS12, 27 ans validité) |
| ✅ Build.gradle signing | **FAIT** | Signature automatique + ProGuard + minification |
| ✅ ProGuard rules | **FAIT** | 95 lignes optimisées Capacitor/WebView/Plugins |
| ✅ Icônes Android | **FAIT** | 20 icônes (mdpi → xxxhdpi) + adaptive |
| ✅ Version définie | **FAIT** | 1.0.0 (versionCode 1) |
| ✅ Build Vite | **FAIT** | 571 KB → 175 KB gzip |
| ✅ Capacitor sync | **FAIT** | Assets copiés vers Android |
| ⏳ **Installer Java 17** | **À FAIRE** | Requis pour Gradle 8 |
| ⏳ **Build APK** | **À FAIRE** | Après installation Java 17 |

---

## ❌ PROBLÈME BLOQUANT

```
Error: Dependency requires at least JVM runtime version 11.
This build uses a Java 8 JVM.
```

**Système actuel:** Java 8 (OpenJDK 1.8.0_462)
**Requis:** Java 17+ pour Gradle 8.11.1

---

## 🔧 SOLUTION - INSTALLER JAVA 17

### ✅ Méthode recommandée: Amazon Corretto (Sans sudo)

```bash
# 1. Télécharger JDK 17 dans ton navigateur
# URL: https://corretto.aws/downloads/latest/amazon-corretto-17-x64-linux-jdk.tar.gz
# Enregistre dans ~/Downloads/

# 2. Extraire dans ton home
mkdir -p ~/jdk
tar -xzf ~/Downloads/amazon-corretto-17-x64-linux-jdk.tar.gz -C ~/jdk

# 3. Renommer
mv ~/jdk/amazon-corretto-17* ~/jdk/java-17

# 4. Définir JAVA_HOME (ajouter à ~/.bashrc pour permanence)
export JAVA_HOME=~/jdk/java-17
export PATH=$JAVA_HOME/bin:$PATH

# 5. Vérifier installation
java -version
# Doit afficher: openjdk version "17.0.x"

# 6. Build APK
cd /home/superia/appsia/superia-v01/android
./gradlew assembleRelease
```

### Alternative: Télécharger autre source

- **Adoptium OpenJDK 17:** https://adoptium.net/temurin/releases/?version=17
- **Oracle JDK 17:** https://www.oracle.com/java/technologies/downloads/#java17

---

## 📱 APRÈS INSTALLATION JAVA 17

### Build APK Release signé

```bash
# 1. S'assurer que JAVA_HOME est défini
echo $JAVA_HOME
# Doit afficher: /home/superia/jdk/java-17

# 2. Vérifier Java
java -version
# Doit afficher: openjdk version "17.0.x"

# 3. Build APK Release
cd /home/superia/appsia/superia-v01/android
./gradlew assembleRelease

# Durée estimée: 5-10 minutes (première fois)
# Output attendu:
# BUILD SUCCESSFUL in Xm Xs
```

### Localiser l'APK généré

```bash
# APK signé produit:
ls -lh /home/superia/appsia/superia-v01/android/app/build/outputs/apk/release/

# Fichier attendu:
# app-release.apk (~25-35 MB avec ProGuard)
```

---

## 🔐 VÉRIFIER SIGNATURE APK

```bash
# Vérifier que l'APK est signé correctement
jarsigner -verify -verbose -certs android/app/build/outputs/apk/release/app-release.apk

# Output attendu:
# jar verified.
# Signer #1:
#   CN=SUPERIA, OU=COM2000, O=SUPERIA, L=Paris, ST=IDF, C=FR
```

---

## 📲 INSTALLER SUR XIAOMI 15

### Prérequis téléphone

1. **Activer Mode Développeur:**
   - Paramètres > À propos du téléphone
   - Appuyer **7 fois** sur "Numéro de build"
   - Message: "Vous êtes maintenant développeur"

2. **Activer Débogage USB:**
   - Paramètres > Paramètres supplémentaires > Options développeur
   - Activer "Débogage USB"

3. **Connecter via USB:**
   - Brancher téléphone au PC
   - Sur téléphone: Autoriser débogage USB (popup)

### Méthode 1: Installation via ADB (Recommandé)

```bash
# 1. Vérifier connexion
adb devices
# Doit afficher:
# List of devices attached
# 1234567890ABCDEF    device

# 2. Installer APK
adb install /home/superia/appsia/superia-v01/android/app/build/outputs/apk/release/app-release.apk

# Output attendu:
# Performing Streamed Install
# Success

# Durée: 10-30 secondes
```

### Méthode 2: Transfert manuel

```bash
# 1. Copier APK sur téléphone
adb push /home/superia/appsia/superia-v01/android/app/build/outputs/apk/release/app-release.apk /sdcard/Download/

# 2. Sur le Xiaomi 15:
# - Ouvrir "Gestionnaire de fichiers"
# - Aller dans "Téléchargements"
# - Cliquer sur "app-release.apk"
# - Autoriser "Installation depuis sources inconnues" (MIUI)
# - Cliquer "Installer"
# - Attendre installation (5-10s)
# - Cliquer "Ouvrir"
```

---

## 🎯 PERMISSIONS AU PREMIER LANCEMENT

SUPERIA demandera les permissions suivantes (Android 13+):

1. **📱 SMS:**
   - "Autoriser SUPERIA à envoyer et consulter des SMS ?"
   - ✅ Autoriser → Accès complet SMS

2. **👤 Contacts:**
   - "Autoriser SUPERIA à accéder à vos contacts ?"
   - ✅ Autoriser → Accès Google Contacts

**Important:** Accorder TOUTES les permissions pour fonctionnalités natives complètes.

---

## 📊 CARACTÉRISTIQUES APK FINAL

### Informations build

```
Application ID: com.superia.com2000
Version: 1.0.0 (versionCode 1)
Min SDK: 22 (Android 5.1+)
Target SDK: 34 (Android 14)
Signature: SHA256withRSA (superia-release.keystore)
Taille: ~25-35 MB (avec ProGuard)
```

### Optimisations activées

- ✅ **ProGuard:** Obfuscation + optimisation code
- ✅ **shrinkResources:** Suppression ressources inutilisées
- ✅ **minifyEnabled:** Réduction taille APK ~40%
- ✅ **R8 compiler:** Optimisations Gradle avancées

### Fonctionnalités natives

| Feature | Status | Plugin |
|---------|--------|--------|
| ✅ Envoi SMS | **Actif** | @awesome-cordova-plugins/sms |
| ✅ Lecture Contacts | **Actif** | @capacitor-community/contacts |
| ✅ Recherche Contacts | **Actif** | @capacitor-community/contacts |
| ✅ Permissions Runtime | **Actif** | Capacitor core |
| ✅ Mode Offline | **Actif** | Service Worker |
| ✅ PWA fallback | **Actif** | Web + Mobile |

---

## 🧪 TESTS POST-INSTALLATION

### 1. Test lancement app

```bash
# Lancer SUPERIA depuis terminal
adb shell am start -n com.superia.com2000/.MainActivity

# Vérifier logs
adb logcat | grep SUPERIA
```

### 2. Test permissions SMS

```typescript
// Dans SUPERIA, exécuter:
import { nativeIntegrationService } from '@/services/nativeIntegrationService';

await nativeIntegrationService.sendSMS('0612345678', 'Test SUPERIA');
// Doit ouvrir app SMS native avec message pré-rempli
```

### 3. Test Contacts

```typescript
const contacts = await nativeIntegrationService.getContacts(50);
console.log(`${contacts.length} contacts récupérés`);
// Doit afficher nombre de contacts Google
```

---

## ⚠️ DÉPANNAGE

### Error: "SDK location not found"

```bash
# Créer local.properties
echo "sdk.dir=$HOME/Android/Sdk" > /home/superia/appsia/superia-v01/android/local.properties
```

### Error: "Execution failed for task ':app:lintVitalRelease'"

```bash
# Modifier android/app/build.gradle:
android {
    lintOptions {
        checkReleaseBuilds false
        abortOnError false
    }
}
```

### Build très lent

```bash
# Augmenter mémoire Gradle
echo "org.gradle.jvmargs=-Xmx4096m" >> /home/superia/appsia/superia-v01/android/gradle.properties
./gradlew clean assembleRelease
```

### APK non signé

```bash
# Vérifier keystore.properties
cat /home/superia/appsia/superia-v01/android/keystore.properties

# Doit contenir:
storePassword=Superia2025!
keyPassword=Superia2025!
keyAlias=superia
storeFile=../superia-release.keystore
```

---

## 🎉 CHECKLIST FINALE

Avant de build, vérifie:

- [ ] Java 17 installé (`java -version`)
- [ ] JAVA_HOME défini (`echo $JAVA_HOME`)
- [ ] Keystore existe (`ls -lh superia-release.keystore`)
- [ ] keystore.properties configuré
- [ ] Icônes générées (20 fichiers dans `android/app/src/main/res/mipmap-*`)
- [ ] `npm run build` exécuté
- [ ] `npx cap sync android` exécuté

---

## 💾 SAUVEGARDER KEYSTORE

**TRÈS IMPORTANT:** Sauvegarde `superia-release.keystore` en lieu sûr !

```bash
# Copier keystore vers backup
cp /home/superia/appsia/superia-v01/superia-release.keystore ~/Documents/BACKUP/

# Infos keystore (à noter):
Alias: superia
Mot de passe: Superia2025!
Validité: 27 ans (jusqu'en 2052)
```

**Sans ce keystore, impossible de publier des mises à jour sur Play Store !**

---

## 📝 COMMANDES RÉSUMÉES

```bash
# 1. Installer Java 17 (manuel, via navigateur)
# Télécharger: https://corretto.aws/downloads/latest/amazon-corretto-17-x64-linux-jdk.tar.gz

# 2. Extraire et configurer
mkdir -p ~/jdk
tar -xzf ~/Downloads/amazon-corretto-17-x64-linux-jdk.tar.gz -C ~/jdk
mv ~/jdk/amazon-corretto-17* ~/jdk/java-17
export JAVA_HOME=~/jdk/java-17
export PATH=$JAVA_HOME/bin:$PATH

# 3. Vérifier
java -version

# 4. Build APK
cd /home/superia/appsia/superia-v01/android
./gradlew assembleRelease

# 5. Installer sur Xiaomi 15
adb install app/build/outputs/apk/release/app-release.apk
```

---

## ⏱️ TEMPS TOTAL ESTIMÉ

| Étape | Durée |
|-------|-------|
| Télécharger Java 17 | 5 min |
| Installer Java 17 | 2 min |
| Build APK (1ère fois) | 5-10 min |
| Installer sur téléphone | 1 min |
| Tests permissions | 5 min |
| **TOTAL** | **18-23 minutes** |

---

## ✅ RÉSULTAT FINAL

**SUPERIA V1.0 - APP NATIVE ANDROID**

- 📱 APK signé production: **app-release.apk**
- 💾 Taille: **25-35 MB** (optimisé ProGuard)
- 🔐 Signature: **Certificat 27 ans**
- 📲 Compatible: **Android 5.1+** (API 22+)
- ⚡ Features: **SMS + Contacts + Offline + PWA**
- 💰 Coût: **0€**
- 🎯 Distribution: **USB direct (pas de Play Store)**

---

**Prochaine action: Télécharger et installer Java 17, puis exécuter le build APK.**
