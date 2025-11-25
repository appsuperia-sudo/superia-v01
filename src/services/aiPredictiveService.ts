/**
 * 🔮 Service IA Prédictif - Intelligence avancée pour SUPERIA
 * Predictions, recommendations, and insights powered by Perplexity AI
 */

import { perplexityService } from './perplexityService';
import type { Client } from './clientService';
import type { Intervention } from './interventionService';
import type { Piece } from './stockService';
import type { Facture } from './factureService';

export interface InterventionPrediction {
  dureeEstimee: number; // heures
  confidence: number; // 0-100
  complexite: 'simple' | 'moyenne' | 'complexe';
  piecesProbables: Array<{
    nom: string;
    probabilite: number; // 0-100
    coutEstime: number;
  }>;
  risques: string[];
  conseils: string[];
}

export interface ClientHealthScore {
  score: number; // 0-100
  status: 'excellent' | 'good' | 'at-risk' | 'critical';
  indicators: {
    frequence: number;
    paiement: number;
    satisfaction: number;
    engagement: number;
  };
  nextActions: string[];
}

export interface BusinessInsight {
  type: 'opportunity' | 'warning' | 'trend' | 'anomaly';
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  impact: string;
  actions: string[];
  affectedMetrics: string[];
}

class AIPredictiveService {
  /**
   * Prédire la durée et complexité d'une intervention
   */
  async predictIntervention(data: {
    probleme: string;
    vehicule: {
      marque: string;
      modele: string;
      annee: number;
    };
    historique?: Array<{
      probleme: string;
      duree: number;
      pieces: string[];
    }>;
  }): Promise<InterventionPrediction> {
    console.log('🔮 Prédiction intervention:', data.probleme);

    try {
      const diagnostic = await perplexityService.analyzerProbleme(data.probleme, data.vehicule);

      // Calculer la confiance basée sur l'historique
      const confidence = data.historique && data.historique.length > 0 ? 85 : 70;

      return {
        dureeEstimee: diagnostic.dureeEstimee,
        confidence,
        complexite: diagnostic.gravite === 'complexe' ? 'complexe' : 'simple',
        piecesProbables: diagnostic.piecesProbables.map(p => ({
          nom: p,
          probabilite: 75,
          coutEstime: 50, // Estimation par défaut
        })),
        risques: [
          'Pièces potentiellement indisponibles',
          'Délai d\'approvisionnement possible',
        ],
        conseils: diagnostic.conseils,
      };
    } catch (error) {
      console.error('❌ Erreur prédiction intervention:', error);
      return {
        dureeEstimee: 2,
        confidence: 50,
        complexite: 'moyenne',
        piecesProbables: [],
        risques: [],
        conseils: [],
      };
    }
  }

  /**
   * Évaluer la santé globale d'un client
   */
  async evaluateClientHealth(clientData: {
    id: string;
    nom: string;
    derniereIntervention: Date;
    interventions: Array<{
      date: Date;
      montant: number;
      statut: string;
    }>;
    paiements: Array<{
      date: Date;
      montant: number;
      delai: number;
    }>;
    interactions: Array<{
      type: string;
      contenu: string;
      date: Date;
    }>;
  }): Promise<ClientHealthScore> {
    console.log('💚 Évaluation santé client:', clientData.nom);

    const now = Date.now();
    const daysSinceLastIntervention = Math.floor(
      (now - clientData.derniereIntervention.getTime()) / (1000 * 60 * 60 * 24)
    );

    // Calcul des indicateurs
    const frequenceScore = Math.max(0, 100 - daysSinceLastIntervention / 3);
    const interventionsPerYear = clientData.interventions.length;
    const delaiMoyenPaiement =
      clientData.paiements.reduce((sum, p) => sum + p.delai, 0) / clientData.paiements.length || 0;
    const paiementScore = Math.max(0, 100 - delaiMoyenPaiement * 2);

    // Score global
    const globalScore = (frequenceScore + paiementScore + 75 + 80) / 4;

    let status: 'excellent' | 'good' | 'at-risk' | 'critical';
    if (globalScore >= 80) status = 'excellent';
    else if (globalScore >= 60) status = 'good';
    else if (globalScore >= 40) status = 'at-risk';
    else status = 'critical';

    // Actions recommandées
    const nextActions: string[] = [];
    if (daysSinceLastIntervention > 90) {
      nextActions.push('Contacter pour suivi');
    }
    if (delaiMoyenPaiement > 30) {
      nextActions.push('Proposer facilités de paiement');
    }
    if (status === 'at-risk' || status === 'critical') {
      nextActions.push('Offre promotionnelle ciblée');
    }

    return {
      score: Math.round(globalScore),
      status,
      indicators: {
        frequence: Math.round(frequenceScore),
        paiement: Math.round(paiementScore),
        satisfaction: 75,
        engagement: 80,
      },
      nextActions,
    };
  }

  /**
   * Générer des insights business automatiques
   */
  async generateBusinessInsights(data: {
    clients: Client[];
    interventions: Intervention[];
    stock: Piece[];
    factures: Facture[];
    periode: 'day' | 'week' | 'month';
  }): Promise<BusinessInsight[]> {
    console.log('💡 Génération insights business -', data.periode);

    const insights: BusinessInsight[] = [];

    // Analyser les clients inactifs
    const clientsInactifs = data.clients.filter(c => {
      const lastInterv = new Date(c.derniere_intervention || 0);
      const daysSince = (Date.now() - lastInterv.getTime()) / (1000 * 60 * 60 * 24);
      return daysSince > 120;
    });

    if (clientsInactifs.length > 0) {
      insights.push({
        type: 'warning',
        priority: 'high',
        title: `${clientsInactifs.length} clients inactifs détectés`,
        description: `${clientsInactifs.length} clients n'ont pas eu d'intervention depuis plus de 120 jours`,
        impact: `Risque de perte de ${clientsInactifs.length} clients`,
        actions: [
          'Lancer une campagne de réactivation',
          'Envoyer SMS personnalisés',
          'Proposer une offre de reprise de contact',
        ],
        affectedMetrics: ['Rétention client', 'CA récurrent'],
      });
    }

    // Analyser le stock
    const stockFaible = data.stock.filter((s: Piece) => s.stock_actuel <= s.stock_minimum);
    if (stockFaible.length > 0) {
      insights.push({
        type: 'warning',
        priority: 'high',
        title: `${stockFaible.length} pièces en stock faible`,
        description: 'Certaines pièces sont en dessous du seuil d\'alerte',
        impact: 'Risque de rupture et délais interventions',
        actions: [
          'Commander les pièces manquantes',
          'Ajuster les seuils d\'alerte',
          'Contacter fournisseurs',
        ],
        affectedMetrics: ['Délai intervention', 'Satisfaction client'],
      });
    }

    // Analyser les factures impayées
    const facturesImpayees = data.factures.filter((f: Facture) => f.statut === 'en_attente');
    if (facturesImpayees.length > 0) {
      const montantTotal = facturesImpayees.reduce((sum: number, f: Facture) => sum + (f.montant_ttc || 0), 0);
      insights.push({
        type: 'warning',
        priority: 'medium',
        title: `${facturesImpayees.length} factures impayées`,
        description: `${montantTotal.toFixed(2)}€ en attente de paiement`,
        impact: `Trésorerie impactée de ${montantTotal.toFixed(2)}€`,
        actions: [
          'Relancer les clients',
          'Proposer échéancier',
          'Vérifier dates d\'échéance',
        ],
        affectedMetrics: ['Trésorerie', 'Délai paiement moyen'],
      });
    }

    // Analyser les tendances positives
    const interventionsCeMois = data.interventions.filter((i: Intervention) => {
      const date = new Date(i.created_at || new Date());
      const now = new Date();
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    });

    if (interventionsCeMois.length > data.interventions.length / 6) {
      insights.push({
        type: 'opportunity',
        priority: 'low',
        title: 'Forte activité ce mois-ci',
        description: `${interventionsCeMois.length} interventions ce mois, au-dessus de la moyenne`,
        impact: 'Opportunité de croissance',
        actions: [
          'Capitaliser sur la dynamique',
          'Préparer capacité additionnelle',
          'Anticiper besoins en stock',
        ],
        affectedMetrics: ['CA mensuel', 'Charge de travail'],
      });
    }

    // Utiliser l'IA pour des insights plus avancés
    try {
      const stats = {
        nbClients: data.clients.length,
        nbInterventions: data.interventions.length,
        caTotal: data.factures.reduce((sum: number, f: Facture) => sum + (f.montant_ttc || 0), 0),
        stockFaible: stockFaible.length,
        facturesEnRetard: facturesImpayees.length,
      };

      const aiSuggestions = await perplexityService.suggererOptimisations(stats);

      aiSuggestions.forEach((suggestion, index) => {
        insights.push({
          type: 'opportunity',
          priority: index === 0 ? 'high' : 'medium',
          title: 'Suggestion IA',
          description: suggestion,
          impact: 'Amélioration opérationnelle',
          actions: ['Évaluer la faisabilité', 'Planifier implémentation'],
          affectedMetrics: ['Efficacité', 'Rentabilité'],
        });
      });
    } catch (error) {
      console.error('❌ Erreur génération insights IA:', error);
    }

    return insights;
  }

  /**
   * Prédire les besoins en pièces pour le mois prochain
   */
  async predictNextMonthInventoryNeeds(data: {
    stock: Array<{
      id: string;
      nom: string;
      quantite: number;
      utilisationHistorique: number[]; // 12 derniers mois
    }>;
    interventionsPrevisionnelles: number;
  }): Promise<Array<{
    pieceId: string;
    nom: string;
    quantiteRecommandee: number;
    raison: string;
    urgence: 'high' | 'medium' | 'low';
  }>> {
    console.log('📦 Prédiction besoins stock prochain mois');

    const recommendations: Array<{
      pieceId: string;
      nom: string;
      quantiteRecommandee: number;
      raison: string;
      urgence: 'high' | 'medium' | 'low';
    }> = [];

    for (const piece of data.stock) {
      // Calculer la moyenne d'utilisation
      const avgUtilisation =
        piece.utilisationHistorique.reduce((a, b) => a + b, 0) /
        piece.utilisationHistorique.length;

      // Prédire l'utilisation du mois prochain (simple moyenne avec tendance)
      const derniersMois = piece.utilisationHistorique.slice(-3);
      const tendance =
        derniersMois.reduce((a, b) => a + b, 0) / derniersMois.length - avgUtilisation;

      const utilisationPrevue = Math.max(0, avgUtilisation + tendance);

      // Vérifier si besoin de commander
      if (piece.quantite < utilisationPrevue * 1.5) {
        const quantiteACommander = Math.ceil(utilisationPrevue * 2 - piece.quantite);

        recommendations.push({
          pieceId: piece.id,
          nom: piece.nom,
          quantiteRecommandee: quantiteACommander,
          raison: `Stock actuel (${piece.quantite}) insuffisant pour l'utilisation prévue (${utilisationPrevue.toFixed(1)})`,
          urgence: piece.quantite < utilisationPrevue ? 'high' : 'medium',
        });
      }
    }

    return recommendations;
  }

  /**
   * Recommandations intelligentes pour un client spécifique
   */
  async getSmartClientRecommendations(clientData: {
    id: string;
    nom: string;
    historique: unknown[];
    derniereIntervention: Date;
    preferences?: unknown;
  }): Promise<{
    messages: string[];
    offres: Array<{
      titre: string;
      description: string;
      action: string;
    }>;
    timing: 'immediate' | 'this_week' | 'this_month';
  }> {
    console.log('🎯 Recommandations intelligentes pour:', clientData.nom);

    const daysSinceLastIntervention = Math.floor(
      (Date.now() - clientData.derniereIntervention.getTime()) / (1000 * 60 * 60 * 24)
    );

    const recommendations: string[] = [];
    const offres: Array<{ titre: string; description: string; action: string }> = [];
    let timing: 'immediate' | 'this_week' | 'this_month' = 'this_month';

    // Analyse basée sur l'inactivité
    if (daysSinceLastIntervention > 180) {
      recommendations.push('Client inactif depuis longtemps - Risque de churn élevé');
      offres.push({
        titre: 'Offre de retour',
        description: '20% de réduction sur la prochaine intervention',
        action: 'Envoyer SMS promotionnel',
      });
      timing = 'immediate';
    } else if (daysSinceLastIntervention > 90) {
      recommendations.push('Relancer pour entretien préventif');
      offres.push({
        titre: 'Rappel entretien',
        description: 'Contrôle gratuit du système de commodo',
        action: 'Appeler pour prise de RDV',
      });
      timing = 'this_week';
    }

    // Analyse de l'historique
    if (clientData.historique.length >= 3) {
      recommendations.push('Client fidèle - Proposer programme de fidélité');
      offres.push({
        titre: 'Client VIP',
        description: 'Accès prioritaire et tarifs préférentiels',
        action: 'Créer carte de fidélité',
      });
    }

    return {
      messages: recommendations,
      offres,
      timing,
    };
  }
}

export const aiPredictiveService = new AIPredictiveService();
