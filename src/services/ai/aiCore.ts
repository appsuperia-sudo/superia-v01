/**
 * 🤖 AI CORE SERVICE
 *
 * Interface unifiée pour toutes les capacités IA
 * - Gemini Nano (on-device Android 15)
 * - ML Kit (vision, texte, barcode)
 * - Speech Recognition
 * - Fallback cloud si on-device indisponible
 */

import { Capacitor } from '@capacitor/core';

export interface AIModelInfo {
  name: string;
  type: 'on-device' | 'cloud';
  available: boolean;
  capabilities: string[];
}

export interface AIPromptOptions {
  model?: 'gemini-nano' | 'gemini-pro' | 'auto';
  temperature?: number; // 0-1
  maxTokens?: number;
  systemPrompt?: string;
}

export interface AIPromptResult {
  text: string;
  model: string;
  confidence: number;
  fromCache: boolean;
}

class AICoreService {
  private isNative: boolean = false;
  private geminiNanoAvailable: boolean = false;
  private cache: Map<string, AIPromptResult> = new Map();

  constructor() {
    this.isNative = Capacitor.isNativePlatform();
    this.initialize();
  }

  private async initialize() {
    console.log('[AICore] Initialisation...');

    if (this.isNative) {
      // Vérifier Gemini Nano disponible
      this.geminiNanoAvailable = await this.checkGeminiNano();
      console.log('[AICore] Gemini Nano:', this.geminiNanoAvailable ? '✅ Disponible' : '❌ Non disponible');
    }
  }

  /**
   * Vérifier si Gemini Nano disponible (Android 15)
   */
  private async checkGeminiNano(): Promise<boolean> {
    // TODO: Implémenter check AICore Android 15
    // Pour l'instant, mock false (sera implémenté avec plugin natif)
    return false;
  }

  /**
   * Exécuter prompt IA
   */
  async prompt(text: string, options?: AIPromptOptions): Promise<AIPromptResult> {
    const cacheKey = `${text}_${JSON.stringify(options)}`;

    // Vérifier cache
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey)!;
      console.log('[AICore] ✅ Réponse depuis cache');
      return { ...cached, fromCache: true };
    }

    // Choisir modèle
    const model = this.selectModel(options?.model);

    console.log(`[AICore] Prompt avec ${model}...`);

    let result: AIPromptResult;

    if (model === 'gemini-nano' && this.geminiNanoAvailable) {
      result = await this.promptGeminiNano(text, options);
    } else {
      // Fallback: utiliser logique locale simple
      result = await this.promptFallback(text, options);
    }

    // Mettre en cache
    this.cache.set(cacheKey, result);

    return result;
  }

  /**
   * Sélectionner modèle approprié
   */
  private selectModel(requested?: string): string {
    if (requested === 'gemini-nano' && this.geminiNanoAvailable) {
      return 'gemini-nano';
    }

    if (requested === 'gemini-pro') {
      return 'gemini-pro';
    }

    // Auto: Préférer on-device si disponible
    if (this.geminiNanoAvailable) {
      return 'gemini-nano';
    }

    return 'fallback';
  }

  /**
   * Prompt avec Gemini Nano (on-device)
   */
  private async promptGeminiNano(text: string, options?: AIPromptOptions): Promise<AIPromptResult> {
    // TODO: Implémenter via plugin Android AICore
    console.log('[AICore] Gemini Nano prompt:', text);

    // Mock pour l'instant
    return {
      text: 'Réponse Gemini Nano (mock)',
      model: 'gemini-nano',
      confidence: 0.9,
      fromCache: false,
    };
  }

  /**
   * Fallback logique locale (pas d'IA générative)
   */
  private async promptFallback(text: string, options?: AIPromptOptions): Promise<AIPromptResult> {
    console.log('[AICore] Fallback local');

    // Logique simple basée règles
    const response = this.generateRuleBasedResponse(text);

    return {
      text: response,
      model: 'fallback-rules',
      confidence: 0.6,
      fromCache: false,
    };
  }

  /**
   * Générer réponse basée règles simples
   */
  private generateRuleBasedResponse(text: string): string {
    const lower = text.toLowerCase();

    // Détection urgence
    if (lower.includes('urgent') || lower.includes('panne') || lower.includes('help')) {
      return 'Message urgent détecté. Traitement prioritaire nécessaire.';
    }

    // Détection devis
    if (lower.includes('devis') || lower.includes('prix') || lower.includes('tarif')) {
      return 'Demande de devis identifiée. Proposer estimation rapide.';
    }

    // Détection RDV
    if (lower.includes('rdv') || lower.includes('rendez-vous') || lower.includes('disponibilité')) {
      return 'Demande de rendez-vous. Proposer créneaux disponibles.';
    }

    // Générique
    return 'Message client standard. Réponse courtoise recommandée.';
  }

  /**
   * Analyser sentiment texte
   */
  async analyzeSentiment(text: string): Promise<'positive' | 'neutral' | 'negative'> {
    const lower = text.toLowerCase();

    // Mots négatifs
    const negativeWords = ['problème', 'panne', 'urgent', 'help', 'bug', 'erreur', 'frustré'];
    const negativeCount = negativeWords.filter(word => lower.includes(word)).length;

    // Mots positifs
    const positiveWords = ['merci', 'parfait', 'super', 'excellent', 'bravo', 'content'];
    const positiveCount = positiveWords.filter(word => lower.includes(word)).length;

    if (negativeCount > positiveCount) return 'negative';
    if (positiveCount > negativeCount) return 'positive';
    return 'neutral';
  }

  /**
   * Extraire entités (véhicule, pannes, etc.)
   */
  async extractEntities(text: string): Promise<{
    vehicules: string[];
    pannes: string[];
    localites: string[];
  }> {
    const lower = text.toLowerCase();

    // Modèles véhicules
    const vehiculesPatterns = [
      /peugeot\s*(\d{3})/gi,
      /citro[eë]n\s*(\w+)/gi,
      /206|207|208|307|308|partner|berlingo|picasso|c4|c5/gi,
    ];

    const vehicules: string[] = [];
    vehiculesPatterns.forEach(pattern => {
      const matches = text.match(pattern);
      if (matches) vehicules.push(...matches);
    });

    // Pannes
    const pannesKeywords = [
      'clignotants', 'fixe', 'airbag', 'contacteur', 'essuie-glace', 'klaxon',
      'anti-démarrage', 'esp', 'abs'
    ];

    const pannes = pannesKeywords.filter(panne => lower.includes(panne));

    // Localités (basique)
    const localitesPatterns = /paris|lyon|marseille|toulouse|nice|nantes|bordeaux|lille/gi;
    const localites = text.match(localitesPatterns) || [];

    return {
      vehicules: [...new Set(vehicules)],
      pannes: [...new Set(pannes)],
      localites: [...new Set(localites.map(l => l.toLowerCase()))],
    };
  }

  /**
   * Obtenir infos modèles disponibles
   */
  async getAvailableModels(): Promise<AIModelInfo[]> {
    const models: AIModelInfo[] = [];

    // Gemini Nano (on-device)
    models.push({
      name: 'Gemini Nano',
      type: 'on-device',
      available: this.geminiNanoAvailable,
      capabilities: ['text-generation', 'summarization', 'sentiment-analysis'],
    });

    // Fallback rules
    models.push({
      name: 'Rule-based Fallback',
      type: 'on-device',
      available: true,
      capabilities: ['sentiment-analysis', 'entity-extraction', 'keyword-detection'],
    });

    return models;
  }

  /**
   * Vider cache
   */
  clearCache() {
    this.cache.clear();
    console.log('[AICore] Cache vidé');
  }
}

export const aiCore = new AICoreService();
export default aiCore;
