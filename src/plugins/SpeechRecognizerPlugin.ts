/**
 * 🎤 SPEECH RECOGNIZER PLUGIN - Transcription vocale native Android
 *
 * Plugin Capacitor pour transcription temps réel des appels
 * Utilise Android SpeechRecognizer (local, gratuit, offline capable)
 */

import { registerPlugin } from '@capacitor/core';

export interface SpeechRecognizerPlugin {
  /**
   * Démarre l'écoute et la transcription
   */
  startListening(): Promise<void>;

  /**
   * Arrête l'écoute et retourne transcription complète
   */
  stopListening(): Promise<{ transcription: string; success: boolean }>;

  /**
   * Vérifie si reconnaissance vocale disponible
   */
  isAvailable(): Promise<{ available: boolean }>;
}

export interface TranscriptionResult {
  transcription: string;
  isFinal: boolean;
  fullTranscription?: string;
  matches?: string[];
}

export interface TranscriptionError {
  error: string;
  code: number;
}

const SpeechRecognizer = registerPlugin<SpeechRecognizerPlugin>('SpeechRecognizerPlugin', {
  web: () => import('./web/SpeechRecognizerWeb').then(m => new m.SpeechRecognizerWeb()),
});

export default SpeechRecognizer;
