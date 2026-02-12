/**
 * SERVICE PRÉDICTIF STOCK INTELLIGENT
 * Calcul automatique besoins pièces
 * Détection vitesse épuisement
 * Maintien stock minimum 2 mois
 * Suggestions commandes automatiques
 */

import { supabase } from '@/integrations/supabase/client';

export interface StockPrevision {
  id: string;
  reference: string;
  nom: string;
  categorie: string;
  stockActuel: number;
  stockMinimumManuel: number;
  stockMinimumRecommande: number;

  // Consommation
  consommationJour: number;
  consommationSemaine: number;
  consommationMois: number;
  totalConsomme90j: number;
  nbVentes90j: number;

  // Prévisions
  joursRestants: number;
  statut: 'OK' | 'ATTENTION' | 'ALERTE' | 'CRITIQUE' | 'RUPTURE';
  urgence: 1 | 2 | 3;

  // Commande
  quantiteACommander: number;
  fournisseur: string;
  emplacement: string;
  prixAchat: number;
}

export interface SuggestionCommande {
  fournisseur: string;
  nbReferences: number;
  montantTotal: number;
  products: {
    reference: string;
    nom: string;
    stockActuel: number;
    quantiteACommander: number;
    prixUnitaire: number;
    montant: number;
    urgence: string;
    joursRestants: number;
  }[];
}

export interface StockMouvement {
  id: string;
  reference: string;
  typeMouvement: 'vente' | 'reception' | 'ajustement' | 'perte';
  quantite: number;
  stockAvant: number;
  stockApres: number;
  interventionId?: string;
  commandeId?: string;
  motif?: string;
  createdAt: Date;
}

export interface ConsommationStats {
  consommationJour: number;
  consommationSemaine: number;
  consommationMois: number;
  totalConsomme: number;
  nbVentes: number;
  periodeJours: number;
  premiereVente: Date | null;
  derniereVente: Date | null;
}

class StockPredictiveService {
  /**
   * Récupérer toutes les prévisions stock
   */
  async getPrevisions(): Promise<StockPrevision[]> {
    try {
      const { data, error } = await supabase
        .from('stock_previsions')
        .select('*')
        .order('urgence', { ascending: false })
        .order('jours_restants', { ascending: true });

      if (error) throw error;

      return data.map((p) => ({
        id: p.id,
        reference: p.reference,
        nom: p.nom,
        categorie: p.categorie,
        stockActuel: p.stock_actuel,
        stockMinimumManuel: p.stock_minimum_manuel,
        stockMinimumRecommande: p.stock_minimum_recommande,
        consommationJour: p.consommation_jour,
        consommationSemaine: p.consommation_semaine,
        consommationMois: p.consommation_mois,
        totalConsomme90j: p.total_consomme_90j,
        nbVentes90j: p.nb_ventes_90j,
        joursRestants: p.jours_restants,
        statut: p.statut,
        urgence: p.urgence,
        quantiteACommander: p.quantite_a_commander,
        fournisseur: p.fournisseur,
        emplacement: p.emplacement,
        prixAchat: p.prix_achat,
      }));
    } catch (error) {
      console.error('Erreur récupération prévisions:', error);
      throw error;
    }
  }

  /**
   * Récupérer alertes stock intelligentes
   */
  async getAlertes(): Promise<StockPrevision[]> {
    try {
      const { data, error } = await supabase
        .from('stock_alertes_intelligentes')
        .select('*')
        .order('urgence', { ascending: false })
        .order('jours_restants', { ascending: true });

      if (error) throw error;

      return data.map((p) => ({
        id: '', // Vue sans ID
        reference: p.reference,
        nom: p.nom,
        categorie: p.categorie,
        stockActuel: p.stock_actuel,
        stockMinimumManuel: p.stock_minimum_manuel,
        stockMinimumRecommande: p.stock_minimum_recommande,
        consommationJour: 0,
        consommationSemaine: 0,
        consommationMois: p.consommation_mois,
        totalConsomme90j: 0,
        nbVentes90j: 0,
        joursRestants: p.jours_restants,
        statut: p.statut,
        urgence: 0 as any,
        quantiteACommander: p.quantite_a_commander,
        fournisseur: p.fournisseur,
        emplacement: p.emplacement,
        prixAchat: p.prix_achat,
      }));
    } catch (error) {
      console.error('Erreur récupération alertes:', error);
      throw error;
    }
  }

  /**
   * Générer suggestions commandes groupées par fournisseur
   */
  async getSuggestionsCommandes(): Promise<SuggestionCommande[]> {
    try {
      const { data, error } = await supabase.rpc('generer_suggestions_commandes');

      if (error) throw error;

      return data.map((s: Record<string, unknown>) => ({
        fournisseur: s.fournisseur,
        nbReferences: s.nb_references,
        montantTotal: s.montant_total,
        products: s.products,
      }));
    } catch (error) {
      console.error('Erreur génération suggestions:', error);
      throw error;
    }
  }

  /**
   * Enregistrer mouvement stock (vente, réception, etc.)
   */
  async enregistrerMouvement(params: {
    reference: string;
    typeMouvement: 'vente' | 'reception' | 'ajustement' | 'perte';
    quantite: number;
    interventionId?: string;
    commandeId?: string;
    motif?: string;
  }): Promise<string> {
    try {
      const { data, error } = await supabase.rpc('enregistrer_mouvement_stock', {
        p_reference: params.reference,
        p_type_mouvement: params.typeMouvement,
        p_quantite: params.quantite,
        p_intervention_id: params.interventionId || null,
        p_commande_id: params.commandeId || null,
        p_motif: params.motif || null,
      });

      if (error) throw error;

      console.log('📊 Mouvement enregistré:', params.reference);
      return data;
    } catch (error) {
      console.error('Erreur enregistrement mouvement:', error);
      throw error;
    }
  }

  /**
   * Récupérer historique mouvements produit
   */
  async getMouvements(reference: string, limit: number = 50): Promise<StockMouvement[]> {
    try {
      const { data, error } = await supabase
        .from('stock_mouvements')
        .select('*')
        .eq('reference', reference)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;

      return data.map((m) => ({
        id: m.id,
        reference: m.reference,
        typeMouvement: m.type_mouvement,
        quantite: m.quantite,
        stockAvant: m.stock_avant,
        stockApres: m.stock_apres,
        interventionId: m.intervention_id,
        commandeId: m.commande_id,
        motif: m.motif,
        createdAt: new Date(m.created_at),
      }));
    } catch (error) {
      console.error('Erreur récupération mouvements:', error);
      throw error;
    }
  }

  /**
   * Calculer consommation moyenne produit
   */
  async getConsommationMoyenne(
    reference: string,
    periodeJours: number = 90
  ): Promise<ConsommationStats> {
    try {
      const { data, error } = await supabase.rpc('calculer_consommation_moyenne', {
        p_reference: reference,
        p_periode_jours: periodeJours,
      });

      if (error) throw error;

      const stats = data[0];

      return {
        consommationJour: stats.consommation_jour,
        consommationSemaine: stats.consommation_semaine,
        consommationMois: stats.consommation_mois,
        totalConsomme: stats.total_consomme,
        nbVentes: stats.nb_ventes,
        periodeJours: stats.periode_jours,
        premiereVente: stats.premiere_vente ? new Date(stats.premiere_vente) : null,
        derniereVente: stats.derniere_vente ? new Date(stats.derniere_vente) : null,
      };
    } catch (error) {
      console.error('Erreur calcul consommation:', error);
      throw error;
    }
  }

  /**
   * Mettre à jour stocks minimum automatiquement
   * À exécuter mensuellement
   */
  async updateStocksMinimumAuto(): Promise<number> {
    try {
      const { data, error } = await supabase.rpc('auto_update_stock_minimum');

      if (error) throw error;

      console.log(`✅ ${data} stocks minimum mis à jour`);
      return data;
    } catch (error) {
      console.error('Erreur mise à jour stocks minimum:', error);
      throw error;
    }
  }

  /**
   * Formater statut avec couleur
   */
  getStatutColor(statut: string): string {
    switch (statut) {
      case 'OK':
        return 'text-green-400 bg-green-950/20';
      case 'ATTENTION':
        return 'text-yellow-400 bg-yellow-950/20';
      case 'ALERTE':
        return 'text-orange-400 bg-orange-950/20';
      case 'CRITIQUE':
        return 'text-red-400 bg-red-950/20';
      case 'RUPTURE':
        return 'text-red-600 bg-red-950/50';
      default:
        return 'text-gray-400 bg-gray-950/20';
    }
  }

  /**
   * Icône statut
   */
  getStatutIcon(statut: string): string {
    switch (statut) {
      case 'OK':
        return '✅';
      case 'ATTENTION':
        return '⚠️';
      case 'ALERTE':
        return '🟠';
      case 'CRITIQUE':
        return '🔴';
      case 'RUPTURE':
        return '❌';
      default:
        return '❓';
    }
  }

  /**
   * Formater jours restants
   */
  formatJoursRestants(jours: number): string {
    if (jours >= 999) return 'Stock stable';
    if (jours <= 0) return 'Rupture immédiate';
    if (jours < 7) return `${Math.round(jours)} jours`;
    if (jours < 60) return `${Math.round(jours / 7)} semaines`;
    return `${Math.round(jours / 30)} mois`;
  }

  /**
   * Calculer montant commande
   */
  calculerMontantCommande(quantite: number, prixUnitaire: number): number {
    return Math.round(quantite * prixUnitaire * 100) / 100;
  }
}

export const stockPredictiveService = new StockPredictiveService();
