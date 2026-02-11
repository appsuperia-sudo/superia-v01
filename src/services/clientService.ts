import { supabase } from '@/integrations/supabase/client';

export interface Client {
  id: string;
  nom: string;
  prenom?: string;
  telephone: string;
  email?: string;
  statut: 'commun' | 'interessant' | 'vip' | 'negatif';
  adresse_rue?: string;
  adresse_ville?: string;
  adresse_code_postal?: string;
  vehicule_marque?: string;
  vehicule_modele?: string;
  vehicule_annee?: number;
  ca_total: number;
  nombre_interventions: number;
  derniere_intervention?: string;
  references_com?: string[];
  pannes_frequentes?: string[];
  notes_securite?: string;
  historique_problemes?: string;
  niveau_risque?: number;
  notes?: string;
  created_at: string;
  updated_at: string;
  telephone_risque_arnaque?: 'Faible' | 'Moyen' | 'Élevé' | 'TRÈS ÉLEVÉ'; // Ajouté pour la page de risque
  telephone_action_recommandee?: 'Ignorer' | 'Prudence' | 'Vérifier' | 'BLOQUER'; // Ajouté pour la page de risque
  telephone_pays?: string;
  telephone_est_francophone?: boolean;
  telephone_continent?: string;
}

export interface ClientRiskStats {
  totalClients: number;
  byRiskLevel: Record<string, number>;
  byRecommendedAction: Record<string, number>;
}

export interface CreateClientData {
  nom: string;
  prenom?: string;
  telephone: string;
  email?: string;
  statut?: 'commun' | 'interessant' | 'vip' | 'negatif';
  adresse_rue?: string;
  adresse_ville?: string;
  adresse_code_postal?: string;
  vehicule_marque?: string;
  vehicule_modele?: string;
  vehicule_annee?: number;
  notes?: string;
  pannes_frequentes?: string[];
}

export interface UpdateClientData extends Partial<CreateClientData> {
  ca_total?: number;
  nombre_interventions?: number;
  derniere_intervention?: string;
  notes_securite?: string;
  historique_problemes?: string;
  niveau_risque?: number;
}

class ClientService {
  /**
   * Récupérer tous les clients avec filtres optionnels et pagination
   * @param page - Numéro de page (0 = toutes les données, 1+ = paginé)
   * @param limit - Nombre d'éléments par page (défaut: 50)
   * @param filters - Filtres optionnels
   */
  async getAll(
    page: number = 1,
    limit: number = 50,
    filters?: { continent?: string; isFrancophone?: boolean; riskLevel?: string }
  ) {
    console.log(`🔄 ClientService.getAll - Page ${page}, limit ${limit}, filtres:`, filters);

    let query = supabase
      .from('clients')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false });

    // Filtres
    if (filters?.continent) {
      query = query.eq('telephone_continent', filters.continent);
    }
    if (filters?.isFrancophone !== undefined) {
      query = query.eq('telephone_est_francophone', filters.isFrancophone);
    }
    if (filters?.riskLevel) {
      query = query.eq('telephone_risque_arnaque', filters.riskLevel);
    }

    // Pagination (Toujours utiliser range)
    const safePage = Math.max(1, page || 1);
    const safeLimit = Math.max(1, limit || 50);
    const offset = (safePage - 1) * safeLimit;
    
    query = query.range(offset, offset + safeLimit - 1);

    const { data, error, count } = await query;

    if (error) {
      console.error('❌ Erreur récupération clients:', error);
      throw new Error(error.message);
    }

    console.log(`✅ ${data?.length || 0}/${count || 0} clients récupérés`);
    return data as Client[];
  }

  /**
   * Récupérer clients paginés avec filtres
   */
  async getPaginated(page: number = 1, pageSize: number = 50, searchTerm?: string, statut?: string) {
    console.log(`🔄 ClientService.getPaginated - Page ${page}, taille ${pageSize}...`);

    const offset = (page - 1) * pageSize;
    let query = supabase
      .from('clients')
      .select('*', { count: 'exact' });

    // Filtres
    if (searchTerm) {
      query = query.or(`nom.ilike.%${searchTerm}%,prenom.ilike.%${searchTerm}%,telephone.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%`);
    }

    if (statut && statut !== 'tous') {
      query = query.eq('statut', statut);
    }

    // Pagination
    query = query
      .order('created_at', { ascending: false })
      .range(offset, offset + pageSize - 1);

    const { data, error, count } = await query;

    if (error) {
      console.error('❌ Erreur récupération paginée:', error);
      throw new Error(error.message);
    }

    console.log(`✅ ${data?.length || 0}/${count || 0} clients récupérés`);
    return { data: data as Client[], count: count || 0 };
  }

  /**
   * Compter le total de clients (avec filtres optionnels)
   */
  async getCount(searchTerm?: string, statut?: string) {
    console.log('🔄 ClientService.getCount - Comptage clients...');

    let query = supabase
      .from('clients')
      .select('*', { count: 'exact', head: true });

    if (searchTerm) {
      query = query.or(`nom.ilike.%${searchTerm}%,prenom.ilike.%${searchTerm}%,telephone.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%`);
    }

    if (statut && statut !== 'tous') {
      query = query.eq('statut', statut);
    }

    const { count, error } = await query;

    if (error) {
      console.error('❌ Erreur comptage clients:', error);
      throw new Error(error.message);
    }

    console.log(`✅ ${count || 0} clients trouvés`);
    return count || 0;
  }

  /**
   * Récupérer un client par ID
   */
  async getById(id: string) {
    console.log(`🔄 ClientService.getById - Client ${id}...`);

    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error('❌ Erreur récupération client:', error);
      throw new Error(error.message);
    }

    console.log('✅ Client récupéré:', data?.nom);
    return data as Client;
  }

  /**
   * Créer un nouveau client
   */
  async create(clientData: CreateClientData) {
    console.log('🔄 ClientService.create - Création client:', clientData.nom);

    const { data, error } = await supabase
      .from('clients')
      .insert([{
        ...clientData,
        statut: clientData.statut || 'commun',
        ca_total: 0,
        nombre_interventions: 0
      }])
      .select()
      .single();

    if (error) {
      console.error('❌ Erreur création client:', error);
      throw new Error(error.message);
    }

    console.log('✅ Client créé:', data?.nom);
    return data as Client;
  }

  /**
   * Mettre à jour un client
   */
  async update(id: string, clientData: UpdateClientData) {
    console.log(`🔄 ClientService.update - MAJ client ${id}...`);

    const { data, error } = await supabase
      .from('clients')
      .update(clientData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('❌ Erreur mise à jour client:', error);
      throw new Error(error.message);
    }

    console.log('✅ Client mis à jour:', data?.nom);
    return data as Client;
  }

  /**
   * Supprimer un client
   */
  async delete(id: string) {
    console.log(`🔄 ClientService.delete - Suppression client ${id}...`);

    const { error } = await supabase
      .from('clients')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('❌ Erreur suppression client:', error);
      throw new Error(error.message);
    }

    console.log('✅ Client supprimé');
  }

  /**
   * Rechercher des clients
   */
  async search(searchTerm: string) {
    console.log(`🔍 ClientService.search - Recherche: "${searchTerm}"...`);

    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .or(`nom.ilike.%${searchTerm}%,telephone.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%`)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('❌ Erreur recherche clients:', error);
      throw new Error(error.message);
    }

    console.log(`✅ ${data?.length || 0} clients trouvés`);
    return data as Client[];
  }

  /**
   * Filtrer par statut
   */
  async getByStatut(statut: 'commun' | 'interessant' | 'vip' | 'negatif') {
    console.log(`🔄 ClientService.getByStatut - Filtre: ${statut}...`);

    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .eq('statut', statut)
      .order('ca_total', { ascending: false });

    if (error) {
      console.error('❌ Erreur filtrage clients:', error);
      throw new Error(error.message);
    }

    console.log(`✅ ${data?.length || 0} clients ${statut} trouvés`);
    return data as Client[];
  }

  /**
   * Récupérer clients VIP (top CA)
   */
  async getVIPClients(limit: number = 10) {
    console.log(`🔄 ClientService.getVIPClients - Top ${limit}...`);

    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .order('ca_total', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('❌ Erreur récupération VIP:', error);
      throw new Error(error.message);
    }

    console.log(`✅ ${data?.length || 0} clients VIP récupérés`);
    return data as Client[];
  }

  /**
   * Récupérer statistiques clients avec filtres optionnels
   */
  async getStats(filters?: { continent?: string; isFrancophone?: boolean; riskLevel?: string }) {
    console.log('📊 ClientService.getStats - Calcul statistiques avec filtres:', filters);

    let query = supabase
      .from('clients')
      .select('statut, ca_total, nombre_interventions, telephone_risque_arnaque, telephone_est_francophone, telephone_continent');

    if (filters?.continent) {
      query = query.eq('telephone_continent', filters.continent);
    }
    if (filters?.isFrancophone !== undefined) {
      query = query.eq('telephone_est_francophone', filters.isFrancophone);
    }
    if (filters?.riskLevel) {
      query = query.eq('telephone_risque_arnaque', filters.riskLevel);
    }

    const { data, error } = await query;

    if (error) {
      console.error('❌ Erreur stats clients:', error);
      throw new Error(error.message);
    }

    const stats = {
      total: data?.length || 0,
      vip: data?.filter(c => c.statut === 'vip').length || 0,
      interessant: data?.filter(c => c.statut === 'interessant').length || 0,
      commun: data?.filter(c => c.statut === 'commun').length || 0,
      negatif: data?.filter(c => c.statut === 'negatif').length || 0,
      ca_total: data?.reduce((sum, c) => sum + (c.ca_total || 0), 0) || 0,
      interventions_total: data?.reduce((sum, c) => sum + (c.nombre_interventions || 0), 0) || 0
    };

    console.log('✅ Stats clients calculées:', stats);
    return stats;
  }

  async getGlobalClientRiskStats(filters?: { continent?: string; isFrancophone?: boolean; riskLevel?: string }): Promise<ClientRiskStats> {
    let query = supabase
      .from('clients')
      .select('telephone_risque_arnaque, telephone_action_recommandee, telephone_continent, telephone_est_francophone');

    if (filters?.continent) {
      query = query.eq('telephone_continent', filters.continent);
    }
    if (filters?.isFrancophone !== undefined) {
      query = query.eq('telephone_est_francophone', filters.isFrancophone);
    }
    if (filters?.riskLevel) {
      query = query.eq('telephone_risque_arnaque', filters.riskLevel);
    }

    const { data: clients, error } = await query;

    if (error) {
      console.error('[ClientService] Error fetching global client risk:', error);
      throw new Error(error.message);
    }

    if (clients.length === 0) {
      return { totalClients: 0, byRiskLevel: {}, byRecommendedAction: {} };
    }

    const stats = {
      totalClients: clients.length,
      byRiskLevel: clients.reduce((acc, client) => {
        if (client.telephone_risque_arnaque) {
          acc[client.telephone_risque_arnaque] = (acc[client.telephone_risque_arnaque] || 0) + 1;
        }
        return acc;
      }, {} as Record<string, number>),
      byRecommendedAction: clients.reduce((acc, client) => {
        if (client.telephone_action_recommandee) {
          acc[client.telephone_action_recommandee] = (acc[client.telephone_action_recommandee] || 0) + 1;
        }
        return acc;
      }, {} as Record<string, number>),
    };

    return stats;
  }
}

export const clientService = new ClientService();
