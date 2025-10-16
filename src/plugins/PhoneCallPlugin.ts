/**
 * 📞 PHONE CALL PLUGIN - Capacitor
 *
 * Initier des appels téléphoniques
 * Permission: CALL_PHONE
 */

import { registerPlugin } from '@capacitor/core';

export interface PhoneCallPlugin {
  /**
   * Vérifier permission CALL_PHONE
   */
  checkPermissions(): Promise<{ granted: boolean }>;

  /**
   * Demander permission CALL_PHONE
   */
  requestPermissions(): Promise<{ granted: boolean }>;

  /**
   * Initier un appel téléphonique
   */
  makeCall(options: {
    phoneNumber: string;
  }): Promise<{ success: boolean }>;

  /**
   * Ouvrir le composeur avec numéro pré-rempli (sans appeler)
   */
  openDialer(options: {
    phoneNumber: string;
  }): Promise<{ success: boolean }>;
}

const PhoneCallPluginNative = registerPlugin<PhoneCallPlugin>('PhoneCallPlugin', {
  web: () => import('./PhoneCallPluginWeb').then(m => new m.PhoneCallPluginWeb()),
});

export default PhoneCallPluginNative;
