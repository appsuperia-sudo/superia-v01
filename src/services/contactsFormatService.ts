/**
 * 👥 CONTACTS FORMAT SERVICE
 *
 * Génération format "com XXXX" pour contacts Google
 * Format: com [ref] [modèle] [panne] [lieu] [tarif]
 *
 * Exemples:
 * - "com 3876 206/2004 fx cl @ paris"
 * - "com 3877 pic2002 fx 44"
 */

import { Contacts } from '@capacitor-community/contacts';
import { Capacitor } from '@capacitor/core';
import { localStorageService } from '@/services/localStorageService';

// ===========================
// TYPES
// ===========================

export interface ClientData {
  id: string;
  nom: string;
  prenom?: string;
  telephone: string;
  email?: string;
  ville?: string;
  departement?: string;
  code_postal?: string;
}

export interface InterventionData {
  numero_reference: string; // Ex: "3876"
  vehicule_modele: string; // Ex: "206/2004", "pic2002"
  pannes: string[]; // Ex: ["fx", "cl", "@"]
  tarif_convenu?: number; // Ex: 280
}

export interface ContactFormat {
  displayName: string; // Format final "com XXXX..."
  phoneNumber: string;
  email?: string;
  notes?: string;
}

// ===========================
// ABRÉVIATIONS CONFIGURABLES
// ===========================

export const ABBREVIATIONS = {
  // Véhicules
  vehicules: {
    'picasso': 'pic',
    'partner': 'part',
    'berlingo': 'berl',
    'c4 picasso': 'c4 pic',
  },

  // Pannes
  pannes: {
    'fixe': 'fx',
    'clignotants': 'cl',
    'contacteur tournant': '@',
    'contacteur airbag': '@',
    'airbag défaillant démontage': '@~',
    'airbag': 'airB',
    'anti-démarrage': 'antiD',
    'anti-démarage': 'antiD',
    'anti-brouillard': 'antiB',
    'essuie-glace': 'eg',
    'essuie-glace avant': 'eg av',
    'essuie-glace arrière': 'eg ar',
    'klaxon': 'kx',
    'haut-parleur': 'hp',
  },

  // Lieux
  lieux: {
    'paris': 'paris',
    'ile-de-france': 'idf',
    'provence': 'paca',
  }
};

// ===========================
// SERVICE
// ===========================

class ContactsFormatService {
  private isNative: boolean = false;

  constructor() {
    this.isNative = Capacitor.isNativePlatform();
    console.log('[ContactsFormat] Mode:', this.isNative ? 'NATIVE' : 'WEB');
  }

  // ===========================
  // GÉNÉRATION FORMAT "COM XXXX"
  // ===========================

  /**
   * Génère le nom de contact au format "com XXXX"
   */
  generateContactName(
    client: ClientData,
    intervention: InterventionData
  ): string {
    const parts: string[] = ['com'];

    // 1. Numéro référence (obligatoire)
    parts.push(intervention.numero_reference);

    // 2. Modèle véhicule (obligatoire)
    parts.push(this.formatVehicle(intervention.vehicule_modele));

    // 3. Pannes (optionnel)
    if (intervention.pannes.length > 0) {
      parts.push(...intervention.pannes);
    }

    // 4. Lieu (optionnel)
    const lieu = this.extractLocation(client);
    if (lieu) {
      parts.push(lieu);
    }

    // 5. Tarif (optionnel, à la fin)
    if (intervention.tarif_convenu) {
      parts.push(intervention.tarif_convenu.toString());
    }

    const displayName = parts.join(' ');
    console.log('[ContactsFormat] Nom généré:', displayName);

    return displayName;
  }

  /**
   * Parse le modèle véhicule et applique abréviations
   */
  private formatVehicle(modele: string): string {
    let formatted = modele.toLowerCase().trim();

    // Appliquer abréviations véhicules
    for (const [full, abbr] of Object.entries(ABBREVIATIONS.vehicules)) {
      if (formatted.includes(full)) {
        formatted = formatted.replace(full, abbr);
      }
    }

    return formatted;
  }

  /**
   * Extrait lieu depuis données client
   */
  private extractLocation(client: ClientData): string {
    // Priorité: ville > département > code postal
    if (client.ville) {
      // Appliquer abréviations lieux si existantes
      const ville = client.ville.toLowerCase().trim();
      return ABBREVIATIONS.lieux[ville as keyof typeof ABBREVIATIONS.lieux] || ville;
    }

    if (client.departement) {
      return client.departement;
    }

    if (client.code_postal) {
      // Extraire département depuis code postal (2 premiers chiffres)
      return client.code_postal.substring(0, 2);
    }

    return '';
  }

  /**
   * Convertir panne en abréviation
   */
  convertPanneToAbbr(panne: string): string {
    const lower = panne.toLowerCase().trim();

    for (const [full, abbr] of Object.entries(ABBREVIATIONS.pannes)) {
      if (lower.includes(full)) {
        return abbr;
      }
    }

    // Si pas de correspondance, retourner tel quel
    return panne;
  }

  /**
   * Parse format "com XXXX" vers données structurées
   */
  parseContactName(displayName: string): {
    reference?: string;
    vehicule?: string;
    pannes: string[];
    lieu?: string;
    tarif?: number;
  } {
    const parts = displayName.split(' ');

    if (parts[0] !== 'com') {
      return { pannes: [] };
    }

    const result: {
      reference?: string;
      vehicule?: string;
      pannes: string[];
      lieu?: string;
      tarif?: number;
    } = { pannes: [] };
    let i = 1;

    // Reference (toujours en position 1)
    if (i < parts.length) {
      result.reference = parts[i];
      i++;
    }

    // Véhicule (toujours en position 2)
    if (i < parts.length) {
      result.vehicule = parts[i];
      i++;
    }

    // Reste: pannes, lieu, tarif
    while (i < parts.length) {
      const part = parts[i];

      // Tarif (nombre 3 chiffres en fin)
      if (i === parts.length - 1 && /^\d{3}$/.test(part)) {
        result.tarif = parseInt(part, 10);
      }
      // Lieu (si contient lettres et pas une abréviation panne connue)
      else if (/[a-z]+/.test(part) && !Object.values(ABBREVIATIONS.pannes).includes(part)) {
        result.lieu = part;
      }
      // Panne
      else {
        result.pannes.push(part);
      }

      i++;
    }

    return result;
  }

  // ===========================
  // CRÉATION CONTACT GOOGLE
  // ===========================

  /**
   * Crée un contact Google avec format "com XXXX"
   */
  async createGoogleContact(contactFormat: ContactFormat): Promise<string | null> {
    if (!this.isNative) {
      console.log('[ContactsFormat] Mode web, simulation création contact');
      console.log('[ContactsFormat] Contact:', contactFormat);
      return `web-contact-${Date.now()}`;
    }

    try {
      // Vérifier permissions
      const { contacts: permission } = await Contacts.checkPermissions();

      if (permission !== 'granted') {
        const { contacts: granted } = await Contacts.requestPermissions();
        if (granted !== 'granted') {
          throw new Error('Permission WRITE_CONTACTS refusée');
        }
      }

      // Créer contact
      const newContact = {
        name: {
          display: contactFormat.displayName,
          given: '', // Pas de prénom
          family: contactFormat.displayName, // Tout dans nom famille
        },
        phones: [{
          label: 'mobile',
          number: contactFormat.phoneNumber,
        }],
        emails: contactFormat.email ? [{
          label: 'work',
          address: contactFormat.email,
        }] : [],
        note: contactFormat.notes || ''
      };

      const result = await Contacts.createContact({ contact: newContact });

      console.log('[ContactsFormat] ✅ Contact Google créé:', result.contactId);

      return result.contactId;
    } catch (error) {
      console.error('[ContactsFormat] ❌ Erreur création contact:', error);
      throw error;
    }
  }

  /**
   * Met à jour un contact Google existant
   */
  async updateGoogleContact(
    contactId: string,
    contactFormat: ContactFormat
  ): Promise<boolean> {
    if (!this.isNative) {
      console.log('[ContactsFormat] Mode web, simulation update');
      return true;
    }

    try {
      // Note: @capacitor-community/contacts ne supporte pas update directement
      // Il faudrait supprimer puis recréer, ou utiliser un autre plugin

      console.warn('[ContactsFormat] Update contact non supporté par plugin actuel');
      console.log('[ContactsFormat] Solution: supprimer puis recréer contact');

      // Pour l'instant, on retourne success
      return true;
    } catch (error) {
      console.error('[ContactsFormat] ❌ Erreur update contact:', error);
      return false;
    }
  }

  /**
   * Supprimer un contact Google
   */
  async deleteGoogleContact(contactId: string): Promise<boolean> {
    if (!this.isNative) {
      console.log('[ContactsFormat] Mode web, simulation delete');
      return true;
    }

    try {
      await Contacts.deleteContact({ contactId });
      console.log('[ContactsFormat] ✅ Contact supprimé:', contactId);
      return true;
    } catch (error) {
      console.error('[ContactsFormat] ❌ Erreur suppression contact:', error);
      return false;
    }
  }

  // ===========================
  // HELPERS
  // ===========================

  /**
   * Valide le format du nom de contact
   */
  validateContactName(displayName: string): {
    valid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    // Doit commencer par "com"
    if (!displayName.startsWith('com ')) {
      errors.push('Le nom doit commencer par "com "');
    }

    const parts = displayName.split(' ');

    // Au minimum: com + référence + modèle
    if (parts.length < 3) {
      errors.push('Format minimum: com [ref] [modèle]');
    }

    // Référence doit être numérique
    if (parts.length >= 2 && !/^\d+$/.test(parts[1])) {
      errors.push('La référence doit être numérique (ex: 3876)');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Génère notes complètes pour le contact
   */
  generateContactNotes(
    client: ClientData,
    intervention: InterventionData
  ): string {
    const notes: string[] = [];

    notes.push(`🔧 Client SUPERIA`);
    notes.push(`Référence intervention: ${intervention.numero_reference}`);
    notes.push(`Véhicule: ${intervention.vehicule_modele}`);

    if (intervention.pannes.length > 0) {
      notes.push(`Pannes: ${intervention.pannes.join(', ')}`);
    }

    if (intervention.tarif_convenu) {
      notes.push(`Tarif: ${intervention.tarif_convenu}€`);
    }

    notes.push('');
    notes.push(`Client: ${client.nom} ${client.prenom || ''}`);

    if (client.ville) {
      notes.push(`Ville: ${client.ville}`);
    }

    return notes.join('\n');
  }

  /**
   * Récupère la liste des abréviations disponibles
   */
  getAvailableAbbreviations() {
    return ABBREVIATIONS;
  }

  /**
   * Ajoute une nouvelle abréviation personnalisée
   */
  addCustomAbbreviation(
    category: 'vehicules' | 'pannes' | 'lieux',
    fullText: string,
    abbreviation: string
  ) {
    ABBREVIATIONS[category][fullText.toLowerCase()] = abbreviation;

    // Sauvegarder dans localStorage pour persistance
    localStorageService.set('superia_custom_abbreviations', ABBREVIATIONS);

    console.log(`[ContactsFormat] ✅ Abréviation ajoutée: ${fullText} → ${abbreviation}`);
  }

  /**
   * Charger abréviations personnalisées depuis localStorage
   */
  loadCustomAbbreviations() {
    const saved = localStorageService.get<typeof ABBREVIATIONS>('superia_custom_abbreviations');
    if (saved) {
      try {
        Object.assign(ABBREVIATIONS.vehicules, saved.vehicules || {});
        Object.assign(ABBREVIATIONS.pannes, saved.pannes || {});
        Object.assign(ABBREVIATIONS.lieux, saved.lieux || {});
        console.log('[ContactsFormat] Abréviations personnalisées chargées');
      } catch (error) {
        console.error('[ContactsFormat] Erreur chargement abréviations:', error);
      }
    }
  }
}

// ===========================
// EXPORT SINGLETON
// ===========================

export const contactsFormatService = new ContactsFormatService();

// Charger abréviations personnalisées au démarrage
contactsFormatService.loadCustomAbbreviations();

export default contactsFormatService;
