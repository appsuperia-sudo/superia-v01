/**
 * 🎤 Types pour Assistant Vocal Mains Libres
 * SUPERIA V1.0 - Mode God Activated
 */

export type VoiceCommandType =
  | 'search_client'      // "cherche client Dupont"
  | 'create_intervention' // "crée intervention Peugeot 308"
  | 'send_sms'           // "envoie SMS à client"
  | 'show_planning'      // "affiche planning"
  | 'check_stock'        // "vérifie stock"
  | 'create_facture'     // "crée facture"
  | 'unknown';           // Commande non reconnue

export interface VoiceCommand {
  type: VoiceCommandType;
  raw: string;           // Texte brut reconnu
  confidence: number;    // Score de confiance (0-1)
  params: Record<string, string | number | boolean>; // Paramètres extraits
  timestamp: Date;
}

export interface VoiceRecognitionConfig {
  continuous: boolean;      // Écoute continue
  interimResults: boolean;  // Résultats intermédiaires
  lang: string;             // Langue ('fr-FR')
  maxAlternatives: number;  // Nombre d'alternatives
  wakeWord: string;         // Mot d'activation ("Hey Superia")
  commandTimeout: number;   // Timeout commande (ms)
}

export interface VoiceResponse {
  text: string;             // Texte à prononcer
  action?: () => void;      // Action à exécuter
  data?: unknown;           // Données retournées
}

export interface VoiceFeedback {
  type: 'listening' | 'processing' | 'speaking' | 'idle' | 'error';
  message?: string;
  confidence?: number;
}

export interface SpeechSynthesisConfig {
  lang: string;
  pitch: number;      // 0-2 (1 = normal)
  rate: number;       // 0.1-10 (1 = normal)
  volume: number;     // 0-1
  voiceName?: string; // Nom de la voix préférée
}

// Patterns de commandes vocales
export const VOICE_COMMAND_PATTERNS = {
  search_client: [
    /cherche\s+client\s+(.+)/i,
    /trouve\s+client\s+(.+)/i,
    /recherche\s+(.+)/i,
  ],
  create_intervention: [
    /crée?\s+intervention\s+(.+)/i,
    /nouvelle?\s+intervention\s+(.+)/i,
    /ajoute?\s+intervention\s+(.+)/i,
  ],
  send_sms: [
    /envoie?\s+sms\s+(à\s+)?(.+)/i,
    /message\s+(.+)/i,
  ],
  show_planning: [
    /affiche?\s+planning/i,
    /montre?\s+planning/i,
    /planning/i,
  ],
  check_stock: [
    /vérifie?\s+stock\s+(.+)/i,
    /stock\s+(.+)/i,
  ],
  create_facture: [
    /crée?\s+facture\s+(.+)/i,
    /nouvelle?\s+facture\s+(.+)/i,
  ],
} as const;

// Messages de feedback vocal
export const VOICE_MESSAGES = {
  wake_detected: "Oui, je vous écoute",
  listening: "Je vous écoute...",
  processing: "Je traite votre demande...",
  command_executed: "Commande exécutée",
  command_failed: "Désolé, je n'ai pas pu exécuter cette commande",
  not_understood: "Je n'ai pas compris votre commande",
  search_result: (count: number) => `J'ai trouvé ${count} résultat${count > 1 ? 's' : ''}`,
  created: (type: string) => `${type} créé avec succès`,
} as const;
