# 📥 GUIDE SIMPLE - TÉLÉCHARGER JDK 21

## 🎯 CE QU'IL FAUT FAIRE

### 1️⃣ TÉLÉCHARGE JDK 21

**Clique sur UN de ces liens dans ton navigateur:**

**LIEN 1 - Microsoft (Recommandé):**
```
https://aka.ms/download-jdk/microsoft-jdk-21.0.5-linux-x64.tar.gz
```

**LIEN 2 - Adoptium (Alternatif):**
```
https://github.com/adoptium/temurin21-binaries/releases/download/jdk-21.0.5%2B11/OpenJDK21U-jdk_x64_linux_hotspot_21.0.5_11.tar.gz
```

**LIEN 3 - Amazon Corretto:**
```
https://corretto.aws/downloads/latest/amazon-corretto-21-x64-linux-jdk.tar.gz
```

---

### 2️⃣ ATTENDS LA FIN DU TÉLÉCHARGEMENT

**Le fichier doit faire environ 180-200 MB**

⏳ **Temps estimé:** 3-5 minutes (selon ta connexion)

---

### 3️⃣ VÉRIFIE QUE LE TÉLÉCHARGEMENT EST OK

**Ouvre un terminal et tape:**
```bash
ls -lh ~/Téléchargements/*jdk*21*.tar.gz
```

**Tu dois voir quelque chose comme:**
```
-rw-r--r-- 1 superia superia 191M oct. 6 19:50 microsoft-jdk-21.0.5-linux-x64.tar.gz
```

**☑️ Si la taille est ~180-200 MB = OK !**
**❌ Si la taille est 0 MB = Réessaie le téléchargement**

---

### 4️⃣ DIS-MOI QUE C'EST BON

**Écris-moi:**
```
"JDK 21 téléchargé, taille OK"
```

---

## 🤖 CE QUE JE FERAI AUTOMATIQUEMENT APRÈS

1. ✅ Extraire JDK 21 dans `~/jdk/java-21`
2. ✅ Configurer `JAVA_HOME=/home/superia/jdk/java-21`
3. ✅ Vérifier `java -version` (doit afficher 21.0.5)
4. ✅ Build APK Release signé avec ProGuard
5. ✅ Localiser `app-release.apk` (~25-35 MB)
6. ✅ Te donner le chemin exact pour installation sur Xiaomi 15

**⏱️ Temps total: 10-15 minutes**

---

## ❌ PROBLÈME ACTUEL

```
Fichier trouvé: microsoft-jdk-21.0.5-linux-x64.tar.gz
Taille: 0 octets ❌
```

**Le téléchargement n'a pas fonctionné. Il faut recommencer.**

---

## 💡 CONSEIL

**Si un lien ne marche pas, essaie un autre !**

Les 3 liens pointent vers des sources différentes:
- Microsoft (serveurs Azure)
- Adoptium (serveurs GitHub)
- Amazon (serveurs AWS)

---

**👉 Clique sur un lien, attends le téléchargement complet (~200 MB), et préviens-moi !**
