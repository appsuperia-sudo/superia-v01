/**
 * 📋 CALL LOG PLUGIN - Capacitor
 *
 * Lecture historique d'appels Android
 * Permission: READ_CALL_LOG
 */

import { registerPlugin } from '@capacitor/core';

export interface AndroidCallLog {
  id: string;
  phoneNumber: string;
  contactName?: string;
  type: 'incoming' | 'outgoing' | 'missed';
  duration: number; // secondes
  timestamp: number; // Unix timestamp
  date: string; // ISO string
}

export interface CallLogPlugin {
  /**
   * Vérifier permission READ_CALL_LOG
   */
  checkPermissions(): Promise<{ granted: boolean }>;

  /**
   * Demander permission READ_CALL_LOG
   */
  requestPermissions(): Promise<{ granted: boolean }>;

  /**
   * Lire historique d'appels
   */
  getCallLogs(options: {
    limit?: number;
    startDate?: number; // timestamp
    endDate?: number;
  }): Promise<{ calls: AndroidCallLog[] }>;

  /**
   * Lire appels d'un numéro spécifique
   */
  getCallsFromNumber(options: {
    phoneNumber: string;
    limit?: number;
  }): Promise<{ calls: AndroidCallLog[] }>;

  /**
   * Lire uniquement appels manqués
   */
  getMissedCalls(options: {
    limit?: number;
  }): Promise<{ calls: AndroidCallLog[] }>;
}

const CallLogPluginNative = registerPlugin<CallLogPlugin>('CallLogPlugin', {
  web: () => import('./CallLogPluginWeb').then(m => new m.CallLogPluginWeb()),
});

export default CallLogPluginNative;
