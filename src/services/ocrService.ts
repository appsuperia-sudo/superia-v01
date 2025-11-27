/**
 * 🔍 OCR SERVICE
 *
 * Reconnaissance de texte avec ML Kit
 * - Scan documents (factures, attestations, etc.)
 * - Extraction texte depuis photos
 * - Détection multilingue
 * - Parsing structuré (blocs, lignes, éléments)
 * - Historique scans
 */

import { localStorageService } from '@/services/localStorageService';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import {
  CapacitorPluginMlKitTextRecognition,
  TextDetectionResult,
  Block,
  Line,
  Element,
  BoundingBox
} from '@pantrist/capacitor-plugin-ml-kit-text-recognition';

export interface OCRScanResult {
  id: string;
  text: string;
  blocks: Block[];
  languages: string[];
  timestamp: number;
  sourceType: 'camera' | 'gallery';
  metadata?: {
    clientId?: string;
    clientNom?: string;
    documentType?: 'facture' | 'attestation' | 'bon_livraison' | 'devis' | 'autre';
    description?: string;
  };
}

export interface OCRStatistics {
  totalScans: number;
  avgTextLength: number;
  languagesDetected: Map<string, number>;
  documentTypes: Record<string, number>;
}

class OCRService {
  private isNative: boolean = false;
  private scanHistory: OCRScanResult[] = [];
  private readonly MAX_HISTORY = 100;

  constructor() {
    this.isNative = Capacitor.isNativePlatform();
    console.log('[OCRService] Mode:', this.isNative ? 'NATIVE' : 'WEB');
    this.loadHistory();
  }

  // ===========================
  // PERMISSIONS
  // ===========================

  async checkPermissions(): Promise<boolean> {
    if (!this.isNative) return true;

    try {
      const { camera } = await Camera.checkPermissions();
      console.log('[OCRService] Permission caméra:', camera);
      return camera === 'granted';
    } catch (error) {
      console.error('[OCRService] Error checking permissions:', error);
      return false;
    }
  }

  async requestPermissions(): Promise<boolean> {
    if (!this.isNative) return true;

    try {
      const { camera } = await Camera.requestPermissions();
      console.log('[OCRService] Permission demandée:', camera);
      return camera === 'granted';
    } catch (error) {
      console.error('[OCRService] Error requesting permissions:', error);
      return false;
    }
  }

  // ===========================
  // OCR - RECONNAISSANCE TEXTE
  // ===========================

  /**
   * Scanner texte depuis la caméra
   */
  async scanFromCamera(
    metadata?: OCRScanResult['metadata']
  ): Promise<OCRScanResult | null> {
    try {
      const hasPermission = await this.checkPermissions();
      if (!hasPermission) {
        const granted = await this.requestPermissions();
        if (!granted) {
          throw new Error('Permission caméra refusée');
        }
      }

      console.log('[OCRService] 📸 Capture photo pour OCR...');
      const photo = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.Base64,
        source: CameraSource.Camera,
      });

      if (!photo.base64String) {
        throw new Error('Aucune donnée base64 dans la photo');
      }

      console.log('[OCRService] 🔍 Détection texte en cours...');
      const result = await this.detectTextFromBase64(photo.base64String);

      const scanResult: OCRScanResult = {
        id: `ocr-${Date.now()}`,
        text: result.text,
        blocks: result.blocks,
        languages: this.extractLanguages(result.blocks),
        timestamp: Date.now(),
        sourceType: 'camera',
        metadata,
      };

      await this.saveScan(scanResult);
      console.log('[OCRService] ✅ Texte détecté:', scanResult.text.substring(0, 100), '...');
      return scanResult;
    } catch (error) {
      console.error('[OCRService] Error scanning from camera:', error);
      return null;
    }
  }

  /**
   * Scanner texte depuis la galerie
   */
  async scanFromGallery(
    metadata?: OCRScanResult['metadata']
  ): Promise<OCRScanResult | null> {
    try {
      console.log('[OCRService] 📁 Sélection image pour OCR...');
      const photo = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.Base64,
        source: CameraSource.Photos,
      });

      if (!photo.base64String) {
        throw new Error('Aucune donnée base64 dans la photo');
      }

      console.log('[OCRService] 🔍 Détection texte en cours...');
      const result = await this.detectTextFromBase64(photo.base64String);

      const scanResult: OCRScanResult = {
        id: `ocr-${Date.now()}`,
        text: result.text,
        blocks: result.blocks,
        languages: this.extractLanguages(result.blocks),
        timestamp: Date.now(),
        sourceType: 'gallery',
        metadata,
      };

      await this.saveScan(scanResult);
      console.log('[OCRService] ✅ Texte détecté:', scanResult.text.substring(0, 100), '...');
      return scanResult;
    } catch (error) {
      console.error('[OCRService] Error scanning from gallery:', error);
      return null;
    }
  }

  /**
   * Détecter texte depuis une image base64
   */
  private async detectTextFromBase64(
    base64Image: string,
    rotation: 0 | 90 | 180 | 270 = 0
  ): Promise<TextDetectionResult> {
    if (!this.isNative) {
      // Mode WEB : retourner des données de test
      console.warn('[OCRService] Mode WEB - Retour données test');
      return {
        text: 'Texte de test détecté\nFacture N°123456\nMontant: 150.00€\nDate: 23/10/2025',
        blocks: [
          {
            text: 'Texte de test détecté',
            boundingBox: { left: 10, top: 10, right: 200, bottom: 40 },
            recognizedLanguage: 'fr',
            cornerPoints: null,
            lines: []
          }
        ]
      };
    }

    try {
      const result = await CapacitorPluginMlKitTextRecognition.detectText({
        base64Image,
        rotation,
      });

      console.log('[OCRService] ✅ ML Kit détection réussie:', {
        textLength: result.text.length,
        blocksCount: result.blocks.length,
      });

      return result;
    } catch (error) {
      console.error('[OCRService] ML Kit error:', error);
      throw error;
    }
  }

  // ===========================
  // PARSING ET EXTRACTION
  // ===========================

  /**
   * Extraire langues détectées
   */
  private extractLanguages(blocks: Block[]): string[] {
    const languages = new Set<string>();
    for (const block of blocks) {
      if (block.recognizedLanguage) {
        languages.add(block.recognizedLanguage);
      }
      for (const line of block.lines) {
        if (line.recognizedLanguage) {
          languages.add(line.recognizedLanguage);
        }
      }
    }
    return Array.from(languages);
  }

  /**
   * Extraire nombres depuis le texte
   */
  extractNumbers(text: string): number[] {
    const regex = /\d+([,\.]\d+)?/g;
    const matches = text.match(regex);
    if (!matches) return [];
    return matches.map(m => parseFloat(m.replace(',', '.')));
  }

  /**
   * Extraire dates depuis le texte (formats FR)
   */
  extractDates(text: string): string[] {
    const regex = /\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}/g;
    const matches = text.match(regex);
    return matches || [];
  }

  /**
   * Extraire emails depuis le texte
   */
  extractEmails(text: string): string[] {
    const regex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
    const matches = text.match(regex);
    return matches || [];
  }

  /**
   * Extraire téléphones depuis le texte (formats FR)
   */
  extractPhones(text: string): string[] {
    const regex = /(?:(?:\+|00)33|0)\s*[1-9](?:[\s.-]*\d{2}){4}/g;
    const matches = text.match(regex);
    return matches?.map(m => m.replace(/[\s.-]/g, '')) || [];
  }

  /**
   * Rechercher mot-clé dans les blocs
   */
  findKeywordInBlocks(keyword: string, blocks: Block[]): {
    found: boolean;
    block?: Block;
    line?: Line;
    element?: Element;
  } {
    const keywordLower = keyword.toLowerCase();

    for (const block of blocks) {
      if (block.text.toLowerCase().includes(keywordLower)) {
        for (const line of block.lines) {
          if (line.text.toLowerCase().includes(keywordLower)) {
            for (const element of line.elements) {
              if (element.text.toLowerCase().includes(keywordLower)) {
                return { found: true, block, line, element };
              }
            }
            return { found: true, block, line };
          }
        }
        return { found: true, block };
      }
    }

    return { found: false };
  }

  // ===========================
  // HISTORIQUE
  // ===========================

  private async saveScan(scanResult: OCRScanResult) {
    this.scanHistory.unshift(scanResult);
    if (this.scanHistory.length > this.MAX_HISTORY) {
      this.scanHistory = this.scanHistory.slice(0, this.MAX_HISTORY);
    }
    const toSave = this.scanHistory.slice(0, 50); // Garder seulement 50 en localStorage
    localStorageService.set('superia_ocr_history', toSave);
    console.log('[OCRService] Scan sauvegardé:', scanResult.id);
  }

  getScanHistory(limit?: number): OCRScanResult[] {
    return limit ? this.scanHistory.slice(0, limit) : this.scanHistory;
  }

  getScanById(id: string): OCRScanResult | null {
    return this.scanHistory.find(s => s.id === id) || null;
  }

  async deleteScan(id: string): Promise<boolean> {
    try {
      this.scanHistory = this.scanHistory.filter(s => s.id !== id);
      localStorageService.set('superia_ocr_history', this.scanHistory);
      console.log('[OCRService] ✅ Scan supprimé:', id);
      return true;
    } catch (error) {
      console.error('[OCRService] Error deleting scan:', error);
      return false;
    }
  }

  clearHistory(): void {
    this.scanHistory = [];
    localStorageService.remove('superia_ocr_history');
    console.log('[OCRService] ✅ Historique effacé');
  }

  private loadHistory() {
    try {
      const data = localStorageService.get<OCRScanResult[]>('superia_ocr_history');
      if (data) {
        this.scanHistory = data;
        console.log('[OCRService] Historique chargé:', this.scanHistory.length, 'scans');
      }
    } catch (error) {
      console.error('[OCRService] Error loading history:', error);
    }
  }

  // ===========================
  // STATISTIQUES
  // ===========================

  getStatistics(): OCRStatistics {
    const languages = new Map<string, number>();
    const documentTypes: Record<string, number> = {};
    let totalTextLength = 0;

    for (const scan of this.scanHistory) {
      totalTextLength += scan.text.length;

      for (const lang of scan.languages) {
        languages.set(lang, (languages.get(lang) || 0) + 1);
      }

      if (scan.metadata?.documentType) {
        const type = scan.metadata.documentType;
        documentTypes[type] = (documentTypes[type] || 0) + 1;
      }
    }

    return {
      totalScans: this.scanHistory.length,
      avgTextLength: this.scanHistory.length > 0
        ? Math.round(totalTextLength / this.scanHistory.length)
        : 0,
      languagesDetected: languages,
      documentTypes,
    };
  }
}

export const ocrService = new OCRService();
export default ocrService;
