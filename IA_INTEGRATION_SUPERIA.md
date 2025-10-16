# 🤖 INTÉGRATION IA - SUPERIA V1.1

## 📱 Capacités IA Xiaomi 15 / Android 15

### Device: Xiaomi 15
- **Processeur:** Snapdragon 8 Elite / Dimensity 9400 (selon version)
- **NPU:** Neural Processing Unit intégré (AI accelerator)
- **OS:** HyperOS 2.0 (basé Android 15)
- **IA On-Device:** Gemini Nano, Xiaomi AI Assistant, ML Kit

---

## 🎯 UTILISATIONS IA POUR SUPERIA

### 1. 🔍 SCAN INTELLIGENT PIÈCES (PRIORITÉ HAUTE)

**Cas d'usage:**
Technicien prend photo commodo défectueux → IA détecte automatiquement:
- Modèle pièce (COM2000, COM2005, etc.)
- Constructeur (Peugeot, Citroën, etc.)
- État visible (cassé, brûlé, corrodé)
- Pannes probables basées sur photo

**Technologies:**
- **ML Kit Vision API** (Google) - Détection objets, texte
- **TensorFlow Lite** - Modèle custom pièces auto
- **On-Device Processing** - Pas besoin Internet

**Implémentation:**
```typescript
// src/services/aiVisionService.ts
interface PieceDetection {
  modele: string;           // "COM2000"
  constructeur: string;     // "Stellantis"
  confiance: number;        // 0.95
  pannes_probables: string[]; // ["fixe", "clignotants"]
  etat: 'bon' | 'moyen' | 'defectueux';
}

async analyzePiece(photoBase64: string): Promise<PieceDetection> {
  // Utiliser ML Kit + modèle custom
}
```

**Bénéfices:**
- ✅ Diagnostic plus rapide
- ✅ Moins d'erreurs identification
- ✅ Base de données apprentissage continu

---

### 2. 📝 DICTÉE INTELLIGENTE RAPPORTS (PRIORITÉ HAUTE)

**Cas d'usage:**
Technicien dicte en français → IA transcrit + structure automatiquement:
- Reconnaît termes techniques ("commodo", "contacteur tournant", "airbag")
- Détecte pannes mentionnées
- Remplit champs intervention automatiquement

**Technologies:**
- **Android Speech Recognition** (on-device depuis Android 15)
- **Gemini Nano** - Compréhension contexte + structuration
- **Custom vocabulary** - Termes métier automobile

**Implémentation:**
```typescript
// src/services/aiSpeechService.ts
interface TranscriptionResult {
  texte_brut: string;
  pannes_detectees: string[];
  pieces_mentionnees: string[];
  suggestion_rapport: {
    diagnostic: string;
    actions_effectuees: string[];
    pieces_changees: string[];
  };
}

async transcribeRapport(audioBlob: Blob): Promise<TranscriptionResult> {
  // 1. Speech-to-Text (Android)
  // 2. Gemini Nano pour structuration
  // 3. Extraction entités métier
}
```

**Exemple:**
```
Voix: "Le client a un problème de clignotants qui ne fonctionnent plus
       sur sa 206. J'ai testé le commodo, il est HS. J'ai changé le
       contacteur tournant, ça remarche nickel."

IA génère:
{
  diagnostic: "Clignotants non fonctionnels",
  pannes: ["clignotants"],
  pieces_changees: ["Contacteur tournant COM2000"],
  actions: ["Test commodo", "Remplacement contacteur"],
  vehicule: "Peugeot 206",
  statut: "Réparé"
}
```

**Bénéfices:**
- ✅ Gain de temps énorme (3min vs 15min saisie manuelle)
- ✅ Mains libres (hygiène atelier)
- ✅ Pas de fautes frappe

---

### 3. 🔎 OCR INTELLIGENT (PRIORITÉ MOYENNE)

**Cas d'usage 1: Plaques d'immatriculation**
Photo plaque → IA extrait "AB-123-CD" → Pré-remplit fiche client

**Cas d'usage 2: Numéro VIN**
Photo étiquette VIN (17 caractères) → Identifie véhicule exact

**Cas d'usage 3: Codes erreur OBD**
Photo écran valise diagnostic → Extrait codes (P0123, C1234, etc.)

**Technologies:**
- **ML Kit Text Recognition** (on-device)
- **Regex validation** (format français plaques, VIN, OBD)

**Implémentation:**
```typescript
// src/services/aiOcrService.ts
interface OcrResult {
  type: 'plaque' | 'vin' | 'obd';
  valeur: string;
  confiance: number;
  valide: boolean; // Format check
}

async scanDocument(photoBase64: string, type: 'plaque' | 'vin' | 'obd'): Promise<OcrResult> {
  // ML Kit Text Recognition
  const texte = await mlkit.recognizeText(photo);

  // Validation format
  if (type === 'plaque') {
    // Format français: AA-123-AA ou 1234-AB-12
    return validatePlaque(texte);
  }
  // ...
}
```

**Bénéfices:**
- ✅ Zéro erreur saisie immatriculation
- ✅ Identification véhicule automatique via VIN
- ✅ Historique codes erreur automatique

---

### 4. 💬 ASSISTANT SMS INTELLIGENT (PRIORITÉ MOYENNE)

**Cas d'usage:**
Client envoie SMS → IA analyse + suggère réponse:
- Détecte urgence (mots-clés: "urgent", "panne", "route")
- Identifie demande (devis, RDV, suivi)
- Génère réponse pré-rédigée

**Technologies:**
- **Gemini Nano** - Compréhension langage naturel
- **Smart Reply API** (Android 15)
- **Templates métier** - Réponses types atelier

**Implémentation:**
```typescript
// src/services/aiSmsAssistantService.ts
interface SmsAnalysis {
  sentiment: 'urgent' | 'normal' | 'info';
  intention: 'devis' | 'rdv' | 'suivi' | 'reclamation' | 'autre';
  reponses_suggerees: string[];
  priorite: 'haute' | 'moyenne' | 'basse';
}

async analyzeSms(message: string, clientHistorique: any[]): Promise<SmsAnalysis> {
  // Gemini Nano pour analyse
  const analysis = await geminiNano.analyze(message, {
    context: 'atelier reparation automobile',
    historique: clientHistorique
  });

  // Générer réponses
  const reponses = await generateReplies(analysis);

  return { ...analysis, reponses_suggerees: reponses };
}
```

**Exemples:**

**SMS client:** "Urgent, ma 206 ne démarre plus, je suis sur l'autoroute!"
```json
{
  "sentiment": "urgent",
  "intention": "assistance",
  "priorite": "haute",
  "reponses_suggerees": [
    "Je vous rappelle immédiatement. Vous êtes où exactement?",
    "Dépannage possible sous 30min. Envoyez votre localisation.",
    "Avez-vous vérifié la batterie? Je peux intervenir rapidement."
  ]
}
```

**SMS client:** "Bonjour, j'aimerais un devis pour mon commodo cassé"
```json
{
  "sentiment": "normal",
  "intention": "devis",
  "priorite": "moyenne",
  "reponses_suggerees": [
    "Bonjour! Quel est le modèle de votre véhicule?",
    "Devis gratuit. Pouvez-vous m'envoyer une photo du commodo?",
    "Pas de problème! Référence pièce et année du véhicule?"
  ]
}
```

**Bénéfices:**
- ✅ Réponse plus rapide clients
- ✅ Ton professionnel constant
- ✅ Priorisation automatique urgences

---

### 5. 📊 ANALYSE PRÉDICTIVE PANNES (PRIORITÉ BASSE)

**Cas d'usage:**
IA analyse historique 1000+ interventions → Détecte patterns:
- "206 phase 1: commodo casse souvent après 150k km"
- "C4 Picasso: problème airbag récurrent modèle 2008"
- "Partner: essuie-glace défaillant saison hiver"

**Technologies:**
- **TensorFlow Lite** - Modèle ML custom
- **On-Device Training** (Android 15 AI SDK)
- **Supabase data** - Historique interventions

**Implémentation:**
```typescript
// src/services/aiPredictiveService.ts
interface PredictionPanne {
  vehicule: string;
  kilometrage: number;
  pannes_probables: {
    panne: string;
    probabilite: number; // 0-1
    delai_estime: string; // "3-6 mois"
  }[];
}

async predictPannes(vehicule: string, km: number, historique: any[]): Promise<PredictionPanne> {
  // Modèle ML entraîné sur données historiques
  const predictions = await tfModel.predict({
    marque: vehicule.marque,
    modele: vehicule.modele,
    annee: vehicule.annee,
    kilometrage: km,
    historique_client: historique
  });

  return predictions;
}
```

**Exemple:**
```json
{
  "vehicule": "Peugeot 206 Phase 1 2004",
  "kilometrage": 145000,
  "pannes_probables": [
    {
      "panne": "Commodo fixe/clignotants",
      "probabilite": 0.78,
      "delai_estime": "3-6 mois",
      "cout_moyen": 280
    },
    {
      "panne": "Contacteur tournant airbag",
      "probabilite": 0.45,
      "delai_estime": "6-12 mois",
      "cout_moyen": 350
    }
  ]
}
```

**Bénéfices:**
- ✅ Maintenance préventive
- ✅ Stock pièces optimisé
- ✅ Confiance client (anticipation)

---

### 6. 🎤 NOTES VOCALES INTELLIGENTES (PRIORITÉ HAUTE)

**Cas d'usage:**
Pendant diagnostic, technicien parle au téléphone:
- "Fuite liquide de frein côté gauche"
- "Câblage brûlé niveau contacteur"
- "Cliente mentionne bruit bizarre depuis 2 semaines"

IA enregistre + transcrit + attache automatiquement à fiche intervention.

**Technologies:**
- **Android MediaRecorder** (capture audio)
- **Speech-to-Text on-device** (Android 15)
- **Auto-save** dès fin enregistrement

**Implémentation:**
```typescript
// src/services/aiVoiceNotesService.ts
interface VoiceNote {
  id: string;
  client_id: string;
  intervention_id: string;
  timestamp: number;
  duree_secondes: number;
  audio_path: string;
  transcription?: string;
  points_cles?: string[]; // Extraits IA
}

async recordNote(clientId: string, interventionId: string): Promise<VoiceNote> {
  // Démarre enregistrement
  const audioPath = await startRecording();

  // À la fin: transcription automatique
  const transcription = await speechToText(audioPath);

  // Extraction points clés (Gemini Nano)
  const pointsCles = await extractKeyPoints(transcription);

  return {
    id: generateId(),
    client_id: clientId,
    intervention_id: interventionId,
    timestamp: Date.now(),
    audio_path: audioPath,
    transcription,
    points_cles: pointsCles
  };
}
```

**Bénéfices:**
- ✅ Capture infos importantes à chaud
- ✅ Historique détaillé diagnostic
- ✅ Cherchable par texte (transcription)

---

## 🛠️ ARCHITECTURE TECHNIQUE

### Android 15 AI APIs

**1. Gemini Nano (On-Device)**
```kotlin
// AICore API (Android 15)
val aiCore = AICore.getInstance(context)
val session = aiCore.createSession(AICore.Model.GEMINI_NANO)

val response = session.prompt(
    text = "Analyse ce diagnostic: ${transcription}",
    context = "Atelier réparation automobile spécialisé COM2000"
)
```

**2. ML Kit (Google)**
```kotlin
// Text Recognition
val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
recognizer.process(inputImage)
    .addOnSuccessListener { visionText ->
        // Texte extrait
    }

// Barcode Scanning
val scanner = BarcodeScanning.getClient()
scanner.process(inputImage)
    .addOnSuccessListener { barcodes ->
        // Codes barres détectés
    }
```

**3. TensorFlow Lite**
```kotlin
// Custom model pièces auto
val interpreter = Interpreter(loadModelFile())
val input = preprocessImage(photo)
val output = Array(1) { FloatArray(NUM_CLASSES) }

interpreter.run(input, output)
val predictions = postprocess(output)
```

### Services TypeScript

**Structure:**
```
src/services/ai/
├── aiVisionService.ts         # Scan pièces (ML Kit + TFLite)
├── aiSpeechService.ts         # Dictée rapports (Speech + Gemini)
├── aiOcrService.ts            # OCR plaques/VIN/OBD (ML Kit)
├── aiSmsAssistantService.ts   # Assistant SMS (Gemini Nano)
├── aiPredictiveService.ts     # Analyse prédictive (TFLite)
├── aiVoiceNotesService.ts     # Notes vocales (Speech-to-Text)
└── aiCore.ts                  # Core API wrapper
```

---

## 📦 DÉPENDANCES À INSTALLER

### NPM Packages
```bash
# TensorFlow Lite
npm install @tensorflow/tfjs
npm install @tensorflow/tfjs-react-native

# ML Kit (via Capacitor plugin)
npm install @capacitor-mlkit/barcode-scanning
npm install @capacitor-mlkit/text-recognition

# Audio Recording
npm install @capacitor/voice-recorder
```

### Android Dependencies
```gradle
// android/app/build.gradle
dependencies {
    // ML Kit
    implementation 'com.google.mlkit:text-recognition:16.0.0'
    implementation 'com.google.mlkit:barcode-scanning:17.2.0'
    implementation 'com.google.mlkit:object-detection:17.0.1'

    // TensorFlow Lite
    implementation 'org.tensorflow:tensorflow-lite:2.14.0'
    implementation 'org.tensorflow:tensorflow-lite-support:0.4.4'

    // Gemini Nano (Android 15 AICore) - Preview
    implementation 'com.google.android.gms:play-services-mlkit-text-recognition:19.0.0'
}
```

---

## 🎯 ROADMAP INTÉGRATION IA

### Phase 1: Fondations (Immédiat) ⚡

**Services à créer:**
1. ✅ **aiVoiceNotesService** - Notes vocales avec transcription
   - Enregistrement audio
   - Speech-to-Text on-device
   - Sauvegarde automatique

2. ✅ **aiOcrService** - OCR plaques immatriculation
   - ML Kit Text Recognition
   - Validation format français
   - Auto-fill fiche client

**Temps estimé:** 2-3 heures

---

### Phase 2: Intelligence Métier (Court terme) 🚀

**Services à créer:**
3. ✅ **aiSpeechService** - Dictée rapports intervention
   - Speech-to-Text continu
   - Détection termes techniques
   - Structure automatique rapport

4. ✅ **aiSmsAssistantService** - Assistant SMS intelligent
   - Analyse sentiment + intention
   - Réponses suggérées contextuelles
   - Priorisation automatique

**Temps estimé:** 4-5 heures

---

### Phase 3: Vision & Prédiction (Moyen terme) 🔮

**Services à créer:**
5. ⏳ **aiVisionService** - Scan intelligent pièces
   - ML Kit Object Detection
   - TensorFlow Lite modèle custom
   - Apprentissage continu

6. ⏳ **aiPredictiveService** - Analyse prédictive pannes
   - Entraînement modèle sur historique
   - Prédictions maintenance préventive
   - Optimisation stock

**Temps estimé:** 8-10 heures (+ entraînement modèle)

---

## 💡 BÉNÉFICES BUSINESS

### Gains de temps
- **Dictée rapports:** 12 min → 3 min = **-75% temps saisie**
- **OCR immatriculation:** 2 min → 10 sec = **-83% temps saisie**
- **Réponses SMS:** 5 min → 30 sec = **-90% temps réponse**

### Qualité service
- ✅ Moins d'erreurs saisie (OCR + dictée)
- ✅ Réponses clients plus rapides (assistant SMS)
- ✅ Traçabilité améliorée (notes vocales)
- ✅ Diagnostics plus précis (scan pièces IA)

### Différenciation
- 🚀 **Premier atelier avec IA intégrée**
- 🚀 **Maintenance prédictive** (anticipation pannes)
- 🚀 **Expérience client premium** (réponses instantanées)

---

## 🧪 TESTS XIAOMI 15

### Vérifier disponibilité Gemini Nano
```kotlin
// Check si Gemini Nano disponible
val aiCore = AICore.getInstance(context)
if (aiCore.isModelAvailable(AICore.Model.GEMINI_NANO)) {
    Log.d("AI", "✅ Gemini Nano disponible on-device")
} else {
    Log.d("AI", "❌ Gemini Nano pas disponible, fallback cloud")
}
```

### Tester performance NPU
```kotlin
// Benchmark inference TensorFlow Lite
val startTime = System.nanoTime()
interpreter.run(input, output)
val inferenceTime = (System.nanoTime() - startTime) / 1_000_000
Log.d("AI", "Inference: ${inferenceTime}ms")
// Target: <100ms pour UX fluide
```

### Vérifier Speech-to-Text on-device
```kotlin
val recognizer = SpeechRecognizer.createOnDeviceRecognizer(context)
if (recognizer != null) {
    Log.d("AI", "✅ Speech-to-Text on-device disponible")
} else {
    Log.d("AI", "❌ Fallback cloud Speech-to-Text")
}
```

---

## 📝 CONFIGURATION REQUISE

### Android Manifest
```xml
<!-- ML Kit -->
<meta-data
    android:name="com.google.mlkit.vision.DEPENDENCIES"
    android:value="ocr,barcode" />

<!-- Auto-download modèles ML Kit -->
<meta-data
    android:name="com.google.android.gms.vision.DEPENDENCIES"
    android:value="ocr,barcode"
    android:autodownload="true" />
```

### Permissions
```xml
<!-- Déjà présentes -->
<uses-permission android:name="android.permission.RECORD_AUDIO" />
<uses-permission android:name="android.permission.CAMERA" />
```

---

## ✅ CONCLUSION

**SUPERIA peut exploiter l'IA Xiaomi 15 pour:**

### Immédiat (Phase 1)
1. ✅ **Notes vocales** intelligentes avec transcription
2. ✅ **OCR plaques** d'immatriculation automatique

### Court terme (Phase 2)
3. ✅ **Dictée rapports** intervention structurée
4. ✅ **Assistant SMS** intelligent avec réponses suggérées

### Moyen terme (Phase 3)
5. ⏳ **Scan pièces** avec IA (reconnaissance modèles)
6. ⏳ **Analyse prédictive** maintenance préventive

**ROI estimé:** **-80% temps saisie** + **Différenciation concurrentielle majeure**

---

**Veux-tu que je code les services IA Phase 1 maintenant?** (Notes vocales + OCR plaques)

*Document créé: 11 Octobre 2025*
