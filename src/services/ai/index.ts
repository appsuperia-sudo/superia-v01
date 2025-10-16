/**
 * AI SERVICES SUPERIA V1.1
 * ========================
 * Export central de tous les services IA Android 15
 *
 * Services disponibles:
 * - aiCore: Interface unifiée Gemini Nano + ML Kit
 * - aiVoiceNotesService: Notes vocales intelligentes
 * - aiOcrService: OCR plaques, VIN, codes OBD
 * - aiCallAnalysisService: Identification appelant multi-source
 * - aiConversationSummaryService: Résumé appel + tarification
 * - aiSmsAnalysisService: Analyse SMS individuelle
 * - aiSmsContextService: Contexte SMS agrégé
 * - aiVisionService: Reconnaissance pièces (ML Kit)
 * - aiPredictiveService: Analyse prédictive maintenance
 */

// Core
export { aiCore } from './aiCore';
export type { AIPromptResult, AIPromptOptions } from './aiCore';

// Voice
export { aiVoiceNotesService } from './aiVoiceNotesService';
export type { VoiceNote, VoiceNoteOptions } from './aiVoiceNotesService';

// OCR
export { aiOcrService } from './aiOcrService';
export type { OcrResult, OcrType } from './aiOcrService';

// Call Management
export { aiCallAnalysisService } from './aiCallAnalysisService';
export type {
  CallerIdentification,
  CallerContext,
  CallerType
} from './aiCallAnalysisService';

export { aiConversationSummaryService } from './aiConversationSummaryService';
export type {
  ConversationSummary,
  ConversationData,
  TarifConfig
} from './aiConversationSummaryService';

// SMS Intelligence
export { aiSmsAnalysisService } from './aiSmsAnalysisService';
export type { SMS, SmsAnalysisResult } from './aiSmsAnalysisService';

export { aiSmsContextService } from './aiSmsContextService';
export type {
  SmsTimeline,
  SmsTimelineEvent,
  NewSmsCheckResult
} from './aiSmsContextService';

// Vision
export { aiVisionService } from './aiVisionService';
export type {
  VisionScanResult,
  ScanOptions
} from './aiVisionService';

// Predictive
export { aiPredictiveService } from './aiPredictiveService';
export type {
  PredictiveAnalysis,
  HistoricalData
} from './aiPredictiveService';

/**
 * WORKFLOW COMPLET GESTION APPEL
 * ==============================
 *
 * 1. APPEL ENTRANT (PhoneStaticReceiver détecte)
 *    ↓
 * 2. aiCallAnalysisService.identifyCaller(phoneNumber)
 *    - Recherche multi-source (Supabase → Google Contacts)
 *    - Construit contexte complet
 *    ↓
 * 3. aiSmsContextService.enrichCallerContext(clientId)
 *    - Ajoute historique SMS
 *    - Statut commodo actuel
 *    - Issues urgents non résolus
 *    ↓
 * 4. PENDANT APPEL: Transcription temps réel (HyperOS 2)
 *    - OU aiVoiceNotesService.startRecording() + SpeechRecognition
 *    ↓
 * 5. FIN APPEL: aiConversationSummaryService.generateSummary()
 *    - Extraction infos (véhicule, panne, préférence)
 *    - Génération référence com XXXX
 *    - Calcul tarification EXACTE
 *    - Génération SMS approprié
 *    ↓
 * 6. POPUP VALIDATION
 *    - Résumé modifiable
 *    - SMS modifiable
 *    - Boutons: Valider / Modifier / Annuler
 *    ↓
 * 7. VALIDATION:
 *    - Sauvegarde intervention Supabase
 *    - Envoi SMS (si validé)
 *    - Création RDV si nécessaire
 *
 *
 * WORKFLOW SMS INTELLIGENCE
 * =========================
 *
 * 1. BOUTON "Vérifier nouveaux SMS"
 *    ↓
 * 2. aiSmsContextService.checkNewSMS()
 *    - Récupère SMS depuis dernière vérification
 *    ↓
 * 3. aiSmsAnalysisService.analyzeBatch(smsList)
 *    - Détecte statut commodo
 *    - Analyse urgence + sentiment
 *    - Extrait infos techniques
 *    ↓
 * 4. AFFICHAGE RÉSULTATS
 *    - Liste SMS importants
 *    - Actions suggérées
 *    - Mise à jour contexte clients
 *
 *
 * WORKFLOW SCAN PIÈCE
 * ===================
 *
 * 1. BOUTON "Scanner pièce"
 *    ↓
 * 2. aiVisionService.scanPiece({ detectionType: 'auto' })
 *    - Capture photo
 *    - Auto-détection type (commodo/défaut)
 *    ↓
 * 3. Si commodo:
 *    - aiOcrService.scanReference() pour référence
 *    - ML Kit + IA pour identification
 *    - Évaluation état général
 *
 * 4. Si défaut:
 *    - ML Kit + IA pour détecter anomalies
 *    - Classification sévérité
 *    - Recommandations réparation
 *    ↓
 * 5. SAUVEGARDE
 *    - Image Supabase Storage
 *    - Métadonnées vision_scans table
 *    - Attaché à intervention si contexte
 *
 *
 * WORKFLOW PRÉDICTIF
 * ==================
 *
 * 1. AVANT APPEL CLIENT (automatique)
 *    ↓
 * 2. aiPredictiveService.analyzePanneRisk(clientId)
 *    - Analyse historique interventions
 *    - Calcul probabilité panne future
 *    - Détection patterns récurrents
 *    ↓
 * 3. AFFICHAGE CONTEXTE APPEL
 *    - Badge risque (low/medium/high/critical)
 *    - Recommandations maintenance préventive
 *    - Durée vie estimée pièce actuelle
 *    ↓
 * 4. SI RISQUE HIGH/CRITICAL:
 *    - Suggestion proactive maintenance
 *    - Devis préventif automatique
 *    - SMS proactif au client
 */
