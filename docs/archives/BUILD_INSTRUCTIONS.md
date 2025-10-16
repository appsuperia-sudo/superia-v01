# 🔧 INSTRUCTIONS BUILD APK - JAVA 17 REQUIS

## ❌ PROBLÈME DÉTECTÉ

Le build APK nécessite **Java 17** mais le système utilise actuellement **Java 8**.

```
Error: Dependency requires at least JVM runtime version 11. This build uses a Java 8 JVM.
```

## ✅ SOLUTION - INSTALLER JAVA 17

### Option 1: Télécharger et installer manuellement (Sans sudo)

```bash
# 1. Télécharger JDK 17 (Amazon Corretto - gratuit)
cd /tmp
curl -LO https://corretto.aws/downloads/latest/amazon-corretto-17-x64-linux-jdk.tar.gz

# 2. Extraire dans ton home
mkdir -p ~/jdk
tar -xzf amazon-corretto-17-x64-linux-jdk.tar.gz -C ~/jdk

# 3. Renommer pour simplifier
mv ~/jdk/amazon-corretto-17* ~/jdk/java-17

# 4. Définir JAVA_HOME pour cette session
export JAVA_HOME=~/jdk/java-17
export PATH=$JAVA_HOME/bin:$PATH

# 5. Vérifier
java -version
# Doit afficher: openjdk version "17.0.x"

# 6. Relancer le build
cd /home/superia/appsia/superia-v01/android
./gradlew assembleRelease
```

### Option 2: Installer avec sudo (Plus propre)

```bash
# Si tu as accès sudo:
sudo apt update
sudo apt install -y openjdk-17-jdk

# Sélectionner Java 17 par défaut
sudo update-alternatives --config java
# Choisir l'option avec "java-17"

# Vérifier
java -version

# Build
cd /home/superia/appsia/superia-v01/android
./gradlew assembleRelease
```

## 📱 APRÈS INSTALLATION JAVA 17

### Build APK Release

```bash
cd /home/superia/appsia/superia-v01/android
./gradlew assembleRelease

# APK généré:
# android/app/build/outputs/apk/release/app-release.apk
```

### Vérifier signature

```bash
jarsigner -verify -verbose -certs android/app/build/outputs/apk/release/app-release.apk
```

### Taille APK attendue

- **Sans ProGuard:** ~50-60 MB
- **Avec ProGuard (activé):** ~25-35 MB

## 🔐 KEYSTORE CRÉÉ

```
Fichier: superia-release.keystore
Type: PKCS12
Alias: superia
Mot de passe: Superia2025!
Validité: 10 000 jours (~27 ans)
```

## 📊 CONFIGURATION BUILD

### Version App
- **versionCode:** 1
- **versionName:** 1.0.0
- **applicationId:** com.superia.com2000

### Optimisations activées
- ✅ **minifyEnabled:** true (ProGuard)
- ✅ **shrinkResources:** true (supprime ressources inutilisées)
- ✅ **proguard-android-optimize.txt** (optimisations avancées)

### Icônes générées
- ✅ 20 icônes Android (mipmap-mdpi à xxxhdpi)
- ✅ Adaptive icons (foreground + background)
- ✅ Round icons

## 📲 INSTALLATION SUR XIAOMI 15

### Via ADB (après build)

```bash
# Activer mode développeur + Débogage USB sur le téléphone
# Paramètres > À propos > Appuyer 7x sur "Numéro de build"
# Paramètres > Options développeur > Débogage USB

# Connecter via USB
adb devices

# Installer APK
adb install android/app/build/outputs/apk/release/app-release.apk
```

### Via transfert manuel

```bash
# Copier APK sur téléphone
adb push android/app/build/outputs/apk/release/app-release.apk /sdcard/Download/

# Sur le téléphone:
# Gestionnaire de fichiers > Téléchargements > app-release.apk
# Autoriser installation sources inconnues
# Installer
```

## 🎯 PERMISSIONS RUNTIME

Au premier lancement, SUPERIA demandera:
- 📱 **SEND_SMS** - Envoi SMS clients
- 📱 **READ_SMS** - Lecture historique SMS
- 👤 **READ_CONTACTS** - Accès contacts Google
- 👤 **WRITE_CONTACTS** - Modification contacts

## ⏱️ TEMPS BUILD ESTIMÉ

- **Première fois:** 5-10 minutes (téléchargement dépendances Gradle)
- **Builds suivants:** 1-2 minutes

## 🆘 DÉPANNAGE

### Error: "SDK location not found"

```bash
# Créer local.properties
echo "sdk.dir=/home/superia/Android/Sdk" > android/local.properties
```

### Error: "Execution failed for task ':app:lintVitalRelease'"

```bash
# Désactiver lint temporairement
# Modifier android/app/build.gradle:
lintOptions {
    checkReleaseBuilds false
    abortOnError false
}
```

### Build très lent

```bash
# Augmenter mémoire Gradle
echo "org.gradle.jvmargs=-Xmx4096m" >> android/gradle.properties
```

## 📝 COMMANDES UTILES

```bash
# Build debug (plus rapide, non signé)
./gradlew assembleDebug

# Clean + rebuild
./gradlew clean assembleRelease

# Lister toutes les tâches Gradle
./gradlew tasks

# Build avec logs détaillés
./gradlew assembleRelease --info

# Analyser taille APK
./gradlew assembleRelease --scan
```

## ✅ CHECKLIST AVANT BUILD

- [ ] Java 17 installé (`java -version`)
- [ ] JAVA_HOME défini (`echo $JAVA_HOME`)
- [ ] Keystore créé (`ls -lh superia-release.keystore`)
- [ ] keystore.properties configuré
- [ ] npm run build exécuté
- [ ] npx cap sync android exécuté
- [ ] Icônes générées (20 fichiers dans android/app/src/main/res/mipmap-*)

---

**Une fois Java 17 installé, relance:**

```bash
cd /home/superia/appsia/superia-v01/android
./gradlew assembleRelease
```
