/**
 * ExtractTarifService - Extraction et validation de tarifs depuis SMS
 *
 * Parse les montants en euros depuis les messages SMS recus,
 * compare avec les tarifs SUPERIA via tarifCalculator,
 * et genere des reponses devis automatiques.
 */

import { calculerTarifIntervention, genererDescriptionTarif } from '@/utils/tarifCalculator';
import { TYPES_PANNE } from '@/constants/tarifs';

export interface TarifExtraction {
  found: boolean;
  montant: number | null;
  pattern: 'euro_symbol' | 'mot_prix' | 'mot_devis' | 'mot_cout' | 'mot_tarif' | null;
  rawMatch: string;
  confidence: number;
}

export interface TarifComparison {
  clientPrice: number;
  ourPrice: number;
  difference: number;
  percentDiff: number;
  recommendation: 'accepter' | 'negocier' | 'refuser';
  detail: string;
}

export interface DevisAutoResult {
  tarifBase: number;
  total: number;
  typeReparation: 'SIMPLE' | 'COMPLEXE';
  garantieMois: number;
  smsMessage: string;
  detailComplet: string;
}

const PRIX_PATTERNS = [
  // "280€", "280 €", "280euros"
  { regex: /(\d{2,4})\s*(?:€|euros?)\b/gi, type: 'euro_symbol' as const },
  // "prix: 280", "prix 280", "prix de 280"
  { regex: /prix\s*(?:de\s*)?:?\s*(\d{2,4})/gi, type: 'mot_prix' as const },
  // "devis: 280", "devis 280", "devis de 280", "devis a 280"
  { regex: /devis\s*(?:de\s*|[àa]\s*)?:?\s*(\d{2,4})/gi, type: 'mot_devis' as const },
  // "coute 280", "cout 280", "coûte 280"
  { regex: /co[uû]t(?:e|er?)?\s*(?:de\s*)?:?\s*(\d{2,4})/gi, type: 'mot_cout' as const },
  // "tarif: 280", "tarif 280", "tarif de 280"
  { regex: /tarif\s*(?:de\s*)?:?\s*(\d{2,4})/gi, type: 'mot_tarif' as const },
];

const PLAUSIBLE_MIN = 50;
const PLAUSIBLE_MAX = 1000;

class ExtractTarifService {
  /**
   * Extraire un montant en euros depuis un message SMS.
   */
  extractFromMessage(message: string): TarifExtraction {
    const normalized = message.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

    for (const { regex, type } of PRIX_PATTERNS) {
      regex.lastIndex = 0;
      const match = regex.exec(normalized);
      if (match) {
        const montant = parseInt(match[1], 10);
        if (montant >= PLAUSIBLE_MIN && montant <= PLAUSIBLE_MAX) {
          return {
            found: true,
            montant,
            pattern: type,
            rawMatch: match[0],
            confidence: type === 'euro_symbol' ? 0.95 : 0.8,
          };
        }
      }
    }

    return { found: false, montant: null, pattern: null, rawMatch: '', confidence: 0 };
  }

  /**
   * Comparer un prix extrait avec notre tarif calcule.
   */
  compareWithOurTarif(
    clientPrice: number,
    anneeVehicule: number,
    typeProbleme: string,
    avecIntervention: boolean,
    avecEnvoi: boolean
  ): TarifComparison {
    const calcul = calculerTarifIntervention({
      anneeVehicule,
      typeProbleme,
      avecIntervention,
      avecEnvoi,
    });

    const difference = clientPrice - calcul.total;
    const percentDiff = Math.round((difference / calcul.total) * 100);

    let recommendation: TarifComparison['recommendation'];
    let detail: string;

    if (Math.abs(percentDiff) <= 5) {
      recommendation = 'accepter';
      detail = `Prix client (${clientPrice}) proche de notre tarif (${calcul.total}). Ecart ${percentDiff}%.`;
    } else if (clientPrice > calcul.total) {
      recommendation = 'accepter';
      detail = `Client propose ${clientPrice}, notre tarif ${calcul.total}. Marge +${difference}.`;
    } else if (percentDiff >= -15) {
      recommendation = 'negocier';
      detail = `Client propose ${clientPrice}, notre tarif ${calcul.total}. Ecart ${difference} (${percentDiff}%).`;
    } else {
      recommendation = 'refuser';
      detail = `Client propose ${clientPrice}, trop bas vs notre tarif ${calcul.total}. Ecart ${difference} (${percentDiff}%).`;
    }

    return { clientPrice, ourPrice: calcul.total, difference, percentDiff, recommendation, detail };
  }

  /**
   * Detecter le type de reparation depuis le contenu SMS.
   */
  detectTypeReparation(message: string): 'SIMPLE' | 'COMPLEXE' {
    const lower = message.toLowerCase();
    const complexeKeywords = TYPES_PANNE.COMPLEXE.exemples.map(e => e.toLowerCase());
    const isComplexe = complexeKeywords.some(kw => lower.includes(kw.split(' ')[0]));
    return isComplexe ? 'COMPLEXE' : 'SIMPLE';
  }

  /**
   * Detecter l'annee vehicule depuis le contenu SMS.
   * Cherche un nombre a 4 chiffres entre 1990 et 2026.
   */
  detectAnneeVehicule(message: string): number | null {
    const matches = message.match(/\b(19[9]\d|20[0-2]\d)\b/g);
    if (matches) {
      const annees = matches.map(Number).filter(a => a >= 1990 && a <= 2026);
      if (annees.length === 1) return annees[0];
      // Si plusieurs, prendre la plus probable (pas 2025/2026 qui sont des dates)
      const vehiculeAnnees = annees.filter(a => a <= 2024);
      if (vehiculeAnnees.length > 0) return vehiculeAnnees[0];
    }
    return null;
  }

  /**
   * Generer un devis automatique depuis les infos extraites du SMS.
   */
  generateDevisAuto(params: {
    clientName: string;
    anneeVehicule: number;
    typeProbleme: string;
    modePrestation: 'envoi' | 'sur_place';
  }): DevisAutoResult {
    const avecEnvoi = params.modePrestation === 'envoi';
    const avecIntervention = params.modePrestation === 'sur_place';

    const calcul = calculerTarifIntervention({
      anneeVehicule: params.anneeVehicule,
      typeProbleme: params.typeProbleme,
      avecIntervention,
      avecEnvoi,
    });

    const detailComplet = genererDescriptionTarif(calcul);

    let smsMessage: string;
    if (avecEnvoi) {
      smsMessage = `Bonjour ${params.clientName}, pour la reparation de votre commodo (${calcul.typeReparation.toLowerCase()}), le tarif est de ${calcul.tarifBase} + ${calcul.coutEnvoi} frais de port = ${calcul.total} TTC. Garantie ${calcul.garantieMois} mois. Envoyez-le a : 9Ter les Noes, 35890 Bourg-des-Comptes. Cordialement, Superia.`;
    } else {
      smsMessage = `Bonjour ${params.clientName}, pour la reparation de votre commodo (${calcul.typeReparation.toLowerCase()}), le tarif est de ${calcul.total} TTC (reparation ${calcul.tarifBase} + intervention vehicule ${calcul.coutIntervention}). Garantie ${calcul.garantieMois} mois. Cordialement, Superia.`;
    }

    return {
      tarifBase: calcul.tarifBase,
      total: calcul.total,
      typeReparation: calcul.typeReparation,
      garantieMois: calcul.garantieMois,
      smsMessage,
      detailComplet,
    };
  }

  /**
   * Analyse complete d'un SMS pour extraction tarif + generation devis.
   * Retourne null si pas de demande de devis detectee.
   */
  analyzeForTarif(message: string, clientName: string): {
    extraction: TarifExtraction;
    anneeDetectee: number | null;
    typeDetecte: 'SIMPLE' | 'COMPLEXE';
    devisAuto: DevisAutoResult | null;
  } {
    const extraction = this.extractFromMessage(message);
    const anneeDetectee = this.detectAnneeVehicule(message);
    const typeDetecte = this.detectTypeReparation(message);

    let devisAuto: DevisAutoResult | null = null;

    // Generer devis auto si on a assez d'infos
    if (anneeDetectee) {
      devisAuto = this.generateDevisAuto({
        clientName,
        anneeVehicule: anneeDetectee,
        typeProbleme: typeDetecte === 'COMPLEXE' ? 'airbag' : 'clignotants',
        modePrestation: 'envoi', // defaut envoi
      });
    }

    return { extraction, anneeDetectee, typeDetecte, devisAuto };
  }
}

export const extractTarifService = new ExtractTarifService();
