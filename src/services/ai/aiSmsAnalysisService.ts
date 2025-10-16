/**
 * AI SMS ANALYSIS SERVICE
 * ========================
 * Analyse individuelle des SMS entrants/sortants pour:
 * - Détecter statut commodo client (reçu, en réparation, expédié, etc.)
 * - Identifier urgences ou problèmes
 * - Extraire infos techniques (références, symptômes)
 * - Analyser sentiment client
 *
 * Utilisé par aiCallAnalysisService pour enrichir contexte appelant
 */

import { Capacitor } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';
import { aiCore } from './aiCore';

export interface SMS {
  id: string;
  phoneNumber: string;
  message: string;
  direction: 'incoming' | 'outgoing';
  timestamp: Date;
  clientId?: string;
  interventionId?: string;
}

export interface SmsAnalysisResult {
  smsId: string;

  // Statut commodo détecté
  commodoStatus?: {
    detected: boolean;
    status: 'attente_reception' | 'recu' | 'en_diagnostic' | 'en_reparation' | 'expedie' | 'livre' | 'probleme';
    confidence: number;
    extractedInfo?: string;
  };

  // Urgence
  urgency: {
    level: 'critical' | 'high' | 'medium' | 'low';
    reasons: string[];
  };

  // Sentiment
  sentiment: 'positive' | 'neutral' | 'negative';

  // Infos techniques extraites
  technicalInfo: {
    references?: string[]; // Références pièces/interventions
    symptoms?: string[];   // Symptômes mentionnés
    vehicleInfo?: string;  // Infos véhicule
  };

  // Intent détecté
  intent: 'suivi_commodo' | 'question_technique' | 'urgence' | 'satisfaction' | 'reclamation' | 'autre';

  // Nécessite action
  requiresAction: boolean;
  suggestedAction?: string;

  // Méta
  analyzedAt: Date;
}

class AiSmsAnalysisService {
  private isNative: boolean;

  constructor() {
    this.isNative = Capacitor.isNativePlatform();
  }

  /**
   * Analyser un SMS individuel
   */
  async analyzeSMS(sms: SMS): Promise<SmsAnalysisResult> {
    try {
      console.log('🔍 Analyse SMS:', sms.id);

      // Normaliser message
      const normalizedMessage = this.normalizeMessage(sms.message);

      // Analyse parallèle
      const [
        commodoStatus,
        urgency,
        sentiment,
        technicalInfo,
        intent
      ] = await Promise.all([
        this.detectCommodoStatus(normalizedMessage, sms),
        this.analyzeUrgency(normalizedMessage),
        this.analyzeSentiment(normalizedMessage),
        this.extractTechnicalInfo(normalizedMessage),
        this.detectIntent(normalizedMessage, sms.direction)
      ]);

      // Déterminer si action nécessaire
      const { requiresAction, suggestedAction } = this.determineAction(
        urgency,
        sentiment,
        intent,
        commodoStatus
      );

      const result: SmsAnalysisResult = {
        smsId: sms.id,
        commodoStatus,
        urgency,
        sentiment,
        technicalInfo,
        intent,
        requiresAction,
        suggestedAction,
        analyzedAt: new Date()
      };

      // Sauvegarder analyse en DB
      await this.saveAnalysis(sms, result);

      console.log('✅ SMS analysé:', intent, urgency.level);

      return result;

    } catch (error) {
      console.error('Erreur analyse SMS:', error);

      // Fallback basique
      return {
        smsId: sms.id,
        urgency: { level: 'medium', reasons: [] },
        sentiment: 'neutral',
        technicalInfo: {},
        intent: 'autre',
        requiresAction: false,
        analyzedAt: new Date()
      };
    }
  }

  /**
   * Analyser batch de SMS (pour historique)
   */
  async analyzeBatch(smsList: SMS[]): Promise<SmsAnalysisResult[]> {
    console.log('📦 Analyse batch:', smsList.length, 'SMS');

    const results: SmsAnalysisResult[] = [];

    // Traiter par lots de 5 pour ne pas surcharger
    for (let i = 0; i < smsList.length; i += 5) {
      const batch = smsList.slice(i, i + 5);
      const batchResults = await Promise.all(
        batch.map(sms => this.analyzeSMS(sms))
      );
      results.push(...batchResults);

      // Petite pause entre lots
      if (i + 5 < smsList.length) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }

    return results;
  }

  /**
   * Récupérer analyses existantes
   */
  async getAnalysis(smsId: string): Promise<SmsAnalysisResult | null> {
    try {
      const { data, error } = await supabase
        .from('sms_analysis')
        .select('*')
        .eq('sms_id', smsId)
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
   * DÉTECTION STATUT COMMODO
   */
  private async detectCommodoStatus(
    message: string,
    sms: SMS
  ): Promise<SmsAnalysisResult['commodoStatus']> {
    const lowerMessage = message.toLowerCase();

    // Mots-clés par statut
    const keywords = {
      attente_reception: ['envoyer', 'envoi', 'poste', 'adresse', 'expédition'],
      recu: ['reçu', 'bien reçu', 'arrivé', 'livraison', 'colissimo'],
      en_diagnostic: ['diagnostic', 'analyse', 'vérification', 'test'],
      en_reparation: ['réparation', 'en cours', 'répare', 'travaux'],
      expedie: ['expédié', 'envoyé', 'retour', 'renvoi', 'suivi'],
      livre: ['livré', 'reçu de votre part', 'récupéré'],
      probleme: ['problème', 'ne fonctionne', 'panne', 'défaut', 'toujours']
    };

    // Vérifier chaque statut
    let bestMatch: { status: any; confidence: number; info?: string } | null = null;

    for (const [status, words] of Object.entries(keywords)) {
      const matches = words.filter(word => lowerMessage.includes(word));

      if (matches.length > 0) {
        const confidence = Math.min(0.95, matches.length * 0.3 + 0.5);

        if (!bestMatch || confidence > bestMatch.confidence) {
          bestMatch = {
            status: status as any,
            confidence,
            info: matches.join(', ')
          };
        }
      }
    }

    // Si détection faible, essayer avec IA
    if (!bestMatch || bestMatch.confidence < 0.6) {
      const aiPrompt = `Analyse ce SMS client d'un réparateur de commodo automobile.
Détermine le statut du commodo mentionné:
- attente_reception: client va/doit envoyer
- recu: réparateur a reçu le colis
- en_diagnostic: en cours de diagnostic
- en_reparation: en cours de réparation
- expedie: réparé et renvoyé au client
- livre: client a reçu le commodo réparé
- probleme: problème/panne mentionné

SMS: "${message}"

Réponds UNIQUEMENT par JSON: {"status": "...", "confidence": 0-1, "info": "raison"}`;

      try {
        const aiResult = await aiCore.prompt(aiPrompt, {
          temperature: 0.2,
          maxTokens: 100
        });

        const parsed = this.parseJSON(aiResult.text);
        if (parsed?.status) {
          bestMatch = parsed;
        }
      } catch (error) {
        console.warn('IA detection failed, using keyword match');
      }
    }

    if (!bestMatch) {
      return { detected: false, status: 'attente_reception', confidence: 0 };
    }

    return {
      detected: true,
      status: bestMatch.status,
      confidence: bestMatch.confidence,
      extractedInfo: bestMatch.info
    };
  }

  /**
   * ANALYSE URGENCE
   */
  private async analyzeUrgency(message: string): Promise<SmsAnalysisResult['urgency']> {
    const lowerMessage = message.toLowerCase();
    const reasons: string[] = [];

    // Mots-clés urgence
    const criticalWords = ['urgent', 'immédiat', 'rapidement', 'vite', 'help', 'aide', 'sos'];
    const highWords = ['important', 'besoin', 'rapidement', 'dès que possible'];
    const problemWords = ['ne fonctionne pas', 'panne', 'cassé', 'défaut'];

    let level: 'critical' | 'high' | 'medium' | 'low' = 'low';

    // Critical
    if (criticalWords.some(word => lowerMessage.includes(word))) {
      level = 'critical';
      reasons.push('Mots urgence critique détectés');
    }

    // Problème technique
    if (problemWords.some(word => lowerMessage.includes(word))) {
      level = level === 'critical' ? 'critical' : 'high';
      reasons.push('Problème technique mentionné');
    }

    // High
    if (level === 'low' && highWords.some(word => lowerMessage.includes(word))) {
      level = 'high';
      reasons.push('Demande prioritaire');
    }

    // Points d'exclamation multiples
    const exclamationCount = (message.match(/!/g) || []).length;
    if (exclamationCount >= 2) {
      level = level === 'low' ? 'medium' : level;
      reasons.push('Ponctuation urgente');
    }

    // Message très court (urgence possible)
    if (message.length < 30) {
      reasons.push('Message court');
    }

    // Si aucune raison, c'est medium par défaut
    if (reasons.length === 0) {
      level = 'medium';
      reasons.push('Analyse standard');
    }

    return { level, reasons };
  }

  /**
   * ANALYSE SENTIMENT
   */
  private async analyzeSentiment(message: string): Promise<'positive' | 'neutral' | 'negative'> {
    // Utiliser aiCore
    const sentiment = await aiCore.analyzeSentiment(message);
    return sentiment;
  }

  /**
   * EXTRACTION INFOS TECHNIQUES
   */
  private async extractTechnicalInfo(
    message: string
  ): Promise<SmsAnalysisResult['technicalInfo']> {
    const info: SmsAnalysisResult['technicalInfo'] = {};

    // Références (com XXXX, REF-XXX, etc.)
    const refRegex = /\b(com\s*\d{4}|ref[-:\s]*[a-z0-9]+|[A-Z0-9]{5,})\b/gi;
    const refMatches = message.match(refRegex);
    if (refMatches) {
      info.references = [...new Set(refMatches)].slice(0, 5);
    }

    // Symptômes
    const symptomWords = [
      'clignotants', 'feux', 'klaxon', 'essuie-glace', 'phares',
      'airbag', 'esp', 'abs', 'voyant', 'témoin', 'ne fonctionne',
      'panne', 'défaut', 'erreur', 'code', 'clignote'
    ];

    const symptoms: string[] = [];
    for (const word of symptomWords) {
      if (message.toLowerCase().includes(word)) {
        symptoms.push(word);
      }
    }
    if (symptoms.length > 0) {
      info.symptoms = symptoms;
    }

    // Infos véhicule (marque + modèle)
    const vehicleRegex = /\b(peugeot|citroën|citroen|ds|opel|fiat|jeep|alfa romeo)\s*([0-9]{3,4}|[a-z]+\s*[0-9]+)\b/gi;
    const vehicleMatch = message.match(vehicleRegex);
    if (vehicleMatch) {
      info.vehicleInfo = vehicleMatch[0];
    }

    // Utiliser IA pour extraction plus fine si disponible
    if (Object.keys(info).length < 2) {
      try {
        const entities = await aiCore.extractEntities(message);
        if (entities.vehicules.length > 0 && !info.vehicleInfo) {
          info.vehicleInfo = entities.vehicules[0];
        }
        if (entities.pannes.length > 0 && (!info.symptoms || info.symptoms.length === 0)) {
          info.symptoms = entities.pannes;
        }
      } catch (error) {
        // Ignore, on garde les infos regex
      }
    }

    return info;
  }

  /**
   * DÉTECTION INTENT
   */
  private async detectIntent(
    message: string,
    direction: 'incoming' | 'outgoing'
  ): Promise<SmsAnalysisResult['intent']> {
    const lowerMessage = message.toLowerCase();

    // Si SMS sortant, intent différent (envoyé par nous)
    if (direction === 'outgoing') {
      if (lowerMessage.includes('rdv') || lowerMessage.includes('rendez-vous')) {
        return 'suivi_commodo'; // Confirmation RDV
      }
      return 'autre';
    }

    // SMS entrant

    // Suivi commodo
    if (
      lowerMessage.includes('reçu') ||
      lowerMessage.includes('commodo') ||
      lowerMessage.includes('colis') ||
      lowerMessage.includes('suivi') ||
      lowerMessage.includes('avancement')
    ) {
      return 'suivi_commodo';
    }

    // Question technique
    if (
      lowerMessage.includes('comment') ||
      lowerMessage.includes('pourquoi') ||
      lowerMessage.includes('fonctionne') ||
      lowerMessage.includes('compatib')
    ) {
      return 'question_technique';
    }

    // Urgence
    if (
      lowerMessage.includes('urgent') ||
      lowerMessage.includes('panne') ||
      lowerMessage.includes('help') ||
      lowerMessage.includes('rapidement')
    ) {
      return 'urgence';
    }

    // Satisfaction
    if (
      lowerMessage.includes('merci') ||
      lowerMessage.includes('parfait') ||
      lowerMessage.includes('impeccable') ||
      lowerMessage.includes('nickel') ||
      lowerMessage.includes('top')
    ) {
      return 'satisfaction';
    }

    // Réclamation
    if (
      lowerMessage.includes('problème') ||
      lowerMessage.includes('toujours') ||
      lowerMessage.includes('ne fonctionne pas') ||
      lowerMessage.includes('défaut')
    ) {
      return 'reclamation';
    }

    return 'autre';
  }

  /**
   * DÉTERMINER ACTION NÉCESSAIRE
   */
  private determineAction(
    urgency: SmsAnalysisResult['urgency'],
    sentiment: SmsAnalysisResult['sentiment'],
    intent: SmsAnalysisResult['intent'],
    commodoStatus?: SmsAnalysisResult['commodoStatus']
  ): { requiresAction: boolean; suggestedAction?: string } {

    // Urgence critique = toujours action
    if (urgency.level === 'critical') {
      return {
        requiresAction: true,
        suggestedAction: 'Appeler client immédiatement'
      };
    }

    // Réclamation = action
    if (intent === 'reclamation') {
      return {
        requiresAction: true,
        suggestedAction: 'Contacter client pour résoudre le problème'
      };
    }

    // Sentiment négatif + urgence high
    if (sentiment === 'negative' && urgency.level === 'high') {
      return {
        requiresAction: true,
        suggestedAction: 'Répondre rapidement pour rassurer le client'
      };
    }

    // Problème détecté sur commodo livré
    if (commodoStatus?.detected && commodoStatus.status === 'probleme') {
      return {
        requiresAction: true,
        suggestedAction: 'Vérifier garantie et proposer solution'
      };
    }

    // Suivi commodo sans réponse depuis >24h
    if (intent === 'suivi_commodo' && urgency.level === 'high') {
      return {
        requiresAction: true,
        suggestedAction: 'Donner update sur avancement réparation'
      };
    }

    // Satisfaction = pas d'action mais noter
    if (intent === 'satisfaction') {
      return {
        requiresAction: false,
        suggestedAction: 'Client satisfait, aucune action requise'
      };
    }

    // Autres cas = pas d'action urgente
    return {
      requiresAction: false
    };
  }

  /**
   * HELPERS
   */
  private normalizeMessage(message: string): string {
    // Supprimer URLs
    let normalized = message.replace(/https?:\/\/[^\s]+/g, '[URL]');

    // Normaliser espaces
    normalized = normalized.replace(/\s+/g, ' ').trim();

    return normalized;
  }

  private parseJSON(text: string): any {
    try {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) return null;
      return JSON.parse(jsonMatch[0]);
    } catch {
      return null;
    }
  }

  /**
   * SAUVEGARDE DB
   */
  private async saveAnalysis(sms: SMS, result: SmsAnalysisResult): Promise<void> {
    try {
      await supabase.from('sms_analysis').insert({
        sms_id: sms.id,
        phone_number: sms.phoneNumber,
        client_id: sms.clientId,
        intervention_id: sms.interventionId,

        // Statut commodo
        commodo_status_detected: result.commodoStatus?.detected || false,
        commodo_status: result.commodoStatus?.status,
        commodo_status_confidence: result.commodoStatus?.confidence,
        commodo_status_info: result.commodoStatus?.extractedInfo,

        // Urgence
        urgency_level: result.urgency.level,
        urgency_reasons: result.urgency.reasons,

        // Sentiment
        sentiment: result.sentiment,

        // Infos techniques
        technical_references: result.technicalInfo.references || [],
        technical_symptoms: result.technicalInfo.symptoms || [],
        technical_vehicle_info: result.technicalInfo.vehicleInfo,

        // Intent
        intent: result.intent,

        // Action
        requires_action: result.requiresAction,
        suggested_action: result.suggestedAction,

        created_at: result.analyzedAt.toISOString()
      });

    } catch (error) {
      console.error('Erreur sauvegarde analyse SMS:', error);
    }
  }

  private mapFromDB(data: any): SmsAnalysisResult {
    return {
      smsId: data.sms_id,
      commodoStatus: data.commodo_status_detected ? {
        detected: true,
        status: data.commodo_status,
        confidence: data.commodo_status_confidence,
        extractedInfo: data.commodo_status_info
      } : undefined,
      urgency: {
        level: data.urgency_level,
        reasons: data.urgency_reasons || []
      },
      sentiment: data.sentiment,
      technicalInfo: {
        references: data.technical_references || [],
        symptoms: data.technical_symptoms || [],
        vehicleInfo: data.technical_vehicle_info
      },
      intent: data.intent,
      requiresAction: data.requires_action,
      suggestedAction: data.suggested_action,
      analyzedAt: new Date(data.created_at)
    };
  }
}

export const aiSmsAnalysisService = new AiSmsAnalysisService();
