import { supabase } from '@/integrations/supabase/client';

export interface Facture {
  id: string;
  numero_facture: string;
  client_id: string;
  intervention_id?: string;
  montant_ht: number;
  taux_tva: number;
  montant_ttc: number;
  statut: 'brouillon' | 'envoyee' | 'payee' | 'en_retard' | 'annulee';
  date_emission: string;
  date_echeance: string;
  date_paiement?: string;
  mode_paiement?: 'especes' | 'cheque' | 'virement' | 'carte' | 'autre';
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateFactureData {
  client_id: string;
  intervention_id?: string;
  montant_ht: number;
  taux_tva?: number;
  date_emission?: string;
  date_echeance?: string;
  notes?: string;
}

class FactureService {
  /**
   * Générer numéro de facture unique
   */
  private async generateNumeroFacture(): Promise<string> {
    const year = new Date().getFullYear();
    const { count } = await supabase
      .from('factures')
      .select('*', { count: 'exact', head: true });

    const numero = `FAC-${year}-${String((count || 0) + 1).padStart(5, '0')}`;
    return numero;
  }

  /**
   * Calculer montant TTC
   */
  private calculateMontantTTC(montantHT: number, tauxTVA: number): number {
    return montantHT * (1 + tauxTVA / 100);
  }

  /**
   * Récupérer toutes les factures
   */
  async getAll() {
    console.log('🔄 FactureService.getAll - Récupération factures...');

    const { data, error } = await supabase
      .from('factures')
      .select(`
        *,
        client:clients(id, nom, prenom, telephone),
        intervention:interventions(numero_intervention)
      `)
      .order('date_emission', { ascending: false });

    if (error) {
      console.error('❌ Erreur récupération factures:', error);
      throw error;
    }

    console.log(`✅ ${data?.length || 0} factures récupérées`);
    return data;
  }

  /**
   * Récupérer facture par ID
   */
  async getById(id: string) {
    console.log(`🔄 FactureService.getById - Facture ${id}...`);

    const { data, error } = await supabase
      .from('factures')
      .select(`
        *,
        client:clients(*),
        intervention:interventions(*)
      `)
      .eq('id', id)
      .single();

    if (error) {
      console.error('❌ Erreur récupération facture:', error);
      throw error;
    }

    console.log('✅ Facture récupérée:', data?.numero_facture);
    return data;
  }

  /**
   * Créer nouvelle facture
   */
  async create(factureData: CreateFactureData) {
    console.log('🔄 FactureService.create - Création facture...');

    const numeroFacture = await this.generateNumeroFacture();
    const tauxTVA = factureData.taux_tva || 20;
    const montantTTC = this.calculateMontantTTC(factureData.montant_ht, tauxTVA);

    const dateEmission = factureData.date_emission || new Date().toISOString().split('T')[0];
    const dateEcheance = factureData.date_echeance ||
      new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]; // +30 jours

    const { data, error } = await supabase
      .from('factures')
      .insert([{
        ...factureData,
        numero_facture: numeroFacture,
        taux_tva: tauxTVA,
        montant_ttc: montantTTC,
        statut: 'brouillon',
        date_emission: dateEmission,
        date_echeance: dateEcheance
      }])
      .select()
      .single();

    if (error) {
      console.error('❌ Erreur création facture:', error);
      throw error;
    }

    console.log('✅ Facture créée:', data?.numero_facture);
    return data as Facture;
  }

  /**
   * Mettre à jour facture
   */
  async update(id: string, updates: Partial<Facture>) {
    console.log(`🔄 FactureService.update - MAJ facture ${id}...`);

    // Recalculer montant TTC si montant HT ou taux TVA changé
    if (updates.montant_ht || updates.taux_tva) {
      const facture = await this.getById(id);
      const montantHT = updates.montant_ht || facture.montant_ht;
      const tauxTVA = updates.taux_tva || facture.taux_tva;
      updates.montant_ttc = this.calculateMontantTTC(montantHT, tauxTVA);
    }

    const { data, error } = await supabase
      .from('factures')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('❌ Erreur mise à jour facture:', error);
      throw error;
    }

    console.log('✅ Facture mise à jour');
    return data as Facture;
  }

  /**
   * Marquer facture comme envoyée
   */
  async markAsSent(id: string) {
    console.log(`📧 FactureService.markAsSent - Facture ${id}...`);

    return this.update(id, { statut: 'envoyee' });
  }

  /**
   * Marquer facture comme payée
   */
  async markAsPaid(id: string, modePaiement: Facture['mode_paiement']) {
    console.log(`💰 FactureService.markAsPaid - Facture ${id}...`);

    return this.update(id, {
      statut: 'payee',
      date_paiement: new Date().toISOString().split('T')[0],
      mode_paiement: modePaiement
    });
  }

  /**
   * Annuler facture
   */
  async cancel(id: string) {
    console.log(`❌ FactureService.cancel - Annulation facture ${id}...`);

    return this.update(id, { statut: 'annulee' });
  }

  /**
   * Supprimer facture
   */
  async delete(id: string) {
    console.log(`🔄 FactureService.delete - Suppression facture ${id}...`);

    const { error } = await supabase
      .from('factures')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('❌ Erreur suppression facture:', error);
      throw error;
    }

    console.log('✅ Facture supprimée');
  }

  /**
   * Récupérer factures par client
   */
  async getByClient(clientId: string) {
    console.log(`🔄 FactureService.getByClient - Client ${clientId}...`);

    const { data, error } = await supabase
      .from('factures')
      .select('*')
      .eq('client_id', clientId)
      .order('date_emission', { ascending: false });

    if (error) {
      console.error('❌ Erreur récupération factures client:', error);
      throw error;
    }

    console.log(`✅ ${data?.length || 0} factures trouvées`);
    return data as Facture[];
  }

  /**
   * Récupérer factures par statut
   */
  async getByStatut(statut: Facture['statut']) {
    console.log(`🔄 FactureService.getByStatut - Statut: ${statut}...`);

    const { data, error } = await supabase
      .from('factures')
      .select('*, client:clients(nom, prenom)')
      .eq('statut', statut)
      .order('date_emission', { ascending: false });

    if (error) {
      console.error('❌ Erreur filtrage factures:', error);
      throw error;
    }

    console.log(`✅ ${data?.length || 0} factures ${statut}`);
    return data;
  }

  /**
   * Récupérer factures impayées
   */
  async getUnpaid() {
    console.log('⚠️ FactureService.getUnpaid - Factures impayées...');

    const { data, error } = await supabase
      .from('factures')
      .select('*, client:clients(nom, prenom, telephone)')
      .in('statut', ['envoyee', 'en_retard'])
      .order('date_echeance', { ascending: true });

    if (error) {
      console.error('❌ Erreur récupération factures impayées:', error);
      throw error;
    }

    console.log(`⚠️ ${data?.length || 0} factures impayées`);
    return data;
  }

  /**
   * Marquer factures en retard (auto)
   */
  async markOverdueFactures() {
    console.log('🔄 FactureService.markOverdueFactures - Vérification retards...');

    const today = new Date().toISOString().split('T')[0];

    const { data, error } = await supabase
      .from('factures')
      .update({ statut: 'en_retard' })
      .eq('statut', 'envoyee')
      .lt('date_echeance', today)
      .select();

    if (error) {
      console.error('❌ Erreur marquage retards:', error);
      throw error;
    }

    console.log(`⚠️ ${data?.length || 0} factures marquées en retard`);
    return data;
  }

  /**
   * Statistiques factures
   */
  async getStats() {
    console.log('📊 FactureService.getStats - Calcul stats...');

    const { data, error } = await supabase
      .from('factures')
      .select('statut, montant_ttc, date_emission');

    if (error) {
      console.error('❌ Erreur stats factures:', error);
      throw error;
    }

    const now = new Date();
    const thisMonth = data?.filter(f => {
      const date = new Date(f.date_emission);
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    });

    const stats = {
      total: data?.length || 0,
      brouillon: data?.filter(f => f.statut === 'brouillon').length || 0,
      envoyees: data?.filter(f => f.statut === 'envoyee').length || 0,
      payees: data?.filter(f => f.statut === 'payee').length || 0,
      en_retard: data?.filter(f => f.statut === 'en_retard').length || 0,
      ca_total: data?.filter(f => f.statut === 'payee').reduce((sum, f) => sum + f.montant_ttc, 0) || 0,
      ca_mois: thisMonth?.filter(f => f.statut === 'payee').reduce((sum, f) => sum + f.montant_ttc, 0) || 0,
      montant_impaye: data?.filter(f => ['envoyee', 'en_retard'].includes(f.statut)).reduce((sum, f) => sum + f.montant_ttc, 0) || 0
    };

    console.log('✅ Stats factures calculées:', stats);
    return stats;
  }
}

export const factureService = new FactureService();
