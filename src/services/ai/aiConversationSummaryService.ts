/**
 * 💬 AI CONVERSATION SUMMARY SERVICE
 *
 * Résumé intelligent conversation post-appel
 * - Extraction infos clés (véhicule, pannes, localité, préférence)
 * - Génération référence intervention auto (com XXXX)
 * - Calcul prix automatique selon tarifs
 * - Génération SMS approprié
 * - Création/mise à jour intervention Supabase
 */

import { supabase } from '@/integrations/supabase/client';
import { aiCore } from './aiCore';
import type { CallerIdentification } from './aiCallAnalysisService';

export interface ConversationSummary {
  // Référence intervention (auto-générée)
  reference: string; // "com 3879"

  // Infos client
  clientId?: string;
  clientNom: string;
  clientPrenom?: string;
  phoneNumber: string;

  // Infos véhicule
  vehicule: {
    marque?: string;
    modele?: string;
    annee?: number;
    immatriculation?: string;
  };

  // Problème
  pannes: string[];
  referenceCommodo?: string;
  isComplexe: boolean; // airbag/ESP

  // Localité
  localite?: string;

  // Préférence réparation
  preference: 'sur-place' | 'piece-seule' | 'envoi-postal' | 'urgence-deplacement';

  // Prix estimé
  tarification: {
    reparationBase: number;
    complexite: number;
    intervention?: number;
    deplacement?: number;
    livraison?: number;
    total: number;
  };

  // RDV
  rdv?: {
    date: string;
    heure: string;
  };

  // SMS à envoyer
  smsToSend: {
    type: 'confirmation-rdv' | 'envoi-postal' | 'devis' | 'urgence';
    message: string;
  };

  // Transcription conversation (si disponible)
  transcription?: string;

  // Notes additionnelles
  notes?: string;
}

export interface TarifConfig {
  // Frais fixes
  livraisonPostale: number; // 10€
  interventionVehicule: number; // 50€
  deplacementParKm: number; // 1€/km
  deplacementMinimum: number; // 30€

  // Réparation base
  avant2013: {
    base: number; // 170€
    complexe: number; // 210€ (airbag/ESP)
  };

  apres2012: {
    base: number; // 220€
    complexe: number; // 260€ (airbag/ESP)
  };
}

class AIConversationSummaryService {
  // Tarifs SUPERIA
  private readonly TARIFS: TarifConfig = {
    livraisonPostale: 10,
    interventionVehicule: 50,
    deplacementParKm: 1,
    deplacementMinimum: 30,
    avant2013: {
      base: 170,
      complexe: 210,
    },
    apres2012: {
      base: 220,
      complexe: 260,
    },
  };

  // ===========================
  // GÉNÉRATION RÉSUMÉ
  // ===========================

  /**
   * Générer résumé conversation post-appel
   */
  async generateSummary(
    caller: CallerIdentification,
    conversationData: {
      transcription?: string;
      notes?: string;
      duration: number;
    }
  ): Promise<ConversationSummary> {
    console.log('[ConversationSummary] 🤖 Génération résumé...');

    try {
      // 1. Générer nouvelle référence intervention
      const reference = await this.generateNextReference();

      // 2. Extraire infos avec IA
      const extracted = await this.extractInformationFromConversation(
        conversationData.transcription || conversationData.notes || '',
        caller.context
      );

      // 3. Déterminer si réparation complexe
      const isComplexe = this.isComplexRepair(extracted.pannes);

      // 4. Calculer tarification
      const tarification = this.calculatePrice({
        vehiculeAnnee: extracted.vehicule.annee,
        isComplexe,
        preference: extracted.preference,
        distanceKm: extracted.distanceKm,
      });

      // 5. Générer SMS approprié
      const smsToSend = this.generateSMS({
        clientNom: caller.clientNom || 'Client',
        preference: extracted.preference,
        rdv: extracted.rdv,
        reference,
        tarification,
      });

      const summary: ConversationSummary = {
        reference,
        clientId: caller.clientId,
        clientNom: caller.clientNom || 'Nouveau client',
        clientPrenom: caller.clientPrenom,
        phoneNumber: caller.phoneNumber,
        vehicule: extracted.vehicule,
        pannes: extracted.pannes,
        referenceCommodo: extracted.referenceCommodo,
        isComplexe,
        localite: extracted.localite,
        preference: extracted.preference,
        tarification,
        rdv: extracted.rdv,
        smsToSend,
        transcription: conversationData.transcription,
        notes: conversationData.notes,
      };

      console.log('[ConversationSummary] ✅ Résumé généré:', summary);

      return summary;
    } catch (error) {
      console.error('[ConversationSummary] ❌ Erreur génération résumé:', error);
      throw error;
    }
  }

  /**
   * Générer prochaine référence intervention (com XXXX)
   */
  private async generateNextReference(): Promise<string> {
    try {
      // Récupérer dernière référence
      const { data, error } = await supabase
        .from('interventions')
        .select('numero_reference')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;

      let nextNumber = 3879; // Valeur actuelle donnée par user

      if (data && data.numero_reference) {
        // Extraire numéro de "com 3878" → 3878
        const match = data.numero_reference.match(/com\s*(\d+)/i);
        if (match) {
          nextNumber = parseInt(match[1], 10) + 1;
        }
      }

      const reference = `com ${nextNumber}`;

      console.log('[ConversationSummary] 📋 Nouvelle référence:', reference);

      return reference;
    } catch (error) {
      console.error('[ConversationSummary] Erreur génération référence:', error);

      // Fallback: timestamp
      return `com ${Date.now()}`;
    }
  }

  /**
   * Extraire informations de la conversation avec IA
   */
  private async extractInformationFromConversation(
    text: string,
    context: any
  ): Promise<{
    vehicule: any;
    pannes: string[];
    referenceCommodo?: string;
    localite?: string;
    preference: ConversationSummary['preference'];
    rdv?: any;
    distanceKm?: number;
  }> {
    try {
      // Utiliser IA pour extraction structurée
      const prompt = `Extrais les informations clés de cette conversation client atelier automobile COM2000:

CONVERSATION:
"${text}"

CONTEXTE CLIENT:
${context.lastIntervention ? `- Dernier véhicule: ${context.lastIntervention.vehicule}` : ''}
${context.preferences?.localite ? `- Localité connue: ${context.preferences.localite}` : ''}

Extrais en JSON:
{
  "vehicule": {
    "marque": "Peugeot|Citroën|...",
    "modele": "206|Partner|...",
    "annee": 2004,
    "immatriculation": "AB-123-CD"
  },
  "pannes": ["clignotants", "fixe", "airbag", "esp", ...],
  "referenceCommodo": "COM2000 ou autre",
  "localite": "Paris|Lyon|...",
  "preference": "sur-place|piece-seule|envoi-postal|urgence-deplacement",
  "rdv": {"date": "2025-10-15", "heure": "14:00"},
  "distanceKm": 50
}

Réponds SEULEMENT avec le JSON.`;

      const result = await aiCore.prompt(prompt, {
        temperature: 0.2,
        maxTokens: 400,
      });

      // Parser JSON
      const jsonMatch = result.text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('Pas de JSON dans réponse IA');
      }

      const extracted = JSON.parse(jsonMatch[0]);

      // Fallback entités si IA échoue
      if (!extracted.pannes || extracted.pannes.length === 0) {
        const entities = await aiCore.extractEntities(text);
        extracted.pannes = entities.pannes;
        if (!extracted.vehicule || !extracted.vehicule.modele) {
          extracted.vehicule = {
            marque: entities.vehicules[0]?.split(' ')[0],
            modele: entities.vehicules[0],
          };
        }
        if (!extracted.localite && entities.localites.length > 0) {
          extracted.localite = entities.localites[0];
        }
      }

      // Valeurs par défaut
      extracted.preference = extracted.preference || 'piece-seule';
      extracted.pannes = extracted.pannes || [];

      return extracted;
    } catch (error) {
      console.error('[ConversationSummary] Erreur extraction IA:', error);

      // Fallback extraction basique
      const entities = await aiCore.extractEntities(text);

      return {
        vehicule: {
          modele: entities.vehicules[0],
        },
        pannes: entities.pannes,
        localite: entities.localites[0],
        preference: 'piece-seule',
      };
    }
  }

  /**
   * Vérifier si réparation complexe (airbag/ESP)
   */
  private isComplexRepair(pannes: string[]): boolean {
    const complexKeywords = ['airbag', 'esp', 'abs', 'anti-démarrage'];

    return pannes.some(panne =>
      complexKeywords.some(keyword => panne.toLowerCase().includes(keyword))
    );
  }

  // ===========================
  // TARIFICATION
  // ===========================

  /**
   * Calculer prix total
   */
  private calculatePrice(params: {
    vehiculeAnnee?: number;
    isComplexe: boolean;
    preference: ConversationSummary['preference'];
    distanceKm?: number;
  }): ConversationSummary['tarification'] {
    const { vehiculeAnnee, isComplexe, preference, distanceKm } = params;

    // Déterminer tarif base selon année véhicule
    const isApres2012 = vehiculeAnnee && vehiculeAnnee >= 2013;

    const reparationBase = isApres2012
      ? (isComplexe ? this.TARIFS.apres2012.complexe : this.TARIFS.apres2012.base)
      : (isComplexe ? this.TARIFS.avant2013.complexe : this.TARIFS.avant2013.base);

    const complexite = isComplexe ? 40 : 0; // Supplément complexité

    let intervention = 0;
    let deplacement = 0;
    let livraison = 0;

    // Frais selon préférence
    switch (preference) {
      case 'sur-place':
        intervention = this.TARIFS.interventionVehicule;
        break;

      case 'urgence-deplacement':
        intervention = this.TARIFS.interventionVehicule;
        deplacement = distanceKm
          ? Math.max(this.TARIFS.deplacementMinimum, distanceKm * this.TARIFS.deplacementParKm)
          : this.TARIFS.deplacementMinimum;
        break;

      case 'envoi-postal':
        livraison = this.TARIFS.livraisonPostale;
        break;

      case 'piece-seule':
      default:
        // Aucun frais supplémentaire
        break;
    }

    const total = reparationBase + complexite + intervention + deplacement + livraison;

    const tarification: ConversationSummary['tarification'] = {
      reparationBase,
      complexite,
      intervention: intervention > 0 ? intervention : undefined,
      deplacement: deplacement > 0 ? deplacement : undefined,
      livraison: livraison > 0 ? livraison : undefined,
      total,
    };

    console.log('[ConversationSummary] 💰 Tarification:', tarification);

    return tarification;
  }

  // ===========================
  // GÉNÉRATION SMS
  // ===========================

  /**
   * Générer SMS approprié selon contexte
   */
  private generateSMS(params: {
    clientNom: string;
    preference: ConversationSummary['preference'];
    rdv?: any;
    reference: string;
    tarification: ConversationSummary['tarification'];
  }): ConversationSummary['smsToSend'] {
    const { clientNom, preference, rdv, reference, tarification } = params;

    // RDV pris
    if (rdv) {
      return {
        type: 'confirmation-rdv',
        message: `Bonjour ${clientNom},
Votre RDV est confirmé le ${this.formatDate(rdv.date)} à ${rdv.heure}.
Référence: ${reference}
Prix estimé: ${tarification.total}€
À bientôt! - SUPERIA`,
      };
    }

    // Envoi postal
    if (preference === 'envoi-postal') {
      return {
        type: 'envoi-postal',
        message: `Bonjour ${clientNom},
Pour l'envoi de votre commodo (${reference}):
📦 Adresse: SUPERIA, [VOTRE ADRESSE]
Dès réception, diagnostic sous 24h.
Prix: ${tarification.total}€ (réparation + livraison retour)
- SUPERIA`,
      };
    }

    // Urgence déplacement
    if (preference === 'urgence-deplacement') {
      return {
        type: 'urgence',
        message: `Bonjour ${clientNom},
Intervention urgence confirmée.
Référence: ${reference}
Arrivée estimée: [HEURE]
Prix: ${tarification.total}€ (réparation + déplacement)
Je vous tiens informé! - SUPERIA`,
      };
    }

    // Devis standard
    return {
      type: 'devis',
      message: `Bonjour ${clientNom},
Devis ${reference}:
Réparation commodo: ${tarification.reparationBase}€
${tarification.intervention ? `Intervention véhicule: ${tarification.intervention}€\n` : ''}Total: ${tarification.total}€
Validité 30 jours. Appelez pour confirmer!
- SUPERIA`,
    };
  }

  /**
   * Formater date pour SMS
   */
  private formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    const days = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
    const day = days[date.getDay()];
    const d = date.getDate().toString().padStart(2, '0');
    const m = (date.getMonth() + 1).toString().padStart(2, '0');

    return `${day} ${d}/${m}`;
  }

  // ===========================
  // SAUVEGARDE INTERVENTION
  // ===========================

  /**
   * Sauvegarder intervention dans Supabase
   */
  async saveIntervention(summary: ConversationSummary): Promise<string> {
    console.log('[ConversationSummary] 💾 Sauvegarde intervention...');

    try {
      const { data, error } = await supabase
        .from('interventions')
        .insert({
          numero_reference: summary.reference,
          client_id: summary.clientId,
          vehicule_marque: summary.vehicule.marque,
          vehicule_modele: summary.vehicule.modele,
          vehicule_annee: summary.vehicule.annee,
          immatriculation: summary.vehicule.immatriculation,
          pannes: summary.pannes,
          reference_commodo: summary.referenceCommodo,
          localite: summary.localite,
          preference_reparation: summary.preference,
          tarif_convenu: summary.tarification.total,
          tarif_details: summary.tarification,
          statut: summary.rdv ? 'planifie' : 'devis',
          notes: summary.notes,
          created_at: new Date().toISOString(),
        })
        .select('id')
        .single();

      if (error) throw error;

      console.log('[ConversationSummary] ✅ Intervention sauvegardée:', data.id);

      // Si RDV, créer aussi dans table rdv
      if (summary.rdv) {
        await this.saveRDV(data.id, summary);
      }

      return data.id;
    } catch (error) {
      console.error('[ConversationSummary] ❌ Erreur sauvegarde intervention:', error);
      throw error;
    }
  }

  /**
   * Sauvegarder RDV
   */
  private async saveRDV(interventionId: string, summary: ConversationSummary) {
    if (!summary.rdv) return;

    try {
      await supabase.from('rdv').insert({
        intervention_id: interventionId,
        client_id: summary.clientId,
        client_nom: summary.clientNom,
        date_rdv: summary.rdv.date,
        heure_rdv: summary.rdv.heure,
        service: 'Réparation COM2000',
        statut: 'confirme',
        created_at: new Date().toISOString(),
      });

      console.log('[ConversationSummary] ✅ RDV sauvegardé');
    } catch (error) {
      console.error('[ConversationSummary] Erreur sauvegarde RDV:', error);
    }
  }

  /**
   * Mettre à jour intervention existante
   */
  async updateIntervention(interventionId: string, updates: Partial<ConversationSummary>): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('interventions')
        .update({
          vehicule_marque: updates.vehicule?.marque,
          vehicule_modele: updates.vehicule?.modele,
          vehicule_annee: updates.vehicule?.annee,
          pannes: updates.pannes,
          localite: updates.localite,
          preference_reparation: updates.preference,
          tarif_convenu: updates.tarification?.total,
          notes: updates.notes,
          updated_at: new Date().toISOString(),
        })
        .eq('id', interventionId);

      if (error) throw error;

      console.log('[ConversationSummary] ✅ Intervention mise à jour');
      return true;
    } catch (error) {
      console.error('[ConversationSummary] Erreur mise à jour:', error);
      return false;
    }
  }
}

export const aiConversationSummaryService = new AIConversationSummaryService();
export default aiConversationSummaryService;
