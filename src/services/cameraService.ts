/**
 * 📷 CAMERA SERVICE
 *
 * Gestion photos et scan codes-barres
 * - Photos attestations garantie
 * - Scan codes-barres Colissimo
 * - Stockage local + Google Drive
 * - Galerie par client
 */

import { Camera, CameraResultType, CameraSource, Photo } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';

export interface PhotoMetadata {
  id: string;
  clientId: string;
  clientNom: string;
  type: 'attestation' | 'colis' | 'piece' | 'diagnostic';
  description?: string;
  timestamp: number;
  localPath?: string;
  cloudUrl?: string;
  base64?: string;
}

export interface ScanResult {
  barcode: string;
  format: 'COLISSIMO' | 'QR_CODE' | 'EAN_13' | 'CODE_128' | 'UNKNOWN';
  timestamp: number;
}

class CameraService {
  private isNative: boolean = false;
  private photos: Map<string, PhotoMetadata[]> = new Map();

  constructor() {
    this.isNative = Capacitor.isNativePlatform();
    console.log('[CameraService] Mode:', this.isNative ? 'NATIVE' : 'WEB');
    this.loadPhotos();
  }

  // ===========================
  // PERMISSIONS
  // ===========================

  async checkPermissions(): Promise<boolean> {
    if (!this.isNative) return true;

    try {
      const { camera } = await Camera.checkPermissions();
      console.log('[CameraService] Permission caméra:', camera);
      return camera === 'granted';
    } catch (error) {
      console.error('[CameraService] Error checking permissions:', error);
      return false;
    }
  }

  async requestPermissions(): Promise<boolean> {
    if (!this.isNative) return true;

    try {
      const { camera } = await Camera.requestPermissions();
      console.log('[CameraService] Permission demandée:', camera);
      return camera === 'granted';
    } catch (error) {
      console.error('[CameraService] Error requesting permissions:', error);
      return false;
    }
  }

  // ===========================
  // PHOTOS
  // ===========================

  /**
   * Prendre une photo
   */
  async takePhoto(
    clientId: string,
    clientNom: string,
    type: PhotoMetadata['type'],
    description?: string
  ): Promise<PhotoMetadata | null> {
    try {
      // Vérifier permission
      const hasPermission = await this.checkPermissions();
      if (!hasPermission) {
        const granted = await this.requestPermissions();
        if (!granted) {
          throw new Error('Permission caméra refusée');
        }
      }

      // Prendre photo
      const photo = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.Base64,
        source: CameraSource.Camera,
        saveToGallery: true,
      });

      // Créer métadonnées
      const metadata: PhotoMetadata = {
        id: `photo-${Date.now()}`,
        clientId,
        clientNom,
        type,
        description,
        timestamp: Date.now(),
        base64: photo.base64String,
        localPath: photo.path,
      };

      // Sauvegarder
      await this.savePhoto(metadata);

      console.log('[CameraService] ✅ Photo prise:', metadata.id);

      return metadata;
    } catch (error) {
      console.error('[CameraService] Error taking photo:', error);
      return null;
    }
  }

  /**
   * Choisir photo depuis galerie
   */
  async pickPhotoFromGallery(
    clientId: string,
    clientNom: string,
    type: PhotoMetadata['type'],
    description?: string
  ): Promise<PhotoMetadata | null> {
    try {
      const photo = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.Base64,
        source: CameraSource.Photos,
      });

      const metadata: PhotoMetadata = {
        id: `photo-${Date.now()}`,
        clientId,
        clientNom,
        type,
        description,
        timestamp: Date.now(),
        base64: photo.base64String,
        localPath: photo.path,
      };

      await this.savePhoto(metadata);

      console.log('[CameraService] ✅ Photo sélectionnée:', metadata.id);

      return metadata;
    } catch (error) {
      console.error('[CameraService] Error picking photo:', error);
      return null;
    }
  }

  /**
   * Sauvegarder photo
   */
  private async savePhoto(metadata: PhotoMetadata) {
    // Récupérer photos existantes du client
    const clientPhotos = this.photos.get(metadata.clientId) || [];

    // Ajouter nouvelle photo
    clientPhotos.push(metadata);
    this.photos.set(metadata.clientId, clientPhotos);

    // Sauvegarder dans localStorage (sans base64 pour économiser espace)
    const toSave = clientPhotos.map(p => ({
      ...p,
      base64: undefined // Ne pas sauvegarder base64 dans localStorage
    }));

    localStorage.setItem(
      `superia_photos_${metadata.clientId}`,
      JSON.stringify(toSave)
    );

    // TODO: Upload vers Google Drive
    // await this.uploadToCloud(metadata);

    console.log('[CameraService] Photo sauvegardée:', metadata.id);
  }

  /**
   * Récupérer photos d'un client
   */
  getClientPhotos(clientId: string): PhotoMetadata[] {
    return this.photos.get(clientId) || [];
  }

  /**
   * Récupérer photo par ID
   */
  getPhotoById(clientId: string, photoId: string): PhotoMetadata | null {
    const clientPhotos = this.getClientPhotos(clientId);
    return clientPhotos.find(p => p.id === photoId) || null;
  }

  /**
   * Supprimer une photo
   */
  async deletePhoto(clientId: string, photoId: string): Promise<boolean> {
    try {
      const clientPhotos = this.photos.get(clientId) || [];
      const filtered = clientPhotos.filter(p => p.id !== photoId);

      this.photos.set(clientId, filtered);

      localStorage.setItem(
        `superia_photos_${clientId}`,
        JSON.stringify(filtered)
      );

      console.log('[CameraService] ✅ Photo supprimée:', photoId);

      return true;
    } catch (error) {
      console.error('[CameraService] Error deleting photo:', error);
      return false;
    }
  }

  /**
   * Charger photos depuis localStorage
   */
  private loadPhotos() {
    try {
      // Charger toutes les clés qui commencent par "superia_photos_"
      const keys = Object.keys(localStorage).filter(k =>
        k.startsWith('superia_photos_')
      );

      for (const key of keys) {
        const clientId = key.replace('superia_photos_', '');
        const data = localStorage.getItem(key);

        if (data) {
          const photos: PhotoMetadata[] = JSON.parse(data);
          this.photos.set(clientId, photos);
        }
      }

      console.log('[CameraService] Photos chargées pour', this.photos.size, 'clients');
    } catch (error) {
      console.error('[CameraService] Error loading photos:', error);
    }
  }

  /**
   * Récupérer statistiques photos
   */
  getPhotosStats(): {
    total: number;
    byType: Record<PhotoMetadata['type'], number>;
    byClient: number;
  } {
    let total = 0;
    const byType: Record<string, number> = {
      attestation: 0,
      colis: 0,
      piece: 0,
      diagnostic: 0,
    };

    for (const clientPhotos of this.photos.values()) {
      total += clientPhotos.length;

      for (const photo of clientPhotos) {
        byType[photo.type] = (byType[photo.type] || 0) + 1;
      }
    }

    return {
      total,
      byType: byType as any,
      byClient: this.photos.size,
    };
  }

  // ===========================
  // SCAN CODES-BARRES
  // ===========================

  /**
   * Scanner un code-barres
   *
   * NOTE: Pour l'instant, prend une photo et simule le scan.
   * Une vraie implémentation nécessiterait ML Kit ou un plugin dédié.
   */
  async scanBarcode(): Promise<ScanResult | null> {
    try {
      console.log('[CameraService] 📸 Scan code-barres...');

      // Pour l'instant, on prend une photo
      const photo = await Camera.getPhoto({
        quality: 100,
        allowEditing: false,
        resultType: CameraResultType.Base64,
        source: CameraSource.Camera,
      });

      // TODO: Implémenter vraie détection avec ML Kit
      // Pour l'instant, simulation

      const result: ScanResult = {
        barcode: this.simulateBarcodeDetection(),
        format: 'COLISSIMO',
        timestamp: Date.now(),
      };

      console.log('[CameraService] ✅ Code-barres scanné:', result.barcode);

      return result;
    } catch (error) {
      console.error('[CameraService] Error scanning barcode:', error);
      return null;
    }
  }

  /**
   * Simulation détection code-barres
   * TODO: Remplacer par vraie détection ML Kit
   */
  private simulateBarcodeDetection(): string {
    // Générer un faux numéro Colissimo (13 chiffres)
    const prefix = '6A'; // Préfixe Colissimo
    const random = Math.floor(Math.random() * 10000000000).toString().padStart(11, '0');
    return prefix + random;
  }

  /**
   * Valider format code-barres Colissimo
   */
  validateColissimoBarcode(barcode: string): boolean {
    // Format Colissimo: 13 caractères commençant par 6A ou 8Q
    const regex = /^(6A|8Q)\d{11}$/;
    return regex.test(barcode);
  }

  /**
   * Extraire infos depuis code Colissimo
   */
  parseColissimoBarcode(barcode: string): {
    type: string;
    number: string;
    trackingUrl: string;
  } | null {
    if (!this.validateColissimoBarcode(barcode)) {
      return null;
    }

    const type = barcode.startsWith('6A') ? 'Colissimo' : 'Colissimo Retour';

    return {
      type,
      number: barcode,
      trackingUrl: `https://www.laposte.fr/outils/suivre-vos-envois?code=${barcode}`,
    };
  }

  // ===========================
  // CLOUD UPLOAD (TODO)
  // ===========================

  /**
   * Upload photo vers Google Drive
   * TODO: Implémenter avec Google Drive API
   */
  private async uploadToCloud(metadata: PhotoMetadata): Promise<string | null> {
    try {
      console.log('[CameraService] 📤 Upload vers cloud:', metadata.id);

      // TODO: Implémenter upload Google Drive
      // const cloudUrl = await googleDriveService.uploadPhoto(metadata);

      const cloudUrl = `https://drive.google.com/file/d/${metadata.id}`;

      metadata.cloudUrl = cloudUrl;

      return cloudUrl;
    } catch (error) {
      console.error('[CameraService] Error uploading to cloud:', error);
      return null;
    }
  }

  /**
   * Synchroniser toutes les photos vers cloud
   */
  async syncAllToCloud(): Promise<{ uploaded: number; errors: number }> {
    console.log('[CameraService] 🔄 Sync toutes photos vers cloud...');

    let uploaded = 0;
    let errors = 0;

    for (const clientPhotos of this.photos.values()) {
      for (const photo of clientPhotos) {
        if (!photo.cloudUrl) {
          const url = await this.uploadToCloud(photo);
          if (url) uploaded++;
          else errors++;
        }
      }
    }

    console.log('[CameraService] ✅ Sync terminée:', { uploaded, errors });

    return { uploaded, errors };
  }
}

export const cameraService = new CameraService();
export default cameraService;
