/**
 * CALLCOM - Service de gestion d'appels complet
 *
 * Remplace l'écran d'appel natif Android par l'interface Superia.
 * Permet de répondre, refuser, raccrocher, mute, speaker, etc.
 */

import { registerPlugin } from '@capacitor/core';

// Types pour CallCom
export interface CallInfo {
  phoneNumber: string;
  state: number;
  stateString: string;
  isIncoming: boolean;
  duration?: number;
}

export interface AudioState {
  isMuted: boolean;
  route: number;
  isSpeaker: boolean;
  isBluetooth?: boolean;
}

export interface CallEvent {
  event: 'callAdded' | 'callRemoved' | 'callStateChanged' | 'audioStateChanged';
  phoneNumber?: string;
  state?: number;
  stateString?: string;
  isIncoming?: boolean;
  duration?: number;
  isMuted?: boolean;
  route?: number;
  isSpeaker?: boolean;
}

// États d'appel Android
export const CallState = {
  NEW: 0,
  DIALING: 1,
  RINGING: 2,
  HOLDING: 3,
  ACTIVE: 4,
  DISCONNECTED: 7,
  CONNECTING: 9,
  DISCONNECTING: 10,
  SELECT_PHONE_ACCOUNT: 8,
  SIMULATED_RINGING: 11,
  AUDIO_PROCESSING: 12,
} as const;

// Interface du plugin
interface CallComPlugin {
  isDefaultDialer(): Promise<{ isDefault: boolean }>;
  requestDefaultDialer(): Promise<void>;
  getActiveCalls(): Promise<{ calls: CallInfo[]; count: number }>;
  answerCall(): Promise<void>;
  rejectCall(): Promise<void>;
  hangupCall(): Promise<void>;
  toggleHold(): Promise<void>;
  toggleMute(): Promise<void>;
  toggleSpeaker(): Promise<void>;
  getAudioState(): Promise<AudioState>;
  sendDtmf(options: { digit: string }): Promise<void>;
  addListener(
    eventName: 'callEvent',
    listenerFunc: (event: CallEvent) => void
  ): Promise<{ remove: () => void }>;
}

// Enregistrer le plugin
const CallCom = registerPlugin<CallComPlugin>('CallCom');

/**
 * Service CallCom pour gérer les appels depuis React
 */
class CallComService {
  private listeners: Map<string, ((event: CallEvent) => void)[]> = new Map();
  private pluginListener: { remove: () => void } | null = null;

  constructor() {
    this.initListener();
  }

  private async initListener() {
    try {
      this.pluginListener = await CallCom.addListener('callEvent', (event) => {
        console.log('📞 CallCom event:', event);
        this.notifyListeners(event);
      });
    } catch (error) {
      console.error('Erreur init CallCom listener:', error);
    }
  }

  private notifyListeners(event: CallEvent) {
    const eventListeners = this.listeners.get(event.event) || [];
    eventListeners.forEach((listener) => listener(event));

    // Notifier aussi les listeners "all"
    const allListeners = this.listeners.get('all') || [];
    allListeners.forEach((listener) => listener(event));
  }

  // =========================================================
  // GESTION DES LISTENERS
  // =========================================================

  /**
   * Écouter un type d'événement spécifique
   */
  on(
    eventType: 'callAdded' | 'callRemoved' | 'callStateChanged' | 'audioStateChanged' | 'all',
    callback: (event: CallEvent) => void
  ): () => void {
    const listeners = this.listeners.get(eventType) || [];
    listeners.push(callback);
    this.listeners.set(eventType, listeners);

    // Retourner une fonction pour se désinscrire
    return () => {
      const currentListeners = this.listeners.get(eventType) || [];
      const index = currentListeners.indexOf(callback);
      if (index > -1) {
        currentListeners.splice(index, 1);
        this.listeners.set(eventType, currentListeners);
      }
    };
  }

  // =========================================================
  // VÉRIFICATION DEFAULT DIALER
  // =========================================================

  /**
   * Vérifier si Superia est le gestionnaire d'appels par défaut
   */
  async isDefaultDialer(): Promise<boolean> {
    try {
      const result = await CallCom.isDefaultDialer();
      return result.isDefault;
    } catch (error) {
      console.error('Erreur isDefaultDialer:', error);
      return false;
    }
  }

  /**
   * Demander à devenir le gestionnaire d'appels par défaut
   */
  async requestDefaultDialer(): Promise<void> {
    try {
      await CallCom.requestDefaultDialer();
    } catch (error) {
      console.error('Erreur requestDefaultDialer:', error);
      throw error;
    }
  }

  // =========================================================
  // GESTION DES APPELS
  // =========================================================

  /**
   * Obtenir les appels actifs
   */
  async getActiveCalls(): Promise<CallInfo[]> {
    try {
      const result = await CallCom.getActiveCalls();
      return result.calls;
    } catch (error) {
      console.error('Erreur getActiveCalls:', error);
      return [];
    }
  }

  /**
   * Répondre à l'appel entrant
   */
  async answerCall(): Promise<boolean> {
    try {
      await CallCom.answerCall();
      console.log('📞 Appel répondu');
      return true;
    } catch (error) {
      console.error('Erreur answerCall:', error);
      return false;
    }
  }

  /**
   * Refuser l'appel entrant
   */
  async rejectCall(): Promise<boolean> {
    try {
      await CallCom.rejectCall();
      console.log('❌ Appel refusé');
      return true;
    } catch (error) {
      console.error('Erreur rejectCall:', error);
      return false;
    }
  }

  /**
   * Raccrocher l'appel en cours
   */
  async hangupCall(): Promise<boolean> {
    try {
      await CallCom.hangupCall();
      console.log('📴 Appel raccroché');
      return true;
    } catch (error) {
      console.error('Erreur hangupCall:', error);
      return false;
    }
  }

  /**
   * Mettre en attente / reprendre
   */
  async toggleHold(): Promise<boolean> {
    try {
      await CallCom.toggleHold();
      return true;
    } catch (error) {
      console.error('Erreur toggleHold:', error);
      return false;
    }
  }

  // =========================================================
  // CONTRÔLE AUDIO
  // =========================================================

  /**
   * Activer/désactiver le mute
   */
  async toggleMute(): Promise<boolean> {
    try {
      await CallCom.toggleMute();
      return true;
    } catch (error) {
      console.error('Erreur toggleMute:', error);
      return false;
    }
  }

  /**
   * Activer/désactiver le haut-parleur
   */
  async toggleSpeaker(): Promise<boolean> {
    try {
      await CallCom.toggleSpeaker();
      return true;
    } catch (error) {
      console.error('Erreur toggleSpeaker:', error);
      return false;
    }
  }

  /**
   * Obtenir l'état audio actuel
   */
  async getAudioState(): Promise<AudioState | null> {
    try {
      return await CallCom.getAudioState();
    } catch (error) {
      console.error('Erreur getAudioState:', error);
      return null;
    }
  }

  /**
   * Envoyer un DTMF (touche clavier)
   */
  async sendDtmf(digit: string): Promise<boolean> {
    try {
      await CallCom.sendDtmf({ digit });
      return true;
    } catch (error) {
      console.error('Erreur sendDtmf:', error);
      return false;
    }
  }

  // =========================================================
  // UTILITAIRES
  // =========================================================

  /**
   * Obtenir le libellé d'un état d'appel
   */
  getStateLabel(state: number): string {
    switch (state) {
      case CallState.NEW:
        return 'Nouveau';
      case CallState.DIALING:
        return 'Numérotation...';
      case CallState.RINGING:
        return 'Sonnerie';
      case CallState.HOLDING:
        return 'En attente';
      case CallState.ACTIVE:
        return 'En cours';
      case CallState.DISCONNECTED:
        return 'Terminé';
      case CallState.CONNECTING:
        return 'Connexion...';
      case CallState.DISCONNECTING:
        return 'Déconnexion...';
      default:
        return 'Inconnu';
    }
  }

  /**
   * Formater la durée d'un appel
   */
  formatDuration(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
}

// Export singleton
export const callComService = new CallComService();
