/**
 * IMPLÉMENTATION WEB (MOCK)
 * Simulation pour développement web
 */

import { WebPlugin } from '@capacitor/core';
import type { CallManagerPlugin, CallerInfo } from './CallManager';

export class CallManagerWeb extends WebPlugin implements CallManagerPlugin {
  async startCallListener(): Promise<{ success: boolean; message: string }> {
    console.log('CallManager web - startCallListener (mock)');
    return { success: true, message: 'Web platform (mock)' };
  }

  async stopCallListener(): Promise<{ success: boolean; message: string }> {
    console.log('CallManager web - stopCallListener (mock)');
    return { success: true, message: 'Web platform (mock)' };
  }

  async setSpeakerphoneOn(options: {
    enabled: boolean;
  }): Promise<{ success: boolean; speakerphoneOn: boolean }> {
    console.log('CallManager web - setSpeakerphoneOn (mock)', options);
    return { success: true, speakerphoneOn: options.enabled };
  }

  async isSpeakerphoneOn(): Promise<{ speakerphoneOn: boolean }> {
    console.log('CallManager web - isSpeakerphoneOn (mock)');
    return { speakerphoneOn: false };
  }

  async getCallerInfo(options: { phoneNumber: string }): Promise<CallerInfo> {
    console.log('CallManager web - getCallerInfo (mock)', options);
    return {
      phoneNumber: options.phoneNumber,
      name: 'Mock Company',
      photoUri: undefined,
      source: 'unknown'
    };
  }
}
