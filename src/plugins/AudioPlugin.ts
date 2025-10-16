/**
 * 🔊 AUDIO PLUGIN - Capacitor
 *
 * Gestion intelligente paramètres audio Android
 * Permission: MODIFY_AUDIO_SETTINGS
 */

import { registerPlugin } from '@capacitor/core';

export interface AudioSettings {
  ringerMode: 'silent' | 'vibrate' | 'normal';
  ringerVolume: number; // 0-15
  mediaVolume: number;
  alarmVolume: number;
}

export interface AudioPlugin {
  /**
   * Obtenir paramètres audio actuels
   */
  getAudioSettings(): Promise<AudioSettings>;

  /**
   * Forcer mode sonnerie + volume MAX
   */
  forceRingerMax(): Promise<{ success: boolean; previous: AudioSettings }>;

  /**
   * Restaurer paramètres audio précédents
   */
  restoreAudioSettings(settings: AudioSettings): Promise<{ success: boolean }>;

  /**
   * Définir mode sonnerie
   */
  setRingerMode(options: { mode: 'silent' | 'vibrate' | 'normal' }): Promise<{ success: boolean }>;

  /**
   * Définir volume sonnerie (0-15)
   */
  setRingerVolume(options: { volume: number }): Promise<{ success: boolean }>;

  /**
   * Obtenir volume max sonnerie
   */
  getMaxRingerVolume(): Promise<{ maxVolume: number }>;
}

const AudioPluginNative = registerPlugin<AudioPlugin>('AudioPlugin', {
  web: () => import('./AudioPluginWeb').then(m => new m.AudioPluginWeb()),
});

export default AudioPluginNative;
