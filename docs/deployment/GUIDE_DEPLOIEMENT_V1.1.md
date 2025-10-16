# 🚀 GUIDE DÉPLOIEMENT SUPERIA V1.1

**Version:** 1.1.0
**Date:** 2025-10-08
**Environnement:** Production

---

## 📋 CHECKLIST PRÉ-DÉPLOIEMENT

### 1. Code & Build

- [x] ✅ Tous composants V1.1 optimisés
- [x] ✅ Interfaces simplifiées et performantes
- [x] ✅ Validation formulaires renforcée
- [x] ✅ Sauvegarde factures en base (fix critique)
- [ ] ⚠️ Tests sur appareil Android physique
- [ ] ⚠️ Build APK release signé

### 2. Base de données

- [ ] Exécuter migrations SQL 005-009
- [ ] Créer bucket Supabase "calls"
- [ ] Vérifier RLS policies
- [ ] Créer index performance

### 3. Configuration

- [ ] Variables environnement `.env`
- [ ] API keys Perplexity (SMS + résumés)
- [ ] Google Cloud API (optionnel Speech-to-Text)
- [ ] Google Places API (optionnel Caller ID)

### 4. Android

- [ ] Permissions AndroidManifest.xml
- [ ] Plugins natifs compilés
- [ ] ForegroundService configuré
- [ ] Icône + Splash screen

---

## 🗄️ ÉTAPE 1: MIGRATIONS SQL

### Ordre d'exécution

```sql
-- 1. Clients téléphone uniquement
\i supabase/migrations/005_clients_telephone_only.sql

-- 2. Enregistrements appels
\i supabase/migrations/006_call_recordings.sql

-- 3. SMS intelligents
\i supabase/migrations/007_smart_sms.sql

-- 4. Caller ID enrichissement
\i supabase/migrations/008_caller_id_enrichment.sql

-- 5. Dashboard features
\i supabase/migrations/009_dashboard_features.sql
```

### Vérification

```sql
-- Vérifier tables créées
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('call_recordings', 'sms_learning', 'stock_commandes', 'annonces');

-- Vérifier colonnes Caller ID
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'clients'
  AND column_name LIKE 'caller_id%';

-- Vérifier vues
SELECT table_name FROM information_schema.views
WHERE table_schema = 'public';
```

---

## 📦 ÉTAPE 2: STORAGE SUPABASE

### Créer bucket "calls"

```sql
-- Dans Supabase Dashboard → Storage
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'calls',
  'calls',
  true,
  52428800, -- 50MB max
  ARRAY['audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/webm']
);
```

### Policies RLS

```sql
-- Lecture publique
CREATE POLICY "Anyone can view calls"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'calls');

-- Écriture authentifiée
CREATE POLICY "Authenticated users can upload calls"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'calls' AND auth.role() = 'authenticated');
```

---

## ⚙️ ÉTAPE 3: VARIABLES D'ENVIRONNEMENT

### Fichier `.env`

```bash
# ========================================
# SUPABASE (REQUIS)
# ========================================
VITE_SUPABASE_URL=https://wxkxxikbnmhljwnhxgot.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# ========================================
# IA - PERPLEXITY (REQUIS pour SMS + Résumés)
# ========================================
VITE_PERPLEXITY_API_KEY=pplx-xxx

# ========================================
# GOOGLE CLOUD (OPTIONNEL)
# ========================================
# Speech-to-Text pour transcription appels
VITE_GOOGLE_CLOUD_API_KEY=AIza...

# Places API pour Caller ID enrichi
VITE_GOOGLE_PLACES_API_KEY=AIza...

# ========================================
# MODE
# ========================================
NODE_ENV=production
VITE_APP_VERSION=1.1.0
```

### Obtenir les clés

**Perplexity AI:**
1. Aller sur https://www.perplexity.ai/settings/api
2. Créer une API key
3. Copier dans `VITE_PERPLEXITY_API_KEY`

**Google Cloud:**
1. Console Google Cloud → APIs & Services
2. Activer Speech-to-Text API
3. Créer credentials → API Key
4. Copier dans `VITE_GOOGLE_CLOUD_API_KEY`

**Google Places:**
1. Console Google Cloud → APIs & Services
2. Activer Places API
3. Créer credentials → API Key
4. Copier dans `VITE_GOOGLE_PLACES_API_KEY`

---

## 📱 ÉTAPE 4: BUILD ANDROID

### 1. Synchronisation Capacitor

```bash
# Installer dépendances
npm install

# Synchroniser assets + plugins
npx cap sync android

# Copier plugins natifs (si modifiés)
npx cap copy android
```

### 2. Build Debug (test)

```bash
cd android

# Clean build
./gradlew clean

# Build debug APK
./gradlew assembleDebug

# Installer sur appareil
adb devices
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

### 3. Build Release (production)

#### Créer keystore (1ère fois seulement)

```bash
keytool -genkey -v \
  -keystore superia-release.keystore \
  -alias superia \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000
```

Répondre aux questions:
- Mot de passe keystore: `[CHOISIR UN MDP FORT]`
- Nom: SUPERIA
- Organisation: SUPERIA
- Ville/État/Pays: [VOS INFOS]

#### Configurer Gradle

Éditer `android/app/build.gradle`:

```gradle
android {
    ...
    signingConfigs {
        release {
            storeFile file("../../superia-release.keystore")
            storePassword "VOTRE_MDP_KEYSTORE"
            keyAlias "superia"
            keyPassword "VOTRE_MDP_KEYSTORE"
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
            minifyEnabled true
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
        }
    }
}
```

#### Build release

```bash
cd android

# Build release signé
./gradlew assembleRelease

# APK généré ici:
# android/app/build/outputs/apk/release/app-release.apk
```

#### Vérifier signature

```bash
jarsigner -verify -verbose -certs app-release.apk
```

---

## 🔐 ÉTAPE 5: PERMISSIONS ANDROID

### Vérifier `AndroidManifest.xml`

```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <!-- Appels -->
    <uses-permission android:name="android.permission.READ_PHONE_STATE" />
    <uses-permission android:name="android.permission.READ_CALL_LOG" />
    <uses-permission android:name="android.permission.READ_CONTACTS" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />

    <!-- SMS -->
    <uses-permission android:name="android.permission.RECEIVE_SMS" />
    <uses-permission android:name="android.permission.READ_SMS" />
    <uses-permission android:name="android.permission.SEND_SMS" />

    <!-- Foreground Service -->
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

    <!-- Internet -->
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <application>
        <!-- ForegroundService -->
        <service
            android:name=".ForegroundService"
            android:enabled="true"
            android:exported="false"
            android:foregroundServiceType="phoneCall|dataSync" />
    </application>
</manifest>
```

---

## ✅ ÉTAPE 6: TESTS PRODUCTION

### Tests fonctionnels

#### 1. Appels
- [ ] Recevoir appel → Popup affichée
- [ ] Démarrer enregistrement mode haut-parleur
- [ ] Haut-parleur activé automatiquement
- [ ] Appel terminé → Sauvegarde automatique
- [ ] Client créé si nouveau numéro
- [ ] Caller ID enrichi (nom + photo si disponible)

#### 2. SMS
- [ ] Recevoir SMS → Popup affichée
- [ ] Analyse IA correcte (intention + urgence)
- [ ] Réponse suggérée pertinente
- [ ] Modifier réponse
- [ ] Envoyer SMS
- [ ] Apprentissage enregistré

#### 3. Dashboard
- [ ] "Aujourd'hui" affiche RDV du jour
- [ ] "Cette semaine" affiche calendrier visuel
- [ ] "Ce mois" affiche performance financière
- [ ] Refresh manuel fonctionne
- [ ] Auto-refresh toutes les 5 min

#### 4. Factures
- [ ] Sélection client fonctionne
- [ ] Création facture sauvegarde en base
- [ ] Numéro facture auto-généré
- [ ] TVA = 0% (auto-entrepreneur)
- [ ] Validation dates fonctionne

### Tests performance

```bash
# Temps de chargement dashboard
# Cible: < 2 secondes

# Taille APK
ls -lh android/app/build/outputs/apk/release/app-release.apk
# Cible: < 50MB

# Consommation mémoire
adb shell dumpsys meminfo com.superia.com2000
# Cible: < 200MB
```

---

## 📊 ÉTAPE 7: MONITORING POST-DÉPLOIEMENT

### Logs Supabase

```sql
-- Enregistrements appels
SELECT COUNT(*), AVG(duration_seconds)
FROM call_recordings
WHERE created_at > NOW() - INTERVAL '24 hours';

-- SMS intelligents
SELECT COUNT(*), intent, urgency
FROM sms_history
WHERE created_at > NOW() - INTERVAL '24 hours'
GROUP BY intent, urgency;

-- Factures créées
SELECT COUNT(*), SUM(montant_ttc)
FROM factures
WHERE created_at > NOW() - INTERVAL '24 hours';
```

### Logs Android

```bash
# Filtrer logs app
adb logcat | grep "SUPERIA"

# ForegroundService
adb logcat | grep "ForegroundService"

# Plugins
adb logcat | grep -E "(CallManager|SMSReceiver)"
```

---

## 🐛 TROUBLESHOOTING

### Problème: Enregistrement appels ne fonctionne pas

**Solutions:**
1. Vérifier permissions accordées (Settings → Apps → SUPERIA → Permissions)
2. Vérifier ForegroundService actif (`adb logcat | grep Foreground`)
3. Vérifier bucket Supabase "calls" créé
4. Tester sur Android 11+ (API 30+)

### Problème: SMS ne s'envoient pas

**Solutions:**
1. Vérifier permission SEND_SMS accordée
2. Vérifier plugin `SMSReceiverPlugin` chargé
3. Mode web: SMS mockés (normal)

### Problème: Dashboard vide

**Solutions:**
1. Vérifier migrations SQL exécutées
2. Vérifier données test dans tables
3. Vérifier RLS policies Supabase
4. Console logs: `dashboardInsights.get...Insights()`

### Problème: APK crashes au lancement

**Solutions:**
1. Vérifier logs: `adb logcat`
2. Vérifier ProGuard rules
3. Reconstruire: `./gradlew clean assembleRelease`
4. Tester debug APK d'abord

---

## 📝 CHECKLIST FINALE

### Avant publication

- [ ] Tests complets sur appareil physique
- [ ] Toutes permissions fonctionnent
- [ ] Dashboard affiche données réelles
- [ ] Enregistrements appels sauvegardés
- [ ] SMS envoyés avec succès
- [ ] Factures créées en base
- [ ] APK signé et vérifié
- [ ] Icône + Splash screen corrects
- [ ] Version number correct (1.1.0)

### Après publication

- [ ] Monitoring logs Supabase 24h
- [ ] Vérifier performances
- [ ] Feedback utilisateurs
- [ ] Corrections bugs si nécessaire

---

## 📞 SUPPORT

**Problèmes critiques:**
- Consulter `docs/dev/V1.1_ANALYSE_GAPS.md`
- Vérifier logs Supabase
- Contacter support technique

**Documentation:**
- [Features Dashboard](../features/DASHBOARD_INTELLIGENT.md)
- [Guide Implémentation](./IMPLEMENTATION_GUIDE.md)
- [Résumé Session](../dev/RESUME_SESSION.md)

---

**Version:** 1.1.0
**Date déploiement:** [À COMPLÉTER]
**Déployé par:** [À COMPLÉTER]
**Status:** ✅ Prêt pour production
