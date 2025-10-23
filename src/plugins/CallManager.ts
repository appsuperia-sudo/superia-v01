/**
 * WRAPPER TYPESCRIPT POUR PLUGIN NATIF ANDROID
 * Interface JavaScript pour CallManagerPlugin.java
 */

import { registerPlugin } from '@capacitor/core';

export interface CallManagerPlugin {
  /**
   * Démarrer écoute des appels
   */
  startCallListener(): Promise<{ success: boolean; message: string }>;

  /**
   * Arrêter écoute des appels
   */
  stopCallListener(): Promise<{ success: boolean; message: string }>;

  /**
   * Activer/désactiver haut-parleur
   */
  setSpeakerphoneOn(options: { enabled: boolean }): Promise<{
    success: boolean;
    speakerphoneOn: boolean;
  }>;

  /**
   * Vérifier si haut-parleur activé
   */
  isSpeakerphoneOn(): Promise<{ speakerphoneOn: boolean }>;

  /**
   * Récupérer infos Caller ID enrichies
   */
  getCallerInfo(options: { phoneNumber: string }): Promise<CallerInfo>;

  /**
   * Écouter événements changement état appel
   */
  addListener(
    eventName: 'callStateChanged',
    listenerFunc: (event: CallStateEvent) => void
  ): Promise<{ remove: () => void }>;
}

export interface CallStateEvent {
  state: 'ringing' | 'offhook' | 'idle';
  phoneNumber: string;
  direction: 'incoming' | 'outgoing';
  timestamp: number;
  callerName?: string;          // Nom enrichi (Contacts ou Google)
  callerPhotoUri?: string;      // Photo/logo URI
  callerSource?: 'contacts' | 'google' | 'unknown';
  isSpam?: boolean;             // Détecté comme spam par Android/Google
  spamConfidence?: number;      // Niveau de confiance du spam (0-1)
}

export interface CallerInfo {
  phoneNumber: string;
  name?: string;
  photoUri?: string;
  source: 'contacts' | 'google' | 'unknown';
  isSpam?: boolean;
  spamConfidence?: number;
}

const CallManager = registerPlugin<CallManagerPlugin>('CallManager', {
  web: () => import('./CallManagerWeb').then((m) => new m.CallManagerWeb()),
});

export default CallManager;
