/**
 * 🔊 AUDIO INTELLIGENT SERVICE
 *
 * Gestion intelligente volume sonnerie
 * - Force volume MAX pendant heures ouvrables si téléphone en silencieux
 * - Heures: 9h-19h Lun-Ven (avec marge 10min avant, 5min après)
 * - Restaure paramètres après appel
 */

import { localStorageService } from '@/services/localStorageService';
import AudioPlugin, { type AudioSettings } from '@/plugins/AudioPlugin';
import { Capacitor } from '@capacitor/core';

export interface BusinessHoursConfig {
  enabled: boolean;
  startHour: number; // 9
  endHour: number; // 19
  marginBeforeMin: number; // 10
  marginAfterMin: number; // 5
  workingDays: number[]; // [1, 2, 3, 4, 5] = Lun-Ven
}

class AudioIntelligentService {
  private isNative: boolean = false;
  private savedSettings: AudioSettings | null = null;
  private isForced: boolean = false;

  private config: BusinessHoursConfig = {
    enabled: true,
    startHour: 9,
    endHour: 19,
    marginBeforeMin: 10,
    marginAfterMin: 5,
    workingDays: [1, 2, 3, 4, 5], // Lun-Ven
  };

  constructor() {
    this.isNative = Capacitor.isNativePlatform();
    console.log('[AudioIntelligent] Mode:', this.isNative ? 'NATIVE' : 'WEB');

    // Charger config depuis localStorage
    this.loadConfig();
  }

  // ===========================
  // CONFIGURATION
  // ===========================

  getConfig(): BusinessHoursConfig {
    return { ...this.config };
  }

  updateConfig(updates: Partial<BusinessHoursConfig>) {
    this.config = { ...this.config, ...updates };
    this.saveConfig();
    console.log('[AudioIntelligent] Config mise à jour:', this.config);
  }

  private loadConfig() {
    try {
      const saved = localStorageService.get<Partial<BusinessHoursConfig>>('superia_audio_config');
      if (saved) {
        this.config = { ...this.config, ...saved };
        console.log('[AudioIntelligent] Config chargée:', this.config);
      }
    } catch (error) {
      console.error('[AudioIntelligent] Error loading config:', error);
    }
  }

  private saveConfig() {
    try {
      localStorageService.set('superia_audio_config', this.config);
    } catch (error) {
      console.error('[AudioIntelligent] Error saving config:', error);
    }
  }

  // ===========================
  // HEURES OUVRABLES
  // ===========================

  /**
   * Vérifier si on est dans les heures ouvrables (avec marges)
   */
  isBusinessHours(date: Date = new Date()): boolean {
    if (!this.config.enabled) return false;

    // Vérifier jour de la semaine (0 = Dimanche, 1 = Lundi, etc.)
    const dayOfWeek = date.getDay();
    if (!this.config.workingDays.includes(dayOfWeek)) {
      return false;
    }

    // Calculer limites avec marges
    const startHourWithMargin = this.config.startHour;
    const startMinWithMargin = -this.config.marginBeforeMin; // 8h50 = 9h - 10min

    const endHourWithMargin = this.config.endHour;
    const endMinWithMargin = this.config.marginAfterMin; // 19h05 = 19h + 5min

    // Heure actuelle en minutes depuis minuit
    const currentMinutes = date.getHours() * 60 + date.getMinutes();

    // Heures ouvrables en minutes depuis minuit
    const startMinutes = startHourWithMargin * 60 + startMinWithMargin;
    const endMinutes = endHourWithMargin * 60 + endMinWithMargin;

    const isInRange = currentMinutes >= startMinutes && currentMinutes <= endMinutes;

    console.log(
      `[AudioIntelligent] Business hours check: ${date.toLocaleTimeString()} = ${isInRange} ` +
      `(range: ${Math.floor(startMinutes / 60)}h${startMinutes % 60} - ${Math.floor(endMinutes / 60)}h${endMinutes % 60})`
    );

    return isInRange;
  }

  /**
   * Obtenir prochaine ouverture
   */
  getNextBusinessOpen(): Date {
    const now = new Date();
    let next = new Date(now);

    // Si on est déjà dans les heures ouvrables, retourner maintenant
    if (this.isBusinessHours(now)) {
      return now;
    }

    // Sinon chercher prochaine ouverture (max 7 jours)
    for (let i = 0; i < 7; i++) {
      next.setDate(next.getDate() + (i === 0 ? 0 : 1));
      next.setHours(this.config.startHour - 1, 60 - this.config.marginBeforeMin, 0, 0);

      if (this.isBusinessHours(next)) {
        return next;
      }
    }

    return next;
  }

  // ===========================
  // GESTION AUDIO
  // ===========================

  /**
   * Vérifier si le téléphone est en mode silencieux
   */
  async isSilent(): Promise<boolean> {
    if (!this.isNative) return false;

    try {
      const settings = await AudioPlugin.getAudioSettings();
      return settings.ringerMode === 'silent' || settings.ringerMode === 'vibrate';
    } catch (error) {
      console.error('[AudioIntelligent] Error checking silent:', error);
      return false;
    }
  }

  /**
   * Forcer volume MAX si en heures ouvrables et téléphone silencieux
   */
  async handleIncomingCall(): Promise<boolean> {
    if (!this.isNative) {
      console.log('[AudioIntelligent] Mode web, skip');
      return false;
    }

    try {
      // Vérifier si heures ouvrables
      if (!this.isBusinessHours()) {
        console.log('[AudioIntelligent] Hors heures ouvrables, pas de modification audio');
        return false;
      }

      // Vérifier si téléphone silencieux
      const silent = await this.isSilent();
      if (!silent) {
        console.log('[AudioIntelligent] Téléphone déjà sonore, pas de modification');
        return false;
      }

      // Forcer volume MAX
      console.log('[AudioIntelligent] 🔊 Force volume MAX (heures ouvrables)');

      const { success, previous } = await AudioPlugin.forceRingerMax();

      if (success) {
        this.savedSettings = previous;
        this.isForced = true;

        console.log('[AudioIntelligent] ✅ Volume forcé MAX, paramètres sauvegardés');
      }

      return success;
    } catch (error) {
      console.error('[AudioIntelligent] Error handling incoming call:', error);
      return false;
    }
  }

  /**
   * Restaurer paramètres audio après appel
   */
  async handleCallEnded(): Promise<boolean> {
    if (!this.isNative) return false;

    if (!this.isForced || !this.savedSettings) {
      console.log('[AudioIntelligent] Aucune restauration nécessaire');
      return false;
    }

    try {
      console.log('[AudioIntelligent] 🔇 Restauration paramètres audio');

      const { success } = await AudioPlugin.restoreAudioSettings(this.savedSettings);

      if (success) {
        this.savedSettings = null;
        this.isForced = false;

        console.log('[AudioIntelligent] ✅ Paramètres restaurés');
      }

      return success;
    } catch (error) {
      console.error('[AudioIntelligent] Error restoring audio:', error);
      return false;
    }
  }

  /**
   * Forcer volume MAX manuellement (pour test ou urgence)
   */
  async forceRingerMaxNow(): Promise<boolean> {
    if (!this.isNative) return false;

    try {
      const { success, previous } = await AudioPlugin.forceRingerMax();

      if (success) {
        this.savedSettings = previous;
        this.isForced = true;
        console.log('[AudioIntelligent] ✅ Volume forcé MAX manuellement');
      }

      return success;
    } catch (error) {
      console.error('[AudioIntelligent] Error forcing ringer:', error);
      return false;
    }
  }

  /**
   * Restaurer paramètres manuellement
   */
  async restoreNow(): Promise<boolean> {
    return await this.handleCallEnded();
  }

  // ===========================
  // STATISTIQUES
  // ===========================

  /**
   * Obtenir état actuel
   */
  async getStatus(): Promise<{
    isBusinessHours: boolean;
    isSilent: boolean;
    isForced: boolean;
    nextBusinessOpen: Date;
    currentSettings?: AudioSettings;
  }> {
    const isBusinessHoursNow = this.isBusinessHours();
    const silent = await this.isSilent();
    const nextBusinessOpen = this.getNextBusinessOpen();

    let currentSettings: AudioSettings | undefined;

    if (this.isNative) {
      try {
        currentSettings = await AudioPlugin.getAudioSettings();
      } catch (error) {
        console.error('[AudioIntelligent] Error getting current settings:', error);
      }
    }

    return {
      isBusinessHours: isBusinessHoursNow,
      isSilent: silent,
      isForced: this.isForced,
      nextBusinessOpen,
      currentSettings,
    };
  }
}

export const audioIntelligentService = new AudioIntelligentService();
export default audioIntelligentService;
