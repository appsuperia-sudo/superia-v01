/**
 * AI PREDICTIVE SERVICE
 * =====================
 * Service d'analyse prédictive pour maintenance préventive:
 * - Prédire probabilité panne future (basé sur historique)
 * - Identifier patterns pannes récurrentes
 * - Suggérer interventions préventives
 * - Estimer durée de vie restante pièce
 *
 * Utilise historique interventions + ML (TensorFlow Lite custom model Phase 3)
 */

import { Capacitor } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';
import { aiCore } from './aiCore';

export interface PredictiveAnalysis {
  interventionId?: string;
  clientId?: string;
  vehiculeInfo: {
    marque: string;
    modele: string;
    annee: number;
  };

  // Prédiction panne future
  prediction: {
    probabilityPanne: number; // 0-1 (risque panne dans 6 mois)
    confidence: number;
    timeframe: '1-3 mois' | '3-6 mois' | '6-12 mois' | '>12 mois';
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
  };

  // Patterns détectés
  patterns: {
    hasRecurringIssue: boolean;
    recurringSymptoms?: string[];
    averageRepairDuration: number; // jours
    repairFrequency: number; // interventions/an
  };

  // Recommandations
  recommendations: {
    preventiveMaintenance: boolean;
    suggestedActions: string[];
    estimatedCost?: number;
  };

  // Durée vie restante pièce actuelle
  pieceLifespan?: {
    estimatedMonths: number;
    factorsConsidered: string[];
  };

  analyzedAt: Date;
}

export interface HistoricalData {
  totalInterventions: number;
  avgTimeBetweenRepairs: number; // jours
  mostCommonSymptoms: { symptom: string; count: number }[];
  repairSuccessRate: number; // % réparations sans retour client
  avgRepairDuration: number; // jours
}

class AiPredictiveService {
  private isNative: boolean;

  constructor() {
    this.isNative = Capacitor.isNativePlatform();
  }

  /**
   * ANALYSER PROBABILITÉ PANNE FUTURE (pour un client)
   */
  async analyzePanneRisk(clientId: string): Promise<PredictiveAnalysis | null> {
    try {
      console.log('🔮 Analyse prédictive pour client:', clientId);

      // 1. Récupérer client + véhicule info
      const { data: client } = await supabase
        .from('clients')
        .select('nom, prenom, vehicule_marque, vehicule_modele, vehicule_annee')
        .eq('id', clientId)
        .single();

      if (!client) return null;

      // 2. Récupérer historique interventions
      const historicalData = await this.getHistoricalData(clientId);

      if (historicalData.totalInterventions === 0) {
        console.log('Pas d\'historique, analyse impossible');
        return null;
      }

      // 3. Calculer prédiction
      const prediction = await this.calculatePrediction(historicalData, {
        marque: client.vehicule_marque,
        modele: client.vehicule_modele,
        annee: client.vehicule_annee
      });

      // 4. Détecter patterns
      const patterns = this.detectPatterns(historicalData);

      // 5. Générer recommandations
      const recommendations = await this.generateRecommendations(
        prediction,
        patterns,
        historicalData
      );

      // 6. Estimer durée vie pièce
      const pieceLifespan = this.estimatePieceLifespan(historicalData);

      const analysis: PredictiveAnalysis = {
        clientId,
        vehiculeInfo: {
          marque: client.vehicule_marque,
          modele: client.vehicule_modele,
          annee: client.vehicule_annee
        },
        prediction,
        patterns,
        recommendations,
        pieceLifespan,
        analyzedAt: new Date()
      };

      // 7. Sauvegarder analyse
      await this.saveAnalysis(analysis);

      console.log('✅ Analyse prédictive terminée, risque:', prediction.riskLevel);

      return analysis;

    } catch (error) {
      console.error('Erreur analyse prédictive:', error);
      return null;
    }
  }

  /**
   * ANALYSER INTERVENTION SPÉCIFIQUE
   */
  async analyzeIntervention(interventionId: string): Promise<PredictiveAnalysis | null> {
    try {
      // Récupérer intervention
      const { data: intervention } = await supabase
        .from('interventions')
        .select('client_id')
        .eq('id', interventionId)
        .single();

      if (!intervention) return null;

      // Analyser le client
      const analysis = await this.analyzePanneRisk(intervention.client_id);

      if (analysis) {
        analysis.interventionId = interventionId;
      }

      return analysis;

    } catch (error) {
      console.error('Erreur analyse intervention:', error);
      return null;
    }
  }

  /**
   * RÉCUPÉRER DONNÉES HISTORIQUES
   */
  private async getHistoricalData(clientId: string): Promise<HistoricalData> {
    try {
      // Toutes les interventions du client
      const { data: interventions, error } = await supabase
        .from('interventions')
        .select('*')
        .eq('client_id', clientId)
        .order('date_intervention', { ascending: true });

      if (error || !interventions || interventions.length === 0) {
        return {
          totalInterventions: 0,
          avgTimeBetweenRepairs: 0,
          mostCommonSymptoms: [],
          repairSuccessRate: 1,
          avgRepairDuration: 0
        };
      }

      const totalInterventions = interventions.length;

      // Temps moyen entre réparations
      let totalDaysBetweenRepairs = 0;
      for (let i = 1; i < interventions.length; i++) {
        const prevDate = new Date(interventions[i - 1].date_intervention);
        const currDate = new Date(interventions[i].date_intervention);
        const diffDays = (currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24);
        totalDaysBetweenRepairs += diffDays;
      }
      const avgTimeBetweenRepairs = interventions.length > 1
        ? totalDaysBetweenRepairs / (interventions.length - 1)
        : 0;

      // Symptômes les plus courants
      const symptomCounts: Record<string, number> = {};
      for (const intervention of interventions) {
        const description = (intervention.description_panne || '').toLowerCase();

        // Extraire symptômes
        const keywords = [
          'clignotants', 'feux', 'klaxon', 'essuie-glace', 'phares',
          'airbag', 'esp', 'abs', 'voyant', 'témoin'
        ];

        for (const keyword of keywords) {
          if (description.includes(keyword)) {
            symptomCounts[keyword] = (symptomCounts[keyword] || 0) + 1;
          }
        }
      }

      const mostCommonSymptoms = Object.entries(symptomCounts)
        .map(([symptom, count]) => ({ symptom, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      // Taux de succès (interventions sans retour dans les 30 jours)
      let successCount = 0;
      for (let i = 0; i < interventions.length - 1; i++) {
        const currDate = new Date(interventions[i].date_intervention);
        const nextDate = new Date(interventions[i + 1].date_intervention);
        const diffDays = (nextDate.getTime() - currDate.getTime()) / (1000 * 60 * 60 * 24);

        if (diffDays > 30) {
          successCount++;
        }
      }
      // Dernier toujours considéré succès si >30 jours
      const lastDate = new Date(interventions[interventions.length - 1].date_intervention);
      const daysSinceLast = (Date.now() - lastDate.getTime()) / (1000 * 60 * 60 * 24);
      if (daysSinceLast > 30) successCount++;

      const repairSuccessRate = successCount / totalInterventions;

      // Durée moyenne réparation (date_retour - date_intervention)
      let totalRepairDays = 0;
      let repairsWithDuration = 0;
      for (const intervention of interventions) {
        if (intervention.date_retour) {
          const startDate = new Date(intervention.date_intervention);
          const endDate = new Date(intervention.date_retour);
          const diffDays = (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24);
          if (diffDays > 0) {
            totalRepairDays += diffDays;
            repairsWithDuration++;
          }
        }
      }
      const avgRepairDuration = repairsWithDuration > 0
        ? totalRepairDays / repairsWithDuration
        : 3; // Default 3 jours

      return {
        totalInterventions,
        avgTimeBetweenRepairs,
        mostCommonSymptoms,
        repairSuccessRate,
        avgRepairDuration
      };

    } catch (error) {
      console.error('Erreur récupération données historiques:', error);
      return {
        totalInterventions: 0,
        avgTimeBetweenRepairs: 0,
        mostCommonSymptoms: [],
        repairSuccessRate: 1,
        avgRepairDuration: 0
      };
    }
  }

  /**
   * CALCULER PRÉDICTION PANNE
   */
  private async calculatePrediction(
    historical: HistoricalData,
    vehicule: { marque: string; modele: string; annee: number }
  ): Promise<PredictiveAnalysis['prediction']> {

    // Facteurs de risque

    // 1. Fréquence interventions (plus fréquent = plus risqué)
    let frequencyScore = 0;
    if (historical.avgTimeBetweenRepairs > 0) {
      const interventionsPerYear = 365 / historical.avgTimeBetweenRepairs;
      if (interventionsPerYear >= 4) {
        frequencyScore = 0.8; // Très fréquent
      } else if (interventionsPerYear >= 2) {
        frequencyScore = 0.5; // Fréquent
      } else if (interventionsPerYear >= 1) {
        frequencyScore = 0.3; // Occasionnel
      } else {
        frequencyScore = 0.1; // Rare
      }
    }

    // 2. Taux échec réparations (plus d'échecs = plus risqué)
    const failureScore = 1 - historical.repairSuccessRate;

    // 3. Âge véhicule (plus vieux = plus risqué)
    const vehiculeAge = new Date().getFullYear() - vehicule.annee;
    let ageScore = 0;
    if (vehiculeAge >= 15) {
      ageScore = 0.7;
    } else if (vehiculeAge >= 10) {
      ageScore = 0.5;
    } else if (vehiculeAge >= 5) {
      ageScore = 0.3;
    } else {
      ageScore = 0.1;
    }

    // 4. Symptômes récurrents (plus récurrents = plus risqué)
    const recurringScore = historical.mostCommonSymptoms.length > 0
      ? Math.min(0.8, historical.mostCommonSymptoms[0].count / historical.totalInterventions)
      : 0;

    // Calcul score global (moyenne pondérée)
    const weights = {
      frequency: 0.35,
      failure: 0.25,
      age: 0.20,
      recurring: 0.20
    };

    const probabilityPanne =
      frequencyScore * weights.frequency +
      failureScore * weights.failure +
      ageScore * weights.age +
      recurringScore * weights.recurring;

    // Confiance basée sur nombre interventions
    let confidence = 0.5;
    if (historical.totalInterventions >= 5) {
      confidence = 0.9;
    } else if (historical.totalInterventions >= 3) {
      confidence = 0.7;
    }

    // Timeframe basé sur fréquence
    let timeframe: PredictiveAnalysis['prediction']['timeframe'];
    if (historical.avgTimeBetweenRepairs > 0 && historical.avgTimeBetweenRepairs < 180) {
      timeframe = '1-3 mois';
    } else if (historical.avgTimeBetweenRepairs < 365) {
      timeframe = '3-6 mois';
    } else {
      timeframe = '6-12 mois';
    }

    // Risk level
    let riskLevel: PredictiveAnalysis['prediction']['riskLevel'];
    if (probabilityPanne >= 0.7) {
      riskLevel = 'critical';
    } else if (probabilityPanne >= 0.5) {
      riskLevel = 'high';
    } else if (probabilityPanne >= 0.3) {
      riskLevel = 'medium';
    } else {
      riskLevel = 'low';
    }

    return {
      probabilityPanne: Math.round(probabilityPanne * 100) / 100,
      confidence: Math.round(confidence * 100) / 100,
      timeframe,
      riskLevel
    };
  }

  /**
   * DÉTECTER PATTERNS
   */
  private detectPatterns(historical: HistoricalData): PredictiveAnalysis['patterns'] {
    // Problème récurrent si même symptôme >2 fois
    const hasRecurringIssue = historical.mostCommonSymptoms.length > 0 &&
      historical.mostCommonSymptoms[0].count >= 2;

    const recurringSymptoms = hasRecurringIssue
      ? historical.mostCommonSymptoms
          .filter(s => s.count >= 2)
          .map(s => s.symptom)
      : undefined;

    // Fréquence réparations (interventions par an)
    const repairFrequency = historical.avgTimeBetweenRepairs > 0
      ? Math.round((365 / historical.avgTimeBetweenRepairs) * 10) / 10
      : 0;

    return {
      hasRecurringIssue,
      recurringSymptoms,
      averageRepairDuration: Math.round(historical.avgRepairDuration),
      repairFrequency
    };
  }

  /**
   * GÉNÉRER RECOMMANDATIONS
   */
  private async generateRecommendations(
    prediction: PredictiveAnalysis['prediction'],
    patterns: PredictiveAnalysis['patterns'],
    historical: HistoricalData
  ): Promise<PredictiveAnalysis['recommendations']> {

    const suggestedActions: string[] = [];
    let preventiveMaintenance = false;
    let estimatedCost: number | undefined;

    // Recommandations basées sur risque
    if (prediction.riskLevel === 'critical' || prediction.riskLevel === 'high') {
      preventiveMaintenance = true;

      suggestedActions.push('Contacter client pour maintenance préventive');

      if (patterns.hasRecurringIssue && patterns.recurringSymptoms) {
        suggestedActions.push(
          `Vérifier composants liés à: ${patterns.recurringSymptoms.join(', ')}`
        );
      }

      suggestedActions.push('Proposer diagnostic approfondi');

      // Estimer coût maintenance préventive
      estimatedCost = 100; // Diagnostic de base

    } else if (prediction.riskLevel === 'medium') {
      suggestedActions.push('Surveiller évolution dans les prochains mois');

      if (patterns.repairFrequency >= 2) {
        suggestedActions.push('Envisager remplacement préventif commodo');
        estimatedCost = 220; // Coût moyen réparation
      }

    } else {
      suggestedActions.push('Aucune action immédiate requise');
    }

    // Si taux échec élevé, recommander analyse cause racine
    if (historical.repairSuccessRate < 0.7) {
      suggestedActions.push(
        'Analyser cause racine échecs répétés (problème installation/qualité?)'
      );
    }

    return {
      preventiveMaintenance,
      suggestedActions,
      estimatedCost
    };
  }

  /**
   * ESTIMER DURÉE VIE PIÈCE
   */
  private estimatePieceLifespan(
    historical: HistoricalData
  ): PredictiveAnalysis['pieceLifespan'] | undefined {

    if (historical.totalInterventions === 0) return undefined;

    // Durée vie basée sur fréquence interventions
    const monthsBetweenRepairs = historical.avgTimeBetweenRepairs / 30;

    // Facteurs considérés
    const factors: string[] = [];

    if (monthsBetweenRepairs < 6) {
      factors.push('Fréquence interventions élevée');
    }

    if (historical.repairSuccessRate < 0.8) {
      factors.push('Taux échec réparations élevé');
    }

    if (historical.mostCommonSymptoms.length > 0) {
      factors.push(`Symptômes récurrents: ${historical.mostCommonSymptoms[0].symptom}`);
    }

    // Estimation conservative: 70% du temps moyen observé
    const estimatedMonths = Math.round(monthsBetweenRepairs * 0.7);

    return {
      estimatedMonths: Math.max(1, estimatedMonths),
      factorsConsidered: factors
    };
  }

  /**
   * SAUVEGARDER ANALYSE
   */
  private async saveAnalysis(analysis: PredictiveAnalysis): Promise<void> {
    try {
      await supabase.from('predictive_analysis').insert({
        intervention_id: analysis.interventionId,
        client_id: analysis.clientId,

        vehicule_marque: analysis.vehiculeInfo.marque,
        vehicule_modele: analysis.vehiculeInfo.modele,
        vehicule_annee: analysis.vehiculeInfo.annee,

        probability_panne: analysis.prediction.probabilityPanne,
        confidence: analysis.prediction.confidence,
        timeframe: analysis.prediction.timeframe,
        risk_level: analysis.prediction.riskLevel,

        has_recurring_issue: analysis.patterns.hasRecurringIssue,
        recurring_symptoms: analysis.patterns.recurringSymptoms || [],
        average_repair_duration: analysis.patterns.averageRepairDuration,
        repair_frequency: analysis.patterns.repairFrequency,

        preventive_maintenance: analysis.recommendations.preventiveMaintenance,
        suggested_actions: analysis.recommendations.suggestedActions,
        estimated_cost: analysis.recommendations.estimatedCost,

        piece_lifespan_months: analysis.pieceLifespan?.estimatedMonths,
        piece_lifespan_factors: analysis.pieceLifespan?.factorsConsidered || [],

        created_at: analysis.analyzedAt.toISOString()
      });

      console.log('💾 Analyse prédictive sauvegardée');

    } catch (error) {
      console.error('Erreur sauvegarde analyse:', error);
    }
  }

  /**
   * RÉCUPÉRER DERNIÈRE ANALYSE CLIENT
   */
  async getLatestAnalysis(clientId: string): Promise<PredictiveAnalysis | null> {
    try {
      const { data, error } = await supabase
        .from('predictive_analysis')
        .select('*')
        .eq('client_id', clientId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error || !data) return null;

      return this.mapFromDB(data);

    } catch (error) {
      console.error('Erreur récupération analyse:', error);
      return null;
    }
  }

  /**
   * MAPPER DEPUIS DB
   */
  private mapFromDB(data: any): PredictiveAnalysis {
    return {
      interventionId: data.intervention_id,
      clientId: data.client_id,
      vehiculeInfo: {
        marque: data.vehicule_marque,
        modele: data.vehicule_modele,
        annee: data.vehicule_annee
      },
      prediction: {
        probabilityPanne: data.probability_panne,
        confidence: data.confidence,
        timeframe: data.timeframe,
        riskLevel: data.risk_level
      },
      patterns: {
        hasRecurringIssue: data.has_recurring_issue,
        recurringSymptoms: data.recurring_symptoms || [],
        averageRepairDuration: data.average_repair_duration,
        repairFrequency: data.repair_frequency
      },
      recommendations: {
        preventiveMaintenance: data.preventive_maintenance,
        suggestedActions: data.suggested_actions || [],
        estimatedCost: data.estimated_cost
      },
      pieceLifespan: data.piece_lifespan_months ? {
        estimatedMonths: data.piece_lifespan_months,
        factorsConsidered: data.piece_lifespan_factors || []
      } : undefined,
      analyzedAt: new Date(data.created_at)
    };
  }
}

export const aiPredictiveService = new AiPredictiveService();
