/**
 * 🤖 Types pour ML Anti-Churn - Prédiction attrition clients
 * SUPERIA V1.0 - Machine Learning & RFM Analysis
 */

import { Client } from './superia';

/**
 * Analyse RFM (Recency, Frequency, Monetary)
 * Standard du marketing pour segmentation client
 */
export interface RFMScore {
  recency: number;          // Score 1-5 : Récence dernière intervention
  frequency: number;        // Score 1-5 : Fréquence interventions
  monetary: number;         // Score 1-5 : Valeur monétaire
  rfm_score: string;        // "543" = Meilleur client
  segment: RFMSegment;      // Segment calculé
}

export type RFMSegment =
  | 'champions'             // 555, 554, 544, 545, 454, 455, 445 - Meilleurs clients
  | 'loyal_customers'       // 543, 444, 435, 355, 354, 345, 344 - Clients fidèles
  | 'potential_loyalist'    // 553, 551, 552, 541, 542, 533, 532 - Potentiel de fidélité
  | 'new_customers'         // 512, 511, 422, 421, 412, 411, 311 - Nouveaux clients
  | 'promising'             // 525, 524, 523, 522, 521, 515, 514 - Prometteurs
  | 'need_attention'        // 535, 534, 443, 434, 343, 334, 325 - Besoin d'attention
  | 'about_to_sleep'        // 331, 321, 312, 221, 213, 231 - Sur le point de partir
  | 'at_risk'               // 255, 254, 245, 244, 253, 252, 243 - À risque
  | 'cannot_lose'           // 155, 154, 144, 214, 215, 115, 114 - Ne pas perdre (VIP)
  | 'hibernating'           // 332, 322, 231, 241, 251, 233, 232 - En hibernation
  | 'lost';                 // 111, 112, 121, 131, 141, 151 - Perdus

/**
 * Prédiction de churn pour un client
 */
export interface ChurnPrediction {
  client_id: string;
  client?: Client;

  // Scores
  rfm: RFMScore;
  churn_risk: number;         // 0-100% probabilité de churn
  risk_level: 'low' | 'medium' | 'high' | 'critical';

  // Métriques
  days_since_last_intervention: number;
  average_intervention_value: number;
  lifetime_value: number;
  intervention_trend: 'increasing' | 'stable' | 'declining';

  // Insights IA
  ai_insights?: string[];      // Insights Perplexity
  recommended_actions?: string[]; // Actions recommandées
  personalized_message?: string;  // Message SMS personnalisé

  // Métadonnées
  predicted_at: Date;
  confidence: number;          // 0-1 confiance du modèle
}

/**
 * Facteurs de risque de churn
 */
export interface ChurnRiskFactors {
  no_recent_activity: boolean;      // Pas d'activité récente
  declining_frequency: boolean;     // Fréquence en baisse
  low_engagement: boolean;          // Engagement faible
  negative_feedback: boolean;       // Feedback négatif
  competitor_threat: boolean;       // Menace concurrence
  price_sensitivity: boolean;       // Sensibilité prix
}

/**
 * Configuration du modèle ML
 */
export interface ChurnModelConfig {
  recency_threshold_days: number;   // Seuil récence (défaut: 90j)
  frequency_min_count: number;      // Fréquence min (défaut: 3)
  monetary_threshold: number;       // Seuil monétaire (défaut: 500€)
  risk_high_threshold: number;      // Seuil risque élevé (défaut: 70%)
  risk_critical_threshold: number;  // Seuil critique (défaut: 85%)
  enable_ai_insights: boolean;      // Activer insights Perplexity
}

/**
 * Statistiques globales churn
 */
export interface ChurnStats {
  total_clients: number;
  at_risk_count: number;
  churn_rate: number;               // Taux de churn global
  average_lifetime_value: number;
  by_segment: {
    [K in RFMSegment]: {
      count: number;
      avg_risk: number;
    };
  };
  revenue_at_risk: number;          // CA potentiellement perdu
}

/**
 * Action anti-churn
 */
export interface ChurnAction {
  id: string;
  client_id: string;
  action_type: 'sms' | 'email' | 'call' | 'special_offer' | 'visit';
  message?: string;
  status: 'pending' | 'sent' | 'completed' | 'failed';
  created_at: Date;
  executed_at?: Date;
  result?: string;
}

/**
 * Campagne anti-churn
 */
export interface ChurnCampaign {
  id: string;
  name: string;
  description?: string;
  target_segment: RFMSegment[];
  target_risk_level: ('low' | 'medium' | 'high' | 'critical')[];

  // Message template
  message_template: string;

  // Stats
  clients_targeted: number;
  messages_sent: number;
  success_rate?: number;

  // Dates
  created_at: Date;
  started_at?: Date;
  completed_at?: Date;

  status: 'draft' | 'active' | 'completed' | 'paused';
}

/**
 * Historique de prédiction
 */
export interface ChurnHistory {
  client_id: string;
  predictions: {
    date: Date;
    risk: number;
    segment: RFMSegment;
  }[];
}
