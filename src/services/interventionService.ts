import { supabase } from '@/integrations/supabase/client';

export interface Intervention {
  id: string;
  client_id: string;
  vehicule_id?: string;
  numero_intervention: string;
  reference_commodo?: string;
  type_intervention: string;
  statut: 'recu' | 'diagnostic' | 'commande_pieces' | 'en_cours' | 'termine' | 'livre' | 'facture';
  priorite: 'normale' | 'urgente' | 'express';
  probleme_reporte: string;
  diagnostic?: string;
  solution?: string;
  tests_effectues?: unknown;
  date_reception: string;
  date_debut_travail?: string;
  date_fin_travail?: string;
  date_livraison?: string;
  duree_estimee?: number;
  duree_reelle?: number;
  prix_estime?: number;
  prix_final?: number;
  cout_main_oeuvre: number;
  cout_pieces: number;
  technicien?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateInterventionData {
  client_id: string;
  vehicule_id?: string;
  reference_commodo?: string;
  type_intervention: string;
  probleme_reporte: string;
  priorite?: 'normale' | 'urgente' | 'express';
  prix_estime?: number;
  technicien?: string;
  notes?: string;
  vehicule_phase?: string;
  rating_communication?: number;
  rating_interet?: number;
  defauts_identifies?: string[];
}

class InterventionService {
  /**
   * Générer numéro d'intervention unique
   */
  private async generateNumeroIntervention(): Promise<string> {
    const year = new Date().getFullYear();
    const { count } = await supabase
      .from('interventions')
      .select('*', { count: 'exact', head: true });

    const numero = `INT-${year}-${String((count || 0) + 1).padStart(4, '0')}`;
    return numero;
  }

  /**
   * Récupérer toutes les interventions
   */
  async getAll() {
    console.log('🔄 InterventionService.getAll - Récupération interventions...');

    const { data, error } = await supabase
      .from('interventions')
      .select(`
        *,
        client:clients(id, nom, prenom, telephone),
        vehicule:vehicules(marque, modele, annee)
      `)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('❌ Erreur récupération interventions:', error);
      throw error;
    }

    console.log(`✅ ${data?.length || 0} interventions récupérées`);
    return data;
  }

  /**
   * Récupérer intervention par ID
   */
  async getById(id: string) {
    console.log(`🔄 InterventionService.getById - Intervention ${id}...`);

    const { data, error } = await supabase
      .from('interventions')
      .select(`
        *,
        client:clients(*),
        vehicule:vehicules(*),
        pieces:intervention_pieces(*, piece:pieces(*))
      `)
      .eq('id', id)
      .single();

    if (error) {
      console.error('❌ Erreur récupération intervention:', error);
      throw error;
    }

    console.log('✅ Intervention récupérée:', data?.numero_intervention);
    return data;
  }

  /**
   * Créer nouvelle intervention
   */
  async create(interventionData: CreateInterventionData) {
    console.log('🔄 InterventionService.create - Création intervention...');

    const numeroIntervention = await this.generateNumeroIntervention();

    const { data, error } = await supabase
      .from('interventions')
      .insert([{
        ...interventionData,
        numero_intervention: numeroIntervention,
        statut: 'recu',
        priorite: interventionData.priorite || 'normale',
        cout_main_oeuvre: 0,
        cout_pieces: 0,
        date_reception: new Date().toISOString()
      }])
      .select()
      .single();

    if (error) {
      console.error('❌ Erreur création intervention:', error);
      throw error;
    }

    console.log('✅ Intervention créée:', data?.numero_intervention);
    return data as Intervention;
  }

  /**
   * Mettre à jour intervention
   */
  async update(id: string, updates: Partial<Intervention>) {
    console.log(`🔄 InterventionService.update - MAJ intervention ${id}...`);

    const { data, error } = await supabase
      .from('interventions')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('❌ Erreur mise à jour intervention:', error);
      throw error;
    }

    console.log('✅ Intervention mise à jour');
    return data as Intervention;
  }

  /**
   * Démarrer une intervention
   */
  async start(id: string, technicien: string) {
    console.log(`🔄 InterventionService.start - Démarrage intervention ${id}...`);

    return this.update(id, {
      statut: 'en_cours',
      date_debut_travail: new Date().toISOString(),
      technicien
    });
  }

  /**
   * Terminer intervention
   */
  async complete(id: string, diagnostic: string, solution: string, prixFinal: number) {
    console.log(`🔄 InterventionService.complete - Fin intervention ${id}...`);

    return this.update(id, {
      statut: 'termine',
      diagnostic,
      solution,
      prix_final: prixFinal,
      date_fin_travail: new Date().toISOString()
    });
  }

  /**
   * Récupérer interventions par client
   */
  async getByClient(clientId: string) {
    console.log(`🔄 InterventionService.getByClient - Client ${clientId}...`);

    const { data, error } = await supabase
      .from('interventions')
      .select('*')
      .eq('client_id', clientId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('❌ Erreur récupération interventions client:', error);
      throw error;
    }

    console.log(`✅ ${data?.length || 0} interventions trouvées`);
    return data as Intervention[];
  }

  /**
   * Récupérer interventions par statut
   */
  async getByStatut(statut: Intervention['statut']) {
    console.log(`🔄 InterventionService.getByStatut - Statut: ${statut}...`);

    const { data, error } = await supabase
      .from('interventions')
      .select('*, client:clients(nom, prenom)')
      .eq('statut', statut)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('❌ Erreur filtrage interventions:', error);
      throw error;
    }

    console.log(`✅ ${data?.length || 0} interventions ${statut}`);
    return data;
  }

  /**
   * Supprimer intervention
   */
  async delete(id: string) {
    console.log(`🔄 InterventionService.delete - Suppression ${id}...`);

    const { error } = await supabase
      .from('interventions')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('❌ Erreur suppression intervention:', error);
      throw error;
    }

    console.log('✅ Intervention supprimée');
  }

  /**
   * Statistiques interventions
   */
  async getStats() {
    console.log('📊 InterventionService.getStats - Calcul stats...');

    const { data, error } = await supabase
      .from('interventions')
      .select('statut, prix_final, date_reception');

    if (error) {
      console.error('❌ Erreur stats interventions:', error);
      throw error;
    }

    const now = new Date();
    const thisMonth = data?.filter(i => {
      const date = new Date(i.date_reception);
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    });

    const stats = {
      total: data?.length || 0,
      en_cours: data?.filter(i => i.statut === 'en_cours').length || 0,
      terminees: data?.filter(i => i.statut === 'termine').length || 0,
      en_attente: data?.filter(i => i.statut === 'recu').length || 0,
      ca_total: data?.reduce((sum, i) => sum + (i.prix_final || 0), 0) || 0,
      ca_mois: thisMonth?.reduce((sum, i) => sum + (i.prix_final || 0), 0) || 0
    };

    console.log('✅ Stats interventions:', stats);
    return stats;
  }
}

export const interventionService = new InterventionService();
