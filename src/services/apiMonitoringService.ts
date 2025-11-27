/**
 * 💰 Service Monitoring API Perplexity - Budget 5€/mois
 * Tracking consommation, alertes budget, métriques détaillées
 */

import { localStorageService } from '@/services/localStorageService';

export interface ApiCall {
  id: string;
  timestamp: number;
  model: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCost: number;
  cached: boolean;
  endpoint: string;
  duration: number;
}

export interface BudgetStats {
  totalCalls: number;
  totalTokens: number;
  estimatedCostTotal: number;
  cacheHitRate: number;
  averageTokensPerCall: number;
  callsByModel: Record<string, number>;
  costByModel: Record<string, number>;
  dailyCosts: Record<string, number>;
  monthlyCost: number;
  remainingBudget: number;
  budgetUsagePercent: number;
  projectedMonthlyCost: number;
}

export interface BudgetAlert {
  type: 'warning' | 'danger' | 'critical';
  message: string;
  timestamp: number;
  usagePercent: number;
}

// Coûts Perplexity par 1M tokens (estimation)
const TOKEN_COSTS = {
      'sonar-large-online': 0.001,  'llama-3.1-sonar-small-128k-online': 0.0002,
  'llama-3.1-sonar-huge-128k-online': 0.005,
  'llama-3.1-70b-instruct': 0.001,
  'llama-3.1-8b-instruct': 0.0001,
} as const;

const MONTHLY_BUDGET = 5.0; // 5€/mois
const STORAGE_KEY = 'perplexity_api_monitoring';
const ALERTS_KEY = 'perplexity_budget_alerts';

class ApiMonitoringService {
  private calls: ApiCall[] = [];
  private alerts: BudgetAlert[] = [];

  constructor() {
    this.loadFromStorage();
    this.cleanOldData();
  }

  /**
   * Enregistre un appel API
   */
  recordApiCall(data: {
    model: string;
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    cached: boolean;
    endpoint: string;
    duration: number;
  }): void {
    const cost = this.calculateCost(data.model, data.totalTokens);

    const call: ApiCall = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      estimatedCost: cost,
      ...data,
    };

    this.calls.push(call);
    this.saveToStorage();
    this.checkBudgetAlerts();

    console.log('📊 API Call recorded:', {
      model: data.model,
      tokens: data.totalTokens,
      cost: `${cost.toFixed(4)}€`,
      cached: data.cached,
    });
  }

  /**
   * Calcule le coût estimé
   */
  private calculateCost(model: string, tokens: number): number {
    const costPerMillion = TOKEN_COSTS[model as keyof typeof TOKEN_COSTS] || 0.001;
    return (tokens / 1_000_000) * costPerMillion;
  }

  /**
   * Récupère les statistiques complètes
   */
  getStats(): BudgetStats {
    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const monthCalls = this.calls.filter(c => this.isSameMonth(c.timestamp, now));

    const totalCalls = monthCalls.length;
    const totalTokens = monthCalls.reduce((sum, c) => sum + c.totalTokens, 0);
    const totalCost = monthCalls.reduce((sum, c) => sum + c.estimatedCost, 0);
    const cachedCalls = monthCalls.filter(c => c.cached).length;
    const cacheHitRate = totalCalls > 0 ? (cachedCalls / totalCalls) * 100 : 0;

    const callsByModel: Record<string, number> = {};
    const costByModel: Record<string, number> = {};

    monthCalls.forEach(call => {
      callsByModel[call.model] = (callsByModel[call.model] || 0) + 1;
      costByModel[call.model] = (costByModel[call.model] || 0) + call.estimatedCost;
    });

    const dailyCosts = this.getDailyCosts(monthCalls);

    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const currentDay = now.getDate();
    const projectedMonthlyCost = totalCost > 0 ? (totalCost / currentDay) * daysInMonth : 0;

    return {
      totalCalls,
      totalTokens,
      estimatedCostTotal: totalCost,
      cacheHitRate,
      averageTokensPerCall: totalCalls > 0 ? totalTokens / totalCalls : 0,
      callsByModel,
      costByModel,
      dailyCosts,
      monthlyCost: totalCost,
      remainingBudget: Math.max(0, MONTHLY_BUDGET - totalCost),
      budgetUsagePercent: (totalCost / MONTHLY_BUDGET) * 100,
      projectedMonthlyCost,
    };
  }

  /**
   * Récupère les coûts par jour
   */
  private getDailyCosts(calls: ApiCall[]): Record<string, number> {
    const dailyCosts: Record<string, number> = {};

    calls.forEach(call => {
      const date = new Date(call.timestamp);
      const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      dailyCosts[dateKey] = (dailyCosts[dateKey] || 0) + call.estimatedCost;
    });

    return dailyCosts;
  }

  /**
   * Vérifie les alertes budget
   */
  private checkBudgetAlerts(): void {
    const stats = this.getStats();
    const usage = stats.budgetUsagePercent;

    // Alerte warning à 50%
    if (usage >= 50 && usage < 75) {
      this.addAlert({
        type: 'warning',
        message: `⚠️ Budget utilisé à ${usage.toFixed(1)}% (${stats.monthlyCost.toFixed(2)}€ / ${MONTHLY_BUDGET}€)`,
        timestamp: Date.now(),
        usagePercent: usage,
      });
    }

    // Alerte danger à 75%
    if (usage >= 75 && usage < 90) {
      this.addAlert({
        type: 'danger',
        message: `🚨 Budget utilisé à ${usage.toFixed(1)}% (${stats.monthlyCost.toFixed(2)}€ / ${MONTHLY_BUDGET}€) - Réduisez l'utilisation!`,
        timestamp: Date.now(),
        usagePercent: usage,
      });
    }

    // Alerte critical à 90%
    if (usage >= 90) {
      this.addAlert({
        type: 'critical',
        message: `🔴 CRITIQUE: Budget utilisé à ${usage.toFixed(1)}% (${stats.monthlyCost.toFixed(2)}€ / ${MONTHLY_BUDGET}€) - STOP API CALLS!`,
        timestamp: Date.now(),
        usagePercent: usage,
      });
    }

    // Alerte projection dépassement
    if (stats.projectedMonthlyCost > MONTHLY_BUDGET * 1.2) {
      this.addAlert({
        type: 'danger',
        message: `📊 Projection: ${stats.projectedMonthlyCost.toFixed(2)}€ fin de mois - Budget dépassé!`,
        timestamp: Date.now(),
        usagePercent: usage,
      });
    }
  }

  /**
   * Ajoute une alerte (déduplique sur 1h)
   */
  private addAlert(alert: BudgetAlert): void {
    const oneHourAgo = Date.now() - 3600000;
    const recentSimilar = this.alerts.find(
      a => a.type === alert.type && a.timestamp > oneHourAgo
    );

    if (!recentSimilar) {
      this.alerts.push(alert);
      this.saveAlertsToStorage();
      console.warn(alert.message);
    }
  }

  /**
   * Récupère les alertes actives
   */
  getAlerts(): BudgetAlert[] {
    const oneDayAgo = Date.now() - 86400000;
    return this.alerts.filter(a => a.timestamp > oneDayAgo);
  }

  /**
   * Efface les alertes
   */
  clearAlerts(): void {
    this.alerts = [];
    this.saveAlertsToStorage();
  }

  /**
   * Vérifie si budget disponible
   */
  canMakeApiCall(): boolean {
    const stats = this.getStats();
    return stats.budgetUsagePercent < 95; // Bloque à 95%
  }

  /**
   * Récupère les appels récents
   */
  getRecentCalls(limit: number = 50): ApiCall[] {
    return this.calls
      .slice(-limit)
      .reverse();
  }

  /**
   * Exporte les données pour analyse
   */
  exportData(): string {
    return JSON.stringify({
      calls: this.calls,
      alerts: this.alerts,
      stats: this.getStats(),
      exportDate: new Date().toISOString(),
    }, null, 2);
  }

  /**
   * Vérifie si même mois
   */
  private isSameMonth(timestamp: number, date: Date): boolean {
    const callDate = new Date(timestamp);
    return callDate.getMonth() === date.getMonth() &&
           callDate.getFullYear() === date.getFullYear();
  }

  /**
   * Nettoie les données anciennes (>3 mois)
   */
  private cleanOldData(): void {
    const threeMonthsAgo = Date.now() - 90 * 24 * 60 * 60 * 1000;
    this.calls = this.calls.filter(c => c.timestamp > threeMonthsAgo);
    this.saveToStorage();
  }

  /**
   * Sauvegarde en localStorage
   */
  private saveToStorage(): void {
    try {
      localStorageService.set(STORAGE_KEY, this.calls);
    } catch (error) {
      console.error('Erreur sauvegarde monitoring:', error);
    }
  }

  /**
   * Charge depuis localStorage
   */
  private loadFromStorage(): void {
    try {
      const data = localStorageService.get<ApiCall[]>(STORAGE_KEY);
      if (data) {
        this.calls = data;
      }
    } catch (error) {
      console.error('Erreur chargement monitoring:', error);
      this.calls = [];
    }
  }

  /**
   * Sauvegarde alertes
   */
  private saveAlertsToStorage(): void {
    try {
      localStorageService.set(ALERTS_KEY, this.alerts);
    } catch (error) {
      console.error('Erreur sauvegarde alertes:', error);
    }
  }

  /**
   * Charge alertes
   */
  private loadAlertsFromStorage(): void {
    try {
      const data = localStorageService.get<BudgetAlert[]>(ALERTS_KEY);
      if (data) {
        this.alerts = data;
      }
    } catch (error) {
      console.error('Erreur chargement alertes:', error);
      this.alerts = [];
    }
  }

  /**
   * Reset données (nouveau mois)
   */
  resetMonthlyData(): void {
    const now = new Date();
    this.calls = this.calls.filter(c => !this.isSameMonth(c.timestamp, now));
    this.saveToStorage();
    this.clearAlerts();
    console.log('✅ Données mensuelles reset');
  }

  /**
   * Reset complet (pour tests)
   */
  reset(): void {
    this.calls = [];
    this.alerts = [];
    localStorageService.remove(STORAGE_KEY);
    localStorageService.remove(ALERTS_KEY);
  }
}

export const apiMonitoring = new ApiMonitoringService();
