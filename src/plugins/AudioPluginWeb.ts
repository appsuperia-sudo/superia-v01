/**
 * 🔊 AUDIO PLUGIN WEB - Mock
 */

import type { AudioPlugin, AudioSettings } from './AudioPlugin';

export class AudioPluginWeb implements AudioPlugin {
  private mockSettings: AudioSettings = {
    ringerMode: 'normal',
    ringerVolume: 10,
    mediaVolume: 8,
    alarmVolume: 12,
  };

  async getAudioSettings(): Promise<AudioSettings> {
    console.log('[AudioPlugin Web] getAudioSettings');
    return { ...this.mockSettings };
  }

  async forceRingerMax(): Promise<{ success: boolean; previous: AudioSettings }> {
    console.log('[AudioPlugin Web] forceRingerMax');

    const previous = { ...this.mockSettings };

    this.mockSettings.ringerMode = 'normal';
    this.mockSettings.ringerVolume = 15;

    return { success: true, previous };
  }

  async restoreAudioSettings(settings: AudioSettings): Promise<{ success: boolean }> {
    console.log('[AudioPlugin Web] restoreAudioSettings', settings);
    this.mockSettings = { ...settings };
    return { success: true };
  }

  async setRingerMode(options: { mode: 'silent' | 'vibrate' | 'normal' }): Promise<{ success: boolean }> {
    console.log('[AudioPlugin Web] setRingerMode', options.mode);
    this.mockSettings.ringerMode = options.mode;
    return { success: true };
  }

  async setRingerVolume(options: { volume: number }): Promise<{ success: boolean }> {
    console.log('[AudioPlugin Web] setRingerVolume', options.volume);
    this.mockSettings.ringerVolume = Math.min(15, Math.max(0, options.volume));
    return { success: true };
  }

  async getMaxRingerVolume(): Promise<{ maxVolume: number }> {
    console.log('[AudioPlugin Web] getMaxRingerVolume');
    return { maxVolume: 15 };
  }
}
