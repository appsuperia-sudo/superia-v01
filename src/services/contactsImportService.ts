/**
 * 📱 CONTACTS IMPORT SERVICE
 *
 * Importation contacts Google/téléphone vers clients Superia
 * - Lecture contacts téléphone
 * - Mapping contact -> client
 * - Détection doublons
 * - Import batch
 */

import { Contacts, Contact, PhoneNumber } from '@capacitor-community/contacts';
import { Capacitor } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';
import { diagnosticService } from './diagnosticService';

// ===========================
// TYPES
// ===========================

export interface ImportableContact {
  id: string;
  displayName: string;
  phoneNumbers: PhoneNumber[];
  emails?: { address: string }[];
  photo?: string;
  selected: boolean;
  isDuplicate: boolean;
  existingClientId?: string;
}

export interface ImportResult {
  success: number;
  failed: number;
  duplicates: number;
  errors: string[];
}

export interface ImportStats {
  totalContacts: number;
  selected: number;
  duplicates: number;
  new: number;
}

// ===========================
// SERVICE
// ===========================

class ContactsImportService {
  private isNative: boolean = false;

  constructor() {
    this.isNative = Capacitor.isNativePlatform();
    console.log('[ContactsImport] Mode:', this.isNative ? 'NATIVE' : 'WEB');
  }

  // ===========================
  // LECTURE CONTACTS
  // ===========================

  /**
   * Récupère tous les contacts du téléphone
   */
  async getAllContacts(): Promise<ImportableContact[]> {
    if (!this.isNative) {
      console.log('[ContactsImport] Mode web, contacts simulés');
      return this.getMockContacts();
    }

    try {
      // Vérifier permissions
      const { contacts: permission } = await Contacts.checkPermissions();

      if (permission !== 'granted') {
        console.log('[ContactsImport] Demande permission READ_CONTACTS...');
        const { contacts: granted } = await Contacts.requestPermissions();

        if (granted !== 'granted') {
          diagnosticService.logError({
            type: 'error',
            message: 'Permission READ_CONTACTS refusée',
          });
          throw new Error('Permission READ_CONTACTS refusée');
        }
      }

      console.log('[ContactsImport] Lecture contacts téléphone...');

      // Récupérer tous les contacts
      const result = await Contacts.getContacts({
        projection: {
          name: true,
          phones: true,
          emails: true,
          image: true,
        }
      });

      console.log(`[ContactsImport] ${result.contacts.length} contacts trouvés`);

      // Convertir en ImportableContact
      const importableContacts: ImportableContact[] = [];

      for (const contact of result.contacts) {
        // Ignorer contacts sans nom ou sans téléphone
        if (!contact.name?.display || !contact.phones || contact.phones.length === 0) {
          continue;
        }

        importableContacts.push({
          id: contact.contactId,
          displayName: contact.name.display,
          phoneNumbers: contact.phones,
          emails: contact.emails,
          photo: contact.image?.base64String,
          selected: false,
          isDuplicate: false,
        });
      }

      console.log(`[ContactsImport] ${importableContacts.length} contacts importables`);

      // Détecter doublons
      await this.detectDuplicates(importableContacts);

      return importableContacts;
    } catch (error) {
      console.error('[ContactsImport] ❌ Erreur lecture contacts:', error);
      diagnosticService.logError({
        type: 'error',
        message: `Erreur lecture contacts: ${error}`,
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  }

  /**
   * Contacts simulés pour mode web
   */
  private getMockContacts(): ImportableContact[] {
    return [
      {
        id: 'mock-1',
        displayName: 'Jean Dupont',
        phoneNumbers: [{ label: 'mobile', number: '+33612345678' }],
        emails: [{ address: 'jean.dupont@gmail.com' }],
        selected: false,
        isDuplicate: false,
      },
      {
        id: 'mock-2',
        displayName: 'Marie Martin',
        phoneNumbers: [{ label: 'mobile', number: '+33687654321' }],
        selected: false,
        isDuplicate: false,
      },
      {
        id: 'mock-3',
        displayName: 'Pierre Bernard',
        phoneNumbers: [{ label: 'mobile', number: '+33698765432' }],
        emails: [{ address: 'pierre.b@yahoo.fr' }],
        selected: false,
        isDuplicate: false,
      },
    ];
  }

  // ===========================
  // DÉTECTION DOUBLONS
  // ===========================

  /**
   * Détecte les doublons avec clients existants
   */
  private async detectDuplicates(contacts: ImportableContact[]): Promise<void> {
    try {
      // Récupérer tous les clients existants
      const { data: clients, error } = await supabase
        .from('clients')
        .select('id, telephone, nom, prenom');

      if (error) {
        console.error('[ContactsImport] Erreur récupération clients:', error);
        return;
      }

      if (!clients || clients.length === 0) {
        console.log('[ContactsImport] Aucun client existant');
        return;
      }

      // Normaliser téléphones clients
      const existingPhones = new Map<string, string>(); // phone -> clientId
      for (const client of clients) {
        if (client.telephone) {
          const normalized = this.normalizePhone(client.telephone);
          existingPhones.set(normalized, client.id);
        }
      }

      console.log(`[ContactsImport] ${existingPhones.size} téléphones clients existants`);

      // Vérifier chaque contact
      let duplicatesCount = 0;
      for (const contact of contacts) {
        for (const phone of contact.phoneNumbers) {
          const normalized = this.normalizePhone(phone.number);
          const existingClientId = existingPhones.get(normalized);

          if (existingClientId) {
            contact.isDuplicate = true;
            contact.existingClientId = existingClientId;
            duplicatesCount++;
            break; // Un seul téléphone suffit pour détecter doublon
          }
        }
      }

      console.log(`[ContactsImport] ${duplicatesCount} doublons détectés`);
    } catch (error) {
      console.error('[ContactsImport] Erreur détection doublons:', error);
    }
  }

  /**
   * Normalise un numéro de téléphone pour comparaison
   */
  private normalizePhone(phone: string): string {
    // Supprimer espaces, tirets, parenthèses, points
    let normalized = phone.replace(/[\s\-\(\)\.\+]/g, '');

    // Supprimer +33 et remplacer par 0
    if (normalized.startsWith('33')) {
      normalized = '0' + normalized.substring(2);
    }

    // Garder uniquement les 10 derniers chiffres
    if (normalized.length > 10) {
      normalized = normalized.slice(-10);
    }

    return normalized;
  }

  // ===========================
  // IMPORT CONTACTS
  // ===========================

  /**
   * Importe les contacts sélectionnés
   */
  async importContacts(
    contacts: ImportableContact[],
    userId: string
  ): Promise<ImportResult> {
    const result: ImportResult = {
      success: 0,
      failed: 0,
      duplicates: 0,
      errors: [],
    };

    console.log(`[ContactsImport] Import de ${contacts.length} contacts...`);

    for (const contact of contacts) {
      try {
        // Ignorer non-sélectionnés
        if (!contact.selected) {
          continue;
        }

        // Ignorer doublons
        if (contact.isDuplicate) {
          result.duplicates++;
          console.log(`[ContactsImport] ⏭️ Doublon ignoré: ${contact.displayName}`);
          continue;
        }

        // Mapper contact -> client
        const clientData = this.mapContactToClient(contact, userId);

        // Insérer dans Supabase
        const { error } = await supabase
          .from('clients')
          .insert(clientData);

        if (error) {
          throw error;
        }

        result.success++;
        console.log(`[ContactsImport] ✅ Importé: ${contact.displayName}`);
      } catch (error) {
        result.failed++;
        const errorMsg = `${contact.displayName}: ${error}`;
        result.errors.push(errorMsg);
        console.error(`[ContactsImport] ❌ Erreur import ${contact.displayName}:`, error);
      }
    }

    console.log('[ContactsImport] Résultat:', result);

    diagnosticService.logInfo('Import contacts terminé', {
      success: result.success,
      failed: result.failed,
      duplicates: result.duplicates,
    });

    return result;
  }

  /**
   * Mappe un contact vers un client Superia
   */
  private mapContactToClient(contact: ImportableContact, userId: string): any {
    // Extraire nom/prénom
    const { nom, prenom } = this.parseDisplayName(contact.displayName);

    // Premier téléphone
    const telephone = contact.phoneNumbers[0]?.number || '';

    // Premier email
    const email = contact.emails && contact.emails.length > 0
      ? contact.emails[0].address
      : null;

    return {
      nom,
      prenom,
      telephone,
      email,
      created_by: userId,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  /**
   * Parse displayName en nom/prénom
   */
  private parseDisplayName(displayName: string): { nom: string; prenom?: string } {
    const parts = displayName.trim().split(' ');

    if (parts.length === 1) {
      return { nom: parts[0] };
    }

    // Dernier mot = nom, reste = prénom
    const nom = parts[parts.length - 1];
    const prenom = parts.slice(0, -1).join(' ');

    return { nom, prenom };
  }

  // ===========================
  // STATISTIQUES
  // ===========================

  /**
   * Calcule statistiques import
   */
  getImportStats(contacts: ImportableContact[]): ImportStats {
    const selected = contacts.filter(c => c.selected).length;
    const duplicates = contacts.filter(c => c.isDuplicate).length;
    const newContacts = contacts.filter(c => c.selected && !c.isDuplicate).length;

    return {
      totalContacts: contacts.length,
      selected,
      duplicates,
      new: newContacts,
    };
  }

  // ===========================
  // RECHERCHE
  // ===========================

  /**
   * Filtre contacts par recherche
   */
  filterContacts(contacts: ImportableContact[], searchTerm: string): ImportableContact[] {
    if (!searchTerm || searchTerm.trim() === '') {
      return contacts;
    }

    const term = searchTerm.toLowerCase().trim();

    return contacts.filter(contact => {
      // Recherche dans nom
      if (contact.displayName.toLowerCase().includes(term)) {
        return true;
      }

      // Recherche dans téléphones
      for (const phone of contact.phoneNumbers) {
        if (phone.number.includes(term)) {
          return true;
        }
      }

      // Recherche dans emails
      if (contact.emails) {
        for (const email of contact.emails) {
          if (email.address.toLowerCase().includes(term)) {
            return true;
          }
        }
      }

      return false;
    });
  }
}

// ===========================
// EXPORT SINGLETON
// ===========================

export const contactsImportService = new ContactsImportService();

export default contactsImportService;
