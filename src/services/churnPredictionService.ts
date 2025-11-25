/**
 * 🤖 Churn Prediction Service - ML Anti-Churn Intelligent
 * SUPERIA V1.0 - Prédiction + Recommandations IA
 *
 * Features:
 * - Analyse RFM scientifique
 * - Scoring ML de risque churn
 * - Insights Perplexity AI
 * - Génération SMS personnalisés
 * - Recommandations d'actions
 */

import { supabase } from '@/integrations/supabase/client';
import { perplexityService } from './perplexityService';
import { rfmAnalyzer } from './rfmAnalyzer';
import {
  ChurnPrediction,
  ChurnStats,
  ChurnModelConfig,
  ChurnRiskFactors,
  RFMScore,
} from '@/types/churn';
import { Client } from '@/types/superia';

class ChurnPredictionService {
  private config: ChurnModelConfig = {
    recency_threshold_days: 90,
    frequency_min_count: 3,
    monetary_threshold: 500,
    risk_high_threshold: 70,
    risk_critical_threshold: 85,
    enable_ai_insights: false, // ⚠️ DÉSACTIVÉ PAR DÉFAUT (coût API élevé)
  };

  // Date limite pour exclure anciens clients (avant cette date = exclus)
  // Exclut les 993 clients historiques de la migration initiale
  private readonly LEGACY_CUTOFF_DATE = '2024-01-01T00:00:00.000Z';

  /**
   * Prédit le risque de churn pour un client
   */
  async predictChurn(client: Client): Promise<ChurnPrediction> {
    console.log('🤖 Prédiction churn pour:', client.nom);

    // 1. Analyse RFM
    const rfm = rfmAnalyzer.calculateRFM(client);
    const churn_risk = rfmAnalyzer.calculateChurnRisk(rfm.segment);
    const risk_level = rfmAnalyzer.getRiskLevel(churn_risk);

    // 2. Métriques
    const days_since_last = this.calculateDaysSinceLastIntervention(client);
    const avg_value = client.nombre_interventions > 0
      ? client.ca_total / client.nombre_interventions
      : 0;
    const lifetime_value = client.ca_total;
    const trend = this.calculateInterventionTrend(client);

    // 3. Actions recommandées (RFM)
    const recommended_actions = rfmAnalyzer.getRecommendedActions(rfm.segment);

    // 4. Insights IA (si activé et à risque)
    let ai_insights: string[] | undefined;
    let personalized_message: string | undefined;

    if (this.config.enable_ai_insights && risk_level !== 'low') {
      try {
        ai_insights = await this.generateAIInsights(client, rfm, churn_risk);
        personalized_message = await this.generatePersonalizedMessage(
          client,
          rfm.segment,
          churn_risk
        );
      } catch (error) {
        console.error('❌ Erreur génération insights IA:', error);
      }
    }

    const prediction: ChurnPrediction = {
      client_id: client.id,
      client,
      rfm,
      churn_risk,
      risk_level,
      days_since_last_intervention: days_since_last,
      average_intervention_value: avg_value,
      lifetime_value,
      intervention_trend: trend,
      ai_insights,
      recommended_actions,
      personalized_message,
      predicted_at: new Date(),
      confidence: this.calculateConfidence(client),
    };

    console.log('✅ Prédiction complète:', {
      nom: client.nom,
      segment: rfm.segment,
      risque: churn_risk,
      niveau: risk_level,
    });

    return prediction;
  }

  /**
   * Analyse tous les clients et retourne les prédictions
   */
  async predictAllClients(includeAI: boolean = false): Promise<ChurnPrediction[]> {
    console.log('🤖 Analyse churn globale...');

    // Récupérer clients (EXCLUANT les 993 clients legacy avant 2024-01-01)
    const { data: clients, error } = await supabase
      .from('clients')
      .select('*')
      .gte('created_at', this.LEGACY_CUTOFF_DATE) // ⚡ FILTRE: Uniquement clients >= 2024-01-01
      .order('ca_total', { ascending: false });

    if (error) {
      console.error('❌ Erreur récupération clients:', error);
      throw error;
    }

    if (!clients || clients.length === 0) {
      return [];
    }

    const totalClients = clients.length;
    console.log(`📊 ${totalClients} clients récents à analyser (exclus legacy < ${this.LEGACY_CUTOFF_DATE})`);

    // Sauvegarder config AI
    const originalAIConfig = this.config.enable_ai_insights;
    this.config.enable_ai_insights = includeAI;

    // Analyse parallèle (batch)
    const predictions = await Promise.all(
      clients.map(client => this.predictChurn(client))
    );

    // Restaurer config
    this.config.enable_ai_insights = originalAIConfig;

    console.log(`✅ ${predictions.length} prédictions complétées`);

    return predictions;
  }

  /**
   * Identifie les clients à risque critique
   */
  async getClientsAtRisk(
    minRisk: number = 70
  ): Promise<ChurnPrediction[]> {
    const predictions = await this.predictAllClients(true);

    return predictions
      .filter(p => p.churn_risk >= minRisk)
      .sort((a, b) => b.churn_risk - a.churn_risk);
  }

  /**
   * Calcule les statistiques globales de churn
   */
  async getChurnStats(): Promise<ChurnStats> {
    const predictions = await this.predictAllClients(false);

    const total_clients = predictions.length;
    const at_risk_count = predictions.filter(
      p => p.risk_level === 'high' || p.risk_level === 'critical'
    ).length;

    // Taux de churn = % clients à risque critique
    const churn_rate = total_clients > 0
      ? (predictions.filter(p => p.risk_level === 'critical').length / total_clients) * 100
      : 0;

    const average_lifetime_value = total_clients > 0
      ? predictions.reduce((sum, p) => sum + p.lifetime_value, 0) / total_clients
      : 0;

    // Stats par segment
    const by_segment: Record<string, { count: number; avg_risk: number }> = {};
    const segments = [
      'champions', 'loyal_customers', 'potential_loyalist', 'new_customers',
      'promising', 'need_attention', 'about_to_sleep', 'at_risk',
      'cannot_lose', 'hibernating', 'lost'
    ];

    segments.forEach(seg => {
      const segmentPreds = predictions.filter(p => p.rfm.segment === seg);
      by_segment[seg] = {
        count: segmentPreds.length,
        avg_risk: segmentPreds.length > 0
          ? segmentPreds.reduce((sum, p) => sum + p.churn_risk, 0) / segmentPreds.length
          : 0,
      };
    });

    // CA à risque (clients avec risque >= 70%)
    const revenue_at_risk = predictions
      .filter(p => p.churn_risk >= 70)
      .reduce((sum, p) => sum + p.lifetime_value, 0);

    return {
      total_clients,
      at_risk_count,
      churn_rate,
      average_lifetime_value,
      by_segment,
      revenue_at_risk,
    };
  }

  /**
   * Génère des insights IA via Perplexity
   */
  private async generateAIInsights(
    client: Client,
    rfm: RFMScore,
    churn_risk: number
  ): Promise<string[]> {
    console.log('🧠 Génération insights IA pour:', client.nom);

    const messages = [
      {
        role: 'system' as const,
        content: `Tu es un expert en rétention client pour un atelier de réparation COM2000 automobile.
Analyse le profil client et propose 3 insights concrets pour réduire le risque de churn.`,
      },
      {
        role: 'user' as const,
        content: `Client: ${client.nom}
Segment RFM: ${rfm.segment}
Risque churn: ${churn_risk}%
CA total: ${client.ca_total}€
Interventions: ${client.nombre_interventions}
Dernière intervention: ${client.derniere_intervention || 'N/A'}

Donne 3 insights exploitables (max 50 mots chacun).`,
      },
    ];

    try {
      const response = await perplexityService.chat(messages, undefined, {
        useCache: true,
        cacheTTL: 86400000, // 24h
        maxTokens: 300,
      });

      // Parser les insights (numérotés 1. 2. 3.)
      const insights = response
        .split(/\d+\./)
        .filter(i => i.trim().length > 10)
        .map(i => i.trim())
        .slice(0, 3);

      return insights.length > 0 ? insights : [
        'Client nécessite attention personnalisée',
        'Proposer offre de fidélité',
        'Renforcer communication proactive',
      ];
    } catch (error) {
      console.error('❌ Erreur insights IA:', error);
      return ['Analyse IA indisponible'];
    }
  }

  /**
   * Génère un SMS personnalisé anti-churn
   */
  private async generatePersonalizedMessage(
    client: Client,
    segment: string,
    churn_risk: number
  ): Promise<string> {
    console.log('💬 Génération SMS personnalisé pour:', client.nom);

    const messages = [
      {
        role: 'system' as const,
        content: `Tu es un expert en communication client pour atelier automobile.
Génère un SMS court (max 160 caractères) personnalisé et chaleureux pour réactiver le client.
Ton: amical, professionnel, incitatif.`,
      },
      {
        role: 'user' as const,
        content: `Client: ${client.nom}
Segment: ${segment}
Risque: ${churn_risk}%
CA: ${client.ca_total}€

Génère 1 SMS court et impactant.`,
      },
    ];

    try {
      const response = await perplexityService.chat(messages, undefined, {
        useCache: true,
        cacheTTL: 3600000, // 1h
        maxTokens: 100,
      });

      // Nettoyer et limiter à 160 caractères
      let sms = response.replace(/^"|"$/g, '').trim();
      if (sms.length > 160) {
        sms = sms.substring(0, 157) + '...';
      }

      return sms;
    } catch (error) {
      console.error('❌ Erreur génération SMS:', error);
      return `Bonjour ${client.nom}, votre fidélité compte pour nous ! Offre spéciale -15% sur votre prochaine intervention. SUPERIA`;
    }
  }

  /**
   * Calcule jours depuis dernière intervention
   */
  private calculateDaysSinceLastIntervention(client: Client): number {
    if (!client.derniere_intervention) return 999;

    const lastDate = new Date(client.derniere_intervention);
    const now = new Date();
    return Math.floor((now.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
  }

  /**
   * Calcule la tendance d'intervention
   */
  private calculateInterventionTrend(
    client: Client
  ): 'increasing' | 'stable' | 'declining' {
    // Pour cette version simplifiée, on se base sur la récence
    const days = this.calculateDaysSinceLastIntervention(client);

    if (days <= 60) return 'stable';
    if (days <= 120) return 'declining';
    return 'declining';
  }

  /**
   * Calcule la confiance du modèle
   */
  private calculateConfidence(client: Client): number {
    let confidence = 0.5; // Base

    // Plus d'interventions = plus de confiance
    if (client.nombre_interventions >= 5) confidence += 0.3;
    else if (client.nombre_interventions >= 2) confidence += 0.2;

    // Présence d'historique récent
    if (client.derniere_intervention) confidence += 0.2;

    return Math.min(confidence, 1.0);
  }

  /**
   * Configuration personnalisée
   */
  setConfig(config: Partial<ChurnModelConfig>): void {
    this.config = { ...this.config, ...config };
    console.log('⚙️ Config churn mise à jour:', this.config);
  }

  getConfig(): ChurnModelConfig {
    return { ...this.config };
  }
}

// Singleton
export const churnPredictionService = new ChurnPredictionService();
