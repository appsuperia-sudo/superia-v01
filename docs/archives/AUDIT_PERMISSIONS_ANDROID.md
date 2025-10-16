# AUDIT EXHAUSTIF PERMISSIONS ANDROID - CRM SUPERIA

**Application:** SUPERIA CRM Mobile
**Stack:** React 18 + TypeScript + Capacitor 7.4.3 + Supabase
**Target SDK:** Android 13+ (API 33+)
**Package:** com.superia.com2000

---

## SECTION 1: PERMISSIONS DÉJÀ PRÉSENTES (CONFIRMÉES)

### 1.1 RÉSEAU & CONNECTIVITÉ

| Permission | API Level | Status | Cas d'usage CRM |
|------------|-----------|---------|-----------------|
| `INTERNET` | 1+ | **PRÉSENTE** | Synchronisation Supabase, API externes |
| `ACCESS_NETWORK_STATE` | 1+ | **PRÉSENTE** | Détection connexion pour sync offline/online |
| `ACCESS_WIFI_STATE` | 1+ | **PRÉSENTE** | Gestion réseau WiFi vs mobile data |

### 1.2 STOCKAGE & MÉDIAS

| Permission | API Level | Status | Cas d'usage CRM |
|------------|-----------|---------|-----------------|
| `READ_EXTERNAL_STORAGE` | 1-32 | **PRÉSENTE** | Lecture fichiers (legacy ≤ Android 12) |
| `WRITE_EXTERNAL_STORAGE` | 1-32 | **PRÉSENTE** | Écriture fichiers (legacy ≤ Android 12) |
| `READ_MEDIA_IMAGES` | 33+ | **PRÉSENTE** | Lecture photos interventions (Android 13+) |
| `READ_MEDIA_VIDEO` | 33+ | **PRÉSENTE** | Lecture vidéos interventions (Android 13+) |

**Note:** Manque `READ_MEDIA_AUDIO` pour Android 13+ (voir Section 2).

### 1.3 CAMÉRA

| Permission | API Level | Status | Cas d'usage CRM |
|------------|-----------|---------|-----------------|
| `CAMERA` | 1+ | **PRÉSENTE** | Photos avant/après interventions, signature devis |
| `android.hardware.camera` (feature) | - | **PRÉSENTE** | Déclaration hardware (non obligatoire) |

### 1.4 SMS & MESSAGERIE

| Permission | API Level | Status | Cas d'usage CRM |
|------------|-----------|---------|-----------------|
| `READ_SMS` | 1+ | **PRÉSENTE** | Lecture confirmations SMS clients |
| `SEND_SMS` | 1+ | **PRÉSENTE** | Envoi rappels RDV, confirmations devis |
| `RECEIVE_SMS` | 1+ | **PRÉSENTE** | Réception réponses clients automatiques |

**Danger:** Permissions SMS très sensibles, risque rejet Google Play si usage non justifié.

### 1.5 CONTACTS

| Permission | API Level | Status | Cas d'usage CRM |
|------------|-----------|---------|-----------------|
| `READ_CONTACTS` | 1+ | **PRÉSENTE** | Import clients depuis carnet |
| `WRITE_CONTACTS` | 1+ | **PRÉSENTE** | Création contacts clients automatiques |

**Plugin:** `@capacitor-community/contacts` détecté dans package.json.

### 1.6 TÉLÉPHONIE

| Permission | API Level | Status | Cas d'usage CRM |
|------------|-----------|---------|-----------------|
| `CALL_PHONE` | 1+ | **PRÉSENTE** | Appels directs clients (click-to-call) |
| `READ_PHONE_STATE` | 1+ | **PRÉSENTE** | Détection état appel (décrochage/fin) |
| `READ_CALL_LOG` | 16+ | **PRÉSENTE** | Historique appels clients (journalisation CRM) |

**Manque:** `WRITE_CALL_LOG`, `PROCESS_OUTGOING_CALLS` (voir Section 2).

### 1.7 GÉOLOCALISATION

| Permission | API Level | Status | Cas d'usage CRM |
|------------|-----------|---------|-----------------|
| `ACCESS_FINE_LOCATION` | 1+ | **PRÉSENTE** | GPS précis pour localisation interventions |
| `ACCESS_COARSE_LOCATION` | 1+ | **PRÉSENTE** | Localisation approximative réseau |
| `android.hardware.location.gps` (feature) | - | **PRÉSENTE** | Déclaration hardware GPS |

**Manque:** `ACCESS_BACKGROUND_LOCATION` pour tracking continu (voir Section 2).

### 1.8 CALENDRIER

| Permission | API Level | Status | Cas d'usage CRM |
|------------|-----------|---------|-----------------|
| `READ_CALENDAR` | 1+ | **PRÉSENTE** | Lecture planning techniciens |
| `WRITE_CALENDAR` | 1+ | **PRÉSENTE** | Création RDV interventions automatiques |

### 1.9 AUDIO

| Permission | API Level | Status | Cas d'usage CRM |
|------------|-----------|---------|-----------------|
| `RECORD_AUDIO` | 1+ | **PRÉSENTE** | Enregistrement notes vocales interventions |
| `MODIFY_AUDIO_SETTINGS` | 1+ | **PRÉSENTE** | Contrôle volume/micro pendant appels |

**Manque:** `READ_MEDIA_AUDIO` pour Android 13+ (voir Section 2).

### 1.10 NOTIFICATIONS

| Permission | API Level | Status | Cas d'usage CRM |
|------------|-----------|---------|-----------------|
| `POST_NOTIFICATIONS` | 33+ | **PRÉSENTE** | Notifications push (Android 13+) |
| `VIBRATE` | 1+ | **PRÉSENTE** | Vibrations alertes urgentes |
| `WAKE_LOCK` | 1+ | **PRÉSENTE** | Maintenir écran actif pendant saisie |

### 1.11 SERVICES & BACKGROUND

| Permission | API Level | Status | Cas d'usage CRM |
|------------|-----------|---------|-----------------|
| `FOREGROUND_SERVICE` | 28+ | **PRÉSENTE** | Services sync background (Android 9+) |
| `FOREGROUND_SERVICE_DATA_SYNC` | 34+ | **PRÉSENTE** | Type service sync données (Android 14+) |

---

## SECTION 2: PERMISSIONS MANQUANTES À AJOUTER

### 2.1 AUDIO & MÉDIAS (ANDROID 13+) - CRITIQUE

#### `READ_MEDIA_AUDIO` (API 33+)
**Status:** **MANQUANTE**
**Priorité:** **HAUTE**
**Cas d'usage:**
- Lecture enregistrements vocales clients (SAV)
- Import notes audio interventions existantes
- Accès fichiers audio stockés dans médiathèque

**Problème actuel:** L'app peut enregistrer audio (`RECORD_AUDIO`) mais ne peut pas relire les enregistrements stockés sur Android 13+.

```xml
<!-- AndroidManifest.xml -->
<uses-permission android:name="android.permission.READ_MEDIA_AUDIO" />
```

---

### 2.2 TÉLÉPHONIE AVANCÉE - MOYENNE PRIORITÉ

#### `WRITE_CALL_LOG` (API 16+)
**Status:** **MANQUANTE**
**Priorité:** **MOYENNE**
**Cas d'usage:**
- Journalisation automatique appels clients dans CRM
- Ajout notes d'appel directement dans journal système
- Marquage appels importants (clients VIP)

```xml
<uses-permission android:name="android.permission.WRITE_CALL_LOG" />
```

#### `PROCESS_OUTGOING_CALLS` (API 1+, deprecated 29+)
**Status:** **MANQUANTE** (deprecated)
**Priorité:** **BASSE**
**Alternative moderne:** Utiliser `READ_PHONE_STATE` + `ACTION_NEW_OUTGOING_CALL` broadcast
**Cas d'usage:** Intercepter numéros sortants pour auto-logger dans CRM

**Recommandation:** Ne PAS ajouter (deprecated), utiliser méthode alternative.

---

### 2.3 GÉOLOCALISATION BACKGROUND - HAUTE PRIORITÉ

#### `ACCESS_BACKGROUND_LOCATION` (API 29+)
**Status:** **MANQUANTE**
**Priorité:** **HAUTE**
**Cas d'usage:**
- Tracking route technicien toute la journée
- Calcul kilométrage automatique pour facturation
- Alertes géofencing (arrivée/départ zone intervention)
- Optimisation tournées techniciens

**Conditions requises:**
- Doit être demandée APRÈS `ACCESS_FINE_LOCATION`
- Nécessite justification explicite (Google Play)
- Popup système séparée sur Android 10+

```xml
<!-- AndroidManifest.xml -->
<uses-permission android:name="android.permission.ACCESS_BACKGROUND_LOCATION" />
```

**Code demande runtime:**
```typescript
// Demande séquentielle obligatoire
await Geolocation.requestPermissions({ permissions: ['location'] })
await Geolocation.requestPermissions({ permissions: ['backgroundLocation'] })
```

---

### 2.4 ALARMES & SCHEDULING - MOYENNE PRIORITÉ

#### `SCHEDULE_EXACT_ALARM` (API 31+)
**Status:** **MANQUANTE**
**Priorité:** **MOYENNE**
**Cas d'usage:**
- Rappels RDV interventions précis (ex: 15min avant)
- Alertes devis expiration exacte
- Relances clients programmées

**Alternative:** `USE_EXACT_ALARM` (pas de permission runtime mais déclaration manifeste).

```xml
<uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />
<!-- OU pour apps critiques temps réel -->
<uses-permission android:name="android.permission.USE_EXACT_ALARM" />
```

#### `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` (API 23+)
**Status:** **MANQUANTE**
**Priorité:** **BASSE**
**Cas d'usage:**
- Empêcher Doze Mode de bloquer sync urgentes
- Garantir notifications interventions urgentes

**Attention:** Rejet Google Play si usage abusif.

```xml
<uses-permission android:name="android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS" />
```

---

### 2.5 BLUETOOTH & NFC - BASSE PRIORITÉ

#### `BLUETOOTH` + `BLUETOOTH_ADMIN` (API 1-30, legacy)
**Status:** **MANQUANTE**
**Priorité:** **BASSE**
**Cas d'usage:**
- Connexion imprimantes Bluetooth (devis/factures)
- Lecteurs cartes bancaires Bluetooth (paiement mobile)

**Remplacé par (Android 12+):**
```xml
<uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />
<uses-permission android:name="android.permission.BLUETOOTH_SCAN" />
<uses-permission android:name="android.permission.BLUETOOTH_ADVERTISE" />
```

#### `NFC`
**Status:** **MANQUANTE**
**Priorité:** **BASSE**
**Cas d'usage:**
- Paiements NFC (Android Pay)
- Lecture tags NFC équipements clients

```xml
<uses-permission android:name="android.permission.NFC" />
<uses-feature android:name="android.hardware.nfc" android:required="false" />
```

---

### 2.6 BIOMÉTRIE - MOYENNE PRIORITÉ

#### `USE_BIOMETRIC` (API 28+)
**Status:** **MANQUANTE**
**Priorité:** **MOYENNE**
**Cas d'usage:**
- Connexion app par empreinte digitale
- Validation devis/factures par biométrie
- Signature électronique sécurisée

```xml
<uses-permission android:name="android.permission.USE_BIOMETRIC" />
```

**Alternative legacy:**
```xml
<uses-permission android:name="android.permission.USE_FINGERPRINT" />
```

---

### 2.7 STOCKAGE AVANCÉ - BASSE PRIORITÉ

#### `MANAGE_EXTERNAL_STORAGE` (API 30+)
**Status:** **MANQUANTE**
**Priorité:** **BASSE**
**Cas d'usage:**
- Accès total stockage (mode gestionnaire fichiers)
- Export massif PDF devis/factures

**Attention:** Permission spéciale, rejet Google Play sauf apps gestionnaires fichiers.

```xml
<uses-permission android:name="android.permission.MANAGE_EXTERNAL_STORAGE" />
```

---

### 2.8 OVERLAY & FENÊTRES SYSTÈME - BASSE PRIORITÉ

#### `SYSTEM_ALERT_WINDOW` (API 1+)
**Status:** **MANQUANTE**
**Priorité:** **BASSE**
**Cas d'usage:**
- Bulle flottante notification intervention urgente
- Overlay pendant navigation (carte + infos client)

```xml
<uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />
```

---

### 2.9 CAPTEURS SPÉCIALISÉS

#### `ACTIVITY_RECOGNITION` (API 29+)
**Status:** **MANQUANTE**
**Priorité:** **BASSE**
**Cas d'usage:**
- Détection activité technicien (marche/conduite/stationnaire)
- Auto-pause chrono intervention si détection arrêt

```xml
<uses-permission android:name="android.permission.ACTIVITY_RECOGNITION" />
```

#### `BODY_SENSORS` (API 20+)
**Status:** **MANQUANTE**
**Priorité:** **TRÈS BASSE**
**Cas d'usage:** Aucun usage CRM standard.

---

## SECTION 3: FONCTIONNALITÉS À CRÉER/DÉVELOPPER

### 3.1 AUDIO & ENREGISTREMENT

**Permission:** `READ_MEDIA_AUDIO` + `RECORD_AUDIO` (déjà présent)

**Fonctionnalités:**
1. **Notes vocales interventions**
   - Bouton micro sur fiche intervention
   - Enregistrement AAC/MP3
   - Stockage Supabase Storage
   - Lecture in-app avec player intégré

2. **Transcription automatique**
   - API Speech-to-Text (Google/Azure)
   - Génération comptes-rendus interventions automatiques
   - Recherche full-text notes vocales

**Code exemple:**
```typescript
import { VoiceRecorder } from '@capacitor-community/voice-recorder'

async function recordInterventionNote() {
  await VoiceRecorder.requestAudioRecordingPermission()
  await VoiceRecorder.startRecording()
  // ...arrêt et sauvegarde
}
```

---

### 3.2 GÉOLOCALISATION AVANCÉE

**Permissions:** `ACCESS_FINE_LOCATION` + `ACCESS_BACKGROUND_LOCATION`

**Fonctionnalités:**
1. **Tracking route technicien**
   - Service foreground tracking GPS continu
   - Enregistrement points GPS toutes les 30s
   - Calcul kilométrage journalier automatique

2. **Géofencing interventions**
   - Alerte arrivée zone client (rayon 500m)
   - Auto-start chrono intervention en arrivant
   - Notification retard si hors zone à l'heure RDV

3. **Optimisation tournées**
   - Calcul itinéraire optimal multi-interventions
   - Intégration Google Maps Directions API
   - Estimation temps trajet réaliste

**Code exemple:**
```typescript
import { BackgroundGeolocation } from '@capacitor-community/background-geolocation'

BackgroundGeolocation.addWatcher({
  backgroundTitle: 'Tracking intervention',
  backgroundMessage: 'Route enregistrée',
  requestPermissions: true,
  stale: false,
  distanceFilter: 50 // Mise à jour tous les 50m
}, (location) => {
  // Sauvegarder en DB
  saveLocationPoint(location)
})
```

---

### 3.3 TÉLÉPHONIE INTELLIGENTE

**Permissions:** `CALL_PHONE` + `READ_CALL_LOG` + `WRITE_CALL_LOG`

**Fonctionnalités:**
1. **Auto-journalisation appels**
   - Détection appel vers client CRM
   - Popup post-appel "Ajouter note d'appel"
   - Sauvegarde durée/date dans fiche client

2. **Click-to-call enrichi**
   - Bouton appel avec historique précédent
   - Affichage dernière interaction avant appel
   - Suggestion script commercial basé client

3. **Statistiques téléphonie**
   - Dashboard temps appel par client
   - Taux décrochage/rejet
   - Meilleurs heures d'appel par client

**Code exemple:**
```typescript
import { CallLog } from '@capacitor-community/call-log'

async function logClientCall(clientId: string) {
  const logs = await CallLog.getLogs({ limit: 10 })
  const clientCalls = logs.filter(log => log.number === client.phone)

  // Sauvegarder dans Supabase
  await saveCallHistory(clientId, clientCalls)
}
```

---

### 3.4 NOTIFICATIONS INTELLIGENTES

**Permission:** `POST_NOTIFICATIONS` + `SCHEDULE_EXACT_ALARM`

**Fonctionnalités:**
1. **Rappels interventions**
   - Notification J-1, H-1, 15min avant RDV
   - Actions rapides: "Appeler client", "Annuler"
   - Persistance après reboot

2. **Alertes devis expiration**
   - Notification 7j avant expiration
   - Deeplink direct vers devis
   - Suggestion relance client

3. **Notifications contextuelles**
   - "Client à 5km de votre position" (géofencing)
   - "RDV dans 1h, route 45min" (calcul trajet)

**Code exemple:**
```typescript
import { LocalNotifications } from '@capacitor/local-notifications'

async function scheduleInterventionReminder(intervention: Intervention) {
  await LocalNotifications.schedule({
    notifications: [{
      title: `Intervention ${intervention.clientName}`,
      body: `RDV dans 15 minutes`,
      id: intervention.id,
      schedule: { at: new Date(intervention.date.getTime() - 15*60*1000) },
      actionTypeId: 'INTERVENTION',
      extra: { interventionId: intervention.id }
    }]
  })
}
```

---

### 3.5 PHOTOS & VIDÉOS INTERVENTIONS

**Permissions:** `CAMERA` + `READ_MEDIA_IMAGES` + `READ_MEDIA_VIDEO`

**Fonctionnalités:**
1. **Galerie avant/après**
   - Capture photos avant intervention
   - Capture photos après travaux
   - Comparaison side-by-side dans devis

2. **Annotations photos**
   - Dessiner sur photos (flèches, texte)
   - Mettre en évidence défauts
   - Export PDF annoté pour client

3. **Vidéos diagnostics**
   - Enregistrement vidéo courte (max 30s)
   - Compression automatique
   - Envoi direct client par SMS/WhatsApp

**Code exemple:**
```typescript
import { Camera, CameraResultType } from '@capacitor/camera'

async function captureInterventionPhoto(type: 'before' | 'after') {
  const photo = await Camera.getPhoto({
    resultType: CameraResultType.Uri,
    quality: 80,
    saveToGallery: true
  })

  // Upload Supabase
  await uploadInterventionPhoto(photo.path, type)
}
```

---

### 3.6 CALENDRIER & PLANNING

**Permissions:** `READ_CALENDAR` + `WRITE_CALENDAR`

**Fonctionnalités:**
1. **Sync bi-directionnelle**
   - Import RDV Google Calendar → CRM
   - Export interventions CRM → Calendar
   - Mise à jour automatique modifications

2. **Planning optimisé**
   - Vue semaine/jour technicien
   - Drag & drop réorganisation RDV
   - Alertes conflits horaires

3. **Partage planning**
   - Envoi événement calendar au client
   - Invitation Google Meet intégrée
   - Rappels synchronisés multi-apps

---

### 3.7 BLUETOOTH PÉRIPHÉRIQUES

**Permissions:** `BLUETOOTH_CONNECT` + `BLUETOOTH_SCAN` (Android 12+)

**Fonctionnalités:**
1. **Impression mobile**
   - Connexion imprimantes Bluetooth portables
   - Impression devis/factures sur chantier
   - Templates PDF optimisés ticket

2. **Paiements mobiles**
   - Connexion lecteurs CB Bluetooth (SumUp, iZettle)
   - Encaissement direct chantier
   - Génération facture automatique post-paiement

**Code exemple:**
```typescript
import { BluetoothLE } from '@capacitor-community/bluetooth-le'

async function connectPrinter() {
  await BluetoothLE.initialize()
  const devices = await BluetoothLE.requestDevice({
    services: ['printing-service-uuid']
  })
  // Envoyer PDF à imprimer
}
```

---

### 3.8 BIOMÉTRIE SÉCURISÉE

**Permission:** `USE_BIOMETRIC`

**Fonctionnalités:**
1. **Connexion rapide**
   - Login empreinte/Face ID
   - Bypass mot de passe si biométrie OK
   - Fallback PIN code

2. **Validation actions critiques**
   - Validation devis > 10 000€ par biométrie
   - Signature électronique factures
   - Accès données sensibles (prix coûtants)

**Code exemple:**
```typescript
import { NativeBiometric } from '@capacitor-community/native-biometric'

async function authenticateUser() {
  const result = await NativeBiometric.verifyIdentity({
    reason: 'Validation signature devis',
    title: 'Authentification requise'
  })

  if (result.verified) {
    signQuote()
  }
}
```

---

### 3.9 CONTACTS CRM SYNC

**Permissions:** `READ_CONTACTS` + `WRITE_CONTACTS`

**Fonctionnalités:**
1. **Import carnet**
   - Import massif contacts téléphone → CRM
   - Dédoublonnage automatique
   - Enrichissement données (photo, email)

2. **Export clients**
   - Export clients CRM → Contacts téléphone
   - Ajout note "Client SUPERIA" automatique
   - Mise à jour numéro si modifié

3. **Sync bidirectionnelle**
   - Modification contact téléphone → update CRM
   - Modification client CRM → update contact
   - Résolution conflits intelligente

---

### 3.10 SMS AUTOMATISÉS

**Permissions:** `SEND_SMS` + `READ_SMS` + `RECEIVE_SMS`

**Fonctionnalités:**
1. **Campagnes SMS**
   - Rappels RDV J-1 automatiques
   - Relances devis expirés
   - Enquêtes satisfaction post-intervention

2. **Conversations SMS**
   - Historique SMS client dans fiche
   - Envoi SMS depuis CRM
   - Templates pré-définis (RDV, facture, SAV)

3. **SMS à double sens**
   - Client répond "OK" → Confirmation RDV auto
   - Client répond "ANNULE" → Annulation + notif technicien
   - Parsing réponses intelligentes

**Attention:** Permissions SMS très surveillées Google Play, nécessite justification solide.

---

## SECTION 4: CODE COMPLET AndroidManifest.xml

```xml
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">

    <!-- ==================== -->
    <!-- PERMISSIONS RÉSEAU   -->
    <!-- ==================== -->
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.ACCESS_WIFI_STATE" />

    <!-- ==================== -->
    <!-- PERMISSIONS STOCKAGE -->
    <!-- ==================== -->
    <!-- Android ≤12 (API 32) -->
    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE"
        android:maxSdkVersion="32" />
    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE"
        android:maxSdkVersion="32" />

    <!-- Android ≥13 (API 33+) -->
    <uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />
    <uses-permission android:name="android.permission.READ_MEDIA_VIDEO" />
    <uses-permission android:name="android.permission.READ_MEDIA_AUDIO" /> <!-- NOUVELLE -->

    <!-- Stockage avancé (optionnel) -->
    <!-- <uses-permission android:name="android.permission.MANAGE_EXTERNAL_STORAGE" /> -->

    <!-- ==================== -->
    <!-- PERMISSIONS CAMÉRA   -->
    <!-- ==================== -->
    <uses-feature android:name="android.hardware.camera"
        android:required="false" />
    <uses-permission android:name="android.permission.CAMERA" />

    <!-- ==================== -->
    <!-- PERMISSIONS SMS      -->
    <!-- ==================== -->
    <uses-permission android:name="android.permission.READ_SMS" />
    <uses-permission android:name="android.permission.SEND_SMS" />
    <uses-permission android:name="android.permission.RECEIVE_SMS" />

    <!-- ==================== -->
    <!-- PERMISSIONS CONTACTS -->
    <!-- ==================== -->
    <uses-permission android:name="android.permission.READ_CONTACTS" />
    <uses-permission android:name="android.permission.WRITE_CONTACTS" />

    <!-- ==================== -->
    <!-- PERMISSIONS TÉLÉPHONE -->
    <!-- ==================== -->
    <uses-permission android:name="android.permission.CALL_PHONE" />
    <uses-permission android:name="android.permission.READ_PHONE_STATE" />
    <uses-permission android:name="android.permission.READ_CALL_LOG" />
    <uses-permission android:name="android.permission.WRITE_CALL_LOG" /> <!-- NOUVELLE -->

    <!-- ==================== -->
    <!-- PERMISSIONS LOCATION -->
    <!-- ==================== -->
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_BACKGROUND_LOCATION" /> <!-- NOUVELLE -->
    <uses-feature android:name="android.hardware.location.gps"
        android:required="false" />

    <!-- ==================== -->
    <!-- PERMISSIONS CALENDRIER -->
    <!-- ==================== -->
    <uses-permission android:name="android.permission.READ_CALENDAR" />
    <uses-permission android:name="android.permission.WRITE_CALENDAR" />

    <!-- ==================== -->
    <!-- PERMISSIONS AUDIO    -->
    <!-- ==================== -->
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />

    <!-- ==================== -->
    <!-- PERMISSIONS NOTIFICATIONS -->
    <!-- ==================== -->
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.VIBRATE" />
    <uses-permission android:name="android.permission.WAKE_LOCK" />

    <!-- Alarmes exactes (Android 12+) -->
    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" /> <!-- NOUVELLE -->

    <!-- ==================== -->
    <!-- PERMISSIONS SERVICES -->
    <!-- ==================== -->
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_DATA_SYNC" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_LOCATION" /> <!-- NOUVELLE -->

    <!-- ==================== -->
    <!-- BLUETOOTH (Android 12+) -->
    <!-- ==================== -->
    <uses-permission android:name="android.permission.BLUETOOTH_CONNECT" /> <!-- NOUVELLE -->
    <uses-permission android:name="android.permission.BLUETOOTH_SCAN" /> <!-- NOUVELLE -->
    <!-- <uses-permission android:name="android.permission.BLUETOOTH_ADVERTISE" /> --> <!-- Si nécessaire -->
    <uses-feature android:name="android.hardware.bluetooth" android:required="false" />

    <!-- Legacy Bluetooth (Android ≤11) -->
    <uses-permission android:name="android.permission.BLUETOOTH"
        android:maxSdkVersion="30" />
    <uses-permission android:name="android.permission.BLUETOOTH_ADMIN"
        android:maxSdkVersion="30" />

    <!-- ==================== -->
    <!-- NFC (optionnel) -->
    <!-- ==================== -->
    <!-- <uses-permission android:name="android.permission.NFC" /> -->
    <!-- <uses-feature android:name="android.hardware.nfc" android:required="false" /> -->

    <!-- ==================== -->
    <!-- BIOMÉTRIE -->
    <!-- ==================== -->
    <uses-permission android:name="android.permission.USE_BIOMETRIC" /> <!-- NOUVELLE -->
    <!-- Legacy fingerprint -->
    <uses-permission android:name="android.permission.USE_FINGERPRINT" />

    <!-- ==================== -->
    <!-- ACTIVITÉ & CAPTEURS -->
    <!-- ==================== -->
    <!-- <uses-permission android:name="android.permission.ACTIVITY_RECOGNITION" /> -->

    <!-- ==================== -->
    <!-- OVERLAY & FENÊTRES -->
    <!-- ==================== -->
    <!-- <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" /> -->

    <!-- ==================== -->
    <!-- OPTIMISATION BATTERIE -->
    <!-- ==================== -->
    <!-- <uses-permission android:name="android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS" /> -->

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="@string/app_name"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@style/AppTheme"
        android:requestLegacyExternalStorage="true"
        tools:targetApi="q">

        <activity
            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode|navigation"
            android:name=".MainActivity"
            android:label="@string/title_activity_main"
            android:theme="@style/AppTheme.NoActionBarLaunch"
            android:launchMode="singleTask"
            android:exported="true"
            android:windowSoftInputMode="adjustResize">

            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>

        </activity>

        <provider
            android:name="androidx.core.content.FileProvider"
            android:authorities="${applicationId}.fileprovider"
            android:exported="false"
            android:grantUriPermissions="true">
            <meta-data
                android:name="android.support.FILE_PROVIDER_PATHS"
                android:resource="@xml/file_paths"></meta-data>
        </provider>

        <!-- Service tracking géolocalisation (si utilisé) -->
        <!-- <service android:name=".LocationTrackingService"
            android:foregroundServiceType="location"
            android:exported="false" /> -->

    </application>

</manifest>
```

---

## SECTION 5: PERMISSIONS RUNTIME - CODE TYPESCRIPT

### 5.1 Service Demande Permissions Centralisé

```typescript
// src/services/permissionsManager.ts

import { Capacitor } from '@capacitor/core'
import { Camera } from '@capacitor/camera'
import { Geolocation } from '@capacitor/geolocation'
import { LocalNotifications } from '@capacitor/local-notifications'
import { Contacts } from '@capacitor-community/contacts'

export class PermissionsManager {

  async requestAllCriticalPermissions(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return

    console.log('🔐 Demande permissions critiques...')

    // 1. CAMÉRA
    await this.requestCameraPermission()

    // 2. GÉOLOCALISATION (foreground puis background)
    await this.requestLocationPermissions()

    // 3. NOTIFICATIONS
    await this.requestNotificationPermission()

    // 4. CONTACTS
    await this.requestContactsPermission()

    // 5. MICROPHONE (audio)
    // Plugin Capacitor natif n'existe pas, utiliser plugin communauté

    console.log('✅ Permissions critiques accordées')
  }

  async requestCameraPermission(): Promise<boolean> {
    try {
      const permission = await Camera.checkPermissions()

      if (permission.camera === 'granted') {
        return true
      }

      const request = await Camera.requestPermissions({ permissions: ['camera'] })
      return request.camera === 'granted'
    } catch (error) {
      console.error('❌ Erreur permission caméra:', error)
      return false
    }
  }

  async requestLocationPermissions(): Promise<boolean> {
    try {
      // 1. Demander foreground d'abord
      const foregroundPerm = await Geolocation.checkPermissions()

      if (foregroundPerm.location !== 'granted') {
        const request = await Geolocation.requestPermissions()
        if (request.location !== 'granted') {
          return false
        }
      }

      // 2. Demander background APRÈS foreground (Android 10+ obligatoire)
      if (Capacitor.getPlatform() === 'android') {
        // Utiliser plugin communauté pour background location
        // await BackgroundGeolocation.requestPermissions()
      }

      return true
    } catch (error) {
      console.error('❌ Erreur permission localisation:', error)
      return false
    }
  }

  async requestNotificationPermission(): Promise<boolean> {
    try {
      const permission = await LocalNotifications.checkPermissions()

      if (permission.display === 'granted') {
        return true
      }

      const request = await LocalNotifications.requestPermissions()
      return request.display === 'granted'
    } catch (error) {
      console.error('❌ Erreur permission notifications:', error)
      return false
    }
  }

  async requestContactsPermission(): Promise<boolean> {
    try {
      const permission = await Contacts.getPermissions()

      if (permission.granted) {
        return true
      }

      const request = await Contacts.requestPermissions()
      return request.granted
    } catch (error) {
      console.error('❌ Erreur permission contacts:', error)
      return false
    }
  }

  async checkAllPermissionsStatus(): Promise<PermissionsStatus> {
    const camera = await Camera.checkPermissions()
    const location = await Geolocation.checkPermissions()
    const notifications = await LocalNotifications.checkPermissions()
    const contacts = await Contacts.getPermissions()

    return {
      camera: camera.camera === 'granted',
      photos: camera.photos === 'granted',
      location: location.location === 'granted',
      notifications: notifications.display === 'granted',
      contacts: contacts.granted
    }
  }
}

interface PermissionsStatus {
  camera: boolean
  photos: boolean
  location: boolean
  notifications: boolean
  contacts: boolean
}

export const permissionsManager = new PermissionsManager()
```

### 5.2 Hook React Permissions

```typescript
// src/hooks/usePermissions.ts

import { useState, useEffect } from 'react'
import { permissionsManager } from '@/services/permissionsManager'

export function usePermissions() {
  const [permissions, setPermissions] = useState({
    camera: false,
    photos: false,
    location: false,
    notifications: false,
    contacts: false
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    checkPermissions()
  }, [])

  async function checkPermissions() {
    setLoading(true)
    const status = await permissionsManager.checkAllPermissionsStatus()
    setPermissions(status)
    setLoading(false)
  }

  async function requestAllPermissions() {
    await permissionsManager.requestAllCriticalPermissions()
    await checkPermissions()
  }

  return {
    permissions,
    loading,
    checkPermissions,
    requestAllPermissions
  }
}
```

---

## SECTION 6: PLUGINS CAPACITOR RECOMMANDÉS

### 6.1 Plugins Officiels Capacitor

```bash
npm install @capacitor/camera
npm install @capacitor/geolocation
npm install @capacitor/local-notifications
npm install @capacitor/filesystem
npm install @capacitor/share
npm install @capacitor/app
npm install @capacitor/haptics
npm install @capacitor/network
npm install @capacitor/status-bar
npm install @capacitor/splash-screen
```

### 6.2 Plugins Communauté Essentiels

```bash
# Contacts (déjà installé)
npm install @capacitor-community/contacts

# Background Geolocation
npm install @capacitor-community/background-geolocation

# Voice Recorder
npm install @capacitor-community/voice-recorder

# Bluetooth LE
npm install @capacitor-community/bluetooth-le

# Native Biometric
npm install @capacitor-community/native-biometric

# Call Log
npm install @capacitor-community/call-log

# SMS (déjà installé @awesome-cordova-plugins/sms)
# Alternative: npm install @capacitor-community/sms-manager

# Date Picker
npm install @capacitor-community/date-picker

# Media
npm install @capacitor-community/media

# File Opener
npm install @capacitor-community/file-opener
```

---

## SECTION 7: CHECKLIST MISE EN PRODUCTION

### 7.1 Avant Soumission Google Play

- [ ] Vérifier chaque permission a une justification dans Privacy Policy
- [ ] Tester demandes permissions runtime sur Android 13+
- [ ] Vérifier `targetSdkVersion` ≥ 33 (Google Play requis 2024)
- [ ] Tester refus permissions (graceful degradation)
- [ ] Ajouter explications pré-demande permission (UX)
- [ ] Tester mode avion (offline-first)
- [ ] Vérifier pas de permissions inutilisées (Google Play scan)
- [ ] Préparer vidéo démo usage SMS (Google Play review)
- [ ] Tester Doze Mode (optimisation batterie)
- [ ] Vérifier icônes notifications (Android 13+)

### 7.2 Privacy Policy Obligatoire

Créer `/privacy-policy.md` expliquant:
- Pourquoi SMS (rappels RDV clients)
- Pourquoi localisation background (tracking route technicien)
- Pourquoi contacts (import clients)
- Pourquoi journal appels (historique clients CRM)
- Rétention données (RGPD)
- Stockage Supabase (localisation serveurs UE)

### 7.3 Tests Recommandés

```bash
# Test permissions sur émulateur Android 13
cd android && ./gradlew clean assembleDebug

# Installer APK test
adb install -r app/build/outputs/apk/debug/app-debug.apk

# Test scénarios:
# 1. Installation fraîche → Toutes demandes permissions
# 2. Refus permission → Fallback gracieux
# 3. Mode avion → Offline mode
# 4. Background location → Service foreground affiché
# 5. SMS envoyés → Logs vérifiables
```

---

## SECTION 8: RÉSUMÉ EXÉCUTIF

### Permissions Critiques Manquantes (AJOUTER)

1. **`READ_MEDIA_AUDIO`** (Android 13+) - **HAUTE PRIORITÉ**
   - Lecture enregistrements vocaux interventions

2. **`ACCESS_BACKGROUND_LOCATION`** (Android 10+) - **HAUTE PRIORITÉ**
   - Tracking route technicien toute journée
   - Géofencing interventions

3. **`WRITE_CALL_LOG`** - **MOYENNE PRIORITÉ**
   - Journalisation automatique appels clients

4. **`SCHEDULE_EXACT_ALARM`** (Android 12+) - **MOYENNE PRIORITÉ**
   - Rappels RDV précis

5. **`BLUETOOTH_CONNECT` + `BLUETOOTH_SCAN`** (Android 12+) - **BASSE PRIORITÉ**
   - Imprimantes/lecteurs CB Bluetooth

6. **`USE_BIOMETRIC`** (Android 9+) - **MOYENNE PRIORITÉ**
   - Authentification sécurisée

7. **`FOREGROUND_SERVICE_LOCATION`** (Android 10+) - **HAUTE PRIORITÉ**
   - Service tracking GPS background

### Total Permissions

- **Déjà présentes:** 25 permissions
- **À ajouter:** 7-10 permissions (selon besoins)
- **Total recommandé:** 32-35 permissions

### Plugins à Installer

```bash
npm install @capacitor-community/background-geolocation \
            @capacitor-community/voice-recorder \
            @capacitor-community/bluetooth-le \
            @capacitor-community/native-biometric \
            @capacitor-community/call-log \
            @capacitor/local-notifications \
            @capacitor/filesystem
```

### Effort Développement Estimé

| Fonctionnalité | Effort | Priorité |
|----------------|--------|----------|
| Audio + READ_MEDIA_AUDIO | 3j | HAUTE |
| Background Location | 5j | HAUTE |
| Auto-log appels | 2j | MOYENNE |
| Notifications planifiées | 2j | HAUTE |
| Bluetooth imprimantes | 4j | BASSE |
| Biométrie login | 1j | MOYENNE |
| **TOTAL** | **17j** | - |

---

**FIN DU DOCUMENT**
*Généré le 2025-10-08 pour SUPERIA CRM Mobile*
