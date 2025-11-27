/**
 * AI SMS CONTEXT SERVICE
 * ======================
 * Service pour agréger l'historique SMS et construire un contexte enrichi:
 * - Timeline complète client-commodo
 * - Détection patterns (problèmes récurrents, satisfaction)
 * - Enrichissement contexte appelant pour aiCallAnalysisService
 * - Bouton "Vérifier nouveaux SMS" pour scan manuel
 *
 * Utilisé en amont des appels pour préparer infos contextuelles
 */

import { Capacitor } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';
import { aiSmsAnalysisService, SMS, SmsAnalysisResult } from './aiSmsAnalysisService';
import SMSReceiver from '@/plugins/SMSReceiver';
import { localStorageService } from '@/services/localStorageService';

export interface SmsTimeline {
  clientId: string;
  clientName?: string;
  phoneNumber: string;

  // Timeline ordonnée
  events: SmsTimelineEvent[];

  // Résumé global
  summary: {
    totalSMS: number;
    periodStart: Date;
    periodEnd: Date;
    averageResponseTime: number; // minutes

    // Statut commodo actuel (déduit de l'historique)
    currentCommodoStatus?: {
      status: SmsAnalysisResult['commodoStatus']['status'];
      lastUpdate: Date;
      confidence: number;
    };

    // Patterns détectés
    patterns: {
      hasRecurringIssues: boolean;
      recurringIssuesCount?: number;
      overallSatisfaction: 'satisfied' | 'neutral' | 'unsatisfied';
      urgencyFrequency: 'frequent' | 'occasional' | 'rare';
    };

    // Infos techniques agrégées
    aggregatedTechnical: {
      allReferences: string[];
      allSymptoms: string[];
      vehicleInfo?: string;
    };
  };
}

export interface SmsTimelineEvent {
  date: Date;
  type: 'incoming' | 'outgoing';
  message: string;
  analysis: SmsAnalysisResult;
  isImportant: boolean; // Basé sur urgence/action requise
}

export interface NewSmsCheckResult {
  newCount: number;
  lastCheckDate: Date;
  importantSMS: SMS[];
  analyses: SmsAnalysisResult[];
}

class AiSmsContextService {
  private isNative: boolean;
  private lastCheckTimestamp: Date | null = null;

  constructor() {
    this.isNative = Capacitor.isNativePlatform();
    this.loadLastCheckTimestamp();
  }

  /**
   * CONSTRUIRE TIMELINE SMS POUR CLIENT
   * Utilisé avant appel pour avoir contexte complet
   */
  async buildTimeline(clientId: string): Promise<SmsTimeline | null> {
    try {
      console.log('📊 Construction timeline SMS pour client:', clientId);

      // 1. Récupérer client info
      const { data: client } = await supabase
        .from('clients')
        .select('nom, prenom, telephone, telephone_mobile')
        .eq('id', clientId)
        .single();

      if (!client) return null;

      const phoneNumber = client.telephone_mobile || client.telephone;
      const clientName = client.prenom && client.nom
        ? `${client.prenom} ${client.nom}`
        : undefined;

      // 2. Récupérer tous les SMS du client
      const { data: smsHistory, error } = await supabase
        .from('sms_history')
        .select('*')
        .eq('client_id', clientId)
        .order('created_at', { ascending: true });

      if (error || !smsHistory || smsHistory.length === 0) {
        console.log('Aucun SMS trouvé pour ce client');
        return null;
      }

      // 3. Analyser chaque SMS si pas déjà fait
      const analyses = await this.ensureAllAnalyzed(smsHistory);

      // 4. Construire events timeline
      const events: SmsTimelineEvent[] = smsHistory.map((sms, index) => ({
        date: new Date(sms.created_at),
        type: sms.direction,
        message: sms.message,
        analysis: analyses[index],
        isImportant: analyses[index].requiresAction || analyses[index].urgency.level === 'critical'
      }));

      // 5. Calculer résumé
      const summary = await this.calculateSummary(events, analyses);

      const timeline: SmsTimeline = {
        clientId,
        clientName,
        phoneNumber,
        events,
        summary
      };

      console.log('✅ Timeline construite:', events.length, 'événements');

      return timeline;

    } catch (error) {
      console.error('Erreur construction timeline:', error);
      return null;
    }
  }

  /**
   * VÉRIFIER NOUVEAUX SMS DEPUIS DERNIÈRE VÉRIFICATION
   * Appelé par bouton "Vérifier nouveaux SMS"
   */
  async checkNewSMS(): Promise<NewSmsCheckResult> {
    try {
      console.log('🔍 Vérification nouveaux SMS...');

      const now = new Date();
      const lastCheck = this.lastCheckTimestamp || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000); // 7 jours par défaut

      // 1. Récupérer SMS depuis dernière vérification
      const { data: newSMS, error } = await supabase
        .from('sms_history')
        .select('*')
        .gte('created_at', lastCheck.toISOString())
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (!newSMS || newSMS.length === 0) {
        console.log('Aucun nouveau SMS');
        this.updateLastCheckTimestamp(now);
        return {
          newCount: 0,
          lastCheckDate: now,
          importantSMS: [],
          analyses: []
        };
      }

      console.log('📬 Nouveaux SMS trouvés:', newSMS.length);

      // 2. Analyser tous les nouveaux SMS
      const smsList: SMS[] = newSMS.map(sms => ({
        id: sms.id,
        phoneNumber: sms.phone_number,
        message: sms.message,
        direction: sms.direction,
        timestamp: new Date(sms.created_at),
        clientId: sms.client_id,
        interventionId: sms.intervention_id
      }));

      const analyses = await aiSmsAnalysisService.analyzeBatch(smsList);

      // 3. Filtrer SMS importants (action requise ou urgence haute)
      const importantSMS = smsList.filter((sms, index) => {
        const analysis = analyses[index];
        return analysis.requiresAction || analysis.urgency.level === 'critical' || analysis.urgency.level === 'high';
      });

      // 4. Mettre à jour timestamp
      this.updateLastCheckTimestamp(now);

      console.log('✅ Vérification terminée:', importantSMS.length, 'SMS importants');

      return {
        newCount: newSMS.length,
        lastCheckDate: now,
        importantSMS,
        analyses
      };

    } catch (error) {
      console.error('Erreur vérification nouveaux SMS:', error);

      return {
        newCount: 0,
        lastCheckDate: new Date(),
        importantSMS: [],
        analyses: []
      };
    }
  }

  /**
   * SCAN SMS NATIFS (Android SMS Inbox)
   * Pour synchroniser SMS reçus hors app avec DB
   */
  async syncNativeSMS(): Promise<{ synced: number; errors: number }> {
    if (!this.isNative) {
      console.log('Non-natif, skip sync SMS');
      return { synced: 0, errors: 0 };
    }

    try {
      console.log('🔄 Synchronisation SMS natifs...');

      // Récupérer tous les SMS natifs (via plugin hypothétique)
      // Note: Nécessite plugin custom pour accès ContentProvider SMS
      // Pour l'instant, on utilise uniquement les SMS déjà dans notre DB

      // TODO: Implémenter plugin SMSReader si besoin accès SMS système
      // const nativeSMS = await SMSReader.getAll({ since: lastCheck });

      console.log('⚠️ Sync SMS natifs non implémenté (nécessite plugin custom)');

      return { synced: 0, errors: 0 };

    } catch (error) {
      console.error('Erreur sync SMS natifs:', error);
      return { synced: 0, errors: 1 };
    }
  }

  /**
   * ENRICHIR CONTEXTE APPELANT AVEC HISTORIQUE SMS
   * Utilisé par aiCallAnalysisService
   */
  async enrichCallerContext(clientId: string): Promise<{
    hasRecentSMS: boolean;
    lastSMSDate?: Date;
    lastSMSPreview?: string;
    currentCommodoStatus?: SmsTimeline['summary']['currentCommodoStatus'];
    urgentIssues: string[];
    overallSatisfaction: 'satisfied' | 'neutral' | 'unsatisfied';
  }> {
    try {
      // Construire timeline complète
      const timeline = await this.buildTimeline(clientId);

      if (!timeline) {
        return {
          hasRecentSMS: false,
          urgentIssues: [],
          overallSatisfaction: 'neutral'
        };
      }

      // Dernier SMS
      const lastEvent = timeline.events[timeline.events.length - 1];

      // Issues urgents non résolus
      const urgentIssues: string[] = [];
      for (const event of timeline.events.slice(-10)) { // 10 derniers
        if (event.analysis.requiresAction && event.type === 'incoming') {
          const issue = event.analysis.suggestedAction || 'Action requise';
          urgentIssues.push(issue);
        }
      }

      return {
        hasRecentSMS: true,
        lastSMSDate: lastEvent.date,
        lastSMSPreview: lastEvent.message.substring(0, 100),
        currentCommodoStatus: timeline.summary.currentCommodoStatus,
        urgentIssues: urgentIssues.slice(0, 3), // Max 3
        overallSatisfaction: timeline.summary.patterns.overallSatisfaction
      };

    } catch (error) {
      console.error('Erreur enrichissement contexte:', error);
      return {
        hasRecentSMS: false,
        urgentIssues: [],
        overallSatisfaction: 'neutral'
      };
    }
  }

  /**
   * HELPERS PRIVÉS
   */

  /**
   * S'assurer que tous les SMS sont analysés
   */
  private async ensureAllAnalyzed(smsHistory: any[]): Promise<SmsAnalysisResult[]> {
    const analyses: SmsAnalysisResult[] = [];

    for (const sms of smsHistory) {
      // Vérifier si analyse existe déjà en DB
      let analysis = await aiSmsAnalysisService.getAnalysis(sms.id);

      // Sinon, analyser maintenant
      if (!analysis) {
        const smsObj: SMS = {
          id: sms.id,
          phoneNumber: sms.phone_number,
          message: sms.message,
          direction: sms.direction,
          timestamp: new Date(sms.created_at),
          clientId: sms.client_id,
          interventionId: sms.intervention_id
        };

        analysis = await aiSmsAnalysisService.analyzeSMS(smsObj);
      }

      analyses.push(analysis);
    }

    return analyses;
  }

  /**
   * Calculer résumé timeline
   */
  private async calculateSummary(
    events: SmsTimelineEvent[],
    analyses: SmsAnalysisResult[]
  ): Promise<SmsTimeline['summary']> {

    const totalSMS = events.length;
    const periodStart = events[0].date;
    const periodEnd = events[events.length - 1].date;

    // Calculer temps de réponse moyen (SMS sortant après SMS entrant)
    const responseTimes: number[] = [];
    for (let i = 1; i < events.length; i++) {
      if (events[i].type === 'outgoing' && events[i - 1].type === 'incoming') {
        const diffMs = events[i].date.getTime() - events[i - 1].date.getTime();
        responseTimes.push(diffMs / 1000 / 60); // minutes
      }
    }
    const averageResponseTime = responseTimes.length > 0
      ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length
      : 0;

    // Statut commodo actuel (dernier détecté)
    let currentCommodoStatus: SmsTimeline['summary']['currentCommodoStatus'] | undefined;
    for (let i = events.length - 1; i >= 0; i--) {
      const event = events[i];
      if (event.analysis.commodoStatus?.detected) {
        currentCommodoStatus = {
          status: event.analysis.commodoStatus.status,
          lastUpdate: event.date,
          confidence: event.analysis.commodoStatus.confidence
        };
        break;
      }
    }

    // Patterns

    // 1. Problèmes récurrents (réclamations multiples)
    const reclamations = analyses.filter(a => a.intent === 'reclamation');
    const hasRecurringIssues = reclamations.length >= 2;
    const recurringIssuesCount = reclamations.length;

    // 2. Satisfaction globale (sentiment moyen)
    const sentiments = analyses.map(a => a.sentiment);
    const positiveCount = sentiments.filter(s => s === 'positive').length;
    const negativeCount = sentiments.filter(s => s === 'negative').length;
    const neutralCount = sentiments.filter(s => s === 'neutral').length;

    let overallSatisfaction: 'satisfied' | 'neutral' | 'unsatisfied' = 'neutral';
    if (positiveCount > negativeCount && positiveCount > neutralCount * 0.5) {
      overallSatisfaction = 'satisfied';
    } else if (negativeCount > positiveCount) {
      overallSatisfaction = 'unsatisfied';
    }

    // 3. Fréquence urgences
    const urgentCount = analyses.filter(a =>
      a.urgency.level === 'critical' || a.urgency.level === 'high'
    ).length;

    let urgencyFrequency: 'frequent' | 'occasional' | 'rare' = 'rare';
    const urgencyRatio = urgentCount / totalSMS;
    if (urgencyRatio > 0.3) {
      urgencyFrequency = 'frequent';
    } else if (urgencyRatio > 0.1) {
      urgencyFrequency = 'occasional';
    }

    // Infos techniques agrégées
    const allReferences = new Set<string>();
    const allSymptoms = new Set<string>();
    let vehicleInfo: string | undefined;

    for (const analysis of analyses) {
      analysis.technicalInfo.references?.forEach(ref => allReferences.add(ref));
      analysis.technicalInfo.symptoms?.forEach(symptom => allSymptoms.add(symptom));
      if (analysis.technicalInfo.vehicleInfo && !vehicleInfo) {
        vehicleInfo = analysis.technicalInfo.vehicleInfo;
      }
    }

    return {
      totalSMS,
      periodStart,
      periodEnd,
      averageResponseTime: Math.round(averageResponseTime),
      currentCommodoStatus,
      patterns: {
        hasRecurringIssues,
        recurringIssuesCount: hasRecurringIssues ? recurringIssuesCount : undefined,
        overallSatisfaction,
        urgencyFrequency
      },
      aggregatedTechnical: {
        allReferences: Array.from(allReferences),
        allSymptoms: Array.from(allSymptoms),
        vehicleInfo
      }
    };
  }

  /**
   * Gérer timestamp dernière vérification
   */
  private async loadLastCheckTimestamp(): Promise<void> {
    try {
      const stored = localStorageService.get<string>('aiSmsContext_lastCheck');
      if (stored) {
        this.lastCheckTimestamp = new Date(stored);
      }
    } catch (error) {
      console.warn('Erreur chargement lastCheckTimestamp:', error);
    }
  }

  private updateLastCheckTimestamp(date: Date): void {
    try {
      this.lastCheckTimestamp = date;
      localStorageService.set('aiSmsContext_lastCheck', date.toISOString());
    } catch (error) {
      console.warn('Erreur sauvegarde lastCheckTimestamp:', error);
    }
  }

  /**
   * Réinitialiser dernière vérification (pour debug)
   */
  resetLastCheck(): void {
    this.lastCheckTimestamp = null;
    localStorageService.remove('aiSmsContext_lastCheck');
    console.log('🔄 Last check timestamp réinitialisé');
  }
}

export const aiSmsContextService = new AiSmsContextService();
