/**
 * 🎤 VOICE RECORDER PLUGIN - Capacitor
 *
 * Enregistrement audio haute qualité pour notes vocales
 * Permission: RECORD_AUDIO
 */

import { registerPlugin } from '@capacitor/core';

export interface RecordingOptions {
  sampleRate?: number; // 44100 par défaut
  channels?: number; // 1 = mono, 2 = stereo
  encoding?: 'aac' | 'mp3' | 'wav'; // Format audio
}

export interface RecordingResult {
  filePath: string; // Chemin fichier audio
  duration: number; // Durée en secondes
  size: number; // Taille en bytes
  mimeType: string;
}

export interface VoiceRecorderPlugin {
  /**
   * Démarrer enregistrement
   */
  startRecording(options?: RecordingOptions): Promise<{ success: boolean }>;

  /**
   * Arrêter enregistrement
   */
  stopRecording(): Promise<RecordingResult>;

  /**
   * Pause enregistrement
   */
  pauseRecording(): Promise<{ success: boolean }>;

  /**
   * Reprendre enregistrement
   */
  resumeRecording(): Promise<{ success: boolean }>;

  /**
   * Vérifier si enregistrement en cours
   */
  isRecording(): Promise<{ recording: boolean }>;

  /**
   * Obtenir durée actuelle (pendant enregistrement)
   */
  getCurrentDuration(): Promise<{ duration: number }>;

  /**
   * Vérifier permission RECORD_AUDIO
   */
  checkPermission(): Promise<{ granted: boolean }>;

  /**
   * Demander permission RECORD_AUDIO
   */
  requestPermission(): Promise<{ granted: boolean }>;
}

const VoiceRecorderPluginNative = registerPlugin<VoiceRecorderPlugin>('VoiceRecorderPlugin', {
  web: () => import('./VoiceRecorderPluginWeb').then(m => new m.VoiceRecorderPluginWeb()),
});

export default VoiceRecorderPluginNative;
