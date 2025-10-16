/**
 * 🔐 Service Gestion Permissions Android
 * Demande et vérification runtime permissions
 * SUPERIA V1.1 - SÉCURISÉ
 */

import { Capacitor } from '@capacitor/core';
import { logger } from './logger';

// Types permissions
export type PermissionStatus = 'granted' | 'denied' | 'prompt' | 'limited';

export interface PermissionsState {
  camera: PermissionStatus;
  location: PermissionStatus;
  notifications: PermissionStatus;
  storage: PermissionStatus;
  phone: PermissionStatus;
  microphone: PermissionStatus;
  contacts: PermissionStatus;
  sms: PermissionStatus;
  calendar: PermissionStatus;
}

export interface PermissionRequest {
  name: keyof PermissionsState;
  title: string;
  description: string;
  icon: string;
  required: boolean;
  features: string[];
}

// Interfaces TypeScript pour window objects
interface AndroidPermissionsAPI {
  requestPermission(permission: string): Promise<string>;
  checkPermission(permission: string): Promise<boolean>;
}

interface AndroidAPI {
  getAPILevel(): number;
}

declare global {
  interface Window {
    AndroidPermissions?: AndroidPermissionsAPI;
    AndroidAPI?: AndroidAPI;
  }
}

class PermissionsService {
  // Whitelist permissions Android valides
  private readonly VALID_PERMISSIONS = [
    'android.permission.CAMERA',
    'android.permission.READ_MEDIA_IMAGES',
    'android.permission.WRITE_EXTERNAL_STORAGE',
    'android.permission.ACCESS_FINE_LOCATION',
    'android.permission.ACCESS_COARSE_LOCATION',
    'android.permission.POST_NOTIFICATIONS',
    'android.permission.CALL_PHONE',
    'android.permission.RECORD_AUDIO',
    'android.permission.READ_CONTACTS',
    'android.permission.SEND_SMS',
    'android.permission.READ_CALENDAR',
  ] as const;

  // Rate limiting
  private requestCounts = new Map<string, number>();
  private readonly MAX_REQUESTS_PER_MINUTE = 5;
  /**
   * Liste des permissions avec descriptions
   */
  private permissionDescriptions: PermissionRequest[] = [
    {
      name: 'camera',
      title: 'Appareil Photo',
      description: 'Photographier les commodos avant/après réparation',
      icon: '📷',
      required: true,
      features: [
        'Photos interventions',
        'Documentation réparations',
        'Preuves visuelles',
        'Scanner codes-barres',
      ],
    },
    {
      name: 'storage',
      title: 'Stockage',
      description: 'Enregistrer factures PDF et exporter données',
      icon: '💾',
      required: true,
      features: [
        'Sauvegarder factures PDF',
        'Exporter données Excel',
        'Importer photos',
        'Backup local',
      ],
    },
    {
      name: 'location',
      title: 'Localisation',
      description: 'Géolocaliser interventions et calculer trajets',
      icon: '📍',
      required: true,
      features: [
        'Carte clients proximité',
        'Calcul temps trajet',
        'Géolocalisation interventions',
        'Optimisation tournées',
      ],
    },
    {
      name: 'notifications',
      title: 'Notifications',
      description: 'Recevoir alertes clients à risque et rappels',
      icon: '🔔',
      required: true,
      features: [
        'Alertes Churn ML',
        'Stock faible',
        'Factures impayées',
        'Rappels RDV',
      ],
    },
    {
      name: 'phone',
      title: 'Téléphone',
      description: 'Appeler clients directement depuis l\'app',
      icon: '📞',
      required: false,
      features: [
        'Click-to-call clients',
        'Historique appels',
        'Détection appels manqués',
      ],
    },
    {
      name: 'microphone',
      title: 'Microphone',
      description: 'Utiliser l\'assistant vocal et dictée',
      icon: '🎤',
      required: false,
      features: [
        'Assistant vocal',
        'Dictée notes',
        'Commandes vocales',
      ],
    },
    {
      name: 'contacts',
      title: 'Contacts',
      description: 'Synchroniser contacts clients',
      icon: '👥',
      required: false,
      features: [
        'Import contacts',
        'Sync bidirectionnel',
        'Mise à jour auto',
      ],
    },
    {
      name: 'sms',
      title: 'SMS',
      description: 'Lire et envoyer messages clients',
      icon: '💬',
      required: true,
      features: [
        'Envoi SMS clients',
        'Historique conversations',
        'Templates automatiques',
      ],
    },
    {
      name: 'calendar',
      title: 'Calendrier',
      description: 'Synchroniser planning interventions',
      icon: '📅',
      required: false,
      features: [
        'Sync planning',
        'Rappels RDV',
        'Gestion absences',
      ],
    },
  ];

  /**
   * Rate limiting check
   */
  private async checkRateLimit(permissionName: string): Promise<boolean> {
    const count = this.requestCounts.get(permissionName) || 0;

    if (count >= this.MAX_REQUESTS_PER_MINUTE) {
      logger.logSuspiciousActivity('Rate limit atteint', { permission: permissionName });
      return false;
    }

    this.requestCounts.set(permissionName, count + 1);

    // Reset après 1 minute
    setTimeout(() => {
      this.requestCounts.delete(permissionName);
    }, 60000);

    return true;
  }

  /**
   * Demander TOUTES les permissions critiques au démarrage
   */
  async requestAllCriticalPermissions(): Promise<PermissionsState> {
    logger.debug('Demande permissions critiques');

    if (!Capacitor.isNativePlatform()) {
      logger.debug('Mode web - Permissions simulées');
      return this.getMockPermissions();
    }

    // Demander en parallèle pour gagner du temps
    const [camera, storage, location, notifications, phone, microphone, contacts, sms, calendar] =
      await Promise.all([
        this.requestCamera(),
        this.requestStorage(),
        this.requestLocation(),
        this.requestNotifications(),
        this.requestPhone(),
        this.requestMicrophone(),
        this.requestContacts(),
        this.requestSMS(),
        this.requestCalendar(),
      ]);

    const state: PermissionsState = {
      camera,
      storage,
      location,
      notifications,
      phone,
      microphone,
      contacts,
      sms,
      calendar,
    };

    logger.debug('Permissions obtenues', state);
    return state;
  }

  /**
   * Caméra - Photos interventions
   */
  async requestCamera(): Promise<PermissionStatus> {
    try {
      // Rate limiting
      if (!(await this.checkRateLimit('camera'))) {
        return 'denied';
      }

      const result = await this.requestNativePermission('android.permission.CAMERA');
      logger.logPermissionRequest('camera', result);
      return result;
    } catch (error) {
      logger.error('Erreur permission caméra', error);
      return 'denied';
    }
  }

  /**
   * Stockage - Factures PDF
   */
  async requestStorage(): Promise<PermissionStatus> {
    try {
      console.log('💾 Demande permission stockage...');

      // Android 13+ utilise READ_MEDIA_IMAGES, <13 utilise READ_EXTERNAL_STORAGE
      const apiLevel = await this.getAndroidAPILevel();

      let result: PermissionStatus;

      if (apiLevel >= 33) {
        // Android 13+ : Permissions granulaires
        result = await this.requestNativePermission('android.permission.READ_MEDIA_IMAGES');
      } else {
        // Android <13 : Permissions legacy
        result = await this.requestNativePermission('android.permission.WRITE_EXTERNAL_STORAGE');
      }

      console.log('💾 Stockage:', result);
      return result;
    } catch (error) {
      console.error('❌ Erreur permission stockage:', error);
      return 'denied';
    }
  }

  /**
   * Localisation - GPS interventions
   */
  async requestLocation(): Promise<PermissionStatus> {
    try {
      console.log('📍 Demande permission localisation...');

      const result = await this.requestNativePermission('android.permission.ACCESS_FINE_LOCATION');

      console.log('📍 Localisation:', result);
      return result;
    } catch (error) {
      console.error('❌ Erreur permission localisation:', error);
      return 'denied';
    }
  }

  /**
   * Notifications - Alertes
   */
  async requestNotifications(): Promise<PermissionStatus> {
    try {
      console.log('🔔 Demande permission notifications...');

      const apiLevel = await this.getAndroidAPILevel();

      // Android 13+ nécessite POST_NOTIFICATIONS
      if (apiLevel >= 33) {
        const result = await this.requestNativePermission('android.permission.POST_NOTIFICATIONS');
        console.log('🔔 Notifications:', result);
        return result;
      }

      // Android <13 : Notifications activées par défaut
      console.log('🔔 Notifications: granted (API < 33)');
      return 'granted';
    } catch (error) {
      console.error('❌ Erreur permission notifications:', error);
      return 'denied';
    }
  }

  /**
   * Téléphone - Click-to-call
   */
  async requestPhone(): Promise<PermissionStatus> {
    try {
      console.log('📞 Demande permission téléphone...');

      const result = await this.requestNativePermission('android.permission.CALL_PHONE');

      console.log('📞 Téléphone:', result);
      return result;
    } catch (error) {
      console.error('❌ Erreur permission téléphone:', error);
      return 'denied';
    }
  }

  /**
   * Microphone - Assistant vocal
   */
  async requestMicrophone(): Promise<PermissionStatus> {
    try {
      console.log('🎤 Demande permission microphone...');

      const result = await this.requestNativePermission('android.permission.RECORD_AUDIO');

      console.log('🎤 Microphone:', result);
      return result;
    } catch (error) {
      console.error('❌ Erreur permission microphone:', error);
      return 'denied';
    }
  }

  /**
   * Contacts - Sync clients
   */
  async requestContacts(): Promise<PermissionStatus> {
    try {
      console.log('👥 Demande permission contacts...');

      const result = await this.requestNativePermission('android.permission.READ_CONTACTS');

      console.log('👥 Contacts:', result);
      return result;
    } catch (error) {
      console.error('❌ Erreur permission contacts:', error);
      return 'denied';
    }
  }

  /**
   * SMS - Messages clients
   */
  async requestSMS(): Promise<PermissionStatus> {
    try {
      console.log('💬 Demande permission SMS...');

      const result = await this.requestNativePermission('android.permission.SEND_SMS');

      console.log('💬 SMS:', result);
      return result;
    } catch (error) {
      console.error('❌ Erreur permission SMS:', error);
      return 'denied';
    }
  }

  /**
   * Calendrier - Planning
   */
  async requestCalendar(): Promise<PermissionStatus> {
    try {
      console.log('📅 Demande permission calendrier...');

      const result = await this.requestNativePermission('android.permission.READ_CALENDAR');

      console.log('📅 Calendrier:', result);
      return result;
    } catch (error) {
      console.error('❌ Erreur permission calendrier:', error);
      return 'denied';
    }
  }

  /**
   * Vérifier état TOUTES permissions
   */
  async checkAllPermissions(): Promise<PermissionsState> {
    console.log('🔍 Vérification état permissions...');

    if (!Capacitor.isNativePlatform()) {
      return this.getMockPermissions();
    }

    // Check en parallèle
    const [camera, storage, location, notifications, phone, microphone, contacts, sms, calendar] =
      await Promise.all([
        this.checkPermission('android.permission.CAMERA'),
        this.checkPermission('android.permission.WRITE_EXTERNAL_STORAGE'),
        this.checkPermission('android.permission.ACCESS_FINE_LOCATION'),
        this.checkPermission('android.permission.POST_NOTIFICATIONS'),
        this.checkPermission('android.permission.CALL_PHONE'),
        this.checkPermission('android.permission.RECORD_AUDIO'),
        this.checkPermission('android.permission.READ_CONTACTS'),
        this.checkPermission('android.permission.SEND_SMS'),
        this.checkPermission('android.permission.READ_CALENDAR'),
      ]);

    return {
      camera,
      storage,
      location,
      notifications,
      phone,
      microphone,
      contacts,
      sms,
      calendar,
    };
  }

  /**
   * Obtenir descriptions permissions pour UI
   */
  getPermissionDescriptions(): PermissionRequest[] {
    return this.permissionDescriptions;
  }

  /**
   * Obtenir permissions critiques manquantes
   */
  async getMissingCriticalPermissions(): Promise<PermissionRequest[]> {
    const state = await this.checkAllPermissions();
    const missing: PermissionRequest[] = [];

    this.permissionDescriptions.forEach((perm) => {
      if (perm.required && state[perm.name] !== 'granted') {
        missing.push(perm);
      }
    });

    return missing;
  }

  /**
   * Ouvrir paramètres app Android
   */
  async openAppSettings(): Promise<void> {
    try {
      console.log('📱 Ouverture paramètres app...');

      // Utiliser intent Android pour ouvrir Settings
      if (Capacitor.isNativePlatform()) {
        const { App } = await import('@capacitor/app');
        // TODO: Implémenter ouverture settings natifs via plugin custom
        console.log('⚠️ Ouverture settings non implémentée - TODO plugin custom');
      }
    } catch (error) {
      console.error('❌ Erreur ouverture settings:', error);
    }
  }

  /**
   * === MÉTHODES NATIVES ANDROID ===
   */

  /**
   * Demander permission native Android
   */
  private async requestNativePermission(permission: string): Promise<PermissionStatus> {
    try {
      // Via Capacitor Android API
      if ((window as any).AndroidPermissions) {
        const result = await (window as any).AndroidPermissions.requestPermission(permission);
        return result === 'granted' ? 'granted' : 'denied';
      }

      // Fallback: Assume granted si pas d'API
      console.warn('⚠️ AndroidPermissions API non disponible, assume granted');
      return 'granted';
    } catch (error) {
      console.error('❌ Erreur demande native:', error);
      return 'denied';
    }
  }

  /**
   * Vérifier permission native Android
   */
  private async checkPermission(permission: string): Promise<PermissionStatus> {
    try {
      if ((window as any).AndroidPermissions) {
        const result = await (window as any).AndroidPermissions.checkPermission(permission);
        return result ? 'granted' : 'denied';
      }

      return 'granted'; // Fallback
    } catch (error) {
      console.error('❌ Erreur vérification:', error);
      return 'denied';
    }
  }

  /**
   * Obtenir API Level Android
   */
  private async getAndroidAPILevel(): Promise<number> {
    try {
      if ((window as any).AndroidAPI) {
        return (window as any).AndroidAPI.getAPILevel();
      }

      // Fallback: Assume Android 13+
      return 33;
    } catch (error) {
      return 33;
    }
  }

  /**
   * Permissions mock pour mode web
   */
  private getMockPermissions(): PermissionsState {
    return {
      camera: 'granted',
      storage: 'granted',
      location: 'granted',
      notifications: 'granted',
      phone: 'granted',
      microphone: 'granted',
      contacts: 'granted',
      sms: 'granted',
      calendar: 'granted',
    };
  }
}

export const permissionsService = new PermissionsService();
