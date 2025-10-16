/**
 * 📸 AI OCR SERVICE
 *
 * Reconnaissance optique intelligente
 * - Plaques d'immatriculation (format français)
 * - Numéro VIN (17 caractères)
 * - Codes erreur OBD (PXXXX, CXXXX, BXXXX, UXXXX)
 * - Références pièces
 * - ML Kit Text Recognition (on-device)
 */

import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { aiCore } from './aiCore';

export interface OcrResult {
  type: 'plaque' | 'vin' | 'obd' | 'piece' | 'text';
  value: string;
  confidence: number;
  valid: boolean;
  rawText?: string;
  alternatives?: string[];
}

export interface PlaqueImmatriculation {
  numero: string;
  format: 'AA-123-AA' | '1234-AB-12' | 'ancien' | 'inconnu';
  valide: boolean;
}

class AIOcrService {
  // ===========================
  // SCAN PLAQUE IMMATRICULATION
  // ===========================

  /**
   * Scanner plaque d'immatriculation
   */
  async scanPlaque(): Promise<OcrResult> {
    console.log('[OCR] 📸 Scan plaque immatriculation...');

    try {
      // Prendre photo
      const photo = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.Base64,
        source: CameraSource.Camera,
        promptLabelHeader: 'Plaque d\'immatriculation',
        promptLabelPhoto: 'Photo',
        promptLabelPicture: 'Prendre photo',
      });

      if (!photo.base64String) {
        throw new Error('Pas de données photo');
      }

      // Extraire texte avec ML Kit (via plugin)
      const rawText = await this.extractTextFromImage(photo.base64String);

      console.log('[OCR] Texte extrait:', rawText);

      // Valider format plaque française
      const plaque = this.validatePlaque(rawText);

      return {
        type: 'plaque',
        value: plaque.numero,
        confidence: plaque.valide ? 0.9 : 0.5,
        valid: plaque.valide,
        rawText,
      };
    } catch (error) {
      console.error('[OCR] ❌ Erreur scan plaque:', error);
      throw error;
    }
  }

  /**
   * Valider format plaque française
   */
  private validatePlaque(text: string): PlaqueImmatriculation {
    // Nettoyer texte
    const clean = text.toUpperCase().replace(/[^A-Z0-9]/g, '');

    // Format nouveau: AA-123-AA (2009+)
    const regexNouveau = /([A-Z]{2})(\d{3})([A-Z]{2})/;
    const matchNouveau = clean.match(regexNouveau);

    if (matchNouveau) {
      const numero = `${matchNouveau[1]}-${matchNouveau[2]}-${matchNouveau[3]}`;
      return {
        numero,
        format: 'AA-123-AA',
        valide: true,
      };
    }

    // Format ancien: 1234-AB-12 (avant 2009)
    const regexAncien = /(\d{1,4})([A-Z]{1,3})(\d{2})/;
    const matchAncien = clean.match(regexAncien);

    if (matchAncien) {
      const numero = `${matchAncien[1]}-${matchAncien[2]}-${matchAncien[3]}`;
      return {
        numero,
        format: '1234-AB-12',
        valide: true,
      };
    }

    // Si pas de match exact, extraire lettres-chiffres-lettres
    const anyMatch = clean.match(/[A-Z]{2}\d{3}[A-Z]{2}/);
    if (anyMatch) {
      const numero = anyMatch[0].replace(/(.{2})(.{3})(.{2})/, '$1-$2-$3');
      return {
        numero,
        format: 'AA-123-AA',
        valide: false, // Confiance faible
      };
    }

    return {
      numero: clean,
      format: 'inconnu',
      valide: false,
    };
  }

  // ===========================
  // SCAN VIN
  // ===========================

  /**
   * Scanner numéro VIN (17 caractères)
   */
  async scanVIN(): Promise<OcrResult> {
    console.log('[OCR] 🔍 Scan VIN...');

    try {
      const photo = await Camera.getPhoto({
        quality: 95,
        allowEditing: false,
        resultType: CameraResultType.Base64,
        source: CameraSource.Camera,
        promptLabelHeader: 'Numéro VIN',
      });

      if (!photo.base64String) {
        throw new Error('Pas de données photo');
      }

      const rawText = await this.extractTextFromImage(photo.base64String);

      console.log('[OCR] Texte extrait:', rawText);

      // Valider VIN (17 caractères alphanumériques sans I, O, Q)
      const vin = this.validateVIN(rawText);

      return {
        type: 'vin',
        value: vin.valid ? vin.numero : rawText,
        confidence: vin.valid ? 0.95 : 0.3,
        valid: vin.valid,
        rawText,
      };
    } catch (error) {
      console.error('[OCR] ❌ Erreur scan VIN:', error);
      throw error;
    }
  }

  /**
   * Valider VIN
   */
  private validateVIN(text: string): { numero: string; valid: boolean } {
    // Nettoyer (VIN ne contient pas I, O, Q)
    const clean = text.toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g, '');

    // VIN = exactement 17 caractères
    const vinRegex = /[A-HJ-NPR-Z0-9]{17}/;
    const match = clean.match(vinRegex);

    if (match) {
      return {
        numero: match[0],
        valid: true,
      };
    }

    // Si presque 17, prendre plus long segment
    const segments = clean.match(/[A-HJ-NPR-Z0-9]{10,}/g);
    if (segments && segments.length > 0) {
      const longest = segments.sort((a, b) => b.length - a.length)[0];
      return {
        numero: longest,
        valid: longest.length === 17,
      };
    }

    return {
      numero: clean,
      valid: false,
    };
  }

  // ===========================
  // SCAN CODES OBD
  // ===========================

  /**
   * Scanner codes erreur OBD
   */
  async scanOBD(): Promise<OcrResult> {
    console.log('[OCR] 🔧 Scan codes OBD...');

    try {
      const photo = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.Base64,
        source: CameraSource.Camera,
        promptLabelHeader: 'Codes erreur OBD',
      });

      if (!photo.base64String) {
        throw new Error('Pas de données photo');
      }

      const rawText = await this.extractTextFromImage(photo.base64String);

      console.log('[OCR] Texte extrait:', rawText);

      // Extraire codes OBD
      const codes = this.extractOBDCodes(rawText);

      return {
        type: 'obd',
        value: codes.join(', '),
        confidence: codes.length > 0 ? 0.85 : 0.2,
        valid: codes.length > 0,
        rawText,
        alternatives: codes,
      };
    } catch (error) {
      console.error('[OCR] ❌ Erreur scan OBD:', error);
      throw error;
    }
  }

  /**
   * Extraire codes OBD du texte
   */
  private extractOBDCodes(text: string): string[] {
    // Format codes OBD: P0123, C1234, B5678, U0987
    const regex = /[PCBU]\d{4}/gi;
    const matches = text.match(regex);

    if (!matches) return [];

    // Nettoyer et dédupliquer
    const codes = [...new Set(matches.map(c => c.toUpperCase()))];

    console.log('[OCR] Codes OBD détectés:', codes);

    return codes;
  }

  // ===========================
  // SCAN RÉFÉRENCE PIÈCE
  // ===========================

  /**
   * Scanner référence pièce (commodo, etc.)
   */
  async scanReference(): Promise<OcrResult> {
    console.log('[OCR] 🔢 Scan référence pièce...');

    try {
      const photo = await Camera.getPhoto({
        quality: 95,
        allowEditing: false,
        resultType: CameraResultType.Base64,
        source: CameraSource.Camera,
        promptLabelHeader: 'Référence pièce',
      });

      if (!photo.base64String) {
        throw new Error('Pas de données photo');
      }

      const rawText = await this.extractTextFromImage(photo.base64String);

      console.log('[OCR] Texte extrait:', rawText);

      // Extraire références (alphanumérique)
      const references = this.extractReferences(rawText);

      return {
        type: 'piece',
        value: references[0] || rawText,
        confidence: references.length > 0 ? 0.8 : 0.4,
        valid: references.length > 0,
        rawText,
        alternatives: references.slice(1),
      };
    } catch (error) {
      console.error('[OCR] ❌ Erreur scan référence:', error);
      throw error;
    }
  }

  /**
   * Extraire références alphanumérique
   */
  private extractReferences(text: string): string[] {
    // Références typiques: 6239.59, 96530723XT, COM2000, etc.
    const regex = /[A-Z0-9]{4,}(?:[.-][A-Z0-9]+)*/gi;
    const matches = text.match(regex);

    if (!matches) return [];

    // Filtrer (longueur raisonnable 4-20 caractères)
    const filtered = matches
      .filter(ref => ref.length >= 4 && ref.length <= 20)
      .map(ref => ref.toUpperCase());

    // Dédupliquer
    return [...new Set(filtered)];
  }

  // ===========================
  // ML KIT INTEGRATION
  // ===========================

  /**
   * Extraire texte d'une image (ML Kit)
   */
  private async extractTextFromImage(base64: string): Promise<string> {
    try {
      // TODO: Intégrer ML Kit via plugin natif
      // Pour l'instant, mock avec simulation

      console.log('[OCR] Extraction texte avec ML Kit (mock)...');

      // Simuler délai traitement
      await new Promise(resolve => setTimeout(resolve, 500));

      // Mock: retourner texte aléatoire pour tests
      // En prod, ceci sera remplacé par vraie extraction ML Kit
      return 'AB-123-CD'; // Exemple plaque

    } catch (error) {
      console.error('[OCR] Erreur extraction ML Kit:', error);
      throw error;
    }
  }

  /**
   * Scanner texte générique (OCR libre)
   */
  async scanText(): Promise<OcrResult> {
    console.log('[OCR] 📄 Scan texte générique...');

    try {
      const photo = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.Base64,
        source: CameraSource.Camera,
        promptLabelHeader: 'Scanner texte',
      });

      if (!photo.base64String) {
        throw new Error('Pas de données photo');
      }

      const rawText = await this.extractTextFromImage(photo.base64String);

      return {
        type: 'text',
        value: rawText,
        confidence: 0.7,
        valid: rawText.length > 0,
        rawText,
      };
    } catch (error) {
      console.error('[OCR] ❌ Erreur scan texte:', error);
      throw error;
    }
  }

  // ===========================
  // UTILS
  // ===========================

  /**
   * Analyser texte extrait pour auto-détection type
   */
  async autoDetect(base64Image: string): Promise<OcrResult> {
    console.log('[OCR] 🔍 Auto-détection type...');

    const rawText = await this.extractTextFromImage(base64Image);

    // Tenter VIN d'abord (17 caractères exact)
    const vin = this.validateVIN(rawText);
    if (vin.valid) {
      return {
        type: 'vin',
        value: vin.numero,
        confidence: 0.95,
        valid: true,
        rawText,
      };
    }

    // Tenter plaque
    const plaque = this.validatePlaque(rawText);
    if (plaque.valide) {
      return {
        type: 'plaque',
        value: plaque.numero,
        confidence: 0.9,
        valid: true,
        rawText,
      };
    }

    // Tenter codes OBD
    const obdCodes = this.extractOBDCodes(rawText);
    if (obdCodes.length > 0) {
      return {
        type: 'obd',
        value: obdCodes.join(', '),
        confidence: 0.85,
        valid: true,
        rawText,
        alternatives: obdCodes,
      };
    }

    // Tenter références
    const references = this.extractReferences(rawText);
    if (references.length > 0) {
      return {
        type: 'piece',
        value: references[0],
        confidence: 0.7,
        valid: true,
        rawText,
        alternatives: references.slice(1),
      };
    }

    // Texte générique
    return {
      type: 'text',
      value: rawText,
      confidence: 0.5,
      valid: rawText.length > 0,
      rawText,
    };
  }

  /**
   * Obtenir statistiques OCR
   */
  getStats(): {
    totalScans: number;
    byType: Record<string, number>;
    successRate: number;
  } {
    // TODO: Implémenter tracking stats
    return {
      totalScans: 0,
      byType: {},
      successRate: 0,
    };
  }
}

export const aiOcrService = new AIOcrService();
export default aiOcrService;
