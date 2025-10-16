/**
 * SERVICE GALERIE PHOTOS INTERVENTIONS
 * Photos avant/après interventions
 * Upload Supabase Storage
 * Compression automatique
 */

import { Camera, CameraResultType, CameraSource, Photo } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';

export interface InterventionPhoto {
  id: string;
  interventionId: string;
  clientId: string;
  type: 'before' | 'after' | 'diagnostic' | 'other';
  filename: string;
  url: string;
  thumbnailUrl?: string;
  size: number;
  width?: number;
  height?: number;
  createdAt: Date;
  description?: string;
}

export type PhotoType = 'before' | 'after' | 'diagnostic' | 'other';

class PhotoGalleryService {
  /**
   * Vérifier support
   */
  async isSupported(): Promise<boolean> {
    return Capacitor.isNativePlatform();
  }

  /**
   * Demander permission caméra
   */
  async requestCameraPermission(): Promise<boolean> {
    try {
      const permission = await Camera.checkPermissions();

      if (permission.camera === 'granted') {
        return true;
      }

      const request = await Camera.requestPermissions({ permissions: ['camera'] });
      return request.camera === 'granted';

    } catch (error) {
      console.error('Erreur permission caméra:', error);
      return false;
    }
  }

  /**
   * Demander permission photos
   */
  async requestPhotosPermission(): Promise<boolean> {
    try {
      const permission = await Camera.checkPermissions();

      if (permission.photos === 'granted') {
        return true;
      }

      const request = await Camera.requestPermissions({ permissions: ['photos'] });
      return request.photos === 'granted';

    } catch (error) {
      console.error('Erreur permission photos:', error);
      return false;
    }
  }

  /**
   * Prendre photo avec caméra
   */
  async takePhoto(
    interventionId: string,
    type: PhotoType,
    description?: string
  ): Promise<InterventionPhoto> {
    try {
      // Vérifier permission
      const hasPermission = await this.requestCameraPermission();
      if (!hasPermission) {
        throw new Error('Permission caméra requise');
      }

      // Capturer photo
      const photo: Photo = await Camera.getPhoto({
        resultType: CameraResultType.Uri,
        source: CameraSource.Camera,
        quality: 80, // Compression
        saveToGallery: true,
        allowEditing: false,
      });

      // Upload et sauvegarder
      return await this.savePhoto(interventionId, photo, type, description);

    } catch (error) {
      console.error('Erreur capture photo:', error);
      throw error;
    }
  }

  /**
   * Sélectionner photo depuis galerie
   */
  async pickPhoto(
    interventionId: string,
    type: PhotoType,
    description?: string
  ): Promise<InterventionPhoto> {
    try {
      // Vérifier permission
      const hasPermission = await this.requestPhotosPermission();
      if (!hasPermission) {
        throw new Error('Permission galerie requise');
      }

      // Sélectionner photo
      const photo: Photo = await Camera.getPhoto({
        resultType: CameraResultType.Uri,
        source: CameraSource.Photos,
        quality: 80,
      });

      // Upload et sauvegarder
      return await this.savePhoto(interventionId, photo, type, description);

    } catch (error) {
      console.error('Erreur sélection photo:', error);
      throw error;
    }
  }

  /**
   * Sauvegarder photo sur Supabase
   */
  private async savePhoto(
    interventionId: string,
    photo: Photo,
    type: PhotoType,
    description?: string
  ): Promise<InterventionPhoto> {
    try {
      if (!photo.webPath) {
        throw new Error('Pas de données photo');
      }

      // Récupérer infos intervention
      const { data: intervention, error: interventionError } = await supabase
        .from('interventions')
        .select('client_id')
        .eq('id', interventionId)
        .single();

      if (interventionError) throw interventionError;

      // Générer nom fichier
      const timestamp = Date.now();
      const ext = photo.format || 'jpg';
      const filename = `photo_${type}_${interventionId}_${timestamp}.${ext}`;
      const filepath = `interventions/${interventionId}/${filename}`;

      // Convertir en Blob
      const response = await fetch(photo.webPath);
      const blob = await response.blob();

      // Upload Supabase Storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('interventions')
        .upload(filepath, blob, {
          contentType: `image/${ext}`,
          upsert: false,
        });

      if (uploadError) throw uploadError;

      // Obtenir URL publique
      const { data: urlData } = supabase.storage
        .from('interventions')
        .getPublicUrl(filepath);

      // Créer metadata
      const interventionPhoto: InterventionPhoto = {
        id: crypto.randomUUID(),
        interventionId,
        clientId: intervention.client_id,
        type,
        filename,
        url: urlData.publicUrl,
        size: blob.size,
        width: undefined,
        height: undefined,
        createdAt: new Date(),
        description,
      };

      // Sauvegarder en DB
      const { error: dbError } = await supabase.from('intervention_photos').insert({
        id: interventionPhoto.id,
        intervention_id: interventionPhoto.interventionId,
        client_id: interventionPhoto.clientId,
        photo_type: interventionPhoto.type,
        filename: interventionPhoto.filename,
        url: interventionPhoto.url,
        size: interventionPhoto.size,
        created_at: interventionPhoto.createdAt.toISOString(),
        description: interventionPhoto.description,
      });

      if (dbError) throw dbError;

      console.log('📸 Photo sauvegardée:', filename);
      return interventionPhoto;

    } catch (error) {
      console.error('Erreur sauvegarde photo:', error);
      throw error;
    }
  }

  /**
   * Récupérer photos intervention
   */
  async getInterventionPhotos(interventionId: string): Promise<InterventionPhoto[]> {
    try {
      const { data, error } = await supabase
        .from('intervention_photos')
        .select('*')
        .eq('intervention_id', interventionId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      return data.map((photo) => ({
        id: photo.id,
        interventionId: photo.intervention_id,
        clientId: photo.client_id,
        type: photo.photo_type,
        filename: photo.filename,
        url: photo.url,
        size: photo.size,
        createdAt: new Date(photo.created_at),
        description: photo.description,
      }));

    } catch (error) {
      console.error('Erreur récupération photos:', error);
      return [];
    }
  }

  /**
   * Récupérer photos par type
   */
  async getPhotosByType(
    interventionId: string,
    type: PhotoType
  ): Promise<InterventionPhoto[]> {
    try {
      const { data, error } = await supabase
        .from('intervention_photos')
        .select('*')
        .eq('intervention_id', interventionId)
        .eq('photo_type', type)
        .order('created_at', { ascending: true });

      if (error) throw error;

      return data.map((photo) => ({
        id: photo.id,
        interventionId: photo.intervention_id,
        clientId: photo.client_id,
        type: photo.photo_type,
        filename: photo.filename,
        url: photo.url,
        size: photo.size,
        createdAt: new Date(photo.created_at),
        description: photo.description,
      }));

    } catch (error) {
      console.error('Erreur récupération photos par type:', error);
      return [];
    }
  }

  /**
   * Supprimer photo
   */
  async deletePhoto(photoId: string): Promise<boolean> {
    try {
      // Récupérer infos photo
      const { data: photo, error: photoError } = await supabase
        .from('intervention_photos')
        .select('*')
        .eq('id', photoId)
        .single();

      if (photoError) throw photoError;

      // Supprimer fichier Storage
      const filepath = `interventions/${photo.intervention_id}/${photo.filename}`;
      const { error: storageError } = await supabase.storage
        .from('interventions')
        .remove([filepath]);

      if (storageError) {
        console.warn('⚠️ Erreur suppression fichier:', storageError);
      }

      // Supprimer DB
      const { error: dbError } = await supabase
        .from('intervention_photos')
        .delete()
        .eq('id', photoId);

      if (dbError) throw dbError;

      console.log('🗑️ Photo supprimée:', photoId);
      return true;

    } catch (error) {
      console.error('Erreur suppression photo:', error);
      return false;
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

      console.log('📝 Description mise à jour:', photoId);

    } catch (error) {
      console.error('Erreur mise à jour description:', error);
      throw error;
    }
  }

  /**
   * Compter photos par type
   */
  async countPhotosByType(interventionId: string): Promise<{
    before: number;
    after: number;
    diagnostic: number;
    other: number;
    total: number;
  }> {
    try {
      const photos = await this.getInterventionPhotos(interventionId);

      return {
        before: photos.filter((p) => p.type === 'before').length,
        after: photos.filter((p) => p.type === 'after').length,
        diagnostic: photos.filter((p) => p.type === 'diagnostic').length,
        other: photos.filter((p) => p.type === 'other').length,
        total: photos.length,
      };

    } catch (error) {
      console.error('Erreur comptage photos:', error);
      return { before: 0, after: 0, diagnostic: 0, other: 0, total: 0 };
    }
  }

  /**
   * Formater taille fichier
   */
  formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  /**
   * Label type photo
   */
  getPhotoTypeLabel(type: PhotoType): string {
    switch (type) {
      case 'before':
        return 'Avant travaux';
      case 'after':
        return 'Après travaux';
      case 'diagnostic':
        return 'Diagnostic';
      case 'other':
        return 'Autre';
    }
  }

  /**
   * Couleur badge type
   */
  getPhotoTypeColor(type: PhotoType): string {
    switch (type) {
      case 'before':
        return 'bg-orange-600';
      case 'after':
        return 'bg-green-600';
      case 'diagnostic':
        return 'bg-blue-600';
      case 'other':
        return 'bg-gray-600';
    }
  }
}

export const photoGalleryService = new PhotoGalleryService();
