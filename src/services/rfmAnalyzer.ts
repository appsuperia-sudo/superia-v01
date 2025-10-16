/**
 * 📊 RFM Analyzer - Analyse Recency Frequency Monetary
 * SUPERIA V1.0 - Segmentation client scientifique
 *
 * RFM est une méthode éprouvée de segmentation client basée sur :
 * - R (Recency) : Depuis combien de temps le dernier achat ?
 * - F (Frequency) : Combien d'achats au total ?
 * - M (Monetary) : Quelle valeur monétaire dépensée ?
 *
 * Chaque dimension est scorée de 1 (pire) à 5 (meilleur)
 */

import { Client } from '@/types/superia';
import { RFMScore, RFMSegment } from '@/types/churn';

class RFMAnalyzer {
  /**
   * Calcule le score RFM d'un client
   */
  calculateRFM(client: Client): RFMScore {
    const recency = this.calculateRecencyScore(client);
    const frequency = this.calculateFrequencyScore(client);
    const monetary = this.calculateMonetaryScore(client);

    const rfm_score = `${recency}${frequency}${monetary}`;
    const segment = this.determineSegment(recency, frequency, monetary);

    console.log(`📊 RFM ${client.nom}:`, { recency, frequency, monetary, segment });

    return {
      recency,
      frequency,
      monetary,
      rfm_score,
      segment,
    };
  }

  /**
   * Calcul score Récence (1-5)
   * Plus le score est élevé, plus le client est récent
   */
  private calculateRecencyScore(client: Client): number {
    if (!client.derniere_intervention) return 1;

    const lastInterventionDate = new Date(client.derniere_intervention);
    const now = new Date();
    const daysSince = Math.floor(
      (now.getTime() - lastInterventionDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    // Scoring basé sur jours écoulés
    if (daysSince <= 30) return 5;      // Très récent (< 1 mois)
    if (daysSince <= 60) return 4;      // Récent (1-2 mois)
    if (daysSince <= 90) return 3;      // Moyen (2-3 mois)
    if (daysSince <= 180) return 2;     // Ancien (3-6 mois)
    return 1;                            // Très ancien (> 6 mois)
  }

  /**
   * Calcul score Fréquence (1-5)
   * Plus le score est élevé, plus le client revient souvent
   */
  private calculateFrequencyScore(client: Client): number {
    const count = client.nombre_interventions || 0;

    // Scoring basé sur nombre d'interventions
    if (count >= 10) return 5;          // Très fréquent (10+)
    if (count >= 5) return 4;           // Fréquent (5-9)
    if (count >= 3) return 3;           // Moyen (3-4)
    if (count >= 2) return 2;           // Occasionnel (2)
    return 1;                            // Rare (0-1)
  }

  /**
   * Calcul score Monétaire (1-5)
   * Plus le score est élevé, plus le client dépense
   */
  private calculateMonetaryScore(client: Client): number {
    const totalCA = client.ca_total || 0;

    // Scoring basé sur CA total
    // Adapté aux tarifs COM2000 (170-260€ par intervention)
    if (totalCA >= 2000) return 5;      // Très fort (2000€+)
    if (totalCA >= 1000) return 4;      // Fort (1000-2000€)
    if (totalCA >= 500) return 3;       // Moyen (500-1000€)
    if (totalCA >= 200) return 2;       // Faible (200-500€)
    return 1;                            // Très faible (< 200€)
  }

  /**
   * Détermine le segment RFM selon la matrice standard
   * Basé sur les meilleures pratiques marketing RFM
   */
  private determineSegment(r: number, f: number, m: number): RFMSegment {
    const rfm = `${r}${f}${m}`;

    // Champions - Meilleurs clients
    if (r >= 4 && f >= 4 && m >= 4) return 'champions';

    // Cannot Lose - VIP à risque de partir
    if (r <= 2 && f >= 4 && m >= 4) return 'cannot_lose';

    // Loyal Customers - Clients fidèles
    if (r >= 3 && f >= 3 && m >= 3) return 'loyal_customers';

    // Potential Loyalist - Potentiel de fidélité
    if (r >= 4 && f >= 2 && m >= 2) return 'potential_loyalist';

    // New Customers - Nouveaux
    if (r >= 4 && f <= 2 && m <= 2) return 'new_customers';

    // Promising - Prometteurs
    if (r >= 4 && f <= 2 && m >= 3) return 'promising';

    // Need Attention - Besoin d'attention
    if (r === 3 && f >= 2 && m >= 2) return 'need_attention';

    // About to Sleep - Sur le point de partir
    if (r <= 3 && f <= 3 && m <= 3 && r >= 2) return 'about_to_sleep';

    // At Risk - À risque
    if (r <= 3 && f >= 3 && m >= 3) return 'at_risk';

    // Hibernating - En hibernation
    if (r <= 2 && f <= 3 && m <= 3) return 'hibernating';

    // Lost - Perdus
    if (r === 1 && f <= 2 && m <= 2) return 'lost';

    // Par défaut : need_attention
    return 'need_attention';
  }

  /**
   * Calcule le risque de churn basé sur le segment RFM
   * Retourne un score 0-100
   */
  calculateChurnRisk(segment: RFMSegment): number {
    const riskMap: Record<RFMSegment, number> = {
      champions: 5,             // Très faible risque
      loyal_customers: 10,      // Faible risque
      potential_loyalist: 15,   // Faible risque
      new_customers: 20,        // Moyen-faible
      promising: 25,            // Moyen
      need_attention: 50,       // Moyen-élevé
      about_to_sleep: 65,       // Élevé
      at_risk: 75,              // Très élevé
      cannot_lose: 80,          // Critique (VIP)
      hibernating: 85,          // Critique
      lost: 95,                 // Presque perdu
    };

    return riskMap[segment] || 50;
  }

  /**
   * Détermine le niveau de risque
   */
  getRiskLevel(churnRisk: number): 'low' | 'medium' | 'high' | 'critical' {
    if (churnRisk < 30) return 'low';
    if (churnRisk < 60) return 'medium';
    if (churnRisk < 80) return 'high';
    return 'critical';
  }

  /**
   * Génère des recommandations d'actions basées sur le segment
   */
  getRecommendedActions(segment: RFMSegment): string[] {
    const actionsMap: Record<RFMSegment, string[]> = {
      champions: [
        'Remerciez-les pour leur fidélité',
        'Demandez-leur des recommandations',
        'Proposez un programme VIP',
        'Sollicitez des avis positifs',
      ],
      loyal_customers: [
        'Offrez une remise de fidélité',
        'Encouragez les recommandations',
        'Proposez des services premium',
      ],
      potential_loyalist: [
        'Envoyez des offres ciblées',
        'Proposez un abonnement',
        'Renforcez l\'engagement',
      ],
      new_customers: [
        'Offrez une remise sur 2ème intervention',
        'Envoyez un guide d\'utilisation',
        'Sollicitez un retour d\'expérience',
      ],
      promising: [
        'Proposez un programme de parrainage',
        'Offrez des services complémentaires',
      ],
      need_attention: [
        '⚠️ URGENT: Contactez sous 48h',
        'Proposez une offre spéciale',
        'Demandez feedback sur dernier service',
      ],
      about_to_sleep: [
        '🚨 URGENT: Appel personnalisé requis',
        'Offre de réactivation -20%',
        'SMS personnalisé sous 24h',
      ],
      at_risk: [
        '🚨 CRITIQUE: Intervention immédiate',
        'Appel téléphonique du gérant',
        'Offre exceptionnelle personnalisée',
        'Enquête satisfaction',
      ],
      cannot_lose: [
        '🔥 ULTRA CRITIQUE: Client VIP à sauver',
        'Rendez-vous en personne',
        'Geste commercial important',
        'Plan de rétention personnalisé',
      ],
      hibernating: [
        'Campagne de réactivation',
        'Offre "Nous vous avons manqué" -30%',
        'SMS avec nouveautés',
      ],
      lost: [
        'Dernière chance: offre -50%',
        'Enquête "Pourquoi êtes-vous parti ?"',
        'Base de reconquête long terme',
      ],
    };

    return actionsMap[segment] || ['Analyser le comportement client'];
  }

  /**
   * Analyse batch de clients
   */
  analyzeBatch(clients: Client[]): Array<{ client: Client; rfm: RFMScore; risk: number }> {
    console.log(`📊 Analyse RFM batch: ${clients.length} clients`);

    return clients.map(client => {
      const rfm = this.calculateRFM(client);
      const risk = this.calculateChurnRisk(rfm.segment);

      return { client, rfm, risk };
    });
  }

  /**
   * Retourne les statistiques RFM par segment
   */
  getSegmentStats(
    analyses: Array<{ client: Client; rfm: RFMScore; risk: number }>
  ): Record<RFMSegment, { count: number; avg_risk: number; total_ca: number }> {
    const stats: any = {};

    // Initialiser tous les segments
    const allSegments: RFMSegment[] = [
      'champions', 'loyal_customers', 'potential_loyalist', 'new_customers',
      'promising', 'need_attention', 'about_to_sleep', 'at_risk',
      'cannot_lose', 'hibernating', 'lost'
    ];

    allSegments.forEach(seg => {
      stats[seg] = { count: 0, avg_risk: 0, total_ca: 0 };
    });

    // Agréger par segment
    analyses.forEach(({ client, rfm, risk }) => {
      const segment = rfm.segment;
      stats[segment].count++;
      stats[segment].avg_risk += risk;
      stats[segment].total_ca += client.ca_total || 0;
    });

    // Calculer moyennes
    Object.keys(stats).forEach(seg => {
      if (stats[seg].count > 0) {
        stats[seg].avg_risk = Math.round(stats[seg].avg_risk / stats[seg].count);
      }
    });

    return stats;
  }
}

// Singleton
export const rfmAnalyzer = new RFMAnalyzer();
