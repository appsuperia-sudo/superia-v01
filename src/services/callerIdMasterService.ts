import { clientService } from './clientService';
import { googlePhoneLookup } from './googlePhoneLookup';
import { perplexityService } from './perplexityService';
import { notificationService } from './notificationService';

export interface CallerIdResult {
  phoneNumber: string;
  name: string;
  type: 'CLIENT' | 'PRO' | 'SPAM' | 'INCONNU';
  source: 'LOCAL' | 'GOOGLE' | 'IA' | 'CACHE';
  details?: string;
  photoUrl?: string;
  spamScore?: number;
  location?: string;
  clientInfo?: { id: string; nom: string; prenom?: string; telephone: string; statut?: string };
}

class CallerIdMasterService {
  private cache = new Map<string, CallerIdResult>();

  /**
   * Identification complète d'un numéro entrant
   */
  async identify(phoneNumber: string): Promise<CallerIdResult> {
    // 1. Vérifier le cache mémoire (pour rapidité pendant l'appel)
    if (this.cache.has(phoneNumber)) {
      console.log('📱 CallerIdMaster - Hit Cache:', phoneNumber);
      return { ...this.cache.get(phoneNumber)!, source: 'CACHE' };
    }

    console.log('📱 CallerIdMaster - Identification de:', phoneNumber);

    // 2. Recherche LOCAL (Supabase Clients) - PRIORITÉ 1
    try {
      const clients = await clientService.search(phoneNumber);
      if (clients && clients.length > 0) {
        const client = clients[0];
        const result: CallerIdResult = {
          phoneNumber,
          name: `${client.prenom} ${client.nom}`,
          type: 'CLIENT',
          source: 'LOCAL',
          details: `${client.vehicule_marque} ${client.vehicule_modele} (${client.vehicule_annee})`,
          clientInfo: client
        };
        this.cache.set(phoneNumber, result);
        return result;
      }
    } catch (e) {
      console.error('Erreur recherche locale:', e);
    }

    // 3. Recherche GOOGLE PLACES - PRIORITÉ 2
    try {
      const googleRes = await googlePhoneLookup.lookupPhoneNumber(phoneNumber);
      if (googleRes && googleRes.businessName) {
        const result: CallerIdResult = {
          phoneNumber,
          name: googleRes.businessName,
          type: 'PRO',
          source: 'GOOGLE',
          details: googleRes.category || 'Établissement professionnel',
          photoUrl: googleRes.photoUrl,
          location: googleRes.address
        };
        this.cache.set(phoneNumber, result);
        return result;
      }
    } catch (e) {
      console.error('Erreur recherche Google:', e);
    }

    // 4. Recherche IA PERPLEXITY (Web & Spam) - PRIORITÉ 3
    try {
      const iaRes = await perplexityService.lookupPhoneNumber(phoneNumber);
      if (iaRes.type !== 'inconnu') {
        const result: CallerIdResult = {
          phoneNumber,
          name: iaRes.name || (iaRes.type === 'spam' ? '📞 DÉMARCHAGE' : '📞 Inconnu'),
          type: iaRes.type === 'spam' ? 'SPAM' : (iaRes.type === 'pro' ? 'PRO' : 'INCONNU'),
          source: 'IA',
          details: iaRes.description,
          spamScore: iaRes.spamScore,
          location: iaRes.location
        };

        // Si c'est un spam critique, on prévient via notification
        if (iaRes.spamScore > 70) {
          notificationService.warning(`Spam détecté: ${phoneNumber}`, iaRes.description || 'Démarchage signalé');
        }

        this.cache.set(phoneNumber, result);
        return result;
      }
    } catch (e) {
      console.error('Erreur recherche IA:', e);
    }

    // 5. Par défaut : Inconnu
    const defaultRes: CallerIdResult = {
      phoneNumber,
      name: '📞 Numéro inconnu',
      type: 'INCONNU',
      source: 'IA'
    };
    this.cache.set(phoneNumber, defaultRes);
    return defaultRes;
  }

  /**
   * Vider le cache
   */
  clearCache(): void {
    this.cache.clear();
  }
}

export const callerIdMaster = new CallerIdMasterService();
