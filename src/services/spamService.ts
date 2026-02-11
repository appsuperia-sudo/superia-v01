/**
 * Service de gestion des numéros spam
 * Utilise Supabase + localStorage fallback
 *
 * 🆕 V2: Détection intelligente spam + localisation
 */

import { supabase } from '@/integrations/supabase/client';

interface SpamNumber {
  id: string;
  telephone: string;
  nom?: string;
  raison?: string;
  created_at: string;
}

// 🆕 Résultat d'analyse d'un numéro
export interface PhoneAnalysis {
  isSpam: boolean;
  spamScore: number;        // 0.0 à 1.0
  spamReason?: string;
  location: PhoneLocation;
  callHistory: CallHistoryStats;
  callerType: 'CLIENT' | 'CONTACT' | 'SPAM' | 'INCONNU';
}

export interface PhoneLocation {
  country: string;          // 'France', 'Belgique', etc.
  countryCode: string;      // 'FR', 'BE', etc.
  isFrench: boolean;
  isEuropean: boolean;
  isSuspicious: boolean;    // Pays à risque spam
  flag: string;             // Emoji drapeau
}

export interface CallHistoryStats {
  totalCalls: number;
  callsLast24h: number;
  callsLastWeek: number;
  lastCallDate?: Date;
}

// 🔍 Préfixes téléphoniques par pays
const COUNTRY_PREFIXES: Record<string, { country: string; code: string; flag: string; european: boolean; suspicious: boolean }> = {
  '+33': { country: 'France', code: 'FR', flag: '🇫🇷', european: true, suspicious: false },
  '+32': { country: 'Belgique', code: 'BE', flag: '🇧🇪', european: true, suspicious: false },
  '+41': { country: 'Suisse', code: 'CH', flag: '🇨🇭', european: true, suspicious: false },
  '+352': { country: 'Luxembourg', code: 'LU', flag: '🇱🇺', european: true, suspicious: false },
  '+377': { country: 'Monaco', code: 'MC', flag: '🇲🇨', european: true, suspicious: false },
  '+34': { country: 'Espagne', code: 'ES', flag: '🇪🇸', european: true, suspicious: false },
  '+39': { country: 'Italie', code: 'IT', flag: '🇮🇹', european: true, suspicious: false },
  '+49': { country: 'Allemagne', code: 'DE', flag: '🇩🇪', european: true, suspicious: false },
  '+44': { country: 'Royaume-Uni', code: 'GB', flag: '🇬🇧', european: true, suspicious: false },
  '+1': { country: 'USA/Canada', code: 'US', flag: '🇺🇸', european: false, suspicious: true },  // Souvent spam
  '+212': { country: 'Maroc', code: 'MA', flag: '🇲🇦', european: false, suspicious: false },
  '+216': { country: 'Tunisie', code: 'TN', flag: '🇹🇳', european: false, suspicious: false },
  '+213': { country: 'Algérie', code: 'DZ', flag: '🇩🇿', european: false, suspicious: false },
  '+221': { country: 'Sénégal', code: 'SN', flag: '🇸🇳', european: false, suspicious: true },  // Spam fréquent
  '+225': { country: 'Côte d\'Ivoire', code: 'CI', flag: '🇨🇮', european: false, suspicious: true },  // Spam fréquent
  '+234': { country: 'Nigeria', code: 'NG', flag: '🇳🇬', european: false, suspicious: true },  // Arnaques fréquentes
  '+91': { country: 'Inde', code: 'IN', flag: '🇮🇳', european: false, suspicious: true },  // Call centers
  '+86': { country: 'Chine', code: 'CN', flag: '🇨🇳', european: false, suspicious: true },
  '+7': { country: 'Russie', code: 'RU', flag: '🇷🇺', european: false, suspicious: true },
};

// 🚫 Préfixes français souvent utilisés par les spammeurs
const FRENCH_SPAM_PREFIXES = [
  '0162', '0163', '0270', '0271', '0377', '0378', '0424', '0425',
  '0568', '0569', '0948', '0949',  // Numéros surtaxés/marketing
  '09',   // Numéros VoIP (souvent télémarketing)
];

class SpamService {
  private localSpamCache: Set<string> = new Set();
  private initialized = false;

  /**
   * Initialiser le cache local depuis Supabase
   */
  async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      // Charger depuis localStorage d'abord (plus rapide)
      const cached = localStorage.getItem('spam_numbers');
      if (cached) {
        const numbers = JSON.parse(cached) as string[];
        numbers.forEach(n => this.localSpamCache.add(this.normalizePhone(n)));
      }

      // Puis synchroniser avec Supabase
      const { data, error } = await supabase
        .from('spam_numbers')
        .select('telephone');

      if (!error && data) {
        data.forEach((item: { telephone: string }) => {
          this.localSpamCache.add(this.normalizePhone(item.telephone));
        });
        // Mettre à jour localStorage
        localStorage.setItem('spam_numbers', JSON.stringify(Array.from(this.localSpamCache)));
      }

      this.initialized = true;
      console.log('✅ SpamService initialisé -', this.localSpamCache.size, 'numéros spam');
    } catch (error) {
      console.error('❌ Erreur init SpamService:', error);
    }
  }

  /**
   * Normaliser un numéro de téléphone
   */
  private normalizePhone(phone: string): string {
    return phone.replace(/[\s\-\(\)\.]/g, '').replace(/^0/, '+33');
  }

  /**
   * Vérifier si un numéro est spam
   */
  async isSpam(phoneNumber: string): Promise<boolean> {
    await this.initialize();
    const normalized = this.normalizePhone(phoneNumber);
    return this.localSpamCache.has(normalized);
  }

  /**
   * Ajouter un numéro comme spam
   * 🆕 Synchronise aussi avec le storage natif Android pour blocage automatique
   */
  async addSpam(phoneNumber: string, nom?: string, raison?: string): Promise<boolean> {
    try {
      const normalized = this.normalizePhone(phoneNumber);

      // Ajouter au cache local immédiatement
      this.localSpamCache.add(normalized);

      // 🆕 Sauvegarder en JSON pour que le Java puisse le lire
      const spamArray = Array.from(this.localSpamCache);
      localStorage.setItem('spam_numbers', JSON.stringify(spamArray));

      // 🆕 Synchroniser avec Capacitor Storage (lu par Android natif)
      try {
        const { Preferences } = await import('@capacitor/preferences');
        await Preferences.set({ key: 'spam_numbers', value: JSON.stringify(spamArray) });
        console.log('📱 Liste spam synchronisée avec Android natif');
      } catch (e) {
        console.warn('⚠️ Capacitor Preferences non disponible:', e);
      }

      // Ajouter à Supabase (ignore error if table doesn't exist yet)
      try {
        await supabase
          .from('spam_numbers')
          .upsert({
            telephone: normalized,
            nom: nom || null,
            raison: raison || null,
          }, {
            onConflict: 'telephone'
          });
      } catch (dbError) {
        console.warn('⚠️ Table spam_numbers non disponible:', dbError);
      }

      console.log('🚫 Numéro ajouté comme spam:', normalized);
      return true;
    } catch (error) {
      console.error('❌ Erreur addSpam:', error);
      return false;
    }
  }

  /**
   * Retirer un numéro de la liste spam
   * 🆕 Synchronise aussi avec le storage natif Android
   */
  async removeSpam(phoneNumber: string): Promise<boolean> {
    try {
      const normalized = this.normalizePhone(phoneNumber);

      // Retirer du cache local
      this.localSpamCache.delete(normalized);

      // 🆕 Sauvegarder en JSON pour que le Java puisse le lire
      const spamArray = Array.from(this.localSpamCache);
      localStorage.setItem('spam_numbers', JSON.stringify(spamArray));

      // 🆕 Synchroniser avec Capacitor Storage (lu par Android natif)
      try {
        const { Preferences } = await import('@capacitor/preferences');
        await Preferences.set({ key: 'spam_numbers', value: JSON.stringify(spamArray) });
        console.log('📱 Liste spam synchronisée avec Android natif');
      } catch (e) {
        console.warn('⚠️ Capacitor Preferences non disponible:', e);
      }

      // Retirer de Supabase
      try {
        await supabase
          .from('spam_numbers')
          .delete()
          .eq('telephone', normalized);
      } catch (dbError) {
        console.warn('⚠️ Table spam_numbers non disponible:', dbError);
      }

      console.log('✅ Numéro retiré du spam:', normalized);
      return true;
    } catch (error) {
      console.error('❌ Erreur removeSpam:', error);
      return false;
    }
  }

  /**
   * Récupérer tous les numéros spam
   */
  async getAllSpam(): Promise<SpamNumber[]> {
    try {
      const { data, error } = await supabase
        .from('spam_numbers')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('⚠️ Table spam_numbers non disponible');
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('❌ Erreur getAllSpam:', error);
      return [];
    }
  }

  // ========================================
  // 🆕 NOUVELLES FONCTIONS - ANALYSE INTELLIGENTE
  // ========================================

  /**
   * 🔍 Analyser un numéro de téléphone complet
   * Retourne : localisation, score spam, type appelant
   */
  async analyzePhone(phoneNumber: string, isClient: boolean = false): Promise<PhoneAnalysis> {
    await this.initialize();

    const normalized = this.normalizePhone(phoneNumber);
    const location = this.getPhoneLocation(normalized);
    const callHistory = await this.getCallHistory(normalized);
    const isInSpamList = this.localSpamCache.has(normalized);

    // Calculer le score de spam
    const { score, reason } = this.calculateSpamScore(
      normalized,
      location,
      callHistory,
      isInSpamList,
      isClient
    );

    // Déterminer le type d'appelant
    let callerType: 'CLIENT' | 'CONTACT' | 'SPAM' | 'INCONNU' = 'INCONNU';
    if (isClient) {
      callerType = 'CLIENT';
    } else if (isInSpamList || score > 0.7) {
      callerType = 'SPAM';
    } else if (score < 0.3) {
      callerType = 'CONTACT';  // Probablement légitime
    }

    console.log(`📊 Analyse téléphone ${phoneNumber}:`, {
      location: location.country,
      spamScore: score,
      callerType,
      reason
    });

    return {
      isSpam: isInSpamList || score > 0.7,
      spamScore: score,
      spamReason: reason,
      location,
      callHistory,
      callerType
    };
  }

  /**
   * 🌍 Détecter la localisation d'un numéro
   */
  getPhoneLocation(phoneNumber: string): PhoneLocation {
    const normalized = this.normalizePhone(phoneNumber);

    // Chercher le préfixe correspondant
    for (const [prefix, info] of Object.entries(COUNTRY_PREFIXES)) {
      if (normalized.startsWith(prefix)) {
        return {
          country: info.country,
          countryCode: info.code,
          isFrench: info.code === 'FR',
          isEuropean: info.european,
          isSuspicious: info.suspicious,
          flag: info.flag
        };
      }
    }

    // Si numéro français sans +33 (commence par 0)
    if (normalized.startsWith('0') && normalized.length === 10) {
      return {
        country: 'France',
        countryCode: 'FR',
        isFrench: true,
        isEuropean: true,
        isSuspicious: false,
        flag: '🇫🇷'
      };
    }

    // Numéro inconnu
    return {
      country: 'Inconnu',
      countryCode: '??',
      isFrench: false,
      isEuropean: false,
      isSuspicious: true,  // Par prudence
      flag: '🌍'
    };
  }

  /**
   * 📈 Calculer un score de spam (0.0 = légitime, 1.0 = spam certain)
   */
  private calculateSpamScore(
    phoneNumber: string,
    location: PhoneLocation,
    callHistory: CallHistoryStats,
    isInSpamList: boolean,
    isClient: boolean
  ): { score: number; reason?: string } {
    // Si c'est un client connu → pas spam
    if (isClient) {
      return { score: 0, reason: 'Client connu' };
    }

    // Si dans la liste spam → spam confirmé
    if (isInSpamList) {
      return { score: 1.0, reason: 'Numéro signalé comme spam' };
    }

    let score = 0;
    const reasons: string[] = [];

    // 1. Pays à risque (+0.4)
    if (location.isSuspicious) {
      score += 0.4;
      reasons.push(`Pays à risque (${location.country})`);
    }

    // 2. Numéro non européen (+0.2)
    if (!location.isEuropean && !location.isFrench) {
      score += 0.2;
      reasons.push('Hors Europe');
    }

    // 3. Préfixes français suspects (+0.3)
    const cleanNumber = phoneNumber.replace(/[^0-9]/g, '');
    for (const prefix of FRENCH_SPAM_PREFIXES) {
      if (cleanNumber.startsWith(prefix)) {
        score += 0.3;
        reasons.push('Préfixe télémarketing');
        break;
      }
    }

    // 4. Beaucoup d'appels en 24h (+0.5)
    if (callHistory.callsLast24h > 3) {
      score += 0.5;
      reasons.push(`${callHistory.callsLast24h} appels en 24h`);
    } else if (callHistory.callsLast24h > 1) {
      score += 0.2;
      reasons.push('Appels répétés');
    }

    // 5. Numéro masqué ou très court
    if (phoneNumber.length < 6) {
      score += 0.3;
      reasons.push('Numéro suspect');
    }

    // Plafonner à 1.0
    score = Math.min(score, 1.0);

    return {
      score,
      reason: reasons.length > 0 ? reasons.join(', ') : undefined
    };
  }

  /**
   * 📞 Récupérer l'historique d'appels d'un numéro
   * Utilise localStorage pour stocker les appels récents
   */
  private async getCallHistory(phoneNumber: string): Promise<CallHistoryStats> {
    try {
      const storageKey = 'call_history';
      const stored = localStorage.getItem(storageKey);
      const history: Record<string, number[]> = stored ? JSON.parse(stored) : {};

      const calls = history[phoneNumber] || [];
      const now = Date.now();
      const oneDayAgo = now - 24 * 60 * 60 * 1000;
      const oneWeekAgo = now - 7 * 24 * 60 * 60 * 1000;

      return {
        totalCalls: calls.length,
        callsLast24h: calls.filter(t => t > oneDayAgo).length,
        callsLastWeek: calls.filter(t => t > oneWeekAgo).length,
        lastCallDate: calls.length > 0 ? new Date(Math.max(...calls)) : undefined
      };
    } catch {
      return { totalCalls: 0, callsLast24h: 0, callsLastWeek: 0 };
    }
  }

  /**
   * 📝 Enregistrer un appel dans l'historique
   */
  async recordCall(phoneNumber: string): Promise<void> {
    try {
      const normalized = this.normalizePhone(phoneNumber);
      const storageKey = 'call_history';
      const stored = localStorage.getItem(storageKey);
      const history: Record<string, number[]> = stored ? JSON.parse(stored) : {};

      if (!history[normalized]) {
        history[normalized] = [];
      }

      // Ajouter l'appel actuel
      history[normalized].push(Date.now());

      // Garder seulement les appels des 30 derniers jours
      const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
      history[normalized] = history[normalized].filter(t => t > thirtyDaysAgo);

      localStorage.setItem(storageKey, JSON.stringify(history));
      console.log(`📞 Appel enregistré: ${phoneNumber} (${history[normalized].length} appels au total)`);
    } catch (error) {
      console.error('❌ Erreur enregistrement appel:', error);
    }
  }

  /**
   * 🎨 Obtenir la couleur du badge selon le type
   */
  static getCallerTypeColor(type: 'CLIENT' | 'CONTACT' | 'SPAM' | 'INCONNU'): string {
    switch (type) {
      case 'CLIENT': return 'bg-green-600';
      case 'CONTACT': return 'bg-blue-600';
      case 'SPAM': return 'bg-red-600';
      case 'INCONNU': return 'bg-slate-600';
    }
  }

  /**
   * 🎨 Obtenir le label du type
   */
  static getCallerTypeLabel(type: 'CLIENT' | 'CONTACT' | 'SPAM' | 'INCONNU'): string {
    switch (type) {
      case 'CLIENT': return '✅ Client';
      case 'CONTACT': return '👤 Contact';
      case 'SPAM': return '🚫 Spam';
      case 'INCONNU': return '❓ Inconnu';
    }
  }
}

export const spamService = new SpamService();
