/**
 * 🔊 Service de Lecture Vocale SMS (Text-to-Speech)
 * SUPERIA V1.1.150 - Lit automatiquement les SMS entrants
 */

import { voiceService } from './voiceService';
import SMSReceiver, { SMSReceivedEvent } from '@/plugins/SMSReceiver';
import { clientService } from './clientService';
import { Capacitor } from '@capacitor/core';
import { localStorageService } from './localStorageService';

export interface SMSTTSConfig {
  enabled: boolean;
  readSenderName: boolean;    // Lire le nom de l'expéditeur si connu
  readFullMessage: boolean;   // Lire le message complet ou résumé
  maxMessageLength: number;   // Longueur max avant troncature
  voiceRate: number;          // Vitesse de lecture (0.5 - 2.0)
  voicePitch: number;         // Tonalité (0.5 - 2.0)
}

const DEFAULT_CONFIG: SMSTTSConfig = {
  enabled: true,
  readSenderName: true,
  readFullMessage: true,
  maxMessageLength: 200,
  voiceRate: 1.0,
  voicePitch: 1.0,
};

const CONFIG_KEY = 'sms_tts_config';

class SMSTTSService {
  private config: SMSTTSConfig = DEFAULT_CONFIG;
  private listenerRemove: (() => void) | null = null;
  private isInitialized = false;

  /**
   * Initialise le service TTS SMS
   */
  async initialize(): Promise<boolean> {
    console.log('🔊 SMSTTSService.initialize...');

    // Charger config sauvegardée
    const savedConfig = localStorageService.get<SMSTTSConfig>(CONFIG_KEY);
    if (savedConfig) {
      this.config = { ...DEFAULT_CONFIG, ...savedConfig };
    }

    // Initialiser voiceService si pas déjà fait
    if (!voiceService.initialized) {
      voiceService.initialize();
    }

    // Ne pas démarrer sur web
    if (!Capacitor.isNativePlatform()) {
      console.log('⚠️ SMSTTSService: Web platform, skipping native listener');
      this.isInitialized = true;
      return true;
    }

    // Démarrer écoute SMS
    try {
      const result = await SMSReceiver.startSMSListener();
      console.log('📩 SMS Listener pour TTS:', result);

      // Écouter événements SMS
      const listener = await SMSReceiver.addListener('smsReceived', (event) => {
        this.handleSMSReceived(event);
      });
      this.listenerRemove = listener.remove;

      this.isInitialized = true;
      console.log('✅ SMSTTSService initialisé');
      return true;
    } catch (error) {
      console.error('❌ Erreur initialisation SMSTTSService:', error);
      return false;
    }
  }

  /**
   * Gère la réception d'un SMS
   */
  private async handleSMSReceived(event: SMSReceivedEvent): Promise<void> {
    console.log('📩 SMS reçu pour TTS:', event.phoneNumber);

    if (!this.config.enabled) {
      console.log('🔇 TTS SMS désactivé');
      return;
    }

    try {
      // Chercher le nom du client
      let senderName = event.phoneNumber;
      if (this.config.readSenderName) {
        const clients = await clientService.search(event.phoneNumber);
        if (clients.length > 0) {
          senderName = clients[0].prenom
            ? `${clients[0].prenom} ${clients[0].nom}`
            : clients[0].nom;
        }
      }

      // Préparer le message à lire
      let messageToRead = event.message;
      if (!this.config.readFullMessage || messageToRead.length > this.config.maxMessageLength) {
        messageToRead = messageToRead.substring(0, this.config.maxMessageLength) + '...';
      }

      // Construire le texte complet
      const textToSpeak = `Nouveau SMS de ${senderName}. ${messageToRead}`;

      console.log('🔊 Lecture TTS:', textToSpeak);

      // Lire avec TTS
      await voiceService.speak(textToSpeak, {
        rate: this.config.voiceRate,
        pitch: this.config.voicePitch,
      });

      console.log('✅ SMS lu avec succès');
    } catch (error) {
      console.error('❌ Erreur lecture TTS SMS:', error);
    }
  }

  /**
   * Active/désactive la lecture TTS
   */
  setEnabled(enabled: boolean): void {
    this.config.enabled = enabled;
    this.saveConfig();
    console.log(`🔊 TTS SMS ${enabled ? 'activé' : 'désactivé'}`);
  }

  /**
   * Met à jour la configuration
   */
  updateConfig(config: Partial<SMSTTSConfig>): void {
    this.config = { ...this.config, ...config };
    this.saveConfig();
    console.log('🔊 Config TTS SMS mise à jour:', this.config);
  }

  /**
   * Récupère la configuration actuelle
   */
  getConfig(): SMSTTSConfig {
    return { ...this.config };
  }

  /**
   * Sauvegarde la configuration
   */
  private saveConfig(): void {
    localStorageService.set(CONFIG_KEY, this.config);
  }

  /**
   * Test de lecture TTS
   */
  async testTTS(message: string = "Ceci est un test de lecture vocale SMS"): Promise<void> {
    console.log('🔊 Test TTS:', message);
    await voiceService.speak(message, {
      rate: this.config.voiceRate,
      pitch: this.config.voicePitch,
    });
  }

  /**
   * Arrête le service
   */
  stop(): void {
    if (this.listenerRemove) {
      this.listenerRemove();
      this.listenerRemove = null;
    }
    this.isInitialized = false;
    console.log('🔊 SMSTTSService arrêté');
  }

  /**
   * Getter
   */
  get initialized(): boolean {
    return this.isInitialized;
  }

  get enabled(): boolean {
    return this.config.enabled;
  }
}

export const smsTTSService = new SMSTTSService();
