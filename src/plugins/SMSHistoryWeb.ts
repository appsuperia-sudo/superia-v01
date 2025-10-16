/**
 * IMPLÉMENTATION WEB - SMS HISTORY
 * Simulation pour navigateur (dev mode)
 */

import { WebPlugin } from '@capacitor/core';
import type { SMSHistoryPlugin, SMSMessage } from './SMSHistory';

export class SMSHistoryWeb extends WebPlugin implements SMSHistoryPlugin {
  async readInbox(options: { since: number }): Promise<{ messages: SMSMessage[] }> {
    console.warn('SMSHistory.readInbox non disponible sur web');

    // Données de test pour développement
    return {
      messages: [
        {
          id: '1',
          phoneNumber: '+33612345678',
          message: 'Bonjour, mon commodo est réparé ?',
          timestamp: Date.now() - 3600000,
          isRead: false,
          type: 'inbox'
        },
        {
          id: '2',
          phoneNumber: '+33698765432',
          message: 'Je confirme le RDV de demain 14h',
          timestamp: Date.now() - 7200000,
          isRead: false,
          type: 'inbox'
        }
      ]
    };
  }

  async readFromNumber(options: { phoneNumber: string; limit?: number }): Promise<{ messages: SMSMessage[] }> {
    console.warn('SMSHistory.readFromNumber non disponible sur web');
    return { messages: [] };
  }

  async markAsRead(options: { messageId: string }): Promise<{ success: boolean }> {
    console.log('SMSHistory.markAsRead:', options.messageId);
    return { success: true };
  }
}
