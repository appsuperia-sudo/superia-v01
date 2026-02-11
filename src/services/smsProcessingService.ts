/**
 * SERVICE TRAITEMENT INTELLIGENT DES SMS
 *
 * 1. Lit les SMS Android depuis le dernier check
 * 2. Identifie le client via son numéro
 * 3. Analyse le contenu avec IA Perplexity
 * 4. Met à jour la base de données automatiquement
 */

import { supabase } from '@/integrations/supabase/client';
import { perplexityService } from './perplexityService';
import SMSHistory, { type SMSMessage } from '@/plugins/SMSHistory';
import { Capacitor } from '@capacitor/core';
import { localStorageService } from '@/services/localStorageService';
import type { Client } from '@/services/clientService';

export interface SMSProcessingResult {
  totalProcessed: number;
  clientsUpdated: string[];
  errors: string[];
  actions: SMSAction[];
}

export interface SMSAction {
  smsId: string;
  clientId: string | null;
  clientName: string;
  phoneNumber: string;
  message: string;
  analysis: SMSAnalysis;
  rdvExtracted?: RDVExtraction;
  actionTaken: string;
  success: boolean;
}

export interface SMSAnalysis {
  intent: 'question_statut' | 'confirmation_rdv' | 'annulation' | 'reclamation' | 'remerciement' | 'autre';
  sentiment: 'positif' | 'neutre' | 'negatif';
  urgency: 'haute' | 'moyenne' | 'basse';
  suggestedAction: string;
  shouldNotifyUser: boolean;
}

export interface RDVExtraction {
  hasRDV: boolean;
  rdv?: {
    dateText: string; // Texte brut extrait ("demain", "18/10", "lundi")
    dateISO?: string; // Date calculée ISO (YYYY-MM-DD)
    heure: string; // HH:MM ou texte
    lieu?: string; // Ville ou adresse
  };
  vehicule?: {
    marque?: string;
    modele?: string;
  };
  typeIntervention?: string; // "réparation commodo", "diagnostic", etc.
  confidence: 'haute' | 'moyenne' | 'basse';
}


export interface SmsStats {
  total: number;
  incoming: number;
  outgoing: number;
  lastSmsDate: string | null;
}

class SMSProcessingService {
  private STORAGE_KEY = 'superia_last_sms_check';

  /**
   * Récupérer le timestamp du dernier check
   */
  private getLastCheckTimestamp(): number {
    const saved = localStorageService.get<number>(this.STORAGE_KEY);
    if (saved !== null) {
      return saved;
    }
    // Par défaut : 24h avant
    return Date.now() - (24 * 60 * 60 * 1000);
  }

  /**
   * Sauvegarder le timestamp du check actuel
   */
  private saveCheckTimestamp(timestamp: number): void {
    localStorageService.set(this.STORAGE_KEY, timestamp);
  }

  async getGlobalSmsStats(): Promise<SmsStats> {
    const { data, error, count } = await supabase
      .from('sms_history')
      .select('*', { count: 'exact' });

    if (error) {
      console.error('[SmsProcessingService] Error fetching global SMS stats:', error);
      throw new Error(error.message);
    }

    if (!data || data.length === 0) {
      return { total: 0, incoming: 0, outgoing: 0, lastSmsDate: null };
    }
    
    // Sort to find the last SMS date
    data.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    const lastSmsDate = data.length > 0 ? new Date(data[0].timestamp).toISOString() : null;

    return {
      total: count || 0,
      incoming: data.filter(sms => sms.direction === 'incoming').length,
      outgoing: data.filter(sms => sms.direction === 'outgoing').length,
      lastSmsDate: lastSmsDate,
    };
  }

  /**
   * FONCTION PRINCIPALE - Traiter les nouveaux SMS
   */
  async processNewSMS(): Promise<SMSProcessingResult> {
    console.log('🔄 ========================================');
    console.log('🔄 DÉMARRAGE TRAITEMENT SMS INTELLIGENTS');
    console.log('🔄 ========================================');

    const result: SMSProcessingResult = {
      totalProcessed: 0,
      clientsUpdated: [],
      errors: [],
      actions: []
    };

    try {
      // Vérifier si plateforme mobile
      if (!Capacitor.isNativePlatform()) {
        console.warn('⚠️ Traitement SMS uniquement sur mobile');
        // En mode web, utiliser données de test
        return this.processTestSMS();
      }

      // Récupérer timestamp dernier check
      const lastCheck = this.getLastCheckTimestamp();
      const now = Date.now();

      console.log('📅 Dernier check:', new Date(lastCheck).toLocaleString('fr-FR'));
      console.log('📅 Check actuel:', new Date(now).toLocaleString('fr-FR'));

      // Lire les SMS depuis le dernier check
      const { messages } = await SMSHistory.readInbox({ since: lastCheck });

      console.log(`📬 ${messages.length} SMS trouvés depuis le dernier check`);

      if (messages.length === 0) {
        console.log('✅ Aucun nouveau SMS à traiter');
        this.saveCheckTimestamp(now);
        return result;
      }

      // Traiter chaque SMS
      for (const sms of messages) {
        try {
          const action = await this.processSingleSMS(sms);
          result.actions.push(action);
          result.totalProcessed++;

          if (action.success && action.clientId) {
            if (!result.clientsUpdated.includes(action.clientId)) {
              result.clientsUpdated.push(action.clientId);
            }
          }
        } catch (error: unknown) {
          const message = error instanceof Error ? error.message : String(error);
          console.error('❌ Erreur traitement SMS:', sms.id, error);
          result.errors.push(`SMS ${sms.phoneNumber}: ${message}`);
        }
      }

      // Sauvegarder nouveau timestamp
      this.saveCheckTimestamp(now);

      console.log('✅ ========================================');
      console.log('✅ TRAITEMENT TERMINÉ');
      console.log(`✅ ${result.totalProcessed} SMS traités`);
      console.log(`✅ ${result.clientsUpdated.length} clients mis à jour`);
      console.log('✅ ========================================');

      return result;

    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      console.error('❌ Erreur générale traitement SMS:', error);
      result.errors.push(message);
      return result;
    }
  }

  /**
   * Traiter un SMS individuel
   */
  private async processSingleSMS(sms: SMSMessage): Promise<SMSAction> {
    console.log('📩 ----------------------------------------');
    console.log('📩 Traitement SMS:', sms.phoneNumber);
    console.log('📩 Message:', sms.message.substring(0, 50) + '...');

    const action: SMSAction = {
      smsId: sms.id,
      clientId: null,
      clientName: 'Inconnu',
      phoneNumber: sms.phoneNumber,
      message: sms.message,
      analysis: {
        intent: 'autre',
        sentiment: 'neutre',
        urgency: 'basse',
        suggestedAction: '',
        shouldNotifyUser: false
      },
      actionTaken: '',
      success: false
    };

    try {
      // 1. Chercher le client par numéro
      const client = await this.findClientByPhone(sms.phoneNumber);

      if (!client) {
        console.log('⚠️ Client non trouvé pour:', sms.phoneNumber);
        action.actionTaken = 'Client non trouvé - SMS ignoré';
        action.success = false;
        return action;
      }

      action.clientId = client.id;
      action.clientName = `${client.nom} ${client.prenom || ''}`.trim();

      console.log('✅ Client trouvé:', action.clientName);

      // 2. Analyser le contenu avec IA
      const analysis = await this.analyzeSMSWithAI(sms.message, client);
      action.analysis = analysis;

      console.log('🤖 Analyse IA:', analysis.intent, '/', analysis.sentiment);

      // 3. Extraire infos RDV si SMS contient mention de rendez-vous
      if (analysis.intent === 'confirmation_rdv' || sms.message.toLowerCase().includes('rdv') || sms.message.toLowerCase().includes('rendez-vous')) {
        console.log('🎯 Tentative extraction RDV...');
        const rdvExtraction = await this.extractRDVInfo(sms.message);
        action.rdvExtracted = rdvExtraction;

        // Si RDV détecté avec haute confiance, créer/mettre à jour RDV en BDD
        if (rdvExtraction.hasRDV && rdvExtraction.confidence === 'haute') {
          await this.createOrUpdateAppointment(client.id, rdvExtraction, client);
        }
      }

      // 4. Exécuter action selon l'analyse
      const updateResult = await this.executeAction(client.id, sms, analysis);
      action.actionTaken = updateResult.action;
      action.success = updateResult.success;

      console.log('✅ Action:', action.actionTaken);

      // 5. Marquer SMS comme traité en BDD
      await this.markSMSAsProcessed(sms.id, action.actionTaken);

      return action;

    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : String(error);
      console.error('❌ Erreur traitement SMS:', error);
      action.actionTaken = `Erreur: ${errMsg}`;
      action.success = false;

      // Marquer comme traité même en cas d'erreur
      await this.markSMSAsProcessed(sms.id, action.actionTaken);

      return action;
    }
  }

  /**
   * Chercher client par numéro de téléphone
   */
  private async findClientByPhone(phoneNumber: string): Promise<Client | null> {
    try {
      // Normaliser numéro (retirer espaces, tirets, parenthèses)
      const normalized = phoneNumber.replace(/[\s\-\(\)]/g, '');

      const { data, error } = await supabase
        .from('clients')
        .select('*')
        .or(`telephone.eq.${normalized},telephone_mobile.eq.${normalized}`)
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      return data;

    } catch (error) {
      console.error('Erreur recherche client:', error);
      return null;
    }
  }

  /**
   * Analyser SMS avec IA Perplexity
   */
  private async analyzeSMSWithAI(message: string, client: Client): Promise<SMSAnalysis> {
    try {
      const prompt = `
Analyse ce SMS reçu d'un client pour un atelier de réparation électronique automobile (commodos COM2000 Stellantis).

CLIENT: ${client.nom} ${client.prenom || ''}
MESSAGE: "${message}"

Réponds UNIQUEMENT au format JSON (pas de markdown):
{
  "intent": "question_statut|confirmation_rdv|annulation|reclamation|remerciement|autre",
  "sentiment": "positif|neutre|negatif",
  "urgency": "haute|moyenne|basse",
  "suggestedAction": "Action recommandée en français",
  "shouldNotifyUser": true/false
}

Détermine:
1. L'INTENTION du client (question sur réparation, confirmation RDV, etc.)
2. Le SENTIMENT (positif, neutre, négatif)
3. L'URGENCE (haute si client mécontent/urgent, basse sinon)
4. L'ACTION suggérée (répondre, mettre à jour statut, etc.)
5. Si l'artisan doit être NOTIFIÉ immédiatement
`;

      const response = await perplexityService.chat(prompt, {
        temperature: 0.1, // Très déterministe
        max_tokens: 300
      });

      console.log('🤖 Réponse IA brute:', response);

      // Parser la réponse JSON
      const cleanResponse = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const analysis = JSON.parse(cleanResponse);

      return analysis;

    } catch (error) {
      console.error('❌ Erreur analyse IA:', error);

      // Analyse basique de fallback
      return this.basicAnalysis(message);
    }
  }

  /**
   * Analyse basique sans IA (fallback)
   */
  private basicAnalysis(message: string): SMSAnalysis {
    const lower = message.toLowerCase();

    let intent: SMSAnalysis['intent'] = 'autre';
    let sentiment: SMSAnalysis['sentiment'] = 'neutre';
    let urgency: SMSAnalysis['urgency'] = 'moyenne';

    // Détection mots-clés intent
    if (lower.includes('statut') || lower.includes('répar') || lower.includes('où en est')) {
      intent = 'question_statut';
    } else if (lower.includes('confirme') || lower.includes('ok') || lower.includes('rdv')) {
      intent = 'confirmation_rdv';
    } else if (lower.includes('annule') || lower.includes('reporter')) {
      intent = 'annulation';
    } else if (lower.includes('problème') || lower.includes('mécontent') || lower.includes('urgent')) {
      intent = 'reclamation';
      urgency = 'haute';
    } else if (lower.includes('merci') || lower.includes('super')) {
      intent = 'remerciement';
      sentiment = 'positif';
    }

    // Détection sentiment
    if (lower.includes('merci') || lower.includes('parfait') || lower.includes('super')) {
      sentiment = 'positif';
    } else if (lower.includes('problème') || lower.includes('mécontent') || lower.includes('déçu')) {
      sentiment = 'negatif';
    }

    // Détection urgence
    if (lower.includes('urgent') || lower.includes('immédiat') || lower.includes('!!')) {
      urgency = 'haute';
    }

    return {
      intent,
      sentiment,
      urgency,
      suggestedAction: this.getSuggestedAction(intent),
      shouldNotifyUser: urgency === 'haute' || sentiment === 'negatif'
    };
  }

  /**
   * Action suggérée selon intent
   */
  private getSuggestedAction(intent: SMSAnalysis['intent']): string {
    const actions = {
      question_statut: 'Envoyer mise à jour sur état de la réparation',
      confirmation_rdv: 'Marquer RDV comme confirmé',
      annulation: 'Contacter client pour reprogrammer',
      reclamation: 'Appeler client URGENT',
      remerciement: 'Envoyer message de remerciement',
      autre: 'Lire et répondre manuellement'
    };
    return actions[intent];
  }

  /**
   * 🎯 EXTRACTION RDV - Extraire infos rendez-vous du SMS
   */
  private async extractRDVInfo(message: string): Promise<RDVExtraction> {
    try {
      console.log('🎯 Extraction RDV du SMS...');

      const prompt = `
Tu es un assistant spécialisé dans l'extraction d'informations de rendez-vous depuis des SMS.

SMS reçu:
"${message}"

Contexte: Atelier réparation commodos automobile COM2000 Stellantis

Extrait les informations suivantes (si présentes):
1. RDV: date (texte brut), heure, lieu
2. Véhicule: marque, modèle
3. Type intervention: réparation commodo, diagnostic, etc.

Réponds UNIQUEMENT en JSON (pas de markdown):
{
  "hasRDV": true/false,
  "rdv": {
    "dateText": "texte brut (ex: demain, 18/10, lundi prochain)",
    "heure": "HH:MM ou texte (ex: 10h, matin)",
    "lieu": "ville ou adresse si mentionné"
  },
  "vehicule": {
    "marque": "marque si mentionnée",
    "modele": "modèle si mentionné"
  },
  "typeIntervention": "type d'intervention si mentionné",
  "confidence": "haute|moyenne|basse"
}

Si aucune info RDV, mettre hasRDV: false.
Si info partielle, mettre confidence: basse ou moyenne.
Si info complète (date + heure), mettre confidence: haute.
`;

      const response = await perplexityService.chat(prompt, {
        temperature: 0.1,
        max_tokens: 400
      });

      console.log('🤖 Réponse IA extraction RDV:', response);

      // Parser réponse JSON
      const cleanResponse = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const extraction: RDVExtraction = JSON.parse(cleanResponse);

      // Calculer dateISO si date texte fournie
      if (extraction.hasRDV && extraction.rdv?.dateText) {
        extraction.rdv.dateISO = this.parseDate(extraction.rdv.dateText);
      }

      console.log('✅ RDV extrait:', extraction);
      return extraction;

    } catch (error) {
      console.error('❌ Erreur extraction RDV:', error);

      // Fallback: extraction basique
      return this.basicRDVExtraction(message);
    }
  }

  /**
   * Extraction RDV basique (fallback sans IA)
   */
  private basicRDVExtraction(message: string): RDVExtraction {
    const lower = message.toLowerCase();

    // Détection mots-clés RDV
    const hasRDVKeywords = /\b(rdv|rendez-vous|demain|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|\d{1,2}[h:]|\d{1,2}\/\d{1,2})/i.test(message);

    if (!hasRDVKeywords) {
      return { hasRDV: false, confidence: 'basse' };
    }

    // Extraction date basique
    const dateMatch = message.match(/\b(demain|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)\b/i);

    // Extraction heure basique
    const heureMatch = message.match(/\b(\d{1,2})[h:](\d{2})?\b/i);

    const rdv: RDVExtraction['rdv'] = dateMatch ? {
      dateText: dateMatch[1],
      heure: heureMatch ? `${heureMatch[1].padStart(2, '0')}:${(heureMatch[2] || '00').padStart(2, '0')}` : 'non précisée'
    } : undefined;

    if (rdv) {
      rdv.dateISO = this.parseDate(rdv.dateText);
    }

    return {
      hasRDV: !!dateMatch || !!heureMatch,
      rdv,
      confidence: (dateMatch && heureMatch) ? 'moyenne' : 'basse'
    };
  }

  /**
   * Parser date texte → ISO (YYYY-MM-DD)
   */
  private parseDate(dateText: string): string {
    const today = new Date();
    const lower = dateText.toLowerCase();

    // Demain
    if (lower.includes('demain')) {
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      return tomorrow.toISOString().split('T')[0];
    }

    // Jours de la semaine
    const jours = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
    const jourIndex = jours.findIndex(j => lower.includes(j));

    if (jourIndex !== -1) {
      const currentDay = today.getDay();
      let daysToAdd = jourIndex - currentDay;
      if (daysToAdd <= 0) daysToAdd += 7; // Semaine prochaine

      const targetDate = new Date(today);
      targetDate.setDate(targetDate.getDate() + daysToAdd);
      return targetDate.toISOString().split('T')[0];
    }

    // Format JJ/MM ou JJ/MM/YYYY
    const dateMatch = dateText.match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);
    if (dateMatch) {
      const day = parseInt(dateMatch[1], 10);
      const month = parseInt(dateMatch[2], 10) - 1; // 0-indexed
      let year = dateMatch[3] ? parseInt(dateMatch[3], 10) : today.getFullYear();

      // Année sur 2 chiffres
      if (year < 100) {
        year += 2000;
      }

      const parsedDate = new Date(year, month, day);
      return parsedDate.toISOString().split('T')[0];
    }

    // Si aucun match, retourner texte brut (à traiter manuellement)
    return dateText;
  }

  /**
   * 📅 CRÉER/METTRE À JOUR RDV - Sauvegarder RDV extrait en BDD
   */
  private async createOrUpdateAppointment(
    clientId: string,
    rdvInfo: RDVExtraction,
    _client: Client
  ): Promise<void> {
    try {
      console.log('📅 Création/mise à jour RDV en BDD...');

      if (!rdvInfo.rdv) {
        console.warn('⚠️ Pas de données RDV à sauvegarder');
        return;
      }

      const { dateISO, heure, lieu } = rdvInfo.rdv;

      // Préparer données intervention
      const interventionData: Record<string, string | boolean> = {
        client_id: clientId,
        statut: 'planifie',
        source: 'sms_auto',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      // Date et heure
      if (dateISO) {
        interventionData.date_intervention = dateISO;
      }
      if (heure && heure.match(/\d{2}:\d{2}/)) {
        interventionData.heure = heure;
      }

      // Description
      const descriptionParts: string[] = [];
      if (rdvInfo.typeIntervention) {
        descriptionParts.push(rdvInfo.typeIntervention);
      }
      if (rdvInfo.vehicule?.marque || rdvInfo.vehicule?.modele) {
        const vehiculeStr = [rdvInfo.vehicule.marque, rdvInfo.vehicule.modele].filter(Boolean).join(' ');
        descriptionParts.push(`Véhicule: ${vehiculeStr}`);
      }
      if (lieu) {
        descriptionParts.push(`Lieu: ${lieu}`);
      }
      if (descriptionParts.length > 0) {
        interventionData.description = descriptionParts.join(' - ');
      }

      // Notes additionnelles
      interventionData.notes = `RDV extrait automatiquement depuis SMS le ${new Date().toLocaleDateString('fr-FR')}`;

      // Insérer dans table interventions
      const { data, error } = await supabase
        .from('interventions')
        .insert(interventionData)
        .select()
        .single();

      if (error) {
        console.error('❌ Erreur création RDV:', error);
        // Si table interventions n'existe pas ou erreur, logger seulement
        console.warn('⚠️ RDV non sauvegardé en BDD (table peut ne pas exister)');
        return;
      }

      console.log('✅ RDV créé en BDD:', data.id);

      // Mettre à jour notes client avec info RDV
      const noteRDV = `📅 RDV ${dateISO || rdvInfo.rdv.dateText} ${heure} ${lieu ? `à ${lieu}` : ''} (extrait SMS)`;
      await this.updateClientNotes(clientId, noteRDV);

    } catch (error) {
      console.error('❌ Erreur sauvegarde RDV:', error);
    }
  }

  /**
   * Exécuter action selon analyse
   */
  private async executeAction(
    clientId: string,
    sms: SMSMessage,
    analysis: SMSAnalysis
  ): Promise<{ success: boolean; action: string }> {
    try {
      // Toujours enregistrer le SMS dans l'historique client
      await this.saveSMSToHistory(clientId, sms, analysis);

      // Actions spécifiques selon intent
      switch (analysis.intent) {
        case 'confirmation_rdv':
          await this.markAppointmentConfirmed(clientId);
          return { success: true, action: 'RDV confirmé + SMS archivé' };

        case 'annulation':
          await this.markAppointmentCancelled(clientId);
          return { success: true, action: 'RDV annulé + SMS archivé' };

        case 'reclamation':
          await this.flagClientForUrgentContact(clientId);
          return { success: true, action: 'Client marqué URGENT + SMS archivé' };

        case 'question_statut':
          await this.updateClientNotes(clientId, `Client demande statut réparation (SMS ${new Date().toLocaleDateString()})`);
          return { success: true, action: 'Note ajoutée + SMS archivé' };

        default:
          return { success: true, action: 'SMS archivé' };
      }

    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : String(error);
      console.error('❌ Erreur exécution action:', error);
      return { success: false, action: `Erreur: ${errMsg}` };
    }
  }

  /**
   * Sauvegarder SMS dans l'historique client
   */
  private async saveSMSToHistory(clientId: string, sms: SMSMessage, analysis: SMSAnalysis): Promise<void> {
    const { error } = await supabase.from('sms_history').insert({
      client_id: clientId,
      phone_number: sms.phoneNumber,
      message: sms.message,
      direction: 'incoming',
      timestamp: new Date(sms.timestamp).toISOString(),
      intent: analysis.intent,
      sentiment: analysis.sentiment,
      urgency: analysis.urgency
    });

    if (error) {
      console.warn('⚠️ Erreur sauvegarde SMS history (table peut ne pas exister):', error);
    }
  }

  /**
   * Marquer RDV comme confirmé
   */
  private async markAppointmentConfirmed(clientId: string): Promise<void> {
    const { error } = await supabase
      .from('interventions')
      .update({ statut: 'diagnostic', notes: 'RDV confirme par SMS' })
      .eq('client_id', clientId)
      .eq('statut', 'recu')
      .order('created_at', { ascending: false })
      .limit(1);

    if (error) {
      console.warn('Erreur confirmation RDV:', error);
    } else {
      console.log('RDV confirme pour client:', clientId);
    }
  }

  /**
   * Marquer RDV comme annulé
   */
  private async markAppointmentCancelled(clientId: string): Promise<void> {
    const { data: intervention } = await supabase
      .from('interventions')
      .select('id, notes')
      .eq('client_id', clientId)
      .in('statut', ['recu', 'diagnostic'])
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (intervention) {
      const { error } = await supabase
        .from('interventions')
        .update({
          statut: 'recu',
          notes: (intervention.notes || '') + '\n[Annulation par SMS]',
        })
        .eq('id', intervention.id);

      if (error) {
        console.warn('Erreur annulation RDV:', error);
      } else {
        console.log('RDV annule pour client:', clientId);
      }
    }
  }

  /**
   * Marquer client comme URGENT
   */
  private async flagClientForUrgentContact(clientId: string): Promise<void> {
    const { error } = await supabase.from('clients').update({
      urgent: true,
      updated_at: new Date().toISOString()
    }).eq('id', clientId);

    if (error) {
      console.warn('⚠️ Erreur flag urgent (colonne peut ne pas exister):', error);
    }
  }

  /**
   * Ajouter note au client
   */
  private async updateClientNotes(clientId: string, note: string): Promise<void> {
    // Récupérer notes existantes
    const { data: client } = await supabase
      .from('clients')
      .select('notes')
      .eq('id', clientId)
      .single();

    const existingNotes = client?.notes || '';
    const newNotes = existingNotes
      ? `${existingNotes}\n\n📅 ${new Date().toLocaleDateString()} - ${note}`
      : note;

    const { error } = await supabase.from('clients').update({
      notes: newNotes,
      updated_at: new Date().toISOString()
    }).eq('id', clientId);

    if (error) throw error;
  }

  /**
   * Mode test (web)
   */
  private async processTestSMS(): Promise<SMSProcessingResult> {
    console.log('🧪 Mode TEST - Utilisation données simulées');

    return {
      totalProcessed: 2,
      clientsUpdated: [],
      errors: [],
      actions: [
        {
          smsId: 'test1',
          clientId: null,
          clientName: 'Test Client',
          phoneNumber: '+33612345678',
          message: 'Bonjour, mon commodo est réparé ?',
          analysis: {
            intent: 'question_statut',
            sentiment: 'neutre',
            urgency: 'moyenne',
            suggestedAction: 'Envoyer mise à jour',
            shouldNotifyUser: false
          },
          actionTaken: 'Mode test - Aucune action réelle',
          success: true
        }
      ]
    };
  }

  /**
   * Marquer un SMS comme traité dans sms_history
   */
  private async markSMSAsProcessed(smsId: string, processedInfo: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('sms_history')
        .update({
          processed: true,
          processed_info: processedInfo
        })
        .eq('id', smsId);

      if (error) {
        console.error('❌ Erreur màj SMS processed:', error);
      } else {
        console.log(`✅ SMS ${smsId} marqué comme traité`);
      }
    } catch (error) {
      console.error('❌ Erreur markSMSAsProcessed:', error);
    }
  }
}

export const smsProcessingService = new SMSProcessingService();
