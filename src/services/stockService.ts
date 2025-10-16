import { supabase } from '@/integrations/supabase/client';

export interface Piece {
  id: string;
  reference: string;
  nom: string;
  description?: string;
  marque?: string;
  categorie?: string;
  marques_compatibles?: string[];
  modeles_compatibles?: string[];
  prix_achat?: number;
  prix_vente: number;
  stock_actuel: number;
  stock_minimum: number;
  fournisseur?: string;
  emplacement?: string;
  code_barre?: string;
  created_at: string;
  updated_at: string;
}

export interface CreatePieceData {
  reference: string;
  nom: string;
  description?: string;
  marque?: string;
  categorie?: string;
  marques_compatibles?: string[];
  modeles_compatibles?: string[];
  prix_achat?: number;
  prix_vente: number;
  stock_actuel?: number;
  stock_minimum?: number;
  fournisseur?: string;
  emplacement?: string;
}

class StockService {
  /**
   * Récupérer toutes les pièces
   */
  async getAll() {
    console.log('🔄 StockService.getAll - Récupération pièces...');

    const { data, error } = await supabase
      .from('pieces')
      .select('*')
      .order('nom', { ascending: true });

    if (error) {
      console.error('❌ Erreur récupération pièces:', error);
      throw error;
    }

    console.log(`✅ ${data?.length || 0} pièces récupérées`);
    return data as Piece[];
  }

  /**
   * Récupérer pièce par ID
   */
  async getById(id: string) {
    console.log(`🔄 StockService.getById - Pièce ${id}...`);

    const { data, error } = await supabase
      .from('pieces')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error('❌ Erreur récupération pièce:', error);
      throw error;
    }

    console.log('✅ Pièce récupérée:', data?.nom);
    return data as Piece;
  }

  /**
   * Créer nouvelle pièce
   */
  async create(pieceData: CreatePieceData) {
    console.log('🔄 StockService.create - Création pièce:', pieceData.nom);

    const { data, error } = await supabase
      .from('pieces')
      .insert([{
        ...pieceData,
        stock_actuel: pieceData.stock_actuel || 0,
        stock_minimum: pieceData.stock_minimum || 5
      }])
      .select()
      .single();

    if (error) {
      console.error('❌ Erreur création pièce:', error);
      throw error;
    }

    console.log('✅ Pièce créée:', data?.nom);
    return data as Piece;
  }

  /**
   * Mettre à jour pièce
   */
  async update(id: string, updates: Partial<CreatePieceData>) {
    console.log(`🔄 StockService.update - MAJ pièce ${id}...`);

    const { data, error } = await supabase
      .from('pieces')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('❌ Erreur mise à jour pièce:', error);
      throw error;
    }

    console.log('✅ Pièce mise à jour');
    return data as Piece;
  }

  /**
   * Supprimer pièce
   */
  async delete(id: string) {
    console.log(`🔄 StockService.delete - Suppression pièce ${id}...`);

    const { error } = await supabase
      .from('pieces')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('❌ Erreur suppression pièce:', error);
      throw error;
    }

    console.log('✅ Pièce supprimée');
  }

  /**
   * Entrée stock (ajout quantité)
   */
  async stockIn(id: string, quantite: number) {
    console.log(`📦 StockService.stockIn - Entrée ${quantite} pièce ${id}...`);

    const piece = await this.getById(id);
    const nouvelleQuantite = piece.stock_actuel + quantite;

    return this.update(id, { stock_actuel: nouvelleQuantite });
  }

  /**
   * Sortie stock (retrait quantité)
   */
  async stockOut(id: string, quantite: number) {
    console.log(`📤 StockService.stockOut - Sortie ${quantite} pièce ${id}...`);

    const piece = await this.getById(id);
    const nouvelleQuantite = Math.max(0, piece.stock_actuel - quantite);

    if (nouvelleQuantite < piece.stock_minimum) {
      console.warn(`⚠️ ALERTE: Stock pièce ${piece.nom} sous le minimum (${nouvelleQuantite}/${piece.stock_minimum})`);
    }

    return this.update(id, { stock_actuel: nouvelleQuantite });
  }

  /**
   * Récupérer pièces en rupture ou sous minimum
   */
  async getLowStock() {
    console.log('⚠️ StockService.getLowStock - Alerte rupture...');

    const { data, error } = await supabase
      .from('pieces')
      .select('*')
      .or('stock_actuel.eq.0,stock_actuel.lte.stock_minimum')
      .order('stock_actuel', { ascending: true });

    if (error) {
      console.error('❌ Erreur récupération stock faible:', error);
      throw error;
    }

    console.log(`⚠️ ${data?.length || 0} pièces en alerte stock`);
    return data as Piece[];
  }

  /**
   * Rechercher pièces
   */
  async search(searchTerm: string) {
    console.log(`🔍 StockService.search - Recherche: "${searchTerm}"...`);

    const { data, error } = await supabase
      .from('pieces')
      .select('*')
      .or(`nom.ilike.%${searchTerm}%,reference.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`)
      .order('nom', { ascending: true });

    if (error) {
      console.error('❌ Erreur recherche pièces:', error);
      throw error;
    }

    console.log(`✅ ${data?.length || 0} pièces trouvées`);
    return data as Piece[];
  }

  /**
   * Filtrer par catégorie
   */
  async getByCategorie(categorie: string) {
    console.log(`🔄 StockService.getByCategorie - Catégorie: ${categorie}...`);

    const { data, error } = await supabase
      .from('pieces')
      .select('*')
      .eq('categorie', categorie)
      .order('nom', { ascending: true });

    if (error) {
      console.error('❌ Erreur filtrage catégorie:', error);
      throw error;
    }

    console.log(`✅ ${data?.length || 0} pièces ${categorie}`);
    return data as Piece[];
  }

  /**
   * Statistiques stock
   */
  async getStats() {
    console.log('📊 StockService.getStats - Calcul stats...');

    const { data, error } = await supabase
      .from('pieces')
      .select('stock_actuel, prix_achat, prix_vente, stock_minimum');

    if (error) {
      console.error('❌ Erreur stats stock:', error);
      throw error;
    }

    const stats = {
      total_pieces: data?.length || 0,
      total_quantite: data?.reduce((sum, p) => sum + p.stock_actuel, 0) || 0,
      valeur_stock_achat: data?.reduce((sum, p) => sum + (p.prix_achat || 0) * p.stock_actuel, 0) || 0,
      valeur_stock_vente: data?.reduce((sum, p) => sum + p.prix_vente * p.stock_actuel, 0) || 0,
      pieces_alerte: data?.filter(p => p.stock_actuel <= p.stock_minimum).length || 0,
      pieces_rupture: data?.filter(p => p.stock_actuel === 0).length || 0
    };

    console.log('✅ Stats stock calculées:', stats);
    return stats;
  }
}

export const stockService = new StockService();
