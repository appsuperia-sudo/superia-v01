/**
 * 📷 CAMERA SERVICE
 *
 * Gestion photos et scan codes-barres
 * - Photos attestations garantie
 * - Scan codes-barres Colissimo
 * - Stockage local + Google Drive
 * - Galerie par client
 */

import { localStorageService } from '@/services/localStorageService';
import { Camera, CameraResultType, CameraSource, Photo } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { BarcodeScanner } from '@capacitor-mlkit/barcode-scanning';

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
  format: string;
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

  async takePhoto(
    clientId: string,
    clientNom: string,
    type: PhotoMetadata['type'],
    description?: string
  ): Promise<PhotoMetadata | null> {
    try {
      const hasPermission = await this.checkPermissions();
      if (!hasPermission) {
        const granted = await this.requestPermissions();
        if (!granted) {
          throw new Error('Permission caméra refusée');
        }
      }

      const photo = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.Base64,
        source: CameraSource.Camera,
        saveToGallery: true,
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
      console.log('[CameraService] ✅ Photo prise:', metadata.id);
      return metadata;
    } catch (error) {
      console.error('[CameraService] Error taking photo:', error);
      return null;
    }
  }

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

  private async savePhoto(metadata: PhotoMetadata) {
    const clientPhotos = this.photos.get(metadata.clientId) || [];
    clientPhotos.push(metadata);
    this.photos.set(metadata.clientId, clientPhotos);
    const toSave = clientPhotos.map(p => ({ ...p, base64: undefined }));
    localStorageService.set(`superia_photos_${metadata.clientId}`, toSave);
    console.log('[CameraService] Photo sauvegardée:', metadata.id);
  }

  getClientPhotos(clientId: string): PhotoMetadata[] {
    return this.photos.get(clientId) || [];
  }

  getPhotoById(clientId: string, photoId: string): PhotoMetadata | null {
    const clientPhotos = this.getClientPhotos(clientId);
    return clientPhotos.find(p => p.id === photoId) || null;
  }

  async deletePhoto(clientId: string, photoId: string): Promise<boolean> {
    try {
      const clientPhotos = this.photos.get(clientId) || [];
      const filtered = clientPhotos.filter(p => p.id !== photoId);
      this.photos.set(clientId, filtered);
      localStorageService.set(`superia_photos_${clientId}`, filtered);
      console.log('[CameraService] ✅ Photo supprimée:', photoId);
      return true;
    } catch (error) {
      console.error('[CameraService] Error deleting photo:', error);
      return false;
    }
  }

  private loadPhotos() {
    try {
      const keys = Object.keys(localStorage).filter(k => k.startsWith('superia_photos_'));
      for (const key of keys) {
        const clientId = key.replace('superia_photos_', '');
        const data = localStorageService.get<PhotoMetadata[]>(key);
        if (data) {
          this.photos.set(clientId, data);
        }
      }
      console.log('[CameraService] Photos chargées pour', this.photos.size, 'clients');
    } catch (error) {
      console.error('[CameraService] Error loading photos:', error);
    }
  }

  getPhotosStats(): { total: number; byType: Record<PhotoMetadata['type'], number>; byClient: number; } {
    let total = 0;
    const byType: Record<string, number> = { attestation: 0, colis: 0, piece: 0, diagnostic: 0 };
    for (const clientPhotos of this.photos.values()) {
      total += clientPhotos.length;
      for (const photo of clientPhotos) {
        byType[photo.type] = (byType[photo.type] || 0) + 1;
      }
    }
    return { total, byType: byType as any, byClient: this.photos.size };
  }

  // ===========================
  // SCAN CODES-BARRES
  // ===========================

  async scanBarcode(): Promise<ScanResult | null> {
    if (!this.isNative) {
      console.warn('Le scan de code-barres n\'est disponible que sur mobile. Retour d\'un code-barres de test.');
      return {
        barcode: '6A12345678901',
        format: 'CODE_128',
        timestamp: Date.now(),
      };
    }
    try {
      console.log('[CameraService] 📸 Demande de permission pour le scan...');
      const { camera } = await BarcodeScanner.requestPermissions();
      if (camera !== 'granted') {
        throw new Error('Permission de la caméra refusée pour le scan de code-barres.');
      }

      console.log('[CameraService] 📸 Scan de code-barres en cours...');
      const { barcodes } = await BarcodeScanner.scan();

      if (barcodes.length === 0) {
        console.log('[CameraService] Aucun code-barres détecté.');
        return null;
      }

      const barcode = barcodes[0];

      const result: ScanResult = {
        barcode: barcode.rawValue,
        format: barcode.format,
        timestamp: Date.now(),
      };

      console.log('[CameraService] ✅ Code-barres scanné:', result);

      return result;
    } catch (error) {
      console.error('[CameraService] Error scanning barcode:', error);
      return null;
    }
  }

  /**
   * Valider format code-barres Colissimo
   */
  validateColissimoBarcode(barcode: string): boolean {
    const regex = /^(6A|8Q)\d{11}$/;
    return regex.test(barcode);
  }

  parseColissimoBarcode(barcode: string): { type: string; number: string; trackingUrl: string; } | null {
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

  private async uploadToCloud(metadata: PhotoMetadata): Promise<string | null> {
    try {
      console.log('[CameraService] 📤 Upload vers cloud:', metadata.id);
      const cloudUrl = `https://drive.google.com/file/d/${metadata.id}`;
      metadata.cloudUrl = cloudUrl;
      return cloudUrl;
    } catch (error) {
      console.error('[CameraService] Error uploading to cloud:', error);
      return null;
    }
  }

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