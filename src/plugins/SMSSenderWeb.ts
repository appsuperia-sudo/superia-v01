/**
 * IMPLÉMENTATION WEB MOCK DU PLUGIN SMS SENDER
 */

import { WebPlugin } from '@capacitor/core';
import type { SMSSenderPlugin } from './SMSSender';

export class SMSSenderWeb extends WebPlugin implements SMSSenderPlugin {
  async sendSMS(options: {
    phoneNumber: string;
    message: string;
  }): Promise<{ success: boolean; message: string }> {
    console.log('[SMSSenderWeb] Mock send SMS:', options.phoneNumber, options.message);

    // Simulation web
    return {
      success: true,
      message: `[WEB MOCK] SMS envoyé à ${options.phoneNumber}: ${options.message}`,
    };
  }

  async canSendSMS(): Promise<{ available: boolean }> {
    console.log('[SMSSenderWeb] Mock can send SMS');
    return { available: false }; // Web ne peut pas envoyer de SMS
  }
}
