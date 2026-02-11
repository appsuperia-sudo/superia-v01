/**
 * SERVICE SMS INTELLIGENT IA
 * - Détection automatique SMS entrants
 * - Analyse contexte + intention (IA)
 * - Proposition réponse intelligente
 * - Apprentissage des modifications utilisateur
 * - Envoi automatique ou validation
 */

import { Capacitor } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';
import SMSReceiver from '@/plugins/SMSReceiver';
import SMSSender from '@/plugins/SMSSender';
import { extractTarifService } from '@/services/extractTarifService';

export interface IncomingSMS {
  id: string;
  phoneNumber: string;
  message: string;
  timestamp: Date;
  clientId?: string;
  clientName?: string;
}

export interface SMSAnalysis {
  intent: 'demande_devis' | 'urgence' | 'rdv' | 'question_technique' | 'annulation' | 'autre';
  urgency: 'critical' | 'high' | 'medium' | 'low';
  requiresResponse: boolean;
  suggestedResponse: string;
  context: {
    isNewClient: boolean;
    hasActiveIntervention: boolean;
    lastInteraction?: Date;
  };
}

export interface SMSLearning {
  originalResponse: string;
  modifiedResponse: string;
  intent: string;
  phoneNumber: string;
  wasAccepted: boolean;
  timestamp: Date;
}

export interface SMSStats {
  total: number;
  incoming: number;
  outgoing: number;
  byIntent: Record<string, number>;
  byUrgency: Record<string, number>;
}

class SmartSMSService {
  private onSMSReceived: ((sms: IncomingSMS, analysis: SMSAnalysis) => void) | null = null;
  private learningHistory: SMSLearning[] = [];

  /**
   * Initialiser service avec callback
   */
  initialize(callbacks: {
    onSMSReceived?: (sms: IncomingSMS, analysis: SMSAnalysis) => void;
  }) {
    this.onSMSReceived = callbacks.onSMSReceived || null;
    this.loadLearningHistory();
    this.startSMSListener();
  }

  /**
   * Charger historique apprentissage
   */
  private async loadLearningHistory() {
    try {
      const { data, error } = await supabase
        .from('sms_learning')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;

      this.learningHistory = data.map((item: Record<string, unknown>) => ({
        originalResponse: item.original_response,
        modifiedResponse: item.modified_response,
        intent: item.intent,
        phoneNumber: item.phone_number,
        wasAccepted: item.was_accepted,
        timestamp: new Date(item.created_at),
      }));

      console.log('📚 Historique apprentissage chargé:', this.learningHistory.length, 'entrées');

    } catch (error) {
      console.error('Erreur chargement learning history:', error);
    }
  }

  /**
   * Démarrer écoute SMS (via plugin natif)
   */
  private async startSMSListener() {
    if (!Capacitor.isNativePlatform()) return;

    try {
      // Démarrer listener natif Android
      await SMSReceiver.startSMSListener();

      // Écouter événements SMS
      await SMSReceiver.addListener('smsReceived', (event) => {
        this.handleSMSReceived({
          phoneNumber: event.phoneNumber,
          message: event.message,
        });
      });

      console.log('📱 Écoute SMS activée');
    } catch (error) {
      console.error('Erreur activation listener SMS:', error);
    }
  }

  /**
   * Handler SMS reçu
   */
  async handleSMSReceived(data: { phoneNumber: string; message: string }) {
    try {
      console.log('📩 SMS reçu:', data.phoneNumber);

      // 1. Identifier client
      const client = await this.identifyClient(data.phoneNumber);

      const sms: IncomingSMS = {
        id: crypto.randomUUID(),
        phoneNumber: data.phoneNumber,
        message: data.message,
        timestamp: new Date(),
        clientId: client?.id,
        clientName: client?.name,
      };

      // 2. Analyser SMS avec IA
      const analysis = await this.analyzeSMS(sms);

      // 3. Sauvegarder SMS en DB
      await this.saveSMS(sms, analysis);

      // 4. NOUVEAU: Analyser avec aiSmsAnalysisService pour détection statut commodo
      try {
        const { aiSmsAnalysisService } = await import('./ai/aiSmsAnalysisService');
        await aiSmsAnalysisService.analyzeSMS({
          id: sms.id,
          phoneNumber: sms.phoneNumber,
          message: sms.message,
          direction: 'incoming',
          timestamp: sms.timestamp,
          clientId: sms.clientId
        });
      } catch (error) {
        console.warn('Erreur analyse SMS IA:', error);
      }

      // 5. Enrichir reponse devis si intent = demande_devis
      if (analysis.intent === 'demande_devis') {
        try {
          const tarifAnalysis = extractTarifService.analyzeForTarif(
            sms.message,
            sms.clientName || 'Client'
          );
          if (tarifAnalysis.devisAuto) {
            analysis.suggestedResponse = tarifAnalysis.devisAuto.smsMessage;
            console.log('Devis auto genere:', tarifAnalysis.devisAuto.total, 'EUR');
          }
          if (tarifAnalysis.extraction.found) {
            console.log('Prix detecte dans SMS:', tarifAnalysis.extraction.montant, 'EUR');
          }
        } catch (err) {
          console.warn('Erreur enrichissement tarif:', err);
        }
      }

      // 6. Notifier UI si réponse nécessaire
      if (analysis.requiresResponse && this.onSMSReceived) {
        this.onSMSReceived(sms, analysis);
      }

      console.log('✅ SMS traité:', analysis.intent);

    } catch (error) {
      console.error('Erreur traitement SMS:', error);
    }
  }

  /**
   * Identifier client par numéro
   */
  private async identifyClient(phoneNumber: string): Promise<{ id: string; name: string } | null> {
    try {
      const normalized = phoneNumber.replace(/[\s\-\(\)]/g, '');

      const { data, error } = await supabase
        .from('clients')
        .select('id, nom, prenom')
        .or(`telephone.eq.${normalized},telephone_mobile.eq.${normalized}`)
        .limit(1)
        .single();

      if (data) {
        return {
          id: data.id,
          name: data.nom ? `${data.prenom || ''} ${data.nom}`.trim() : normalized,
        };
      }

      return null;

    } catch (error) {
      return null;
    }
  }

  /**
   * Analyser SMS avec IA
   */
  private async analyzeSMS(sms: IncomingSMS): Promise<SMSAnalysis> {
    try {
      // Contexte client
      const context = await this.getClientContext(sms.clientId);

      // Appeler IA (Perplexity API déjà configurée)
      const prompt = this.buildAnalysisPrompt(sms, context);
      const aiResponse = await this.callPerplexityAPI(prompt);

      // Parser réponse IA
      const analysis = this.parseAIAnalysis(aiResponse);

      // Améliorer réponse avec apprentissage
      const improvedResponse = await this.improveResponseWithLearning(
        analysis.suggestedResponse,
        analysis.intent,
        sms.phoneNumber
      );

      return {
        ...analysis,
        suggestedResponse: improvedResponse,
      };

    } catch (error) {
      console.error('Erreur analyse SMS:', error);

      // Fallback réponse générique
      return {
        intent: 'autre',
        urgency: 'medium',
        requiresResponse: true,
        suggestedResponse: 'Bonjour, merci pour votre message. Je reviens vers vous rapidement.',
        context: {
          isNewClient: !sms.clientId,
          hasActiveIntervention: false,
        },
      };
    }
  }

  /**
   * Récupérer contexte client
   */
  private async getClientContext(clientId?: string) {
    if (!clientId) return { isNewClient: true, hasActiveIntervention: false };

    try {
      // Dernière interaction
      const { data: lastInteraction } = await supabase
        .from('sms_history')
        .select('created_at')
        .eq('client_id', clientId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      // Intervention active
      const { data: activeIntervention } = await supabase
        .from('interventions')
        .select('id')
        .eq('client_id', clientId)
        .eq('statut', 'en_cours')
        .limit(1)
        .single();

      return {
        isNewClient: false,
        hasActiveIntervention: !!activeIntervention,
        lastInteraction: lastInteraction ? new Date(lastInteraction.created_at) : undefined,
      };

    } catch (error) {
      return { isNewClient: false, hasActiveIntervention: false };
    }
  }

  /**
   * Construire prompt pour IA
   */
  private buildAnalysisPrompt(sms: IncomingSMS, context: { isNewClient: boolean; hasActiveIntervention: boolean; lastInteraction?: Date }): string {
    return `Tu es l'assistant IA de SUPERIA, entreprise de chauffage/climatisation/plomberie.

CONTEXTE CLIENT:
- Numéro: ${sms.phoneNumber}
${sms.clientName ? `- Nom: ${sms.clientName}` : '- Nouveau client (non enregistré)'}
${context.hasActiveIntervention ? '- A une intervention en cours' : ''}
${context.lastInteraction ? `- Dernière interaction: ${context.lastInteraction.toLocaleDateString()}` : ''}

MESSAGE REÇU:
"${sms.message}"

ANALYSE DEMANDÉE (JSON uniquement):
{
  "intent": "demande_devis | urgence | rdv | question_technique | annulation | autre",
  "urgency": "critical | high | medium | low",
  "requiresResponse": true/false,
  "suggestedResponse": "Réponse proposée (chaleureuse, professionnelle, courte)"
}

Critères:
- "urgence" si mots: panne, fuite, urgent, help, secours
- "demande_devis" si mots: devis, prix, tarif, coût
- "rdv" si mots: rendez-vous, rdv, disponibilité, quand
- Réponse max 160 caractères (SMS)
- Ton professionnel mais humain
- Appeler par le nom si connu`;
  }

  /**
   * Appeler Perplexity API
   */
  private async callPerplexityAPI(prompt: string): Promise<string> {
    try {
      const PERPLEXITY_API_KEY = import.meta.env.VITE_PERPLEXITY_API_KEY;

      const response = await fetch('https://api.perplexity.ai/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${PERPLEXITY_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.1-sonar-small-128k-online',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.3,
          max_tokens: 300,
        }),
      });

      const data = await response.json();
      return data.choices[0].message.content;

    } catch (error) {
      console.error('Erreur appel Perplexity:', error);
      throw error;
    }
  }

  /**
   * Parser réponse IA
   */
  private parseAIAnalysis(aiResponse: string): Omit<SMSAnalysis, 'context'> {
    try {
      // Extraire JSON de la réponse
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('Pas de JSON dans réponse IA');

      const parsed = JSON.parse(jsonMatch[0]);

      return {
        intent: parsed.intent || 'autre',
        urgency: parsed.urgency || 'medium',
        requiresResponse: parsed.requiresResponse !== false,
        suggestedResponse: parsed.suggestedResponse || 'Merci pour votre message.',
      };

    } catch (error) {
      console.error('Erreur parsing IA:', error);
      throw error;
    }
  }

  /**
   * Améliorer réponse avec apprentissage
   */
  private async improveResponseWithLearning(
    originalResponse: string,
    intent: string,
    phoneNumber: string
  ): Promise<string> {
    // Chercher réponses similaires modifiées par utilisateur
    const similarCases = this.learningHistory.filter(
      (item) =>
        item.intent === intent &&
        item.phoneNumber === phoneNumber && // Filtrer aussi par numéro pour plus de pertinence
        item.wasAccepted &&
        item.modifiedResponse !== item.originalResponse // Seulement si la réponse a été modifiée
    );

    if (similarCases.length > 0) {
      // Utiliser la modification la plus récente comme suggestion
      const mostRecentModification = similarCases[0];
      console.log('📚 Apprentissage appliqué: suggestion basée sur modification précédente.');
      return mostRecentModification.modifiedResponse;
    }

    return originalResponse;
  }

  /**
   * Sauvegarder SMS en DB
   */
  private async saveSMS(sms: IncomingSMS, analysis: SMSAnalysis) {
    try {
      await supabase.from('sms_history').insert({
        id: sms.id,
        phone_number: sms.phoneNumber,
        client_id: sms.clientId,
        message: sms.message,
        direction: 'incoming',
        intent: analysis.intent,
        urgency: analysis.urgency,
        suggested_response: analysis.suggestedResponse,
        created_at: sms.timestamp.toISOString(),
      });

      console.log('💾 SMS sauvegardé');

    } catch (error) {
      console.error('Erreur sauvegarde SMS:', error);
    }
  }

  /**
   * Enregistrer modification utilisateur (apprentissage)
   */
  async recordUserModification(
    smsId: string,
    originalResponse: string,
    modifiedResponse: string,
    intent: string,
    phoneNumber: string,
    wasAccepted: boolean
  ) {
    try {
      const learning: SMSLearning = {
        originalResponse,
        modifiedResponse,
        intent,
        phoneNumber,
        wasAccepted,
        timestamp: new Date(),
      };

      // Sauvegarder en DB
      await supabase.from('sms_learning').insert({
        original_response: learning.originalResponse,
        modified_response: learning.modifiedResponse,
        intent: learning.intent,
        phone_number: learning.phoneNumber,
        was_accepted: learning.wasAccepted,
        created_at: learning.timestamp.toISOString(),
      });

      // Ajouter à l'historique local
      this.learningHistory.unshift(learning);

      console.log('📚 Apprentissage enregistré:', wasAccepted ? 'accepté' : 'rejeté');

    } catch (error) {
      console.error('Erreur enregistrement learning:', error);
    }
  }

  /**
   * Envoyer SMS
   */
  async sendSMS(phoneNumber: string, message: string): Promise<boolean> {
    try {
      console.log('[SmartSMS] 📤 Envoi SMS:', phoneNumber);

      // Envoyer via plugin natif
      const result = await SMSSender.sendSMS({
        phoneNumber,
        message,
      });

      if (!result.success) {
        throw new Error(result.message);
      }

      // Sauvegarder en historique
      await supabase.from('sms_history').insert({
        phone_number: phoneNumber,
        message,
        direction: 'outgoing',
        created_at: new Date().toISOString(),
      });

      console.log('[SmartSMS] ✅ SMS envoyé avec succès');
      return true;

    } catch (error) {
      console.error('[SmartSMS] ❌ Erreur envoi SMS:', error);
      return false;
    }
  }

  /**
   * Vérifier si l'appareil peut envoyer des SMS
   */
  async canSendSMS(): Promise<boolean> {
    try {
      const result = await SMSSender.canSendSMS();
      return result.available;
    } catch (error) {
      console.error('[SmartSMS] Erreur check SMS capability:', error);
      return false;
    }
  }

  async getGlobalSmsStats(): Promise<SMSStats> {
    const { data: smsMessages, error } = await supabase
      .from('sms_history')
      .select('direction, intent, urgency');

    if (error) {
      console.error('[SmartSMSService] Error fetching global SMS:', error);
      throw new Error(error.message);
    }

    if (smsMessages.length === 0) {
      return { total: 0, incoming: 0, outgoing: 0, byIntent: {}, byUrgency: {} };
    }

    const stats = {
      total: smsMessages.length,
      incoming: smsMessages.filter(sms => sms.direction === 'incoming').length,
      outgoing: smsMessages.filter(sms => sms.direction === 'outgoing').length,
      byIntent: smsMessages.reduce((acc, sms) => {
        if (sms.direction === 'incoming' && sms.intent) {
          acc[sms.intent] = (acc[sms.intent] || 0) + 1;
        }
        return acc;
      }, {} as Record<string, number>),
      byUrgency: smsMessages.reduce((acc, sms) => {
        if (sms.direction === 'incoming' && sms.urgency) {
          acc[sms.urgency] = (acc[sms.urgency] || 0) + 1;
        }
        return acc;
      }, {} as Record<string, number>),
    };

    return stats;
  }
}

export const smartSMSService = new SmartSMSService();
