# 📱 SUPERIA V1.1 - GUIDE D'IMPLÉMENTATION COMPLET

**Date:** 2025-10-08
**Version:** 1.1.0
**Stack:** React 18 + TypeScript + Vite + Supabase + Capacitor Android

---

## 🎯 FONCTIONNALITÉS IMPLÉMENTÉES

### ✅ 1. ENREGISTREMENT APPELS AUTOMATIQUE INTELLIGENT

**Objectif:** Enregistrer, transcrire et analyser automatiquement les appels téléphoniques avec détection intelligente des clients.

#### Fichiers créés:

**Services TypeScript:**
- `/src/services/callRecordingService.ts` (533 lignes) - Service principal enregistrement
- `/src/components/CallRecordingPopup.tsx` (280 lignes) - UI popup 1-clic

**Plugins natifs Android:**
- `/android/app/src/main/java/com/superia/com2000/CallManagerPlugin.java` - Détection appels + contrôle haut-parleur
- `/android/app/src/main/java/com/superia/com2000/ForegroundService.java` - Service permanent 24/7
- `/src/plugins/CallManager.ts` - Wrapper TypeScript
- `/src/plugins/CallManagerWeb.ts` - Mock web

**Base de données:**
- `/supabase/migrations/006_call_recordings.sql` - Table + vues + fonctions

#### Workflow:

```
1. App toujours active (ForegroundService Android)
   ↓
2. Détection appel (PhoneStateReceiver)
   → RINGING: Téléphone sonne
   → OFFHOOK: Appel décroché
   → IDLE: Appel terminé
   ↓
3. Popup automatique "Enregistrer cet appel ?"
   ↓
4. Mode haut-parleur (prioritaire)
   - Active speakerphone automatiquement
   - Enregistre micro (capte les 2 côtés)
   OU
   Mode accessibilité (fallback)
   - Enregistrement micro uniquement
   ↓
5. Fin d'appel → Sauvegarde automatique
   ↓
6. Identification client par numéro
   - Client existant → Lier enregistrement
   - Nouveau client → Créer fiche automatiquement (référence COM auto-générée)
   ↓
7. Upload audio → Supabase Storage (bucket 'calls')
   ↓
8. Transcription Speech-to-Text (placeholder API)
   ↓
9. Résumé IA de la conversation (placeholder API)
```

#### Permissions Android requises:
```xml
<uses-permission android:name="android.permission.READ_PHONE_STATE" />
<uses-permission android:name="android.permission.READ_CALL_LOG" />
<uses-permission android:name="android.permission.RECORD_AUDIO" />
<uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
```

#### Intégration API (TODO):

**Speech-to-Text (transcription):**
```typescript
// Dans callRecordingService.ts:483
private async transcribeRecording(recordingId: string, audioUrl: string) {
  // Option 1: Google Cloud Speech-to-Text
  const response = await fetch('https://speech.googleapis.com/v1/speech:recognize', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${GOOGLE_API_KEY}` },
    body: JSON.stringify({
      audio: { uri: audioUrl },
      config: { languageCode: 'fr-FR', enableAutomaticPunctuation: true }
    })
  });

  // Option 2: OpenAI Whisper
  const formData = new FormData();
  formData.append('file', audioBlob);
  const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${OPENAI_API_KEY}` },
    body: formData
  });
}
```

**Résumé IA:**
```typescript
// Dans callRecordingService.ts:515
private async generateSummary(recordingId: string, transcription: string) {
  const prompt = `Résume cette conversation client (demande, urgence, budget):
${transcription}`;

  const response = await fetch('https://api.perplexity.ai/chat/completions', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${PERPLEXITY_API_KEY}` },
    body: JSON.stringify({
      model: 'llama-3.1-sonar-small-128k-online',
      messages: [{ role: 'user', content: prompt }]
    })
  });
}
```

---

### ✅ 2. SMS INTELLIGENT AUTO-RÉPONSE + APPRENTISSAGE IA

**Objectif:** Détection automatique SMS entrants, analyse intention avec IA, proposition de réponse intelligente avec apprentissage des modifications utilisateur.

#### Fichiers créés:

**Services TypeScript:**
- `/src/services/smartSMSService.ts` (470 lignes) - Service IA SMS
- `/src/components/SmartSMSPopup.tsx` (250 lignes) - UI popup réponse

**Plugins natifs Android:**
- `/android/app/src/main/java/com/superia/com2000/SMSReceiverPlugin.java` - Détection SMS entrants
- `/src/plugins/SMSReceiver.ts` - Wrapper TypeScript
- `/src/plugins/SMSReceiverWeb.ts` - Mock web

**Base de données:**
- `/supabase/migrations/007_smart_sms.sql` - Tables sms_history (étendue) + sms_learning

#### Workflow:

```
1. Réception SMS automatique (SMSBroadcastReceiver)
   ↓
2. Identification client par numéro
   - Client existant → Récupérer contexte (dernière interaction, intervention active)
   - Nouveau → Marquer comme nouveau
   ↓
3. Analyse IA (Perplexity API)
   Détection:
   - Intent: demande_devis | urgence | rdv | question_technique | annulation | autre
   - Urgence: critical | high | medium | low
   - Contexte client
   ↓
4. Génération réponse intelligente
   - Ton professionnel mais humain
   - Max 160 caractères (SMS)
   - Personnalisée selon contexte
   ↓
5. Amélioration avec apprentissage
   - Cherche modifications similaires passées
   - Applique patterns appris
   ↓
6. Popup proposition réponse
   - Affiche SMS reçu + badges (urgence, intent)
   - Réponse éditable
   - Compteur caractères
   ↓
7. Utilisateur modifie ou accepte
   ↓
8. Envoi SMS + Enregistrement apprentissage
   - Si modifié → Sauvegarder dans sms_learning
   - Historique conversationnel
   - Patterns réutilisés future fois
```

#### Détection intention par mots-clés:

| Intent | Mots-clés | Urgence |
|--------|-----------|---------|
| **urgence** | panne, fuite, urgent, help, secours | critical/high |
| **demande_devis** | devis, prix, tarif, coût | medium |
| **rdv** | rendez-vous, rdv, disponibilité, quand | medium |
| **question_technique** | comment, pourquoi, marche pas | low |
| **annulation** | annuler, reporter, décaler | high |

#### Exemple analyse IA:

**SMS reçu:** "Bonjour, j'ai une fuite d'eau chez moi c'est urgent"

**Analyse:**
```json
{
  "intent": "urgence",
  "urgency": "critical",
  "requiresResponse": true,
  "suggestedResponse": "Bonjour, nous intervenons en urgence. Un technicien vous appelle dans 15 min. SUPERIA"
}
```

**Apprentissage:**
Si l'utilisateur modifie systématiquement en ajoutant "Cordialement," à la fin, le système apprendra à l'inclure automatiquement.

#### Permissions Android requises:
```xml
<uses-permission android:name="android.permission.READ_SMS" />
<uses-permission android:name="android.permission.RECEIVE_SMS" />
<uses-permission android:name="android.permission.SEND_SMS" />
```

---

### ✅ 3. CLIENTS TÉLÉPHONE UNIQUEMENT (FLEXIBILITÉ)

**Problème utilisateur:** "Souvent les personnes ne se présentent pas, j'ai seulement le numéro"

**Solution:** Migration permettant création client sans nom/prénom.

#### Fichier:
- `/supabase/migrations/005_clients_telephone_only.sql`

#### Changements:

```sql
-- Nom/prénom optionnels
ALTER TABLE clients
  ALTER COLUMN nom DROP NOT NULL,
  ALTER COLUMN prenom DROP NOT NULL;

-- Au moins un identifiant requis
ALTER TABLE clients
  ADD CONSTRAINT clients_min_info CHECK (
    nom IS NOT NULL OR
    telephone IS NOT NULL OR
    telephone_mobile IS NOT NULL
  );

-- Trigger auto-référence COM adapté
-- Si pas de nom, utilise téléphone dans logs
```

**Workflow création client:**
```typescript
// Appel entrant de 06 12 34 56 78
→ Aucun client trouvé
→ Création automatique:
  {
    telephone: '0612345678',
    nom: null,
    prenom: null,
    references_com: ['COM-0042'] // Auto-généré par trigger
  }
→ Affichage UI: "0612345678" ou "Client COM-0042"
→ Compléter nom/prénom plus tard
```

---

## 🗄️ MIGRATIONS SUPABASE À EXÉCUTER

**IMPORTANT:** Exécuter dans l'ordre via Supabase Dashboard → SQL Editor

### 1. Migrations principales (déjà exécutées)
```bash
✅ 001_auto_references_com.sql      # Références COM automatiques
✅ 002_sms_history.sql              # Historique SMS
✅ 003_crm_intelligence.sql         # Prédiction churn
✅ 004_stock_predictive.sql         # Stock intelligent
```

### 2. Nouvelles migrations (À EXÉCUTER)

#### Migration 005: Clients téléphone uniquement
```sql
-- Copier contenu de: supabase/migrations/005_clients_telephone_only.sql
-- Puis exécuter dans SQL Editor
```

#### Migration 006: Enregistrements appels
```sql
-- Copier contenu de: supabase/migrations/006_call_recordings.sql
-- Puis exécuter dans SQL Editor
```

**Crée:**
- Table `call_recordings` (stockage enregistrements + transcriptions)
- Vue `call_recordings_stats` (statistiques)
- Fonction `get_client_recordings(client_id)` (historique appels client)
- RLS policies

#### Migration 007: SMS intelligent
```sql
-- Copier contenu de: supabase/migrations/007_smart_sms.sql
-- Puis exécuter dans SQL Editor
```

**Crée:**
- Extension table `sms_history` (intent, urgency, suggested_response)
- Table `sms_learning` (apprentissage modifications)
- Vue `sms_stats` (statistiques SMS)
- Fonction `get_sms_conversation(phone_number)` (historique conversation)
- Fonction `get_learning_patterns(intent)` (analyse patterns)

---

## 📦 SUPABASE STORAGE

### Créer bucket "calls" pour audio:

```sql
-- Dans Supabase Dashboard → Storage

-- 1. Créer bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('calls', 'calls', true);

-- 2. Policies RLS
CREATE POLICY "Anyone can view call recordings"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'calls');

CREATE POLICY "Authenticated users can upload"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'calls' AND auth.uid() IS NOT NULL);
```

---

## 🔧 BUILD & SYNC ANDROID

### 1. Sync Capacitor
```bash
npx cap sync android
```

### 2. Vérifier MainActivity.java
```java
// Doit contenir:
registerPlugin(CallManagerPlugin.class);
registerPlugin(SMSReceiverPlugin.class);
```

### 3. Build APK
```bash
cd android
./gradlew assembleDebug

# APK générée:
# android/app/build/outputs/apk/debug/app-debug.apk
```

### 4. Installer sur appareil
```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

---

## 🧪 TESTS

### Test enregistrement appels:
1. Lancer app sur Android
2. Vérifier notification "SUPERIA CRM - Enregistrement appels actif"
3. Recevoir ou passer un appel
4. Popup doit apparaître automatiquement
5. Cliquer "Haut-parleur + Enregistrer"
6. Parler pendant l'appel (les 2 côtés sont enregistrés)
7. Raccrocher → Enregistrement sauvegardé automatiquement
8. Vérifier dans Supabase:
   - Table `call_recordings` → Nouvelle ligne
   - Storage bucket `calls` → Fichier audio

### Test SMS intelligent:
1. Envoyer SMS à l'appareil: "J'ai une fuite urgent"
2. Popup doit apparaître avec:
   - Badge "CRITICAL" + "URGENCE"
   - Réponse suggérée: "Bonjour, nous intervenons en urgence..."
3. Modifier réponse (ex: ajouter "Cordialement")
4. Cliquer "Envoyer SMS"
5. Vérifier badge "Modifiée" + message "enregistrée pour apprentissage"
6. Vérifier dans Supabase:
   - Table `sms_history` → SMS entrant + sortant
   - Table `sms_learning` → Modification enregistrée

---

## 📊 STRUCTURE BASE DE DONNÉES

### Table: call_recordings
```sql
id                UUID PRIMARY KEY
phone_number      VARCHAR(50)         -- Numéro appelant
client_id         UUID                -- Lien client (NULL si inconnu)
direction         VARCHAR(20)         -- 'incoming' | 'outgoing'
duration_seconds  INTEGER             -- Durée appel
audio_url         TEXT                -- URL Supabase Storage
recording_mode    VARCHAR(20)         -- 'speaker' | 'accessibility'
transcription     TEXT                -- Speech-to-Text (NULL si pas encore fait)
summary           TEXT                -- Résumé IA (NULL si pas encore fait)
is_new_client     BOOLEAN             -- Nouveau client détecté
created_at        TIMESTAMP
created_by        UUID
```

### Table: sms_learning
```sql
id                  UUID PRIMARY KEY
original_response   TEXT              -- Réponse suggérée par IA
modified_response   TEXT              -- Réponse modifiée par utilisateur
intent              VARCHAR(50)       -- Type de message
phone_number        VARCHAR(50)       -- Numéro client
was_accepted        BOOLEAN           -- true = envoyée, false = rejetée
created_at          TIMESTAMP
created_by          UUID
```

### Table: sms_history (étendue)
```sql
-- Colonnes existantes
id, phone_number, message, direction, created_at

-- Nouvelles colonnes IA
client_id           UUID              -- Lien client
intent              VARCHAR(50)       -- Intent détecté
urgency             VARCHAR(20)       -- critical | high | medium | low
suggested_response  TEXT              -- Réponse IA proposée
```

---

## 🔑 VARIABLES D'ENVIRONNEMENT

Ajouter dans `.env`:
```bash
# APIs IA
VITE_PERPLEXITY_API_KEY=your_key_here

# Speech-to-Text (choisir une option)
VITE_GOOGLE_CLOUD_API_KEY=your_key_here
# OU
VITE_OPENAI_API_KEY=your_key_here
# OU
VITE_AZURE_SPEECH_KEY=your_key_here
```

---

## 🎨 INTERFACE UTILISATEUR

### CallRecordingPopup.tsx
```
┌─────────────────────────────────────┐
│ 📞 Appel en cours                   │
│                                     │
│ 👤 0612345678 (Client COM-0042)    │
│ 📥 Appel entrant                    │
│ ⏱️ 00:00                            │
│                                     │
│ ┌─────────────────────────────────┐ │
│ │ 🔊 Haut-parleur + Enregistrer   │ │
│ │ (Recommandé - capte les 2 côtés)│ │
│ └─────────────────────────────────┘ │
│                                     │
│ ┌─────────────────────────────────┐ │
│ │ 🎤 Micro uniquement             │ │
│ └─────────────────────────────────┘ │
│                                     │
│        [Plus tard]                  │
└─────────────────────────────────────┘
```

### SmartSMSPopup.tsx
```
┌─────────────────────────────────────┐
│ 📩 SMS Intelligent Reçu ✨          │
│                                     │
│ [CRITICAL] [URGENCE] [🆕 Nouveau]   │
│                                     │
│ 👤 0612345678                       │
│ 🕐 14:32                            │
│ ┌─────────────────────────────────┐ │
│ │ "J'ai une fuite d'eau urgent"   │ │
│ └─────────────────────────────────┘ │
│                                     │
│ ✨ Réponse suggérée par IA:         │
│ ┌─────────────────────────────────┐ │
│ │ Bonjour, nous intervenons en    │ │
│ │ urgence. Un technicien vous     │ │
│ │ appelle dans 15 min. SUPERIA    │ │
│ └─────────────────────────────────┘ │
│ 128 / 160 caractères                │
│                                     │
│ [✅ Envoyer SMS] [Ignorer] [+ tard] │
└─────────────────────────────────────┘
```

---

## 📝 LOGS CONSOLE

### Enregistrement appels:
```
🎧 Écoute des appels activée
📞 Appel détecté: { phoneNumber: '0612345678', direction: 'incoming', state: 'ringing' }
🔊 Mode haut-parleur activé
🎙️ Enregistrement démarré
💾 Enregistrement sauvegardé: uuid-123
👤 Client existant trouvé: client-uuid
📤 Upload audio: call_0612345678_1696780000.aac
🎙️ Transcription en cours...
✅ Transcription terminée
✅ Résumé généré
```

### SMS intelligent:
```
📱 Écoute SMS activée
📩 SMS reçu: 0612345678
👤 Client existant: John Doe
🤖 Analyse IA: intent=urgence, urgency=critical
✨ Réponse suggérée: "Bonjour, nous intervenons..."
📚 Réponse modifiée enregistrée pour apprentissage
✅ SMS envoyé
```

---

## 🚀 PROCHAINES ÉTAPES

### APIs à intégrer:

1. **Speech-to-Text** (callRecordingService.ts:483)
   - Google Cloud Speech-to-Text
   - OpenAI Whisper
   - Azure Speech Services

2. **Résumé IA** (callRecordingService.ts:515)
   - Perplexity API (déjà configurée)
   - Prompt: "Résume: demande client, urgence, budget"

3. **Envoi SMS natif** (smartSMSService.ts:430)
   - Plugin Capacitor SMS
   - Ou API Twilio/AWS SNS

### Optimisations:

1. **Compression audio**
   - Convertir AAC → MP3 (meilleure compatibilité)
   - Réduire taille fichiers

2. **Transcription asynchrone**
   - Utiliser queue (Supabase Edge Functions + pg_cron)
   - Traitement batch

3. **Cache learning patterns**
   - Charger patterns en mémoire au démarrage
   - Refresh périodique

---

## 🐛 TROUBLESHOOTING

### Problème: Popup n'apparaît pas lors d'un appel
**Solution:**
1. Vérifier permissions: `READ_PHONE_STATE`, `READ_CALL_LOG`
2. Vérifier ForegroundService actif: `adb shell dumpsys activity services | grep Foreground`
3. Vérifier logs: `adb logcat | grep CallManager`

### Problème: Audio enregistré mais vide
**Solution:**
1. Vérifier permission `RECORD_AUDIO` accordée
2. Tester mode accessibilité si haut-parleur échoue
3. Vérifier Android ≥ 9 (limitation système)

### Problème: SMS non détectés
**Solution:**
1. Vérifier permissions: `RECEIVE_SMS`, `READ_SMS`
2. Définir app comme gestionnaire SMS par défaut (Android 9+)
3. Vérifier BroadcastReceiver enregistré: `adb logcat | grep SMSReceiver`

### Problème: IA ne répond pas
**Solution:**
1. Vérifier `VITE_PERPLEXITY_API_KEY` dans `.env`
2. Tester API avec curl:
   ```bash
   curl https://api.perplexity.ai/chat/completions \
     -H "Authorization: Bearer $API_KEY" \
     -d '{"model":"llama-3.1-sonar-small-128k-online","messages":[{"role":"user","content":"Test"}]}'
   ```

---

## 📞 SUPPORT

**Documentation Capacitor:**
- https://capacitorjs.com/docs/android

**Documentation Supabase:**
- https://supabase.com/docs/guides/storage
- https://supabase.com/docs/guides/database/postgres-functions

**Perplexity API:**
- https://docs.perplexity.ai/

---

**Fin du guide - SUPERIA V1.1** ✅
