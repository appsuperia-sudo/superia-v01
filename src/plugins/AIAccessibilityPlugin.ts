/**
 * 🤖 Plugin Capacitor pour le Service d'Accessibilité IA
 * Interface TypeScript pour AIAccessibilityService.java
 * SUPERIA V1.1.150
 */

import { registerPlugin } from '@capacitor/core';

export interface AIAccessibilityPlugin {
  /**
   * Vérifie si le service d'accessibilité est activé
   */
  isEnabled(): Promise<{ enabled: boolean }>;

  /**
   * Ouvre les paramètres d'accessibilité Android
   */
  openSettings(): Promise<void>;

  /**
   * Démarre la capture de texte IA
   */
  startCapture(): Promise<{ success: boolean }>;

  /**
   * Arrête la capture et retourne les textes capturés
   */
  stopCapture(): Promise<{ texts: string[] }>;

  /**
   * Récupère les textes capturés sans arrêter
   */
  getCapturedTexts(): Promise<{ texts: string[] }>;
}

// Web fallback (non supporté sur web)
class AIAccessibilityWeb implements AIAccessibilityPlugin {
  async isEnabled(): Promise<{ enabled: boolean }> {
    console.warn('⚠️ AIAccessibility non supporté sur web');
    return { enabled: false };
  }

  async openSettings(): Promise<void> {
    console.warn('⚠️ AIAccessibility.openSettings non supporté sur web');
  }

  async startCapture(): Promise<{ success: boolean }> {
    console.warn('⚠️ AIAccessibility.startCapture non supporté sur web');
    return { success: false };
  }

  async stopCapture(): Promise<{ texts: string[] }> {
    console.warn('⚠️ AIAccessibility.stopCapture non supporté sur web');
    return { texts: [] };
  }

  async getCapturedTexts(): Promise<{ texts: string[] }> {
    console.warn('⚠️ AIAccessibility.getCapturedTexts non supporté sur web');
    return { texts: [] };
  }
}

const AIAccessibility = registerPlugin<AIAccessibilityPlugin>('AIAccessibility', {
  web: () => Promise.resolve(new AIAccessibilityWeb()),
});

export default AIAccessibility;
