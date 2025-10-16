/**
 * ⏰ ALARM PLUGIN - Capacitor
 *
 * Gestion alarmes exactes Android
 * Permission: SCHEDULE_EXACT_ALARM (Android 12+)
 */

import { registerPlugin } from '@capacitor/core';

export interface AlarmOptions {
  id: string;
  title: string;
  message: string;
  timestamp: number; // Unix timestamp exact
  data?: any; // Données custom
}

export interface AlarmPlugin {
  /**
   * Vérifier si permission alarmes exactes accordée
   */
  checkExactAlarmPermission(): Promise<{ granted: boolean }>;

  /**
   * Demander permission alarmes exactes (Android 12+)
   * Ouvre les paramètres système
   */
  requestExactAlarmPermission(): Promise<{ granted: boolean }>;

  /**
   * Planifier une alarme exacte
   */
  scheduleAlarm(options: AlarmOptions): Promise<{ success: boolean }>;

  /**
   * Annuler une alarme
   */
  cancelAlarm(options: { id: string }): Promise<{ success: boolean }>;

  /**
   * Annuler toutes les alarmes
   */
  cancelAllAlarms(): Promise<{ success: boolean; count: number }>;

  /**
   * Lister alarmes planifiées
   */
  listAlarms(): Promise<{ alarms: AlarmOptions[] }>;
}

const AlarmPluginNative = registerPlugin<AlarmPlugin>('AlarmPlugin', {
  web: () => import('./AlarmPluginWeb').then(m => new m.AlarmPluginWeb()),
});

export default AlarmPluginNative;
