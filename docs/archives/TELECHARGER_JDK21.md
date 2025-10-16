# 🔴 TÉLÉCHARGER JDK 21 (PAS 17)

## ⚠️ ATTENTION

Tu as téléchargé **JDK 17**, mais Capacitor 6 nécessite **JDK 21** !

**Fichier actuel:** `microsoft-jdk-17.0.9-linux-x64.tar.gz` ❌
**Fichier requis:** `microsoft-jdk-21.0.x-linux-x64.tar.gz` ✅

---

## 📥 TÉLÉCHARGER LE BON FICHIER

### Ouvre ton navigateur et télécharge UN de ces liens:

**1. Microsoft OpenJDK 21 (Recommandé):**
```
https://aka.ms/download-jdk/microsoft-jdk-21.0.5-linux-x64.tar.gz
```

**2. Adoptium Temurin 21:**
```
https://github.com/adoptium/temurin21-binaries/releases/download/jdk-21.0.5%2B11/OpenJDK21U-jdk_x64_linux_hotspot_21.0.5_11.tar.gz
```

**3. Amazon Corretto 21:**
```
https://corretto.aws/downloads/latest/amazon-corretto-21-x64-linux-jdk.tar.gz
```

---

## 💾 OÙ ENREGISTRER

**Enregistre le fichier dans:**
```
/home/superia/appsia/
```

**Nom du fichier attendu:**
- `microsoft-jdk-21.0.5-linux-x64.tar.gz` (Microsoft)
- `OpenJDK21U-jdk_x64_linux_hotspot_21.0.5_11.tar.gz` (Adoptium)
- `amazon-corretto-21-x64-linux-jdk.tar.gz` (Amazon)

---

## 🚀 APRÈS TÉLÉCHARGEMENT

**Une fois que tu as téléchargé JDK 21, dis-moi:**
```
"j'ai téléchargé JDK 21"
```

**Et je vais:**
1. Extraire JDK 21
2. Configurer JAVA_HOME
3. Build l'APK automatiquement
4. Localiser l'APK final

---

## ❌ POURQUOI PAS JDK 17 ?

```
Capacitor 6 (version installée):  Java 21 requis
Android Gradle Plugin 8.7.2:      Java 21 requis
Gradle 8.11.1:                    Java 17 minimum, Java 21 recommandé
```

**Erreur avec JDK 17:**
```
error: invalid source release: 21
```

---

## ✅ COMMENT VÉRIFIER LA VERSION

**Après installation, on va vérifier:**
```bash
java -version
# Doit afficher: openjdk version "21.0.x"
```

---

**👉 Télécharge un des liens ci-dessus (JDK 21) et dis-moi quand c'est fait !**
