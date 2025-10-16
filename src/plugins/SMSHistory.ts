/**
 * PLUGIN CAPACITOR - LECTURE HISTORIQUE SMS
 * Lit tous les SMS reçus depuis une date donnée
 */

import { registerPlugin } from '@capacitor/core';

export interface SMSHistoryPlugin {
  /**
   * Lire les SMS reçus depuis un timestamp
   */
  readInbox(options: { since: number }): Promise<{ messages: SMSMessage[] }>;

  /**
   * Lire tous les SMS d'un numéro spécifique
   */
  readFromNumber(options: { phoneNumber: string; limit?: number }): Promise<{ messages: SMSMessage[] }>;

  /**
   * Marquer un SMS comme lu
   */
  markAsRead(options: { messageId: string }): Promise<{ success: boolean }>;
}

export interface SMSMessage {
  id: string;
  phoneNumber: string;
  message: string;
  timestamp: number;
  isRead: boolean;
  type: 'inbox' | 'sent';
}

const SMSHistory = registerPlugin<SMSHistoryPlugin>('SMSHistory', {
  web: () => import('./SMSHistoryWeb').then((m) => new m.SMSHistoryWeb()),
});

export default SMSHistory;
