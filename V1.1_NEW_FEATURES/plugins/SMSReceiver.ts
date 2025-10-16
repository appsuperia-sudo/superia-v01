/**
 * WRAPPER TYPESCRIPT POUR PLUGIN SMS NATIF
 * Interface JavaScript pour SMSReceiverPlugin.java
 */

import { registerPlugin } from '@capacitor/core';

export interface SMSReceiverPlugin {
  /**
   * Démarrer écoute SMS
   */
  startSMSListener(): Promise<{ success: boolean; message: string }>;

  /**
   * Arrêter écoute SMS
   */
  stopSMSListener(): Promise<{ success: boolean; message: string }>;

  /**
   * Écouter événements SMS reçus
   */
  addListener(
    eventName: 'smsReceived',
    listenerFunc: (event: SMSReceivedEvent) => void
  ): Promise<{ remove: () => void }>;
}

export interface SMSReceivedEvent {
  phoneNumber: string;
  message: string;
  timestamp: number;
}

const SMSReceiver = registerPlugin<SMSReceiverPlugin>('SMSReceiver', {
  web: () => import('./SMSReceiverWeb').then((m) => new m.SMSReceiverWeb()),
});

export default SMSReceiver;
