/**
 * AI VISION SERVICE
 * =================
 * Service de reconnaissance visuelle pour pièces automobiles:
 * - Scan commodo (identifier modèle/référence)
 * - Détection défauts visuels (fissures, brûlures, etc.)
 * - OCR références gravées sur pièces
 * - Classification état pièce (bon/moyen/mauvais)
 *
 * Utilise ML Kit Object Detection + Custom TensorFlow Lite (Phase 3)
 */

import { Capacitor } from '@capacitor/core';
import { Camera } from '@capacitor/camera';
import { supabase } from '@/integrations/supabase/client';
import { aiCore } from './aiCore';
import { aiOcrService } from './aiOcrService';

export interface VisionScanResult {
  id: string;

  // Type détection
  detectionType: 'commodo' | 'piece' | 'defaut';

  // Résultat principal
  detected: boolean;
  confidence: number;

  // Détails commodo
  commodoInfo?: {
    marque?: string; // Peugeot, Citroën, etc.
    modele?: string; // 206, 307, C4, etc.
    reference?: string; // Référence pièce
    generation?: string; // Phase 1, Phase 2, etc.
  };

  // Défauts détectés
  defauts?: {
    type: 'fissure' | 'brulure' | 'cassure' | 'usure' | 'oxydation';
    severity: 'leger' | 'moyen' | 'grave';
    location: string; // Description localisation
    confidence: number;
  }[];

  // État général pièce
  etatGeneral?: {
    note: number; // 0-10
    reparable: boolean;
    commentaire: string;
  };

  // Image source
  imageUrl: string;
  imagePath?: string;

  // Méta
  scannedAt: Date;
}

export interface ScanOptions {
  detectionType?: 'auto' | 'commodo' | 'defaut';
  saveToIntervention?: string; // intervention_id
  saveToClient?: string; // client_id
}

class AiVisionService {
  private isNative: boolean;
  private mlKitAvailable: boolean = false;

  constructor() {
    this.isNative = Capacitor.isNativePlatform();
    this.checkMLKitAvailability();
  }

  /**
   * SCAN PIÈCE (workflow complet)
   */
  async scanPiece(options: ScanOptions = {}): Promise<VisionScanResult> {
    try {
      console.log('📸 Démarrage scan pièce...');

      // 1. Prendre photo
      const photo = await this.takePhoto();

      // 2. Détection auto type si nécessaire
      let detectionType = options.detectionType === 'auto' || !options.detectionType
        ? await this.autoDetectType(photo.base64String!)
        : (options.detectionType as 'commodo' | 'defaut');

      // 3. Analyser selon type
      let result: VisionScanResult;

      if (detectionType === 'commodo') {
        result = await this.detectCommodo(photo.base64String!, photo.webPath!);
      } else {
        result = await this.detectDefauts(photo.base64String!, photo.webPath!);
      }

      // 4. Sauvegarder en DB
      await this.saveScanResult(result, options);

      console.log('✅ Scan terminé:', result.detected ? 'Détecté' : 'Non détecté');

      return result;

    } catch (error) {
      console.error('Erreur scan pièce:', error);

      // Fallback
      return {
        id: crypto.randomUUID(),
        detectionType: 'piece',
        detected: false,
        confidence: 0,
        imageUrl: '',
        scannedAt: new Date()
      };
    }
  }

  /**
   * DÉTECTER COMMODO
   */
  private async detectCommodo(
    base64Image: string,
    imagePath: string
  ): Promise<VisionScanResult> {

    console.log('🔍 Détection commodo...');

    // 1. OCR pour extraire références gravées
    const ocrResult = await aiOcrService.scanReference(base64Image);

    // 2. ML Kit Object Detection (si disponible)
    // Note: Nécessite modèle custom TensorFlow Lite pour commodos (Phase 3)
    // Pour l'instant, utilisation règles + IA générale

    // 3. Analyse avec IA générale
    const aiPrompt = `Analyse cette image d'une pièce automobile (commodo).
Détermine si c'est bien un commodo et extrais les informations:

Indices visuels:
- Commodo = pièce en plastique noire avec levier, boutons, connecteurs
- Souvent marqué avec logo constructeur (lion Peugeot, chevrons Citroën, etc.)
- Références gravées/imprimées sur le dessus ou dessous

Réponds JSON:
{
  "isCommodo": true/false,
  "confidence": 0-1,
  "marque": "Peugeot | Citroën | DS | Opel | autre",
  "modele": "206 | 307 | C4 | etc.",
  "reference": "référence si visible",
  "generation": "Phase 1 | Phase 2 | etc. si connu"
}`;

    let commodoInfo: VisionScanResult['commodoInfo'] = {};
    let detected = false;
    let confidence = 0;

    try {
      const aiResult = await aiCore.prompt(aiPrompt, {
        temperature: 0.3,
        maxTokens: 200
      });

      const parsed = this.parseJSON(aiResult.text);

      if (parsed) {
        detected = parsed.isCommodo === true;
        confidence = parsed.confidence || 0.5;
        commodoInfo = {
          marque: parsed.marque !== 'autre' ? parsed.marque : undefined,
          modele: parsed.modele,
          reference: parsed.reference || ocrResult.text, // Priorité OCR
          generation: parsed.generation
        };
      }
    } catch (error) {
      console.warn('IA detection failed, using OCR only');
      // Fallback OCR
      if (ocrResult.detected && ocrResult.confidence > 0.6) {
        detected = true;
        confidence = ocrResult.confidence;
        commodoInfo.reference = ocrResult.text;
      }
    }

    // 4. Évaluer état général
    const etatGeneral = await this.evaluateCondition(base64Image);

    return {
      id: crypto.randomUUID(),
      detectionType: 'commodo',
      detected,
      confidence,
      commodoInfo,
      etatGeneral,
      imageUrl: imagePath,
      imagePath,
      scannedAt: new Date()
    };
  }

  /**
   * DÉTECTER DÉFAUTS
   */
  private async detectDefauts(
    base64Image: string,
    imagePath: string
  ): Promise<VisionScanResult> {

    console.log('🔍 Détection défauts...');

    // Utiliser IA pour détecter anomalies visuelles
    const aiPrompt = `Analyse cette image d'une pièce automobile pour détecter les DÉFAUTS VISUELS.

Recherche:
- Fissures (lignes, craquelures dans plastique)
- Brûlures (traces noires, plastique fondu)
- Cassures (morceaux manquants, plastique brisé)
- Usure excessive (surface abîmée, texte effacé)
- Oxydation (traces rouille sur connecteurs métal)

Pour chaque défaut trouvé, indique:
- Type
- Sévérité (leger/moyen/grave)
- Localisation (ex: "levier gauche", "connecteur bas", etc.)
- Confiance détection

Réponds JSON:
{
  "defauts": [
    {
      "type": "fissure | brulure | cassure | usure | oxydation",
      "severity": "leger | moyen | grave",
      "location": "description",
      "confidence": 0-1
    }
  ],
  "etatGeneral": {
    "note": 0-10,
    "reparable": true/false,
    "commentaire": "résumé état"
  }
}`;

    let defauts: VisionScanResult['defauts'] = [];
    let etatGeneral: VisionScanResult['etatGeneral'] | undefined;

    try {
      const aiResult = await aiCore.prompt(aiPrompt, {
        temperature: 0.3,
        maxTokens: 300
      });

      const parsed = this.parseJSON(aiResult.text);

      if (parsed) {
        defauts = parsed.defauts || [];
        etatGeneral = parsed.etatGeneral;
      }
    } catch (error) {
      console.warn('IA defaut detection failed');
    }

    const detected = defauts.length > 0;
    const confidence = detected
      ? defauts.reduce((sum, d) => sum + d.confidence, 0) / defauts.length
      : 0;

    return {
      id: crypto.randomUUID(),
      detectionType: 'defaut',
      detected,
      confidence,
      defauts,
      etatGeneral,
      imageUrl: imagePath,
      imagePath,
      scannedAt: new Date()
    };
  }

  /**
   * ÉVALUER ÉTAT GÉNÉRAL PIÈCE
   */
  private async evaluateCondition(
    base64Image: string
  ): Promise<VisionScanResult['etatGeneral']> {

    const aiPrompt = `Évalue l'état général de cette pièce automobile (commodo) sur 10.

Critères:
- 10: Comme neuf, aucun défaut visible
- 8-9: Très bon état, traces légères d'usage
- 6-7: Bon état, usure normale
- 4-5: État moyen, usure marquée mais fonctionnel
- 2-3: Mauvais état, défauts visibles
- 0-1: Très mauvais état, pièce cassée/inutilisable

Réponds JSON:
{
  "note": 0-10,
  "reparable": true/false,
  "commentaire": "résumé bref (max 50 caractères)"
}`;

    try {
      const aiResult = await aiCore.prompt(aiPrompt, {
        temperature: 0.3,
        maxTokens: 100
      });

      const parsed = this.parseJSON(aiResult.text);

      if (parsed && typeof parsed.note === 'number') {
        return {
          note: Math.min(10, Math.max(0, parsed.note)),
          reparable: parsed.reparable !== false,
          commentaire: parsed.commentaire || 'État évalué par IA'
        };
      }
    } catch (error) {
      console.warn('Condition evaluation failed');
    }

    // Fallback
    return {
      note: 5,
      reparable: true,
      commentaire: 'État non évalué'
    };
  }

  /**
   * AUTO-DÉTECTION TYPE SCAN
   */
  private async autoDetectType(base64Image: string): Promise<'commodo' | 'defaut'> {
    // Simple heuristique:
    // - Si image contient texte/références visible → commodo (identification)
    // - Si image gros plan avec détails → defaut (inspection)

    // Pour l'instant, retourner 'commodo' par défaut
    // TODO: Améliorer avec ML Kit image labeling

    return 'commodo';
  }

  /**
   * PRENDRE PHOTO
   */
  private async takePhoto(): Promise<{ base64String: string; webPath: string }> {
    try {
      const photo = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: 'Base64',
        source: 'camera', // Toujours appareil photo
        saveToGallery: false
      });

      return {
        base64String: photo.base64String || '',
        webPath: photo.webPath || ''
      };

    } catch (error) {
      console.error('Erreur capture photo:', error);
      throw error;
    }
  }

  /**
   * SAUVEGARDER RÉSULTAT
   */
  private async saveScanResult(
    result: VisionScanResult,
    options: ScanOptions
  ): Promise<void> {
    try {
      // Uploader image vers Supabase Storage si chemin local
      let imageUrl = result.imageUrl;

      if (result.imagePath && result.imagePath.startsWith('file://')) {
        // TODO: Upload vers Supabase Storage
        // const uploaded = await this.uploadImage(result.imagePath);
        // imageUrl = uploaded.publicUrl;
        console.log('⚠️ Upload image Supabase pas encore implémenté');
      }

      // Sauvegarder scan en DB
      await supabase.from('vision_scans').insert({
        id: result.id,
        detection_type: result.detectionType,
        detected: result.detected,
        confidence: result.confidence,

        // Commodo info
        commodo_marque: result.commodoInfo?.marque,
        commodo_modele: result.commodoInfo?.modele,
        commodo_reference: result.commodoInfo?.reference,
        commodo_generation: result.commodoInfo?.generation,

        // Défauts (JSON)
        defauts: result.defauts || [],

        // État général
        etat_note: result.etatGeneral?.note,
        etat_reparable: result.etatGeneral?.reparable,
        etat_commentaire: result.etatGeneral?.commentaire,

        // Image
        image_url: imageUrl,

        // Relations
        intervention_id: options.saveToIntervention,
        client_id: options.saveToClient,

        created_at: result.scannedAt.toISOString()
      });

      console.log('💾 Scan sauvegardé');

    } catch (error) {
      console.error('Erreur sauvegarde scan:', error);
    }
  }

  /**
   * RÉCUPÉRER SCANS INTERVENTION
   */
  async getScansForIntervention(interventionId: string): Promise<VisionScanResult[]> {
    try {
      const { data, error } = await supabase
        .from('vision_scans')
        .select('*')
        .eq('intervention_id', interventionId)
        .order('created_at', { ascending: false });

      if (error || !data) return [];

      return data.map(scan => this.mapFromDB(scan));

    } catch (error) {
      console.error('Erreur récupération scans:', error);
      return [];
    }
  }

  /**
   * HELPERS
   */
  private async checkMLKitAvailability(): Promise<void> {
    if (!this.isNative) {
      this.mlKitAvailable = false;
      return;
    }

    // TODO: Vérifier si ML Kit disponible sur device
    // Pour l'instant, assumé disponible sur Android 15
    this.mlKitAvailable = true;
  }

  private parseJSON(text: string): any {
    try {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) return null;
      return JSON.parse(jsonMatch[0]);
    } catch {
      return null;
    }
  }

  private mapFromDB(data: any): VisionScanResult {
    return {
      id: data.id,
      detectionType: data.detection_type,
      detected: data.detected,
      confidence: data.confidence,
      commodoInfo: data.commodo_marque ? {
        marque: data.commodo_marque,
        modele: data.commodo_modele,
        reference: data.commodo_reference,
        generation: data.commodo_generation
      } : undefined,
      defauts: data.defauts || [],
      etatGeneral: data.etat_note !== undefined ? {
        note: data.etat_note,
        reparable: data.etat_reparable,
        commentaire: data.etat_commentaire
      } : undefined,
      imageUrl: data.image_url,
      scannedAt: new Date(data.created_at)
    };
  }
}

export const aiVisionService = new AiVisionService();
