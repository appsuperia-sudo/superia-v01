# 🚀 INSTALLATION MANUELLE - SYSTÈME IA SUPERIA V1.1

## ⚡ INSTALLATION EN 3 ÉTAPES

### ÉTAPE 1: Migration Base de Données (2 min)

#### Option A: Via Dashboard Supabase (RECOMMANDÉ ✅)

1. **Ouvrir SQL Editor Supabase:**
   ```
   https://supabase.com/dashboard/project/wxkxxikbnmhljwnhxgot/sql
   ```

2. **Copier/coller le contenu de:**
   ```
   supabase/migrations/ai_tables_simple.sql
   ```

3. **Cliquer "Run"** (bouton bleu en bas à droite)

4. **Vérifier les 5 tables créées:**
   - ✅ voice_notes
   - ✅ sms_analysis
   - ✅ vision_scans
   - ✅ predictive_analysis
   - ✅ ai_prompts_cache

#### Option B: Via psql (si connexion DB directe disponible)

```bash
export SUPABASE_DB_URL="postgresql://postgres:VOTRE_MOT_DE_PASSE@db.wxkxxikbnmhljwnhxgot.supabase.co:5432/postgres"
psql "$SUPABASE_DB_URL" -f supabase/migrations/ai_tables_simple.sql
```

⚠️ **Note:** Si erreurs de connexion psql, utiliser Option A (Dashboard).

---

### ÉTAPE 2: Build Android APK (5-10 min)

```bash
cd /home/superia/appsia/superia-v01

# Build web + sync Capacitor + build APK
npm run build && \
npx cap sync android && \
cd android && \
./gradlew assembleDebug && \
cd ..

# APK généré dans:
# android/app/build/outputs/apk/debug/app-debug.apk
```

**En cas d'erreur TypeScript:**
```bash
# Vérifier types
npx tsc --noEmit

# Si erreurs, les corriger avant de rebuild
```

---

### ÉTAPE 3: Installation sur Xiaomi 15 (1 min)

#### 3.1 Activer USB Debugging

1. **Paramètres → À propos du téléphone**
2. Taper 7 fois sur "Version MIUI"
3. **Paramètres → Paramètres supplémentaires → Options développeur**
4. Activer "Débogage USB"

#### 3.2 Connecter téléphone

```bash
# Vérifier connexion
adb devices

# Devrait afficher:
# 12345678        device
```

#### 3.3 Installer APK

```bash
adb install android/app/build/outputs/apk/debug/app-debug.apk

# Ou réinstaller si déjà installé:
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

#### 3.4 Lancer l'app

```bash
adb shell am start -n com.superia.com2000/.MainActivity
```

---

## ✅ VÉRIFICATION INSTALLATION

### Sur Xiaomi 15

1. **Ouvrir SUPERIA V1.1**

2. **Tester 4 fonctionnalités IA:**

   ✅ **Call Workflow (Automatique)**
   - Recevoir appel entrant
   - Popup automatique après appel
   - Notes vocales enregistrées

   ✅ **SMS Intelligence**
   - Page SMS
   - Cliquer "Vérifier nouveaux SMS"
   - Analyse + statut commodo détecté

   ✅ **Scan Pièce (ML Kit)**
   - Menu → Scan Pièce
   - Scanner commodo/pièce
   - Identification marque/référence

   ✅ **Analyse Prédictive**
   - Ouvrir fiche client
   - Onglet "IA Assistant"
   - Voir analyse risque panne

---

## 🐛 DÉPANNAGE

### Build APK échoue

**Erreur:** `Task :app:compileDebugJavaWithJavac FAILED`

```bash
# Nettoyer cache Gradle
cd android
./gradlew clean
cd ..

# Rebuild
npm run build && npx cap sync android && cd android && ./gradlew assembleDebug
```

### ADB ne détecte pas le téléphone

**Erreur:** `no devices/emulators found`

```bash
# Redémarrer serveur ADB
adb kill-server
adb start-server
adb devices
```

**Sur HyperOS 2:**
1. Paramètres → Options développeur
2. Activer "Installer via USB"
3. Révoquer autorisations USB (puis reconnecter)

### App crash au démarrage

**Logs en temps réel:**
```bash
adb logcat | grep "com.superia"
```

**Logs filtrés:**
```bash
adb logcat *:E | grep -E "(SUPERIA|CallManager|SMSReceiver|VoiceRecorder)"
```

---

## 📱 PERMISSIONS ANDROID

**L'app demandera automatiquement:**

1. ☎️ **PHONE** - Détection appels
2. 📞 **CALL_LOG** - Historique appels
3. 📩 **SMS** - Lecture/envoi SMS
4. 📱 **CONTACTS** - Identification appelants
5. 🎤 **MICROPHONE** - Enregistrement vocal
6. 📷 **CAMERA** - Scan pièces ML Kit
7. 📅 **CALENDAR** - Synchronisation agenda
8. 🔔 **NOTIFICATIONS** - Alertes

⚠️ **Tout accepter** pour fonctionnement complet.

---

## 🎯 CHECKLIST FINALE

- [ ] Tables Supabase créées (5 tables)
- [ ] APK généré (app-debug.apk)
- [ ] App installée sur Xiaomi 15
- [ ] Permissions accordées (8 permissions)
- [ ] Test Call Workflow OK
- [ ] Test SMS Intelligence OK
- [ ] Test Scan Pièce OK
- [ ] Test Analyse Prédictive OK

---

## 📚 DOCUMENTATION COMPLÈTE

- **DEMARRAGE_RAPIDE.md** - Guide complet 16h
- **README_IA_SYSTEM.md** - Architecture système
- **RAPPORT_FINAL_IA_INTEGRATION.md** - Détails Phase 6
- **FICHIERS_CREES.md** - Liste complète fichiers

---

## 🆘 SUPPORT

**En cas de problème:**

1. Lire DÉPANNAGE ci-dessus
2. Vérifier logs Android: `adb logcat`
3. Vérifier console navigateur: DevTools
4. Vérifier tables Supabase: SQL Editor

**Logs clés à chercher:**
- `📞 Call Listener ACTIVÉ`
- `📩 SMS Listener ACTIVÉ`
- `🤖 AI Service initialized`
- `❌ Erreur` (toute erreur rouge)

---

🚀 **Prêt à dominer le game avec Android 15 AI!** 🔥
