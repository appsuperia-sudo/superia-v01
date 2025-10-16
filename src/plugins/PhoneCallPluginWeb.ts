/**
 * 📞 PHONE CALL PLUGIN WEB - Mock
 */

import type { PhoneCallPlugin } from './PhoneCallPlugin';

export class PhoneCallPluginWeb implements PhoneCallPlugin {
  async checkPermissions(): Promise<{ granted: boolean }> {
    console.log('[PhoneCallPlugin Web] checkPermissions');
    return { granted: true };
  }

  async requestPermissions(): Promise<{ granted: boolean }> {
    console.log('[PhoneCallPlugin Web] requestPermissions');
    return { granted: true };
  }

  async makeCall(options: { phoneNumber: string }): Promise<{ success: boolean }> {
    console.log('[PhoneCallPlugin Web] makeCall:', options.phoneNumber);

    // Sur web, ouvre le lien tel:
    if (typeof window !== 'undefined') {
      window.location.href = `tel:${options.phoneNumber}`;
    }

    return { success: true };
  }

  async openDialer(options: { phoneNumber: string }): Promise<{ success: boolean }> {
    console.log('[PhoneCallPlugin Web] openDialer:', options.phoneNumber);

    if (typeof window !== 'undefined') {
      window.location.href = `tel:${options.phoneNumber}`;
    }

    return { success: true };
  }
}
