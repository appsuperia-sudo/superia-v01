# 🤖 SYSTÈME IA SUPERIA V1.1 - DOCUMENTATION COMPLÈTE

## 📋 Vue d'ensemble

Système complet d'intelligence artificielle Android 15 pour SUPERIA, utilisant:
- **Gemini Nano** (on-device AI)
- **ML Kit** (vision, OCR, text recognition)
- **SpeechRecognition** Android natif (on-device)
- **HyperOS 2** (transcription appels Xiaomi 15)

---

## 🏗️ Architecture

### Services IA (9 services)

#### 1. **aiCore** (`src/services/ai/aiCore.ts`)
Interface unifiée pour tous les services IA.

**Méthodes principales:**
- `prompt(text, options)` - Requête IA générale
- `analyzeSentiment(text)` - Analyse sentiment (positive/neutral/negative)
- `extractEntities(text)` - Extraction entités (véhicules, pannes, localités)

**Features:**
- Cache requêtes (optimisation)
- Fallback règles si IA indisponible
- Support Gemini Nano + ML Kit

---

#### 2. **aiVoiceNotesService** (`src/services/ai/aiVoiceNotesService.ts`)
Notes vocales intelligentes avec transcription temps réel.

**Méthodes principales:**
- `startRecording(options)` - Démarrer enregistrement + transcription
- `stopRecording()` - Arrêter et sauvegarder
- `pasteTranscription(noteId, text)` - Coller transcription manuelle (HyperOS)

**Features:**
- Transcription temps réel via SpeechRecognitionPlugin
- Extraction points clés avec IA
- Auto-save Supabase `voice_notes`
- Dual mode: auto-transcription OU paste manuel

**Workflow:**
```typescript
// Pendant appel
const note = await aiVoiceNotesService.startRecording({
  clientId: 'xxx',
  autoAnalyze: true
});

// Fin appel
const completed = await aiVoiceNotesService.stopRecording();
console.log(completed.transcription); // Texte complet
console.log(completed.keyPoints); // Points clés IA
```

---

#### 3. **aiOcrService** (`src/services/ai/aiOcrService.ts`)
OCR spécialisé automobile.

**Méthodes principales:**
- `scanPlaque(image?)` - Scanner plaque immatriculation (AA-123-AA)
- `scanVIN(image?)` - Scanner VIN (17 caractères)
- `scanOBD(image?)` - Scanner codes OBD (PXXXX, CXXXX...)
- `scanReference(image?)` - Scanner références pièces
- `autoDetect(image)` - Auto-détection type

**Features:**
- Support formats français plaques (nouveau + ancien)
- Validation regex stricte
- ML Kit Text Recognition
- Capture photo intégrée (Capacitor Camera)

**Exemple:**
```typescript
const result = await aiOcrService.scanPlaque();
if (result.detected) {
  console.log('Plaque:', result.text); // "AA-123-AA"
  console.log('Confiance:', result.confidence); // 0.95
}
```

---

#### 4. **aiCallAnalysisService** (`src/services/ai/aiCallAnalysisService.ts`)
Identification appelant multi-source + contexte enrichi.

**Méthodes principales:**
- `identifyCaller(phoneNumber)` - Identifier appelant (Supabase → Contacts → Unknown)
- `analyzeCallPattern(clientId)` - Analyser patterns appels

**Features:**
- **Recherche cascade:** Supabase (confidence 0.95) → Google Contacts (0.7) → Unknown (0.5)
- Normalisation numéros (+33 → 0XXXXXXXXX)
- Contexte complet:
  - Total interventions historique
  - Interventions actives
  - Dernier appel/SMS
  - Préférences client
  - **Intent prédictif avec IA**
  - Analyse patterns (fréquence, durée, horaire préféré, score fidélité)

**Workflow:**
```typescript
const caller = await aiCallAnalysisService.identifyCaller('+33612345678');

if (caller.type === 'client') {
  console.log('Client:', caller.name);
  console.log('Total interventions:', caller.context?.totalInterventions);
  console.log('Intent prédit:', caller.context?.predictedIntent);
}
```

---

#### 5. **aiConversationSummaryService** (`src/services/ai/aiConversationSummaryService.ts`)
⭐ **SERVICE CRITIQUE** - Résumé post-appel avec tarification.

**Méthodes principales:**
- `generateSummary(caller, conversationData)` - Générer résumé complet
- `saveIntervention(summary)` - Sauvegarder intervention Supabase

**Features:**
- **Auto-génération référence** `com XXXX` (query DB + increment)
- **Extraction infos conversation:** véhicule, pannes, localité, préférence
- **Tarification EXACTE selon grille:**
  ```typescript
  TARIFS = {
    livraisonPostale: 10€,
    interventionVehicule: 50€ (garantie 2 ans),
    deplacementParKm: 1€ (min 30€),
    avant2013: { base: 170€, complexe: 210€ },
    apres2012: { base: 220€, complexe: 260€ }
  }
  ```
- **Génération SMS intelligente:**
  - `confirmation-rdv` : Si RDV programmé
  - `envoi-postal` : Instructions envoi commodo
  - `urgence` : Déplacement urgent
  - `devis` : Standard
- **Détection complexité automatique** (airbag/ESP dans description)

**Workflow complet:**
```typescript
const summary = await aiConversationSummaryService.generateSummary(
  caller,
  {
    vehiculeMarque: 'Peugeot',
    vehiculeModele: '206',
    vehiculeAnnee: 2008,
    pannes: ['clignotants', 'klaxon'],
    preference: 'envoi-postal',
    notes: 'Client satisfait'
  }
);

console.log('Référence:', summary.reference); // "com 3879"
console.log('Prix total:', summary.tarification.total); // 180€ (170 base + 10 livraison)
console.log('SMS:', summary.smsToSend.message);

// Sauvegarder
const interventionId = await aiConversationSummaryService.saveIntervention(summary);
```

---

#### 6. **aiSmsAnalysisService** (`src/services/ai/aiSmsAnalysisService.ts`)
Analyse SMS individuelle avec détection statut commodo.

**Méthodes principales:**
- `analyzeSMS(sms)` - Analyser un SMS
- `analyzeBatch(smsList)` - Analyser batch (lots de 5)

**Features:**
- **Détection statut commodo:**
  - `attente_reception` : Client va/doit envoyer
  - `recu` : Réparateur a reçu colis
  - `en_diagnostic` : En cours diagnostic
  - `en_reparation` : En cours réparation
  - `expedie` : Réparé et renvoyé
  - `livre` : Client a reçu
  - `probleme` : Problème/panne mentionné
- **Analyse urgence:** critical/high/medium/low + raisons
- **Sentiment:** positive/neutral/negative
- **Extraction infos techniques:** références, symptômes, véhicule
- **Intent:** suivi_commodo, question_technique, urgence, satisfaction, reclamation, autre
- **Action suggérée** si nécessaire

**Exemple:**
```typescript
const analysis = await aiSmsAnalysisService.analyzeSMS({
  id: 'xxx',
  phoneNumber: '0612345678',
  message: 'Bonjour, bien reçu le commodo. Réparation impeccable, merci!',
  direction: 'incoming',
  timestamp: new Date()
});

console.log('Statut:', analysis.commodoStatus?.status); // "livre"
console.log('Sentiment:', analysis.sentiment); // "positive"
console.log('Intent:', analysis.intent); // "satisfaction"
console.log('Action requise:', analysis.requiresAction); // false
```

---

#### 7. **aiSmsContextService** (`src/services/ai/aiSmsContextService.ts`)
Contexte SMS agrégé + bouton "Vérifier nouveaux SMS".

**Méthodes principales:**
- `buildTimeline(clientId)` - Construire timeline SMS complète client
- `checkNewSMS()` - Vérifier nouveaux SMS depuis dernière vérification
- `enrichCallerContext(clientId)` - Enrichir contexte appelant avec SMS

**Features:**
- **Timeline complète** avec tous les SMS (incoming/outgoing)
- **Résumé global:**
  - Total SMS, période, temps réponse moyen
  - Statut commodo actuel (déduit historique)
  - Patterns: problèmes récurrents, satisfaction globale, fréquence urgences
  - Infos techniques agrégées (toutes références, symptômes, véhicule)
- **Bouton "Vérifier nouveaux SMS":**
  - Récupère SMS depuis `lastCheckTimestamp` (localStorage)
  - Analyse batch avec aiSmsAnalysisService
  - Filtre SMS importants (action requise/urgence haute)
  - Affiche modal avec résultats

**Workflow:**
```typescript
// Enrichir contexte avant appel
const context = await aiSmsContextService.enrichCallerContext(clientId);

if (context.urgentIssues.length > 0) {
  console.log('Issues urgents:', context.urgentIssues);
}

console.log('Statut commodo:', context.currentCommodoStatus?.status);
console.log('Satisfaction:', context.overallSatisfaction);
```

---

#### 8. **aiVisionService** (`src/services/ai/aiVisionService.ts`)
Reconnaissance visuelle pièces avec ML Kit.

**Méthodes principales:**
- `scanPiece(options)` - Scanner pièce (workflow complet)
- `getScansForIntervention(interventionId)` - Récupérer scans intervention

**Features:**
- **Détection commodo:**
  - OCR références gravées
  - Identification marque/modèle avec IA
  - Évaluation état général (note 0-10)
- **Détection défauts:**
  - Fissures, brûlures, cassures, usure, oxydation
  - Sévérité (leger/moyen/grave)
  - Localisation précise
- **Auto-détection type** (commodo vs défaut)
- **Capture photo intégrée**
- **Sauvegarde Supabase** avec images

**Workflow:**
```typescript
const result = await aiVisionService.scanPiece({
  detectionType: 'auto',
  saveToIntervention: interventionId
});

if (result.detectionType === 'commodo') {
  console.log('Référence:', result.commodoInfo?.reference);
  console.log('État:', result.etatGeneral?.note); // 8/10
}

if (result.detectionType === 'defaut') {
  console.log('Défauts:', result.defauts);
  // [{ type: 'fissure', severity: 'moyen', location: 'levier gauche', confidence: 0.85 }]
}
```

---

#### 9. **aiPredictiveService** (`src/services/ai/aiPredictiveService.ts`)
Analyse prédictive maintenance préventive.

**Méthodes principales:**
- `analyzePanneRisk(clientId)` - Analyser risque panne future
- `analyzeIntervention(interventionId)` - Analyser intervention spécifique

**Features:**
- **Prédiction panne:**
  - Probabilité 0-1 (risque dans 6 mois)
  - Timeframe (1-3 mois, 3-6 mois, 6-12 mois, >12 mois)
  - Risk level (low/medium/high/critical)
  - Confiance basée sur historique
- **Détection patterns:**
  - Problèmes récurrents (même symptôme ≥2 fois)
  - Symptômes récurrents identifiés
  - Durée moyenne réparation
  - Fréquence réparations (interventions/an)
- **Recommandations:**
  - Maintenance préventive (si risque high/critical)
  - Actions suggérées
  - Coût estimé
- **Durée vie pièce estimée** (basé sur fréquence + taux échec)

**Facteurs de risque:**
1. **Fréquence interventions** (35%) - Plus fréquent = plus risqué
2. **Taux échec réparations** (25%) - Plus d'échecs = plus risqué
3. **Âge véhicule** (20%) - Plus vieux = plus risqué
4. **Symptômes récurrents** (20%) - Plus récurrents = plus risqué

**Workflow:**
```typescript
const analysis = await aiPredictiveService.analyzePanneRisk(clientId);

console.log('Risque:', analysis.prediction.riskLevel); // "high"
console.log('Probabilité:', analysis.prediction.probabilityPanne); // 0.68
console.log('Timeframe:', analysis.prediction.timeframe); // "3-6 mois"

if (analysis.recommendations.preventiveMaintenance) {
  console.log('Actions:', analysis.recommendations.suggestedActions);
  // ["Contacter client pour maintenance préventive", "Vérifier composants liés à: clignotants, klaxon"]
}
```

---

## 📱 Plugins Natifs (2 plugins Android)

### 1. **VoiceRecorderPlugin**
Enregistrement audio natif avec pause/resume.

**Fichiers:**
- Interface: `src/plugins/VoiceRecorderPlugin.ts`
- Web mock: `src/plugins/VoiceRecorderPluginWeb.ts`
- Android: `android/.../VoiceRecorderPlugin.java`

**Features:**
- MediaRecorder AAC 44.1kHz mono
- Sauvegarde `SUPERIA/VoiceNotes/`
- Pause/resume (Android 7+)
- Permission RECORD_AUDIO

**API:**
```typescript
await VoiceRecorderPlugin.startRecording({ quality: 'high' });
await VoiceRecorderPlugin.pauseRecording();
await VoiceRecorderPlugin.resumeRecording();
const { filePath, duration } = await VoiceRecorderPlugin.stopRecording();
```

---

### 2. **SpeechRecognitionPlugin**
Speech-to-text natif on-device (Android 13+).

**Fichiers:**
- Interface: `src/plugins/SpeechRecognitionPlugin.ts`
- Web mock: `src/plugins/SpeechRecognitionPluginWeb.ts`
- Android: `android/.../SpeechRecognitionPlugin.java`

**Features:**
- **On-device priority** (Android 13+, fallback cloud)
- Événements temps réel: `speechRecognitionPartialResult`, `speechRecognitionResult`
- Mode continu
- Français par défaut (fr-FR)

**API:**
```typescript
// Vérifier disponibilité on-device
const { available } = await SpeechRecognitionPlugin.isOnDeviceAvailable();

// Démarrer écoute
await SpeechRecognitionPlugin.startListening({
  language: 'fr-FR',
  continuous: true,
  partialResults: true
});

// Écouter événements
await SpeechRecognitionPlugin.addListener('speechRecognitionPartialResult', (event) => {
  console.log('Partiel:', event.text);
});

await SpeechRecognitionPlugin.addListener('speechRecognitionResult', (event) => {
  console.log('Final:', event.results);
});

// Arrêter
await SpeechRecognitionPlugin.stopListening();
```

---

## 🎨 Composants UI (2 composants React)

### 1. **CallSummaryPopup** (`src/components/ai/CallSummaryPopup.tsx`)
Popup validation résumé post-appel.

**Props:**
- `caller` - Identification appelant
- `summary` - Résumé généré
- `onValidate` - Callback validation
- `onCancel` - Callback annulation
- `isOpen` - État ouverture

**Features:**
- Affichage référence `com XXXX` en grand
- Badge urgence si urgent
- Infos extraites (véhicule, pannes, localité, préférence)
- RDV si programmé
- **Tarification détaillée** (breakdown complet)
- **SMS modifiable** (Textarea avec toggle Édition/Aperçu)
- Boutons: Annuler / Valider & Envoyer SMS
- Loading state pendant validation

**Usage:**
```tsx
<CallSummaryPopup
  caller={caller}
  summary={summary}
  onValidate={async (finalSummary) => {
    await aiConversationSummaryService.saveIntervention(finalSummary);
    await smartSMSService.sendSMS(caller.phoneNumber, finalSummary.smsToSend.message);
  }}
  onCancel={() => setShowPopup(false)}
  isOpen={showPopup}
/>
```

---

### 2. **CheckNewSMSButton** (`src/components/ai/CheckNewSMSButton.tsx`)
Bouton "Vérifier nouveaux SMS" avec modal résultats.

**Props:**
- `onNewSMSFound` - Callback nouveaux SMS trouvés
- `className` - Classes CSS

**Features:**
- Loading state pendant vérification
- Toast notifications (aucun SMS / X SMS importants)
- **Modal résultats:**
  - Statistiques (total SMS, importants)
  - Liste SMS importants avec:
    - Badge urgence + intent
    - Message complet
    - Statut commodo détecté
    - Action suggérée
- Auto-sauvegarde `lastCheckTimestamp` (localStorage)

**Usage:**
```tsx
<CheckNewSMSButton
  onNewSMSFound={(result) => {
    console.log(`${result.newCount} nouveaux SMS`);
    // Refresh context client...
  }}
  className="w-full"
/>
```

---

## 🎣 Hook Custom

### **useCallWorkflow** (`src/hooks/useCallWorkflow.ts`)
Gère workflow complet appel avec IA.

**Options:**
- `enableAutoTranscription` - Active transcription auto (default: false)
- `enablePredictiveAnalysis` - Active analyse prédictive (default: true)

**État retourné:**
```typescript
{
  // État général
  isInCall: boolean,
  callStartTime: Date | null,

  // Identification
  caller: CallerIdentification | null,
  callerContext: {
    smsContext?: {...},
    predictiveAnalysis?: {...}
  },

  // Transcription
  isRecording: boolean,
  voiceNoteId?: string,

  // Post-appel
  showSummaryPopup: boolean,
  summary: ConversationSummary | null,

  conversationData: Partial<ConversationData>
}
```

**Actions:**
- `startCallWorkflow(phoneNumber)` - Démarrer workflow
- `endCallWorkflow(conversationData?)` - Terminer & générer résumé
- `validateSummary(summary)` - Valider & sauvegarder
- `cancelSummary()` - Annuler résumé
- `updateConversationData(data)` - Mettre à jour données pendant appel
- `pasteManualTranscription(text)` - Coller transcription HyperOS

**Usage complet:**
```tsx
const {
  isInCall,
  caller,
  callerContext,
  showSummaryPopup,
  summary,
  startCallWorkflow,
  endCallWorkflow,
  validateSummary,
  cancelSummary,
  updateConversationData
} = useCallWorkflow({
  enableAutoTranscription: false, // Utilise HyperOS 2
  enablePredictiveAnalysis: true
});

// Appel entrant détecté
useEffect(() => {
  if (incomingCallNumber) {
    startCallWorkflow(incomingCallNumber);
  }
}, [incomingCallNumber]);

// Pendant appel: remplir formulaire
const handleFormChange = (field, value) => {
  updateConversationData({ [field]: value });
};

// Fin appel
const handleCallEnd = async () => {
  await endCallWorkflow({
    vehiculeMarque: 'Peugeot',
    vehiculeModele: '206',
    vehiculeAnnee: 2008,
    pannes: ['clignotants'],
    preference: 'envoi-postal'
  });
  // → Popup s'affiche automatiquement
};

// Render popup
{showSummaryPopup && summary && (
  <CallSummaryPopup
    caller={caller!}
    summary={summary}
    onValidate={validateSummary}
    onCancel={cancelSummary}
    isOpen={showSummaryPopup}
  />
)}
```

---

## 🗄️ Base de données

### Tables créées (5 tables)

Migration: `supabase/migrations/ai_tables.sql`

#### 1. **voice_notes**
```sql
- id UUID PRIMARY KEY
- client_id UUID (FK clients)
- intervention_id UUID (FK interventions)
- audio_path TEXT
- duration_seconds INTEGER
- transcription TEXT
- transcription_source TEXT (auto/manual/hyperos)
- key_points TEXT[]
- entities JSONB
- status TEXT (recording/completed/analyzing/error)
- created_at, updated_at TIMESTAMPTZ
```

#### 2. **sms_analysis**
```sql
- id UUID PRIMARY KEY
- sms_id UUID (FK sms_history)
- phone_number TEXT
- client_id UUID (FK clients)
- intervention_id UUID (FK interventions)
- commodo_status_detected BOOLEAN
- commodo_status TEXT
- commodo_status_confidence DECIMAL
- commodo_status_info TEXT
- urgency_level TEXT
- urgency_reasons TEXT[]
- sentiment TEXT
- technical_references TEXT[]
- technical_symptoms TEXT[]
- technical_vehicle_info TEXT
- intent TEXT
- requires_action BOOLEAN
- suggested_action TEXT
- created_at TIMESTAMPTZ
```

#### 3. **vision_scans**
```sql
- id UUID PRIMARY KEY
- client_id UUID (FK clients)
- intervention_id UUID (FK interventions)
- detection_type TEXT (commodo/piece/defaut)
- detected BOOLEAN
- confidence DECIMAL
- commodo_marque, commodo_modele, commodo_reference, commodo_generation TEXT
- defauts JSONB (array)
- etat_note INTEGER (0-10)
- etat_reparable BOOLEAN
- etat_commentaire TEXT
- image_url TEXT
- created_at TIMESTAMPTZ
```

#### 4. **predictive_analysis**
```sql
- id UUID PRIMARY KEY
- client_id UUID (FK clients)
- intervention_id UUID (FK interventions)
- vehicule_marque, vehicule_modele TEXT
- vehicule_annee INTEGER
- probability_panne DECIMAL (0-1)
- confidence DECIMAL (0-1)
- timeframe TEXT
- risk_level TEXT (low/medium/high/critical)
- has_recurring_issue BOOLEAN
- recurring_symptoms TEXT[]
- average_repair_duration INTEGER
- repair_frequency DECIMAL
- preventive_maintenance BOOLEAN
- suggested_actions TEXT[]
- estimated_cost INTEGER
- piece_lifespan_months INTEGER
- piece_lifespan_factors TEXT[]
- created_at TIMESTAMPTZ
```

#### 5. **ai_prompts_cache**
```sql
- id UUID PRIMARY KEY
- prompt_hash TEXT UNIQUE (md5)
- prompt_text TEXT
- response_text TEXT
- model_used TEXT
- tokens_used INTEGER
- response_time_ms INTEGER
- expires_at TIMESTAMPTZ (24h default)
- hit_count INTEGER
- last_used_at TIMESTAMPTZ
- created_at TIMESTAMPTZ
```

### Fonctions utilitaires

**get_latest_predictive_analysis(client_id)**
Retourne dernière analyse prédictive pour un client.

**get_sms_stats(client_id)**
Retourne statistiques SMS (total, urgents, sentiment moyen, dernier SMS).

**cleanup_expired_ai_cache()**
Nettoie cache IA expiré.

### RLS (Row Level Security)

- **voice_notes:** Users voient leurs propres notes + admins tout
- **sms_analysis, vision_scans, predictive_analysis:** Authenticated users accès complet
- **ai_prompts_cache:** Public lecture, authenticated insertion

---

## 🔄 Workflows Complets

### 1. Workflow Appel Entrant

```
┌─────────────────────────────────────────────────────────────┐
│ 1. APPEL ENTRANT (PhoneStaticReceiver détecte)             │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. aiCallAnalysisService.identifyCaller(phoneNumber)       │
│    - Recherche Supabase → Google Contacts → Unknown        │
│    - Construit contexte complet                            │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. aiSmsContextService.enrichCallerContext(clientId)       │
│    - Historique SMS                                         │
│    - Statut commodo actuel                                 │
│    - Issues urgents non résolus                            │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│ 4. aiPredictiveService.analyzePanneRisk(clientId)          │
│    - Probabilité panne future                              │
│    - Recommandations maintenance                           │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│ 5. PENDANT APPEL                                            │
│    - Transcription temps réel (HyperOS 2)                  │
│    - OU aiVoiceNotesService.startRecording()               │
│    - User remplit formulaire (véhicule, pannes, etc.)      │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│ 6. FIN APPEL                                                │
│    aiConversationSummaryService.generateSummary()          │
│    - Extraction infos conversation                         │
│    - Génération référence com XXXX                         │
│    - Calcul tarification EXACTE                            │
│    - Génération SMS approprié                              │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│ 7. POPUP VALIDATION (CallSummaryPopup)                     │
│    - Résumé modifiable                                      │
│    - SMS modifiable                                         │
│    - Boutons: Valider / Modifier / Annuler                 │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│ 8. VALIDATION                                               │
│    - Sauvegarde intervention Supabase                      │
│    - Envoi SMS (si validé)                                 │
│    - Création RDV si nécessaire                            │
└─────────────────────────────────────────────────────────────┘
```

---

### 2. Workflow SMS Intelligence

```
┌─────────────────────────────────────────────────────────────┐
│ 1. BOUTON "Vérifier nouveaux SMS"                          │
│    (CheckNewSMSButton)                                      │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. aiSmsContextService.checkNewSMS()                        │
│    - Récupère SMS depuis lastCheckTimestamp                │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. aiSmsAnalysisService.analyzeBatch(smsList)              │
│    - Détecte statut commodo                                │
│    - Analyse urgence + sentiment                           │
│    - Extrait infos techniques                              │
│    - Détermine actions requises                            │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│ 4. AFFICHAGE MODAL RÉSULTATS                                │
│    - Liste SMS importants                                   │
│    - Actions suggérées                                      │
│    - Mise à jour contexte clients                          │
└─────────────────────────────────────────────────────────────┘
```

---

### 3. Workflow Scan Pièce

```
┌─────────────────────────────────────────────────────────────┐
│ 1. BOUTON "Scanner pièce"                                   │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. aiVisionService.scanPiece({ detectionType: 'auto' })    │
│    - Capture photo (Camera API)                            │
│    - Auto-détection type (commodo/défaut)                  │
└────────────────────┬────────────────────────────────────────┘
                     │
       ┌─────────────┴─────────────┐
       │                           │
       ▼                           ▼
┌──────────────┐          ┌──────────────┐
│ Si commodo   │          │ Si défaut    │
└──────┬───────┘          └──────┬───────┘
       │                         │
       ▼                         ▼
┌──────────────────────┐  ┌──────────────────────┐
│ - aiOcrService       │  │ - ML Kit + IA        │
│ - ML Kit + IA        │  │ - Détection anomalies│
│ - Identification     │  │ - Classification     │
│ - État général       │  │   sévérité           │
└──────┬───────────────┘  └──────┬───────────────┘
       │                         │
       └─────────────┬───────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│ 5. SAUVEGARDE                                               │
│    - Upload image Supabase Storage                         │
│    - Métadonnées vision_scans table                        │
│    - Attaché à intervention si contexte                    │
└─────────────────────────────────────────────────────────────┘
```

---

## 📊 Performances & Optimisation

### Cache IA
- **Table:** `ai_prompts_cache`
- **TTL:** 24h par défaut
- **Hash:** md5(prompt_text)
- **Stats:** hit_count, last_used_at
- **Nettoyage:** Fonction `cleanup_expired_ai_cache()`

### Batch Processing
- SMS analysis: Lots de 5 avec pause 100ms entre lots
- Évite surcharge IA

### On-device Priority
- Gemini Nano (si disponible) > ML Kit > Règles
- SpeechRecognition on-device (Android 13+) > Cloud

---

## 🚀 Déploiement

### 1. Migration DB
```bash
cd superia-v01
psql $SUPABASE_DB_URL -f supabase/migrations/ai_tables.sql
```

### 2. Build Android
```bash
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```

### 3. Installation Xiaomi 15
```bash
adb install app/build/outputs/apk/debug/app-debug.apk
```

### 4. Permissions à accepter
- RECORD_AUDIO (VoiceRecorder)
- CAMERA (Vision scans)
- READ_CONTACTS (Identification appelant)
- READ_SMS, RECEIVE_SMS (SMS intelligence)
- READ_PHONE_STATE, READ_CALL_LOG (Appels)

---

## 📈 KPIs & Métriques

### Temps de traitement cibles
- Identification appelant: <2s
- Génération résumé: <3s
- Analyse SMS: <1s par SMS
- Scan pièce: <5s
- Analyse prédictive: <4s

### Précision cibles
- OCR plaques: >95%
- Sentiment analysis: >85%
- Statut commodo détection: >80%
- Prédiction panne (confidence >0.7): >70%

---

## 🔧 Dépannage

### IA non disponible
```typescript
// Vérifier disponibilité Gemini Nano
const available = await aiCore.isAvailable();
if (!available) {
  console.warn('Gemini Nano indisponible, utilisation fallback règles');
}
```

### Transcription échoue
```typescript
// Fallback HyperOS paste manuel
const transcription = '...'; // Copié depuis HyperOS
await aiVoiceNotesService.pasteTranscription(noteId, transcription);
```

### Cache saturé
```sql
-- Nettoyer cache expiré
SELECT cleanup_expired_ai_cache();
-- Retourne nombre lignes supprimées
```

---

## 📚 Ressources

- **Android 15 AICore API:** https://developer.android.com/reference/android/service/assist/classification/FieldClassification
- **ML Kit:** https://developers.google.com/ml-kit
- **Gemini Nano:** https://ai.google.dev/gemini-api/docs/models/gemini#gemini-nano
- **Capacitor Plugins:** https://capacitorjs.com/docs/plugins

---

## ✅ Checklist Post-Implémentation

- [x] 9 services IA créés
- [x] 2 plugins natifs Android
- [x] 2 composants UI React
- [x] 1 hook custom useCallWorkflow
- [x] 5 tables DB + migration SQL
- [x] Documentation complète
- [ ] Tests unitaires services IA
- [ ] Tests intégration workflow complet
- [ ] Tests UI composants
- [ ] Build APK production
- [ ] Test Xiaomi 15 réel
- [ ] Formation utilisateur
- [ ] Déploiement production

---

**Système IA SUPERIA V1.1 - Complet et prêt à tester ! 🚀**
