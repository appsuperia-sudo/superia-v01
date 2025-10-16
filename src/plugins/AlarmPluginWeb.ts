/**
 * ⏰ ALARM PLUGIN WEB - Mock
 */

import type { AlarmPlugin, AlarmOptions } from './AlarmPlugin';

export class AlarmPluginWeb implements AlarmPlugin {
  private alarms: Map<string, AlarmOptions> = new Map();

  async checkExactAlarmPermission(): Promise<{ granted: boolean }> {
    console.log('[AlarmPlugin Web] checkExactAlarmPermission');
    return { granted: true };
  }

  async requestExactAlarmPermission(): Promise<{ granted: boolean }> {
    console.log('[AlarmPlugin Web] requestExactAlarmPermission');
    return { granted: true };
  }

  async scheduleAlarm(options: AlarmOptions): Promise<{ success: boolean }> {
    console.log('[AlarmPlugin Web] scheduleAlarm:', options);

    this.alarms.set(options.id, options);

    // Simuler notification après délai
    const delay = options.timestamp - Date.now();
    if (delay > 0 && delay < 60000) { // Max 1min pour test
      setTimeout(() => {
        console.log('[AlarmPlugin Web] 🔔 Alarme:', options.title);
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          new Notification(options.title, { body: options.message });
        }
      }, delay);
    }

    return { success: true };
  }

  async cancelAlarm(options: { id: string }): Promise<{ success: boolean }> {
    console.log('[AlarmPlugin Web] cancelAlarm:', options.id);
    const deleted = this.alarms.delete(options.id);
    return { success: deleted };
  }

  async cancelAllAlarms(): Promise<{ success: boolean; count: number }> {
    console.log('[AlarmPlugin Web] cancelAllAlarms');
    const count = this.alarms.size;
    this.alarms.clear();
    return { success: true, count };
  }

  async listAlarms(): Promise<{ alarms: AlarmOptions[] }> {
    console.log('[AlarmPlugin Web] listAlarms');
    const alarms = Array.from(this.alarms.values());
    return { alarms };
  }
}
