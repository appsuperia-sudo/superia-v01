# ⚠️ JAVA 21 REQUIS POUR CAPACITOR 6

## 🔴 PROBLÈME

Capacitor 6 nécessite **Java 21** pour compiler, mais nous avons installé Java 17.

**Erreur Gradle:**
```
Execution failed for task ':capacitor-android:compileReleaseJavaWithJavac'.
> error: invalid source release: 21
```

## ✅ SOLUTION - TÉLÉCHARGER JAVA 21

### Téléchargement Manuel (5 minutes)

1. **Ouvre un navigateur web**

2. **Télécharge Microsoft OpenJDK 21:**
   ```
   https://aka.ms/download-jdk/microsoft-jdk-21.0.5-linux-x64.tar.gz
   ```

   **Alternative - Adoptium Temurin 21:**
   ```
   https://github.com/adoptium/temurin21-binaries/releases/download/jdk-21.0.5%2B11/OpenJDK21U-jdk_x64_linux_hotspot_21.0.5_11.tar.gz
   ```

3. **Enregistrer dans:**
   ```
   ~/Téléchargements/
   ```

4. **Extraire et configurer:**
   ```bash
   # Nettoyer Java 17
   rm -rf ~/jdk/java-17

   # Extraire Java 21
   tar -xzf ~/Téléchargements/*jdk*21*.tar.gz -C ~/jdk/

   # Renommer
   mv ~/jdk/jdk-21* ~/jdk/java-21

   # Configurer .bashrc
   sed -i 's|java-17|java-21|g' ~/.bashrc

   # Configurer session courante
   export JAVA_HOME=/home/superia/jdk/java-21
   export PATH=$JAVA_HOME/bin:$PATH

   # Vérifier
   java -version
   # Doit afficher: openjdk version "21.0.x"

   javac -version
   # Doit afficher: javac 21.0.x
   ```

5. **Build APK:**
   ```bash
   cd /home/superia/appsia/superia-v01/android
   ./gradlew clean
   ./gradlew assembleRelease
   ```

---

## 🚀 COMMANDES COMPLÈTES (Copier-Coller)

**Après avoir téléchargé le fichier JDK 21:**

```bash
# 1. Extraire Java 21
rm -rf ~/jdk/java-17
tar -xzf ~/Téléchargements/*jdk*21*.tar.gz -C ~/jdk/
mv ~/jdk/jdk-21* ~/jdk/java-21

# 2. Mettre à jour .bashrc
sed -i 's|/home/superia/jdk/java-17|/home/superia/jdk/java-21|g' ~/.bashrc

# 3. Configurer session
export JAVA_HOME=/home/superia/jdk/java-21
export PATH=$JAVA_HOME/bin:$PATH

# 4. Vérifier
java -version
javac -version

# 5. Build APK
cd /home/superia/appsia/superia-v01/android
./gradlew clean assembleRelease
```

---

## 📦 RÉSULTAT ATTENDU

```
BUILD SUCCESSFUL in Xm Xs
45 actionable tasks: 45 executed

APK généré:
/home/superia/appsia/superia-v01/android/app/build/outputs/apk/release/app-release.apk
Taille: ~25-35 MB (optimisé ProGuard)
```

---

## 💡 POURQUOI JAVA 21 ?

| Package | Version | Java Requis |
|---------|---------|-------------|
| Capacitor Core | 6.x | **Java 21** |
| Android Gradle Plugin | 8.7.2 | Java 21 |
| Gradle | 8.11.1 | Java 17+ |

Capacitor 6 utilise des features Java 21 dans son code source Android natif.

---

## ⏱️ TEMPS TOTAL

| Étape | Durée |
|-------|-------|
| Télécharger JDK 21 | 3-5 min |
| Extraire + Configurer | 2 min |
| Build APK | 5-10 min |
| **TOTAL** | **10-17 min** |

---

## ✅ APRÈS LE BUILD

### Localiser APK

```bash
ls -lh ~/appsia/superia-v01/android/app/build/outputs/apk/release/app-release.apk
```

### Vérifier signature

```bash
cd ~/appsia/superia-v01/android
jarsigner -verify -verbose -certs app/build/outputs/apk/release/app-release.apk
```

### Installer sur Xiaomi 15

```bash
adb install app/build/outputs/apk/release/app-release.apk
```

---

## 📝 STATUT ACTUEL

- ✅ Java 17 installé et fonctionnel
- ✅ SDK Android installé (Platform 35, Build-Tools 34)
- ✅ Licences SDK acceptées
- ✅ Keystore production créé et configuré
- ✅ ProGuard rules optimisés
- ✅ Icônes Android générées (20 fichiers)
- ✅ Permissions SMS + Contacts configurées
- ✅ Service nativeIntegrationService créé
- ⚠️ **BLOQUÉ:** Nécessite Java 21 pour Capacitor 6

**Action requise:** Télécharger et installer Java 21, puis relancer build.

---

## 🔗 LIENS TÉLÉCHARGEMENT

**Microsoft OpenJDK 21 (Recommandé):**
https://aka.ms/download-jdk/microsoft-jdk-21.0.5-linux-x64.tar.gz

**Adoptium Temurin 21:**
https://github.com/adoptium/temurin21-binaries/releases/download/jdk-21.0.5%2B11/OpenJDK21U-jdk_x64_linux_hotspot_21.0.5_11.tar.gz

**Amazon Corretto 21:**
https://corretto.aws/downloads/latest/amazon-corretto-21-x64-linux-jdk.tar.gz

---

**Choisis un lien, télécharge, puis exécute les commandes ci-dessus pour finaliser l'APK !**
