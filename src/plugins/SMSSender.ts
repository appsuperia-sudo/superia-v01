/**
 * PLUGIN ENVOI SMS NATIF
 * Capacitor plugin pour envoyer des SMS sur Android
 */

import { registerPlugin } from '@capacitor/core';

export interface SMSSenderPlugin {
  /**
   * Envoyer un SMS
   */
  sendSMS(options: {
    phoneNumber: string;
    message: string;
  }): Promise<{ success: boolean; message: string }>;

  /**
   * Vérifier si l'appareil peut envoyer des SMS
   */
  canSendSMS(): Promise<{ available: boolean }>;
}

const SMSSender = registerPlugin<SMSSenderPlugin>('SMSSender', {
  web: () => import('./SMSSenderWeb').then((m) => new m.SMSSenderWeb()),
});

export default SMSSender;
