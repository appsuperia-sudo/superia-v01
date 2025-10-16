/**
 * 📞 AI CALL ANALYSIS SERVICE
 *
 * Analyse intelligente des appels entrants
 * - Détection type appelant (Client/Prospect/Non-client)
 * - Recherche multi-sources (Google Contacts, Supabase, BDD)
 * - Contexte client enrichi
 * - Historique interactions
 * - Prédiction intention appel
 */

import { supabase } from '@/integrations/supabase/client';
import { Contacts } from '@capacitor-community/contacts';
import { Capacitor } from '@capacitor/core';
import { aiCore } from './aiCore';

export interface CallerIdentification {
  type: 'client' | 'prospect' | 'non-client';
  phoneNumber: string;
  normalizedPhone: string;
  source: 'supabase' | 'google-contacts' | 'unknown';
  confidence: number;

  // Si client identifié
  clientId?: string;
  clientNom?: string;
  clientPrenom?: string;

  // Contexte
  context: CallerContext;
}

export interface CallerContext {
  // Historique
  totalInterventions: number;
  lastIntervention?: {
    date: string;
    reference: string;
    vehicule: string;
    statut: string;
  };

  // Interventions actives
  activeInterventions: {
    id: string;
    reference: string;
    vehicule: string;
    statut: string;
    pannes: string[];
  }[];

  // Historique communication
  lastCall?: {
    date: string;
    direction: 'incoming' | 'outgoing';
    duration: number;
  };

  lastSMS?: {
    date: string;
    direction: 'incoming' | 'outgoing';
    message: string;
  };

  // Préférences connues
  preferences?: {
    reparationType?: 'sur-place' | 'piece-seule' | 'envoi-postal';
    localite?: string;
  };

  // Prédiction intention appel
  predictedIntent?: 'suivi-intervention' | 'nouveau-devis' | 'urgence' | 'question' | 'rdv';
  intentConfidence?: number;
}

class AICallAnalysisService {
  private isNative: boolean = false;

  constructor() {
    this.isNative = Capacitor.isNativePlatform();
    console.log('[AICallAnalysis] Mode:', this.isNative ? 'NATIVE' : 'WEB');
  }

  // ===========================
  // IDENTIFICATION APPELANT
  // ===========================

  /**
   * Identifier appelant (multi-sources)
   */
  async identifyCaller(phoneNumber: string): Promise<CallerIdentification> {
    console.log('[AICallAnalysis] 🔍 Identification appelant:', phoneNumber);

    const normalizedPhone = this.normalizePhoneNumber(phoneNumber);

    // Stratégie: Supabase → Google Contacts → Unknown

    // 1. Recherche Supabase (plus fiable)
    const supabaseResult = await this.searchSupabase(normalizedPhone);

    if (supabaseResult) {
      console.log('[AICallAnalysis] ✅ Client trouvé dans Supabase');

      const context = await this.buildClientContext(supabaseResult.clientId);

      return {
        type: 'client',
        phoneNumber,
        normalizedPhone,
        source: 'supabase',
        confidence: 0.95,
        clientId: supabaseResult.clientId,
        clientNom: supabaseResult.nom,
        clientPrenom: supabaseResult.prenom,
        context,
      };
    }

    // 2. Recherche Google Contacts
    const contactResult = await this.searchGoogleContacts(normalizedPhone);

    if (contactResult) {
      console.log('[AICallAnalysis] ✅ Trouvé dans Google Contacts');

      return {
        type: 'prospect',
        phoneNumber,
        normalizedPhone,
        source: 'google-contacts',
        confidence: 0.7,
        clientNom: contactResult.name,
        context: this.buildEmptyContext(),
      };
    }

    // 3. Non identifié
    console.log('[AICallAnalysis] ⚠️ Appelant non identifié');

    return {
      type: 'non-client',
      phoneNumber,
      normalizedPhone,
      source: 'unknown',
      confidence: 0.5,
      context: this.buildEmptyContext(),
    };
  }

  /**
   * Normaliser numéro téléphone
   */
  private normalizePhoneNumber(phone: string): string {
    // Supprimer espaces, tirets, parenthèses
    let normalized = phone.replace(/[\s\-\(\)\.]/g, '');

    // Convertir format international vers national si français
    if (normalized.startsWith('+33')) {
      normalized = '0' + normalized.substring(3);
    } else if (normalized.startsWith('0033')) {
      normalized = '0' + normalized.substring(4);
    }

    // Garder seulement chiffres
    normalized = normalized.replace(/[^\d]/g, '');

    return normalized;
  }

  /**
   * Rechercher dans Supabase
   */
  private async searchSupabase(normalizedPhone: string): Promise<{
    clientId: string;
    nom: string;
    prenom?: string;
  } | null> {
    try {
      // Rechercher dans clients
      const { data, error } = await supabase
        .from('clients')
        .select('id, nom, prenom, telephone, telephone_mobile')
        .or(`telephone.eq.${normalizedPhone},telephone_mobile.eq.${normalizedPhone}`)
        .limit(1)
        .maybeSingle();

      if (error || !data) return null;

      return {
        clientId: data.id,
        nom: data.nom,
        prenom: data.prenom,
      };
    } catch (error) {
      console.error('[AICallAnalysis] Erreur recherche Supabase:', error);
      return null;
    }
  }

  /**
   * Rechercher dans Google Contacts
   */
  private async searchGoogleContacts(normalizedPhone: string): Promise<{
    name: string;
  } | null> {
    if (!this.isNative) return null;

    try {
      // Vérifier permission
      const permission = await Contacts.requestPermissions();
      if (permission.contacts !== 'granted') {
        return null;
      }

      // Rechercher tous contacts
      const result = await Contacts.getContacts();

      // Chercher correspondance numéro
      for (const contact of result.contacts) {
        if (!contact.phones || contact.phones.length === 0) continue;

        for (const phone of contact.phones) {
          const contactNormalized = this.normalizePhoneNumber(phone.number || '');

          if (contactNormalized === normalizedPhone) {
            return {
              name: contact.name?.display || 'Contact Google',
            };
          }
        }
      }

      return null;
    } catch (error) {
      console.error('[AICallAnalysis] Erreur recherche Google Contacts:', error);
      return null;
    }
  }

  // ===========================
  // CONTEXTE CLIENT
  // ===========================

  /**
   * Construire contexte client enrichi
   */
  private async buildClientContext(clientId: string): Promise<CallerContext> {
    console.log('[AICallAnalysis] 🔍 Construction contexte client...');

    try {
      // Récupérer interventions
      const { data: interventions } = await supabase
        .from('interventions')
        .select('*')
        .eq('client_id', clientId)
        .order('created_at', { ascending: false });

      const totalInterventions = interventions?.length || 0;

      // Dernière intervention
      const lastIntervention = interventions && interventions.length > 0
        ? {
            date: interventions[0].created_at,
            reference: interventions[0].numero_reference,
            vehicule: `${interventions[0].vehicule_marque} ${interventions[0].vehicule_modele}`,
            statut: interventions[0].statut,
          }
        : undefined;

      // Interventions actives (en_cours, en_attente)
      const activeInterventions = (interventions || [])
        .filter(i => ['en_cours', 'en_attente'].includes(i.statut))
        .map(i => ({
          id: i.id,
          reference: i.numero_reference,
          vehicule: `${i.vehicule_marque} ${i.vehicule_modele}`,
          statut: i.statut,
          pannes: i.pannes || [],
        }));

      // Dernier appel
      const { data: lastCallData } = await supabase
        .from('calls_history')
        .select('*')
        .eq('client_id', clientId)
        .order('timestamp', { ascending: false })
        .limit(1)
        .maybeSingle();

      const lastCall = lastCallData
        ? {
            date: new Date(lastCallData.timestamp).toISOString(),
            direction: lastCallData.type === 'incoming' ? 'incoming' as const : 'outgoing' as const,
            duration: lastCallData.duration || 0,
          }
        : undefined;

      // Dernier SMS
      const { data: lastSMSData } = await supabase
        .from('sms_history')
        .select('*')
        .eq('client_id', clientId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      const lastSMS = lastSMSData
        ? {
            date: lastSMSData.created_at,
            direction: lastSMSData.direction,
            message: lastSMSData.message,
          }
        : undefined;

      // Préférences (extraire de dernière intervention)
      const preferences = lastIntervention
        ? {
            reparationType: interventions?.[0]?.preference_reparation as any,
            localite: interventions?.[0]?.localite,
          }
        : undefined;

      // Prédire intention appel avec IA
      const prediction = await this.predictCallIntent(clientId, {
        activeInterventions,
        lastCall,
        lastSMS,
      });

      const context: CallerContext = {
        totalInterventions,
        lastIntervention,
        activeInterventions,
        lastCall,
        lastSMS,
        preferences,
        predictedIntent: prediction.intent,
        intentConfidence: prediction.confidence,
      };

      console.log('[AICallAnalysis] ✅ Contexte construit:', context);

      return context;
    } catch (error) {
      console.error('[AICallAnalysis] Erreur construction contexte:', error);
      return this.buildEmptyContext();
    }
  }

  /**
   * Contexte vide (nouveau client)
   */
  private buildEmptyContext(): CallerContext {
    return {
      totalInterventions: 0,
      activeInterventions: [],
    };
  }

  /**
   * Prédire intention appel avec IA
   */
  private async predictCallIntent(
    clientId: string,
    context: {
      activeInterventions: any[];
      lastCall?: any;
      lastSMS?: any;
    }
  ): Promise<{
    intent: CallerContext['predictedIntent'];
    confidence: number;
  }> {
    try {
      // Construire prompt pour IA
      const prompt = `Prédis l'intention d'un client qui appelle:

CONTEXTE CLIENT:
- Interventions actives: ${context.activeInterventions.length}
${context.activeInterventions.map(i => `  • ${i.reference}: ${i.statut} - ${i.pannes.join(', ')}`).join('\n')}
${context.lastCall ? `- Dernier appel: il y a ${this.getDaysAgo(context.lastCall.date)} jours (${context.lastCall.direction})` : '- Pas d appel précédent'}
${context.lastSMS ? `- Dernier SMS: "${context.lastSMS.message.substring(0, 50)}..."` : ''}

INTENTIONS POSSIBLES:
- suivi-intervention: Client veut suivre intervention en cours
- nouveau-devis: Client veut devis pour nouveau problème
- urgence: Panne urgente, besoin aide immédiate
- question: Question technique/administrative
- rdv: Prise ou modification rendez-vous

Réponds en JSON: {"intent": "...", "confidence": 0-1}`;

      const result = await aiCore.prompt(prompt, {
        temperature: 0.3,
        maxTokens: 100,
      });

      // Parser réponse
      const jsonMatch = result.text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          intent: parsed.intent,
          confidence: parsed.confidence || 0.6,
        };
      }

      // Fallback règles simples
      if (context.activeInterventions.length > 0) {
        return { intent: 'suivi-intervention', confidence: 0.8 };
      }

      return { intent: 'nouveau-devis', confidence: 0.5 };
    } catch (error) {
      console.error('[AICallAnalysis] Erreur prédiction intention:', error);

      // Fallback simple
      if (context.activeInterventions.length > 0) {
        return { intent: 'suivi-intervention', confidence: 0.7 };
      }

      return { intent: 'question', confidence: 0.5 };
    }
  }

  /**
   * Calculer jours depuis date
   */
  private getDaysAgo(dateString: string): number {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24));
  }

  // ===========================
  // ANALYSE COMPORTEMENTALE
  // ===========================

  /**
   * Analyser pattern d'appel client (fidélité, urgence)
   */
  async analyzeCallPattern(clientId: string): Promise<{
    callFrequency: 'high' | 'medium' | 'low';
    averageCallDuration: number;
    preferredTime: string; // "morning" | "afternoon" | "evening"
    loyaltyScore: number; // 0-100
  }> {
    try {
      const { data: calls } = await supabase
        .from('calls_history')
        .select('timestamp, duration')
        .eq('client_id', clientId)
        .order('timestamp', { ascending: false })
        .limit(50);

      if (!calls || calls.length === 0) {
        return {
          callFrequency: 'low',
          averageCallDuration: 0,
          preferredTime: 'morning',
          loyaltyScore: 0,
        };
      }

      // Fréquence d'appel
      const daysSinceFirst = this.getDaysAgo(calls[calls.length - 1].timestamp);
      const callsPerMonth = (calls.length / daysSinceFirst) * 30;

      const callFrequency: 'high' | 'medium' | 'low' =
        callsPerMonth > 4 ? 'high' : callsPerMonth > 1 ? 'medium' : 'low';

      // Durée moyenne
      const averageCallDuration =
        calls.reduce((sum, c) => sum + (c.duration || 0), 0) / calls.length;

      // Heure préférée
      const morningCalls = calls.filter(c => {
        const hour = new Date(c.timestamp).getHours();
        return hour >= 8 && hour < 12;
      }).length;

      const afternoonCalls = calls.filter(c => {
        const hour = new Date(c.timestamp).getHours();
        return hour >= 12 && hour < 18;
      }).length;

      const eveningCalls = calls.filter(c => {
        const hour = new Date(c.timestamp).getHours();
        return hour >= 18 && hour < 21;
      }).length;

      const preferredTime =
        morningCalls > afternoonCalls && morningCalls > eveningCalls
          ? 'morning'
          : afternoonCalls > eveningCalls
          ? 'afternoon'
          : 'evening';

      // Score fidélité (basé interventions + appels)
      const { data: interventions } = await supabase
        .from('interventions')
        .select('id')
        .eq('client_id', clientId);

      const interventionCount = interventions?.length || 0;
      const loyaltyScore = Math.min(100, interventionCount * 20 + calls.length * 2);

      return {
        callFrequency,
        averageCallDuration,
        preferredTime,
        loyaltyScore,
      };
    } catch (error) {
      console.error('[AICallAnalysis] Erreur analyse pattern:', error);

      return {
        callFrequency: 'low',
        averageCallDuration: 0,
        preferredTime: 'morning',
        loyaltyScore: 0,
      };
    }
  }

  // ===========================
  // ENRICHISSEMENT DONNÉES
  // ===========================

  /**
   * Enrichir données client avec infos appel
   */
  async enrichClientData(
    clientId: string,
    callData: {
      duration: number;
      timestamp: number;
      phoneNumber: string;
    }
  ): Promise<void> {
    try {
      // Sauvegarder appel dans historique
      await supabase.from('calls_history').insert({
        client_id: clientId,
        phone_number: callData.phoneNumber,
        type: 'incoming',
        duration: callData.duration,
        timestamp: new Date(callData.timestamp).toISOString(),
      });

      console.log('[AICallAnalysis] ✅ Appel enregistré dans historique');
    } catch (error) {
      console.error('[AICallAnalysis] Erreur enrichissement données:', error);
    }
  }

  /**
   * Créer prospect depuis appel non identifié
   */
  async createProspect(phoneNumber: string, name?: string): Promise<string | null> {
    try {
      const { data, error } = await supabase
        .from('prospects')
        .insert({
          telephone: this.normalizePhoneNumber(phoneNumber),
          nom: name || 'Prospect',
          source: 'appel',
          created_at: new Date().toISOString(),
        })
        .select('id')
        .single();

      if (error) throw error;

      console.log('[AICallAnalysis] ✅ Prospect créé:', data.id);

      return data.id;
    } catch (error) {
      console.error('[AICallAnalysis] Erreur création prospect:', error);
      return null;
    }
  }
}

export const aiCallAnalysisService = new AICallAnalysisService();
export default aiCallAnalysisService;
