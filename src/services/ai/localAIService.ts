/**
 * 🤖 Service IA Locale via Accessibilité
 * Capture le texte de HyperAI Xiaomi pendant les appels
 * SUPERIA V1.1.150
 */

import AIAccessibility from '@/plugins/AIAccessibilityPlugin';
import { Capacitor } from '@capacitor/core';

export interface AICapture {
  startTime: Date;
  endTime?: Date;
  texts: string[];
  phoneNumber?: string;
}

class LocalAIService {
  private currentCapture: AICapture | null = null;
  private isCapturing = false;

  /**
   * Vérifie si le service d'accessibilité est activé
   */
  async isEnabled(): Promise<boolean> {
    if (!Capacitor.isNativePlatform()) {
      console.log('⚠️ LocalAIService: Web platform, not available');
      return false;
    }

    try {
      const result = await AIAccessibility.isEnabled();
      console.log('🤖 LocalAIService.isEnabled:', result.enabled);
      return result.enabled;
    } catch (error) {
      console.error('❌ Erreur vérification accessibilité:', error);
      return false;
    }
  }

  /**
   * Ouvre les paramètres d'accessibilité
   */
  async openSettings(): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      console.warn('⚠️ openSettings non disponible sur web');
      return;
    }

    try {
      await AIAccessibility.openSettings();
      console.log('⚙️ Paramètres d\'accessibilité ouverts');
    } catch (error) {
      console.error('❌ Erreur ouverture paramètres:', error);
    }
  }

  /**
   * Démarre la capture IA pour un appel
   */
  async startCapture(phoneNumber?: string): Promise<boolean> {
    if (!Capacitor.isNativePlatform()) {
      console.log('⚠️ startCapture non disponible sur web');
      return false;
    }

    if (this.isCapturing) {
      console.warn('⚠️ Capture déjà en cours');
      return false;
    }

    try {
      const enabled = await this.isEnabled();
      if (!enabled) {
        console.warn('⚠️ Service accessibilité non activé');
        return false;
      }

      const result = await AIAccessibility.startCapture();
      if (result.success) {
        this.isCapturing = true;
        this.currentCapture = {
          startTime: new Date(),
          texts: [],
          phoneNumber,
        };
        console.log('▶️ Capture IA démarrée pour:', phoneNumber);
        return true;
      }
      return false;
    } catch (error) {
      console.error('❌ Erreur démarrage capture:', error);
      return false;
    }
  }

  /**
   * Arrête la capture et retourne les résultats
   */
  async stopCapture(): Promise<AICapture | null> {
    if (!this.isCapturing || !this.currentCapture) {
      console.warn('⚠️ Pas de capture en cours');
      return null;
    }

    try {
      const result = await AIAccessibility.stopCapture();

      this.currentCapture.endTime = new Date();
      this.currentCapture.texts = result.texts;

      const capture = { ...this.currentCapture };

      this.isCapturing = false;
      this.currentCapture = null;

      console.log('⏹️ Capture IA terminée:', capture.texts.length, 'textes');
      return capture;
    } catch (error) {
      console.error('❌ Erreur arrêt capture:', error);
      this.isCapturing = false;
      this.currentCapture = null;
      return null;
    }
  }

  /**
   * Récupère les textes capturés en temps réel
   */
  async getCapturedTexts(): Promise<string[]> {
    if (!this.isCapturing) {
      return [];
    }

    try {
      const result = await AIAccessibility.getCapturedTexts();
      return result.texts;
    } catch (error) {
      console.error('❌ Erreur récupération textes:', error);
      return [];
    }
  }

  /**
   * Génère un résumé des textes capturés
   */
  generateSummary(texts: string[]): string {
    if (texts.length === 0) {
      return '';
    }

    // Filtrer les textes courts ou dupliqués
    const filtered = texts
      .filter(t => t.length > 10)
      .filter((t, i, arr) => arr.indexOf(t) === i);

    if (filtered.length === 0) {
      return '';
    }

    // Joindre les textes significatifs
    return `[IA] ${filtered.join(' | ')}`;
  }

  /**
   * État de la capture
   */
  get capturing(): boolean {
    return this.isCapturing;
  }
}

export const localAIService = new LocalAIService();
