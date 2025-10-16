/**
 * IMPLÉMENTATION WEB (MOCK) - SMS RECEIVER
 * Simulation pour développement web
 */

import { WebPlugin } from '@capacitor/core';
import type { SMSReceiverPlugin } from './SMSReceiver';

export class SMSReceiverWeb extends WebPlugin implements SMSReceiverPlugin {
  async startSMSListener(): Promise<{ success: boolean; message: string }> {
    console.log('SMSReceiver web - startSMSListener (mock)');
    return { success: true, message: 'Web platform (mock)' };
  }

  async stopSMSListener(): Promise<{ success: boolean; message: string }> {
    console.log('SMSReceiver web - stopSMSListener (mock)');
    return { success: true, message: 'Web platform (mock)' };
  }
}
