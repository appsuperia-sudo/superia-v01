/**
 * 📱 NATIVE INTEGRATION SERVICE - SMS + CONTACTS
 *
 * Service pour accès natif Android:
 * - Lecture/envoi SMS
 * - Accès Google Contacts
 * - Runtime permissions Android 13+
 */

import { Contacts, PermissionStatus, Contact } from '@capacitor-community/contacts';
import { Capacitor } from '@capacitor/core';

// ===========================
// TYPES
// ===========================

export interface SMSMessage {
  address: string;      // Numéro de téléphone
  body: string;         // Contenu du SMS
  date: number;         // Timestamp
  type: 'inbox' | 'sent' | 'draft';
}

export interface ContactInfo {
  id: string;
  name: string;
  phoneNumbers: string[];
  emails: string[];
  organization?: string | null;
}

export interface NativePermissions {
  sms: boolean;
  contacts: boolean;
}

// ===========================
// SERVICE
// ===========================

class NativeIntegrationService {
  private isNative: boolean = false;

  constructor() {
    this.isNative = Capacitor.isNativePlatform();
    console.log('[NativeIntegration] Mode:', this.isNative ? 'NATIVE' : 'WEB');
  }

  // ===========================
  // PERMISSIONS
  // ===========================

  async checkPermissions(): Promise<NativePermissions> {
    if (!this.isNative) {
      return { sms: false, contacts: false };
    }

    try {
      const contactsPermission = await Contacts.checkPermissions();

      // SMS permissions vérifiées via Cordova plugin
      const smsGranted = await this.checkSMSPermissions();

      return {
        sms: smsGranted,
        contacts: contactsPermission.contacts === 'granted'
      };
    } catch (error) {
      console.error('[NativeIntegration] Erreur vérification permissions:', error);
      return { sms: false, contacts: false };
    }
  }

  async requestPermissions(): Promise<NativePermissions> {
    if (!this.isNative) {
      throw new Error('Permissions natives disponibles uniquement sur mobile');
    }

    try {
      // Request Contacts permission
      const contactsPermission = await Contacts.requestPermissions();

      // Request SMS permissions
      const smsGranted = await this.requestSMSPermissions();

      return {
        sms: smsGranted,
        contacts: contactsPermission.contacts === 'granted'
      };
    } catch (error) {
      console.error('[NativeIntegration] Erreur demande permissions:', error);
      throw error;
    }
  }

  private async checkSMSPermissions(): Promise<boolean> {
    // Utilise le plugin Cordova SMS
    return new Promise((resolve) => {
      if ((window as any).SMS) {
        resolve(true);
      } else {
        resolve(false);
      }
    });
  }

  private async requestSMSPermissions(): Promise<boolean> {
    // Les permissions SMS sont demandées automatiquement au premier usage
    return this.checkSMSPermissions();
  }

  // ===========================
  // SMS OPERATIONS
  // ===========================

  async readSMS(limit: number = 100): Promise<SMSMessage[]> {
    if (!this.isNative) {
      throw new Error('Lecture SMS disponible uniquement sur mobile');
    }

    const permissions = await this.checkPermissions();
    if (!permissions.sms) {
      throw new Error('Permission READ_SMS non accordée');
    }

    try {
      // Utilise le plugin Cordova SMS
      return new Promise((resolve, reject) => {
        const SMS = (window as any).SMS;
        if (!SMS) {
          reject(new Error('Plugin SMS non disponible'));
          return;
        }

        // Note: Le plugin Cordova SMS ne supporte pas la lecture directe
        // Il faudrait utiliser un plugin alternatif comme cordova-plugin-sms-receive
        console.warn('[NativeIntegration] Lecture SMS nécessite plugin additionnel');
        resolve([]);
      });
    } catch (error) {
      console.error('[NativeIntegration] Erreur lecture SMS:', error);
      throw error;
    }
  }

  async sendSMS(phoneNumber: string, message: string): Promise<void> {
    if (!this.isNative) {
      throw new Error('Envoi SMS disponible uniquement sur mobile');
    }

    const permissions = await this.checkPermissions();
    if (!permissions.sms) {
      const granted = await this.requestPermissions();
      if (!granted.sms) {
        throw new Error('Permission SEND_SMS non accordée');
      }
    }

    try {
      return new Promise((resolve, reject) => {
        const SMS = (window as any).SMS;
        if (!SMS) {
          reject(new Error('Plugin SMS non disponible'));
          return;
        }

        SMS.send(
          phoneNumber,
          message,
          {
            replaceLineBreaks: false,
            android: {
              intent: 'INTENT' // Ouvre l'app SMS par défaut
            }
          },
          () => {
            console.log('[NativeIntegration] SMS envoyé:', phoneNumber);
            resolve();
          },
          (error: any) => {
            console.error('[NativeIntegration] Erreur envoi SMS:', error);
            reject(error);
          }
        );
      });
    } catch (error) {
      console.error('[NativeIntegration] Erreur envoi SMS:', error);
      throw error;
    }
  }

  // ===========================
  // CONTACTS OPERATIONS
  // ===========================

  async getContacts(limit: number = 1000): Promise<ContactInfo[]> {
    if (!this.isNative) {
      throw new Error('Accès contacts disponible uniquement sur mobile');
    }

    const permissions = await this.checkPermissions();
    if (!permissions.contacts) {
      const granted = await this.requestPermissions();
      if (!granted.contacts) {
        throw new Error('Permission READ_CONTACTS non accordée');
      }
    }

    try {
      const result = await Contacts.getContacts({
        projection: {
          name: true,
          phones: true,
          emails: true,
          organization: true
        }
      });

      console.log(`[NativeIntegration] ${result.contacts.length} contacts récupérés`);

      return result.contacts.slice(0, limit).map(contact => this.mapContact(contact));
    } catch (error) {
      console.error('[NativeIntegration] Erreur récupération contacts:', error);
      throw error;
    }
  }

  async searchContacts(query: string): Promise<ContactInfo[]> {
    const allContacts = await this.getContacts();

    const lowerQuery = query.toLowerCase();

    return allContacts.filter(contact => {
      const nameMatch = contact.name.toLowerCase().includes(lowerQuery);
      const phoneMatch = contact.phoneNumbers.some(phone =>
        phone.replace(/\s/g, '').includes(lowerQuery.replace(/\s/g, ''))
      );

      return nameMatch || phoneMatch;
    });
  }

  async findContactByPhone(phoneNumber: string): Promise<ContactInfo | null> {
    const contacts = await this.searchContacts(phoneNumber);
    return contacts.length > 0 ? contacts[0] : null;
  }

  private mapContact(contact: Contact): ContactInfo {
    return {
      id: contact.contactId,
      name: contact.name?.display || 'Sans nom',
      phoneNumbers: contact.phones?.map(p => p.number || '') || [],
      emails: contact.emails?.map(e => e.address || '') || [],
      organization: contact.organization?.company || null
    };
  }

  // ===========================
  // INTEGRATION SUPERIA
  // ===========================

  /**
   * Envoie SMS notification à un client SUPERIA
   */
  async sendClientNotification(
    clientPhone: string,
    clientName: string,
    message: string
  ): Promise<void> {
    try {
      console.log(`[NativeIntegration] Envoi SMS à ${clientName} (${clientPhone})`);
      await this.sendSMS(clientPhone, message);
    } catch (error) {
      console.error('[NativeIntegration] Erreur envoi notification client:', error);
      throw error;
    }
  }

  /**
   * Synchronise contacts Google avec clients SUPERIA
   */
  async syncContactsWithClients(): Promise<{
    matched: number;
    imported: number;
    skipped: number;
    errors: number;
    newContacts: ContactInfo[];
  }> {
    try {
      const contacts = await this.getContacts();
      console.log(`[NativeIntegration] ${contacts.length} contacts Google récupérés`);

      // Import dynamique pour éviter dépendance circulaire
      const { clientService } = await import('@/services/clientService');
      const existingClients = await clientService.getAll();

      let matched = 0;
      let imported = 0;
      let skipped = 0;
      let errors = 0;
      const newContacts: ContactInfo[] = [];

      for (const contact of contacts) {
        console.log(`[NativeIntegration] 🔍 Analyse contact: "${contact.name}" - Tel: ${contact.phoneNumbers[0] || 'N/A'}`);

        // Vérifier si contact a au moins un numéro de téléphone
        if (contact.phoneNumbers.length === 0) {
          console.log(`[NativeIntegration] ⏭️ Skip (pas de téléphone): ${contact.name}`);
          skipped++;
          continue;
        }

        const phone = contact.phoneNumbers[0].replace(/\s/g, '');

        // Vérifier si déjà dans Supabase
        const exists = existingClients.some(client =>
          client.telephone.replace(/\s/g, '') === phone
        );

        if (exists) {
          console.log(`[NativeIntegration] ✅ Déjà existant (tel match): ${contact.name}`);
          matched++;
          continue;
        }

        // Importer nouveau contact
        try {
          let nom: string;
          let prenom: string | undefined;

          // Détection format "com XXXX" (format COM2000)
          if (contact.name.toLowerCase().startsWith('com ')) {
            console.log(`[NativeIntegration] 📋 Format COM2000 détecté: ${contact.name}`);

            // Parser le format "com 2739 206/2004 fx cl @ paris 280"
            const parts = contact.name.split(' ');
            const reference = parts[1] || 'unknown'; // "2739"
            const vehicule = parts[2] || ''; // "206/2004"

            // Créer un nom lisible à partir de la référence COM
            nom = `COM ${reference}`;
            prenom = vehicule ? `(${vehicule})` : undefined;

            console.log(`[NativeIntegration] 📝 Parsé: nom="${nom}", prenom="${prenom}"`);
          } else {
            // Format standard: "Prénom Nom"
            const nameParts = contact.name.split(' ');
            nom = nameParts[nameParts.length - 1] || contact.name; // Dernier = Nom
            prenom = nameParts.slice(0, -1).join(' ') || undefined; // Reste = Prénom

            console.log(`[NativeIntegration] 👤 Format standard: nom="${nom}", prenom="${prenom}"`);
          }

          await clientService.create({
            nom,
            prenom,
            telephone: contact.phoneNumbers[0],
            email: contact.emails[0] || undefined,
            statut: 'commun',
          });

          imported++;
          newContacts.push(contact);
          console.log(`[NativeIntegration] ✅ Contact importé: ${nom} ${prenom || ''} (${contact.phoneNumbers[0]})`);
        } catch (error) {
          errors++;
          console.error(`[NativeIntegration] ❌ Erreur import ${contact.name}:`, error);
        }
      }

      console.log(`[NativeIntegration] Sync terminée: ${imported} importés, ${matched} existants, ${skipped} ignorés, ${errors} erreurs`);

      return {
        matched,
        imported,
        skipped,
        errors,
        newContacts
      };
    } catch (error) {
      console.error('[NativeIntegration] Erreur sync contacts:', error);
      throw error;
    }
  }

  /**
   * Récupère historique SMS avec un client
   */
  async getClientSMSHistory(clientPhone: string): Promise<SMSMessage[]> {
    try {
      const allSMS = await this.readSMS();

      const cleanPhone = clientPhone.replace(/\s/g, '');

      return allSMS.filter(sms =>
        sms.address.replace(/\s/g, '') === cleanPhone
      );
    } catch (error) {
      console.error('[NativeIntegration] Erreur récupération historique SMS:', error);
      throw error;
    }
  }
}

// ===========================
// EXPORT SINGLETON
// ===========================

export const nativeIntegrationService = new NativeIntegrationService();

// ===========================
// REACT HOOK
// ===========================

import { useState, useEffect } from 'react';

export function useNativeIntegration() {
  const [permissions, setPermissions] = useState<NativePermissions>({ sms: false, contacts: false });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkPermissionsStatus();
  }, []);

  const checkPermissionsStatus = async () => {
    try {
      setIsLoading(true);
      const status = await nativeIntegrationService.checkPermissions();
      setPermissions(status);
    } catch (error) {
      console.error('[useNativeIntegration] Erreur vérification permissions:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const requestPermissions = async () => {
    try {
      const status = await nativeIntegrationService.requestPermissions();
      setPermissions(status);
      return status;
    } catch (error) {
      console.error('[useNativeIntegration] Erreur demande permissions:', error);
      throw error;
    }
  };

  return {
    permissions,
    isLoading,
    requestPermissions,
    sendSMS: nativeIntegrationService.sendSMS.bind(nativeIntegrationService),
    getContacts: nativeIntegrationService.getContacts.bind(nativeIntegrationService),
    searchContacts: nativeIntegrationService.searchContacts.bind(nativeIntegrationService),
    sendClientNotification: nativeIntegrationService.sendClientNotification.bind(nativeIntegrationService),
    syncContactsWithClients: nativeIntegrationService.syncContactsWithClients.bind(nativeIntegrationService)
  };
}
