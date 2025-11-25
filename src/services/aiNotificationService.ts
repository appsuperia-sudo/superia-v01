/**
 * 🤖 AI-Powered Notification Service
 * Génère des notifications intelligentes basées sur l'analyse prédictive
 */

import type { Notification } from '@/components/NotificationCenter';
import type { Client } from './clientService';
import type { Intervention } from './interventionService';
import type { Piece } from './stockService';
import type { Facture } from './factureService';

interface AINotificationContext {
  clients?: Client[];
  interventions?: Intervention[];
  stock?: Piece[];
  factures?: Facture[];
}

class AINotificationService {
  /**
   * Génère des notifications intelligentes basées sur le contexte
   */
  async generateSmartNotifications(context: AINotificationContext): Promise<Notification[]> {
    const notifications: Notification[] = [];
    const now = new Date().toISOString();

    console.log('🤖 Génération notifications AI...');

    // 1. Alertes clients à risque
    if (context.clients && context.clients.length > 0) {
      const clientsAtRisk = context.clients.filter(c => {
        const daysSinceLast = c.derniere_intervention
          ? Math.floor((Date.now() - new Date(c.derniere_intervention).getTime()) / (1000 * 60 * 60 * 24))
          : 999;
        return daysSinceLast > 90;
      });

      if (clientsAtRisk.length > 0) {
        notifications.push({
          id: crypto.randomUUID(),
          type: 'warning',
          title: `⚠️ ${clientsAtRisk.length} clients à risque`,
          message: `${clientsAtRisk.length} clients n'ont pas eu d'intervention depuis >90 jours. Risque de perte.`,
          timestamp: now,
          read: false,
        });
      }
    }

    // 2. Alertes stock faible
    if (context.stock && context.stock.length > 0) {
      const lowStock = context.stock.filter(s => s.quantite <= s.seuil_alerte);

      if (lowStock.length > 0) {
        notifications.push({
          id: crypto.randomUUID(),
          type: 'warning',
          title: `📦 ${lowStock.length} pièces en stock faible`,
          message: `Certaines pièces sont sous le seuil d'alerte. Réapprovisionnement recommandé.`,
          timestamp: now,
          read: false,
        });
      }

      // Prédiction rupture imminente
      const criticalStock = context.stock.filter(s => s.quantite === 0);
      if (criticalStock.length > 0) {
        notifications.push({
          id: crypto.randomUUID(),
          type: 'error',
          title: `🚨 ${criticalStock.length} pièces en rupture`,
          message: `Attention: rupture de stock détectée sur ${criticalStock.length} références.`,
          timestamp: now,
          read: false,
        });
      }
    }

    // 3. Alertes factures en retard
    if (context.factures && context.factures.length > 0) {
      const overdueInvoices = context.factures.filter(f => f.statut === 'en_retard');

      if (overdueInvoices.length > 0) {
        const totalAmount = overdueInvoices.reduce((sum, f) => sum + (f.montant_total || 0), 0);
        notifications.push({
          id: crypto.randomUUID(),
          type: 'warning',
          title: `💰 ${overdueInvoices.length} factures en retard`,
          message: `${overdueInvoices.length} factures impayées (${totalAmount.toFixed(0)}€). Relances recommandées.`,
          timestamp: now,
          read: false,
        });
      }
    }

    // 4. Opportunités détectées par AI
    if (context.clients && context.clients.length > 0) {
      const vipOpportunities = context.clients.filter(
        c => c.statut === 'intéressant' && (c.ca_total || 0) > 500
      );

      if (vipOpportunities.length > 0) {
        notifications.push({
          id: crypto.randomUUID(),
          type: 'info',
          title: `💎 ${vipOpportunities.length} opportunités VIP`,
          message: `L'IA a détecté ${vipOpportunities.length} clients "intéressants" à potentiel VIP (CA >500€).`,
          timestamp: now,
          read: false,
        });
      }
    }

    // 5. Recommandations intelligentes
    if (context.interventions && context.interventions.length > 0) {
      const pendingInterventions = context.interventions.filter(i => i.statut === 'en_attente');

      if (pendingInterventions.length > 5) {
        notifications.push({
          id: crypto.randomUUID(),
          type: 'info',
          title: `🔧 ${pendingInterventions.length} interventions en attente`,
          message: `Planification recommandée pour optimiser votre planning.`,
          timestamp: now,
          read: false,
        });
      }
    }

    console.log(`✅ ${notifications.length} notifications AI générées`);
    return notifications;
  }

  /**
   * Analyse les tendances et génère des insights
   */
  async generateInsights(context: AINotificationContext): Promise<string[]> {
    const insights: string[] = [];

    if (context.clients && context.clients.length > 0) {
      const avgCA = context.clients.reduce((sum, c) => sum + (c.ca_total || 0), 0) / context.clients.length;
      insights.push(`CA moyen par client: ${avgCA.toFixed(0)}€`);
    }

    return insights;
  }
}

export const aiNotificationService = new AINotificationService();
