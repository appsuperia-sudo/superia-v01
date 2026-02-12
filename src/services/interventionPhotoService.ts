/**
 * 📷 INTERVENTION PHOTO SERVICE
 *
 * Service pour gestion photos d'interventions en BDD
 * - CRUD photos
 * - Relation avec interventions
 * - Stats photos
 */

import { supabase } from "@/integrations/supabase/client";

export interface InterventionPhoto {
  id: string;
  intervention_id: string;
  client_id: string | null;
  photo_type: 'before' | 'after' | 'diagnostic' | 'other';
  filename: string;
  url: string;
  thumbnail_url: string | null;
  size: number;
  width: number | null;
  height: number | null;
  description: string | null;
  created_at: string;
  created_by: string | null;
}

export interface CreatePhotoInput {
  intervention_id: string;
  client_id?: string | null;
  photo_type: 'before' | 'after' | 'diagnostic' | 'other';
  filename: string;
  url: string;
  thumbnail_url?: string | null;
  size: number;
  width?: number | null;
  height?: number | null;
  description?: string | null;
}

class InterventionPhotoService {
  /**
   * Créer entrée photo en BDD
   */
  async create(input: CreatePhotoInput): Promise<InterventionPhoto> {
    try {
      console.log('📷 Création photo BDD:', input.filename);

      const { data: user } = await supabase.auth.getUser();

      const { data, error } = await supabase
        .from('intervention_photos')
        .insert({
          intervention_id: input.intervention_id,
          client_id: input.client_id || null,
          photo_type: input.photo_type,
          filename: input.filename,
          url: input.url,
          thumbnail_url: input.thumbnail_url || null,
          size: input.size,
          width: input.width || null,
          height: input.height || null,
          description: input.description || null,
          created_by: user?.user?.id
        })
        .select()
        .single();

      if (error) throw error;

      console.log('✅ Photo créée en BDD:', data.id);
      return data;
    } catch (error: unknown) {
      console.error('❌ Erreur create photo:', error);
      throw error;
    }
  }

  /**
   * Récupérer photos d'une intervention
   */
  async getByInterventionId(interventionId: string): Promise<InterventionPhoto[]> {
    try {
      console.log('📷 Chargement photos intervention:', interventionId);

      const { data, error } = await supabase
        .from('intervention_photos')
        .select('*')
        .eq('intervention_id', interventionId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      console.log(`✅ ${data.length} photo(s) chargée(s)`);
      return data;
    } catch (error: unknown) {
      console.error('❌ Erreur getByInterventionId:', error);
      return [];
    }
  }

  /**
   * Récupérer photos d'un client
   */
  async getByClientId(clientId: string): Promise<InterventionPhoto[]> {
    try {
      const { data, error } = await supabase
        .from('intervention_photos')
        .select('*')
        .eq('client_id', clientId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      return data;
    } catch (error: unknown) {
      console.error('❌ Erreur getByClientId:', error);
      return [];
    }
  }

  /**
   * Supprimer photo
   */
  async delete(photoId: string): Promise<void> {
    try {
      console.log('🗑️ Suppression photo BDD:', photoId);

      const { error } = await supabase
        .from('intervention_photos')
        .delete()
        .eq('id', photoId);

      if (error) throw error;

      console.log('✅ Photo supprimée de BDD');
    } catch (error: unknown) {
      console.error('❌ Erreur delete photo:', error);
      throw error;
    }
  }

  /**
   * Mettre à jour description
   */
  async updateDescription(photoId: string, description: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('intervention_photos')
        .update({ description })
        .eq('id', photoId);

      if (error) throw error;

      console.log('✅ Description mise à jour');
    } catch (error: unknown) {
      console.error('❌ Erreur updateDescription:', error);
      throw error;
    }
  }

  /**
   * Compter photos par type pour une intervention
   */
  async getPhotoCountsByType(interventionId: string): Promise<{
    before: number;
    after: number;
    diagnostic: number;
    other: number;
    total: number;
  }> {
    try {
      const { data, error } = await supabase
        .from('intervention_photos')
        .select('photo_type')
        .eq('intervention_id', interventionId);

      if (error) throw error;

      const counts = {
        before: 0,
        after: 0,
        diagnostic: 0,
        other: 0,
        total: data.length
      };

      data.forEach(photo => {
        counts[photo.photo_type]++;
      });

      return counts;
    } catch (error: unknown) {
      console.error('❌ Erreur getPhotoCountsByType:', error);
      return { before: 0, after: 0, diagnostic: 0, other: 0, total: 0 };
    }
  }
}

export const interventionPhotoService = new InterventionPhotoService();
