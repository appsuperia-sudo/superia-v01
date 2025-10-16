/**
 * 🎙️ SPEECH RECOGNITION PLUGIN - Capacitor
 *
 * Reconnaissance vocale on-device (Android 15)
 * Permission: RECORD_AUDIO
 */

import { registerPlugin } from '@capacitor/core';

export interface SpeechRecognitionOptions {
  language?: string; // 'fr-FR' par défaut
  maxResults?: number; // Nombre résultats max
  partialResults?: boolean; // Résultats intermédiaires
  continuous?: boolean; // Mode continu
  offlineMode?: boolean; // On-device uniquement (Android 15)
}

export interface SpeechRecognitionResult {
  transcript: string; // Texte reconnu
  confidence: number; // 0-1
  isFinal: boolean; // Final ou partiel
  alternatives?: string[]; // Alternatives possibles
}

export interface SpeechRecognitionPlugin {
  /**
   * Démarrer reconnaissance vocale
   */
  startListening(options?: SpeechRecognitionOptions): Promise<{ success: boolean }>;

  /**
   * Arrêter reconnaissance
   */
  stopListening(): Promise<{ success: boolean }>;

  /**
   * Vérifier si écoute en cours
   */
  isListening(): Promise<{ listening: boolean }>;

  /**
   * Vérifier disponibilité on-device (Android 15)
   */
  isOnDeviceAvailable(): Promise<{ available: boolean }>;

  /**
   * Télécharger modèle langue (si nécessaire)
   */
  downloadLanguageModel(options: { language: string }): Promise<{ success: boolean }>;
}

const SpeechRecognitionPluginNative = registerPlugin<SpeechRecognitionPlugin>(
  'SpeechRecognitionPlugin',
  {
    web: () => import('./SpeechRecognitionPluginWeb').then(m => new m.SpeechRecognitionPluginWeb()),
  }
);

export default SpeechRecognitionPluginNative;
