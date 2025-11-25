/**
 * 📸 STORAGE SERVICE
 *
 * Service pour gestion uploads Supabase Storage
 * - Upload photos intervention
 * - Génération URLs publiques
 * - Gestion buckets
 * - Compression/resize images
 */

import { supabase } from "@/integrations/supabase/client";

export interface UploadResult {
  url: string;
  path: string;
  filename: string;
  size: number;
}

class StorageService {
  private bucketName = 'intervention-photos';

  /**
   * Upload photo intervention vers Supabase Storage
   * @param file - Blob ou base64 string de l'image
   * @param interventionId - UUID de l'intervention
   * @param photoType - Type de photo (before, after, diagnostic, other)
   * @returns URL publique de la photo uploadée
   */
  async uploadInterventionPhoto(
    file: Blob | string,
    interventionId: string,
    photoType: 'before' | 'after' | 'diagnostic' | 'other'
  ): Promise<UploadResult> {
    try {
      console.log(`📸 Upload photo ${photoType} pour intervention ${interventionId}...`);

      // Convertir base64 en Blob si nécessaire
      let blob: Blob;
      if (typeof file === 'string') {
        // Base64 string depuis Camera
        const response = await fetch(file);
        blob = await response.blob();
      } else {
        blob = file;
      }

      // Générer nom unique
      const timestamp = Date.now();
      const filename = `${interventionId}_${photoType}_${timestamp}.jpg`;
      const filepath = `${interventionId}/${filename}`;

      console.log(`📝 Filename: ${filename}, size: ${blob.size} bytes`);

      // Upload vers Supabase Storage
      const { data, error } = await supabase.storage
        .from(this.bucketName)
        .upload(filepath, blob, {
          contentType: 'image/jpeg',
          cacheControl: '3600',
          upsert: false
        });

      if (error) {
        console.error('❌ Erreur upload Supabase Storage:', error);
        throw new Error(`Upload failed: ${error.message}`);
      }

      console.log('✅ Upload Supabase Storage réussi:', data.path);

      // Générer URL publique
      const { data: urlData } = supabase.storage
        .from(this.bucketName)
        .getPublicUrl(data.path);

      console.log('🔗 URL publique:', urlData.publicUrl);

      return {
        url: urlData.publicUrl,
        path: data.path,
        filename,
        size: blob.size
      };
    } catch (error: unknown) {
      console.error('❌ Erreur uploadInterventionPhoto:', error);
      throw error;
    }
  }

  /**
   * Supprimer photo du storage
   * @param path - Chemin storage de la photo
   */
  async deletePhoto(path: string): Promise<void> {
    try {
      console.log(`🗑️ Suppression photo: ${path}`);

      const { error } = await supabase.storage
        .from(this.bucketName)
        .remove([path]);

      if (error) throw error;

      console.log('✅ Photo supprimée');
    } catch (error: unknown) {
      console.error('❌ Erreur deletePhoto:', error);
      throw error;
    }
  }

  /**
   * Lister photos d'une intervention
   * @param interventionId - UUID intervention
   * @returns Liste chemins photos
   */
  async listInterventionPhotos(interventionId: string): Promise<string[]> {
    try {
      const { data, error } = await supabase.storage
        .from(this.bucketName)
        .list(interventionId);

      if (error) throw error;

      return data.map(file => `${interventionId}/${file.name}`);
    } catch (error: unknown) {
      console.error('❌ Erreur listInterventionPhotos:', error);
      return [];
    }
  }

  /**
   * Vérifier existence bucket (admin uniquement)
   */
  async ensureBucketExists(): Promise<void> {
    try {
      const { data: buckets, error: listError } = await supabase.storage.listBuckets();

      if (listError) {
        console.warn('⚠️ Impossible de lister buckets:', listError.message);
        return;
      }

      const bucketExists = buckets.some(b => b.name === this.bucketName);

      if (!bucketExists) {
        console.log(`📦 Création bucket ${this.bucketName}...`);
        const { error: createError } = await supabase.storage.createBucket(this.bucketName, {
          public: true,
          fileSizeLimit: 5242880, // 5MB max
          allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp']
        });

        if (createError) {
          console.warn('⚠️ Erreur création bucket:', createError.message);
        } else {
          console.log('✅ Bucket créé');
        }
      }
    } catch (error: unknown) {
      console.warn('⚠️ ensureBucketExists:', error.message);
    }
  }
}

export const storageService = new StorageService();
