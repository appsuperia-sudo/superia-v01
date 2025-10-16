/**
 * GOOGLE PHONE LOOKUP API
 * Enrichir Caller ID avec infos publiques Google
 *
 * API utilisée: Google Places API (Phone Number Lookup)
 * Alternative: Truecaller API, Whitepages API
 *
 * IMPORTANT: Cette fonctionnalité est OPTIONNELLE
 * Fonctionne déjà sans API via Contacts Android
 */

export interface GooglePhoneLookupResult {
  name?: string;
  businessName?: string;
  photoUrl?: string;
  address?: string;
  website?: string;
  category?: string;
  verified?: boolean;
}

class GooglePhoneLookupService {
  private apiKey: string | null = null;

  constructor() {
    this.apiKey = import.meta.env.VITE_GOOGLE_PLACES_API_KEY || null;
  }

  /**
   * Lookup numéro via Google Places API
   *
   * Documentation:
   * https://developers.google.com/maps/documentation/places/web-service/search-text
   */
  async lookupPhoneNumber(phoneNumber: string): Promise<GooglePhoneLookupResult | null> {
    if (!this.apiKey) {
      console.warn('⚠️ Google Places API key manquante (fonctionnalité optionnelle)');
      return null;
    }

    try {
      // Normaliser numéro pour recherche
      const normalized = this.normalizePhoneNumber(phoneNumber);

      // Appel Google Places Text Search API
      const response = await fetch(
        `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(normalized)}&key=${this.apiKey}`
      );

      if (!response.ok) {
        throw new Error(`Google API error: ${response.status}`);
      }

      const data = await response.json();

      if (data.status !== 'OK' || !data.results || data.results.length === 0) {
        console.log('ℹ️ Aucun résultat Google pour:', phoneNumber);
        return null;
      }

      // Premier résultat (meilleure correspondance)
      const place = data.results[0];

      // Récupérer photo si disponible
      let photoUrl: string | undefined;
      if (place.photos && place.photos.length > 0) {
        const photoReference = place.photos[0].photo_reference;
        photoUrl = `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photoreference=${photoReference}&key=${this.apiKey}`;
      }

      const result: GooglePhoneLookupResult = {
        businessName: place.name,
        photoUrl,
        address: place.formatted_address,
        category: place.types?.[0],
        verified: place.business_status === 'OPERATIONAL',
      };

      console.log('✅ Google Lookup réussi:', result.businessName);
      return result;

    } catch (error) {
      console.error('Erreur Google Phone Lookup:', error);
      return null;
    }
  }

  /**
   * Lookup via Google People API (alternative)
   * Nécessite OAuth2 et consentement utilisateur
   */
  async lookupViaGooglePeople(phoneNumber: string): Promise<GooglePhoneLookupResult | null> {
    // TODO: Implémenter avec Google People API
    // https://developers.google.com/people/api/rest/v1/people/searchContacts

    console.warn('Google People API non implémentée (nécessite OAuth2)');
    return null;
  }

  /**
   * Normaliser numéro pour recherche
   */
  private normalizePhoneNumber(phoneNumber: string): string {
    // Retirer espaces, tirets, parenthèses
    let normalized = phoneNumber.replace(/[\s\-\(\)]/g, '');

    // Ajouter indicatif pays si absent (+33 pour France)
    if (!normalized.startsWith('+')) {
      // Si commence par 0, remplacer par +33
      if (normalized.startsWith('0')) {
        normalized = '+33' + normalized.substring(1);
      } else {
        normalized = '+33' + normalized;
      }
    }

    return normalized;
  }

  /**
   * Vérifier si API disponible
   */
  isAvailable(): boolean {
    return this.apiKey !== null;
  }
}

export const googlePhoneLookup = new GooglePhoneLookupService();


// =====================================
// ALTERNATIVES GRATUITES/PAYANTES
// =====================================

/**
 * OPTION 1: Truecaller API (payant mais complet)
 * - Nom entreprise
 * - Logo
 * - Catégorie business
 * - Spam score
 * https://developer.truecaller.com/
 */

/**
 * OPTION 2: Numverify API (freemium)
 * - Validation numéro
 * - Type (mobile, fixe)
 * - Opérateur
 * - Localisation
 * https://numverify.com/
 */

/**
 * OPTION 3: Whitepages API (payant)
 * - Nom propriétaire
 * - Adresse
 * - Type téléphone
 * https://pro.whitepages.com/
 */

/**
 * OPTION 4: Twilio Lookup API (payant)
 * - Validation numéro
 * - Opérateur
 * - Format international
 * https://www.twilio.com/docs/lookup
 */

/**
 * RECOMMANDATION:
 * 1. Utiliser Contacts Android (GRATUIT) - Déjà implémenté ✅
 * 2. Ajouter Google Places API (gratuit jusqu'à certain quota)
 * 3. Si budget: Truecaller API (meilleure base de données)
 */
