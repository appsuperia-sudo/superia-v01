/**
 * 🤖 Service Perplexity Pro IA - VERSION ULTRA AVANCÉE
 * Intelligence artificielle de pointe pour SUPERIA
 * Features: Multi-model, Caching, Context-aware, Predictive Analytics
 * Budget: 5€/mois avec monitoring strict
 */

import { apiMonitoring } from './apiMonitoringService';

const PERPLEXITY_API_KEY = import.meta.env.VITE_PERPLEXITY_API_KEY;
const PERPLEXITY_API_URL = 'https://api.perplexity.ai/chat/completions';

if (!PERPLEXITY_API_KEY) {
  console.warn('⚠️ VITE_PERPLEXITY_API_KEY non définie');
}

// Cache pour optimiser les requêtes répétitives
interface CacheEntry {
  response: string;
  timestamp: number;
  ttl: number; // Time to live en ms
}

const responseCache = new Map<string, CacheEntry>();

// Modèles disponibles avec leurs capacités (UPDATED 2025-01)
export const PERPLEXITY_MODELS = {
  SONAR_PRO: 'sonar-pro', // Modèle Pro avec recherche web (remplace sonar-large-online)
  SONAR_SMALL: 'llama-3.1-sonar-small-128k-online', // Rapide, économique
  SONAR_HUGE: 'llama-3.1-sonar-huge-128k-online', // Ultra puissant
  LLAMA_70B: 'llama-3.1-70b-instruct', // Offline, rapide
  LLAMA_8B: 'llama-3.1-8b-instruct', // Ultra rapide, offline
} as const;

export interface PerplexityMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface PerplexityResponse {
  id: string;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

class PerplexityService {
  private apiKey: string;
  private requestCount: number = 0;
  private lastRequestTime: number = 0;

  constructor() {
    this.apiKey = PERPLEXITY_API_KEY || '';
  }

  /**
   * Génère une clé de cache unique
   */
  private getCacheKey(messages: PerplexityMessage[], model: string): string {
    return `${model}:${JSON.stringify(messages)}`;
  }

  /**
   * Récupère depuis le cache si disponible
   */
  private getFromCache(key: string): string | null {
    const cached = responseCache.get(key);
    if (!cached) return null;

    const now = Date.now();
    if (now - cached.timestamp > cached.ttl) {
      responseCache.delete(key);
      return null;
    }

    console.log('💾 Cache hit:', key.substring(0, 50) + '...');
    return cached.response;
  }

  /**
   * Sauvegarde dans le cache - TTL augmenté pour économiser budget
   */
  private saveToCache(key: string, response: string, ttl: number = 86400000): void {
    responseCache.set(key, {
      response,
      timestamp: Date.now(),
      ttl, // 24h par défaut au lieu de 5min
    });
  }

  /**
   * Rate limiting basique
   */
  private async rateLimit(): Promise<void> {
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;

    // Max 10 requêtes/seconde
    if (timeSinceLastRequest < 100) {
      await new Promise(resolve => setTimeout(resolve, 100 - timeSinceLastRequest));
    }

    this.lastRequestTime = Date.now();
    this.requestCount++;
  }

  /**
   * Appel IA Perplexity Pro avec cache et rate limiting
   */
  async chat(
    messages: PerplexityMessage[],
    model = PERPLEXITY_MODELS.SONAR_PRO,
    options: {
      useCache?: boolean;
      cacheTTL?: number;
      temperature?: number;
      maxTokens?: number;
    } = {}
  ): Promise<string> {
    if (!this.apiKey) {
      throw new Error('Clé API Perplexity non configurée');
    }

    const {
      useCache = true,
      cacheTTL = 86400000, // 24h par défaut
      temperature = 0.7,
      maxTokens = 2000,
    } = options;

    const startTime = Date.now();

    // Vérifier le cache d'abord
    if (useCache) {
      const cacheKey = this.getCacheKey(messages, model);
      const cached = this.getFromCache(cacheKey);
      if (cached) {
        // Enregistrer hit cache dans monitoring
        apiMonitoring.recordApiCall({
          model,
          promptTokens: 0,
          completionTokens: 0,
          totalTokens: 0,
          cached: true,
          endpoint: 'chat',
          duration: Date.now() - startTime,
        });
        return cached;
      }
    }

    // 💰 VÉRIFIER BUDGET AVANT APPEL
    if (!apiMonitoring.canMakeApiCall()) {
      const stats = apiMonitoring.getStats();
      console.error('🚫 BUDGET PERPLEXITY DÉPASSÉ:', stats.budgetUsagePercent.toFixed(1) + '%');
      throw new Error(`Budget API dépassé (${stats.budgetUsagePercent.toFixed(1)}%). Utilisez le cache ou attendez le mois prochain.`);
    }

    console.log('🤖 Perplexity - Requête:', messages.length, 'messages, model:', model);

    // Rate limiting
    await this.rateLimit();

    try {
      const response = await fetch(PERPLEXITY_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages,
          temperature,
          max_tokens: maxTokens,
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        console.error('❌ Perplexity erreur:', response.status, error);
        throw new Error(`Erreur API Perplexity: ${response.status}`);
      }

      const data: PerplexityResponse = await response.json();
      const answer = data.choices[0]?.message?.content || '';

      console.log('✅ Perplexity réponse:', answer.substring(0, 100) + '...');
      console.log('📊 Tokens utilisés:', data.usage.total_tokens);

      // 📊 ENREGISTRER APPEL DANS MONITORING
      apiMonitoring.recordApiCall({
        model,
        promptTokens: data.usage.prompt_tokens,
        completionTokens: data.usage.completion_tokens,
        totalTokens: data.usage.total_tokens,
        cached: false,
        endpoint: 'chat',
        duration: Date.now() - startTime,
      });

      // Sauvegarder en cache
      if (useCache) {
        const cacheKey = this.getCacheKey(messages, model);
        this.saveToCache(cacheKey, answer, cacheTTL);
      }

      return answer;
    } catch (error) {
      console.error('❌ Perplexity erreur:', error);
      throw error;
    }
  }

  /**
   * Analyser problème intervention et suggérer diagnostic
   */
  async analyzerProbleme(
    problemeReporte: string,
    vehiculeInfo: { marque: string; modele: string; annee: number }
  ): Promise<{
    diagnostic: string;
    gravite: 'simple' | 'complexe';
    piecesProbables: string[];
    dureeEstimee: number;
    conseils: string[];
  }> {
    console.log('🔍 Analyse problème:', problemeReporte);

    const systemPrompt = `Tu es un expert en réparation de commodos automobiles COM2000 Stellantis (Peugeot, Citroën, DS, Opel).
Analyse le problème rapporté et fournis un diagnostic précis.
Réponds UNIQUEMENT en JSON valide avec cette structure:
{
  "diagnostic": "description du diagnostic",
  "gravite": "simple" ou "complexe",
  "piecesProbables": ["pièce1", "pièce2"],
  "dureeEstimee": nombre_heures,
  "conseils": ["conseil1", "conseil2"]
}`;

    const userPrompt = `Véhicule: ${vehiculeInfo.marque} ${vehiculeInfo.modele} ${vehiculeInfo.annee}
Problème rapporté: ${problemeReporte}

Analyse ce problème de commodo et fournis ton diagnostic.`;

    const response = await this.chat([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ]);

    try {
      // Extraire JSON de la réponse
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('Pas de JSON dans la réponse');

      const result = JSON.parse(jsonMatch[0]);
      console.log('✅ Diagnostic IA:', result);
      return result;
    } catch (error) {
      console.error('❌ Erreur parsing réponse IA:', error);
      // Fallback
      return {
        diagnostic: response.substring(0, 200),
        gravite: problemeReporte.toLowerCase().includes('airbag') || problemeReporte.toLowerCase().includes('esp') ? 'complexe' : 'simple',
        piecesProbables: [],
        dureeEstimee: 1.5,
        conseils: [],
      };
    }
  }

  /**
   * Suggérer réponse SMS client
   */
  async genererReponseSMS(contexte: {
    clientNom: string;
    probleme: string;
    statut: string;
    derniersMessages?: string[];
  }): Promise<string> {
    console.log('💬 Génération SMS pour:', contexte.clientNom);

    const systemPrompt = `Tu es Johann, artisan réparateur de commodos COM2000.
Génère un SMS professionnel, courtois et concis (max 160 caractères).
Utilise un ton amical mais pro. Pas d'emojis excessifs.`;

    const userPrompt = `Client: ${contexte.clientNom}
Problème: ${contexte.probleme}
Statut actuel: ${contexte.statut}
${contexte.derniersMessages ? `Derniers échanges: ${contexte.derniersMessages.join('\n')}` : ''}

Génère un SMS d'update pour le client.`;

    const sms = await this.chat([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ]);

    // Limiter à 160 caractères
    return sms.substring(0, 160).trim();
  }

  /**
   * Analyser image/document (OCR + analyse)
   */
  async analyzerImage(imageUrl: string, contexte: string): Promise<{
    texteExtrait: string;
    analyse: string;
    problemeIdentifie?: string;
  }> {
    console.log('📷 Analyse image:', imageUrl);

    const systemPrompt = `Tu es un expert en diagnostic automobile.
Analyse l'image fournie et extrais les informations pertinentes.
Si c'est une photo de commodo, identifie le problème visible.`;

    const userPrompt = `Contexte: ${contexte}
Analyse cette image et fournis:
1. Le texte visible (OCR)
2. Ton analyse technique
3. Le problème identifié si applicable

Réponds en JSON:
{
  "texteExtrait": "texte visible",
  "analyse": "ton analyse",
  "problemeIdentifie": "problème si détecté"
}`;

    // Note: Perplexity ne supporte pas les images directement
    // On utilise un service OCR externe puis on analyse
    console.warn('⚠️ Analyse image nécessite OCR externe (non implémenté)');

    return {
      texteExtrait: '',
      analyse: 'Analyse image non disponible actuellement',
      problemeIdentifie: undefined,
    };
  }

  /**
   * Assistant conversationnel général
   */
  async assistant(question: string, contexte?: unknown): Promise<string> {
    console.log('💡 Assistant IA - Question:', question.substring(0, 50) + '...');

    const systemPrompt = `Tu es l'assistant IA de SUPERIA, application de gestion pour artisan réparateur de commodos COM2000.
Tu aides Johann à gérer son activité: clients, interventions, stock, factures.
Réponds de manière concise et professionnelle.`;

    const contextInfo = contexte ? `\n\nContexte: ${JSON.stringify(contexte, null, 2)}` : '';

    const response = await this.chat([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: question + contextInfo },
    ]);

    return response;
  }

  /**
   * 📱 Identification Multi-Plateforme & Détection de Spam
   * Cherche le numéro sur le web (annuaires, forums de spam, sites pro)
   */
  async lookupPhoneNumber(phoneNumber: string): Promise<{
    name?: string;
    type: 'pro' | 'perso' | 'spam' | 'inconnu';
    spamScore: number; // 0 à 100
    description?: string;
    location?: string;
    tags?: string[];
  }> {
    console.log('📱 Perplexity Lookup - Numéro:', phoneNumber);

    const systemPrompt = `Tu es un expert en identification d'appels et détection de spam.
Ton rôle est de chercher sur le web (annuaires, sites de signalement de spam, réseaux sociaux, sites d'entreprises) des informations sur un numéro de téléphone.
Analyse si c'est un numéro légitime (entreprise, artisan), un numéro privé, ou un numéro de spam/démarchage.

Réponds UNIQUEMENT en JSON valide avec cette structure:
{
  "name": "Nom de l'entreprise ou personne (si trouvé)",
  "type": "pro" | "perso" | "spam" | "inconnu",
  "spamScore": 0-100,
  "description": "Bref résumé de l'identification (ex: Garage Peugeot à Paris, ou Démarchage assurance)",
  "location": "Ville ou région si détectée",
  "tags": ["fiable", "démarchage", "arnaque", "garage", "client", etc]
}`;

    const userPrompt = `Recherche des informations sur le numéro de téléphone: ${phoneNumber}
Cherche sur les annuaires inversés, les sites comme PagesJaunes, Tellows, Dois-je-répondre, et les réseaux sociaux.`;

    try {
      const response = await this.chat(
        [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        PERPLEXITY_MODELS.SONAR_PRO, // Utilise impérativement la recherche web
        { 
          useCache: true, 
          cacheTTL: 604800000, // Cache 7 jours pour les numéros
          maxTokens: 500 
        }
      );

      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON');
      
      const result = JSON.parse(jsonMatch[0]);
      console.log('✅ Résultat Lookup IA:', result);
      return result;
    } catch (error) {
      console.error('❌ Erreur Lookup IA:', error);
      return { type: 'inconnu', spamScore: 0 };
    }
  }

  /**
   * Suggérer optimisations business
   */
  async suggererOptimisations(stats: {
    nbClients: number;
    nbInterventions: number;
    caTotal: number;
    stockFaible: number;
    facturesEnRetard: number;
  }): Promise<string[]> {
    console.log('📊 Analyse business - Stats:', stats);

    const systemPrompt = `Tu es un consultant business pour artisan.
Analyse les statistiques et suggère 3-5 optimisations concrètes et actionnables.
Réponds en JSON array de strings.`;

    const userPrompt = `Statistiques activité:
- ${stats.nbClients} clients
- ${stats.nbInterventions} interventions
- ${stats.caTotal}€ CA total
- ${stats.stockFaible} pièces en stock faible
- ${stats.facturesEnRetard} factures en retard

Suggère des optimisations business.`;

    try {
      const response = await this.chat([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ]);

      try {
        const suggestions = JSON.parse(response);
        return Array.isArray(suggestions) ? suggestions : [String(response)];
      } catch {
        // En cas d'erreur parsing JSON, retourner response comme string
        return [String(response)];
      }
    } catch (error) {
      // En cas d'erreur API (400, 401, etc), retourner array vide
      console.error('❌ suggererOptimisations - Erreur API:', error);
      return [];
    }
  }

  /**
   * 🎯 NOUVELLES FONCTIONNALITÉS AVANCÉES
   */

  /**
   * Analyse prédictive du churn client
   */
  async predictClientChurn(clientData: {
    id: string;
    nom: string;
    derniereIntervention: Date;
    nbInterventions: number;
    caTotal: number;
    delaiMoyenPaiement: number;
    tauxAnnulation: number;
  }): Promise<{
    riskScore: number; // 0-100
    riskLevel: 'low' | 'medium' | 'high';
    reasons: string[];
    recommendations: string[];
  }> {
    console.log('🎯 Analyse churn pour:', clientData.nom);

    const daysSinceLastIntervention = Math.floor(
      (Date.now() - clientData.derniereIntervention.getTime()) / (1000 * 60 * 60 * 24)
    );

    const systemPrompt = `Tu es un expert en analyse prédictive de churn client.
Analyse les données et estime le risque de perte du client.
Réponds en JSON avec cette structure exacte:
{
  "riskScore": number (0-100),
  "riskLevel": "low" | "medium" | "high",
  "reasons": ["raison1", "raison2"],
  "recommendations": ["action1", "action2"]
}`;

    const userPrompt = `Client: ${clientData.nom}
- Dernière intervention: ${daysSinceLastIntervention} jours
- Nombre total interventions: ${clientData.nbInterventions}
- CA total: ${clientData.caTotal}€
- Délai moyen paiement: ${clientData.delaiMoyenPaiement} jours
- Taux annulation: ${clientData.tauxAnnulation}%

Analyse le risque de churn.`;

    const response = await this.chat(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      PERPLEXITY_MODELS.LLAMA_70B
    );

    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON');
      return JSON.parse(jsonMatch[0]);
    } catch {
      return {
        riskScore: daysSinceLastIntervention > 90 ? 75 : 25,
        riskLevel: daysSinceLastIntervention > 90 ? 'high' : 'low',
        reasons: [`${daysSinceLastIntervention} jours sans intervention`],
        recommendations: ['Contacter le client'],
      };
    }
  }

  /**
   * Prédiction du CA futur
   */
  async forecastRevenue(historicalData: {
    month: string;
    revenue: number;
    interventions: number;
  }[]): Promise<{
    nextMonth: { revenue: number; confidence: number };
    next3Months: { revenue: number; confidence: number };
    trends: string[];
  }> {
    console.log('📊 Prévision CA - Données:', historicalData.length, 'mois');

    const systemPrompt = `Tu es un expert en prévisions financières.
Analyse l'historique et prédis le CA futur.
Réponds en JSON:
{
  "nextMonth": { "revenue": number, "confidence": number (0-100) },
  "next3Months": { "revenue": number, "confidence": number },
  "trends": ["trend1", "trend2"]
}`;

    const dataStr = historicalData
      .map(d => `${d.month}: ${d.revenue}€ (${d.interventions} interv.)`)
      .join('\n');

    const response = await this.chat(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Historique:\n${dataStr}\n\nPrédis le CA futur.` },
      ],
      PERPLEXITY_MODELS.LLAMA_70B
    );

    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON');
      return JSON.parse(jsonMatch[0]);
    } catch {
      const avgRevenue = historicalData.reduce((sum, d) => sum + d.revenue, 0) / historicalData.length;
      return {
        nextMonth: { revenue: avgRevenue, confidence: 60 },
        next3Months: { revenue: avgRevenue * 3, confidence: 50 },
        trends: ['Stabilité observée'],
      };
    }
  }

  /**
   * Optimisation du stock intelligent
   */
  async optimizeInventory(stockData: {
    pieceId: string;
    nom: string;
    quantite: number;
    seuil: number;
    coutUnitaire: number;
    utilisationMoyenne: number; // par mois
    delaiApprovisionnement: number; // en jours
  }[]): Promise<{
    recommendations: Array<{
      pieceId: string;
      action: 'commander' | 'surveiller' | 'ok';
      quantite?: number;
      raison: string;
      urgence: 'high' | 'medium' | 'low';
    }>;
    totalCost: number;
    savingsOpportunity: number;
  }> {
    console.log('📦 Optimisation stock -', stockData.length, 'pièces');

    const systemPrompt = `Tu es un expert en gestion de stock.
Analyse et recommande les actions pour optimiser.
Réponds en JSON:
{
  "recommendations": [
    {
      "pieceId": "id",
      "action": "commander" | "surveiller" | "ok",
      "quantite": number (si commander),
      "raison": "explication",
      "urgence": "high" | "medium" | "low"
    }
  ],
  "totalCost": number,
  "savingsOpportunity": number
}`;

    const dataStr = stockData
      .map(p => `${p.nom}: ${p.quantite} (seuil ${p.seuil}, usage ${p.utilisationMoyenne}/mois)`)
      .join('\n');

    const response = await this.chat(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Stock actuel:\n${dataStr}\n\nRecommande les actions.` },
      ],
      PERPLEXITY_MODELS.LLAMA_70B
    );

    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON');
      return JSON.parse(jsonMatch[0]);
    } catch {
      const recommendations = stockData
        .filter(p => p.quantite <= p.seuil)
        .map(p => ({
          pieceId: p.pieceId,
          action: 'commander' as const,
          quantite: Math.ceil(p.utilisationMoyenne * 2),
          raison: 'Stock en dessous du seuil',
          urgence: 'high' as const,
        }));

      return {
        recommendations,
        totalCost: recommendations.reduce((sum, r) => sum + (r.quantite || 0), 0),
        savingsOpportunity: 0,
      };
    }
  }

  /**
   * Recommandations de prix intelligent
   */
  async suggestPricing(service: {
    type: string;
    dureeEstimee: number;
    piecesCout: number;
    difficulte: 'simple' | 'moyen' | 'complexe';
    concurrence?: { min: number; max: number; moyen: number };
  }): Promise<{
    prixRecommande: number;
    fourchette: { min: number; max: number };
    justification: string;
    margeEstimee: number;
  }> {
    console.log('💰 Suggestion prix pour:', service.type);

    const systemPrompt = `Tu es un expert en tarification de services automobiles.
Recommande un prix optimal basé sur les coûts et le marché.
Réponds en JSON:
{
  "prixRecommande": number,
  "fourchette": { "min": number, "max": number },
  "justification": "explication",
  "margeEstimee": number
}`;

    const userPrompt = `Service: ${service.type}
- Durée: ${service.dureeEstimee}h
- Coût pièces: ${service.piecesCout}€
- Difficulté: ${service.difficulte}
${service.concurrence ? `- Prix marché: ${service.concurrence.moyen}€ (${service.concurrence.min}-${service.concurrence.max}€)` : ''}

Recommande le prix optimal.`;

    const response = await this.chat(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      PERPLEXITY_MODELS.LLAMA_70B
    );

    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON');
      return JSON.parse(jsonMatch[0]);
    } catch {
      const tauxHoraire = 50;
      const coutTotal = service.piecesCout + service.dureeEstimee * tauxHoraire;
      const prixRecommande = Math.round(coutTotal * 1.5);

      return {
        prixRecommande,
        fourchette: {
          min: Math.round(prixRecommande * 0.85),
          max: Math.round(prixRecommande * 1.15),
        },
        justification: `Basé sur ${service.dureeEstimee}h + pièces ${service.piecesCout}€ avec marge 50%`,
        margeEstimee: 50,
      };
    }
  }

  /**
   * Analyse de sentiment client
   */
  async analyzeClientSentiment(interactions: {
    type: 'sms' | 'email' | 'appel' | 'avis';
    contenu: string;
    date: Date;
  }[]): Promise<{
    sentiment: 'positive' | 'neutral' | 'negative';
    score: number; // -100 à 100
    themes: string[];
    alertes: string[];
  }> {
    console.log('😊 Analyse sentiment -', interactions.length, 'interactions');

    const systemPrompt = `Tu es un expert en analyse de sentiment client.
Analyse les interactions et détermine le sentiment global.
Réponds en JSON:
{
  "sentiment": "positive" | "neutral" | "negative",
  "score": number (-100 à 100),
  "themes": ["theme1", "theme2"],
  "alertes": ["alerte1"] (si problèmes détectés)
}`;

    const interactionsStr = interactions
      .map(i => `[${i.type}] ${i.contenu.substring(0, 100)}`)
      .join('\n');

    const response = await this.chat(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Interactions:\n${interactionsStr}\n\nAnalyse le sentiment.` },
      ],
      PERPLEXITY_MODELS.LLAMA_70B
    );

    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON');
      return JSON.parse(jsonMatch[0]);
    } catch {
      return {
        sentiment: 'neutral',
        score: 0,
        themes: [],
        alertes: [],
      };
    }
  }

  /**
   * Génération de rapport automatique
   */
  async generateReport(type: 'daily' | 'weekly' | 'monthly', data: unknown): Promise<{
    titre: string;
    resume: string;
    sections: Array<{
      titre: string;
      contenu: string;
      metriques?: Record<string, number | string>;
    }>;
    recommandations: string[];
  }> {
    console.log('📄 Génération rapport:', type);

    const systemPrompt = `Tu es un expert en reporting business.
Génère un rapport professionnel et actionnable.
Réponds en JSON avec sections structurées.`;

    const userPrompt = `Type de rapport: ${type}
Données: ${JSON.stringify(data, null, 2)}

Génère un rapport complet avec analyse et recommandations.`;

    const response = await this.chat(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      PERPLEXITY_MODELS.SONAR_PRO,
      { maxTokens: 3000 }
    );

    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON');
      return JSON.parse(jsonMatch[0]);
    } catch {
      return {
        titre: `Rapport ${type}`,
        resume: response.substring(0, 200),
        sections: [
          {
            titre: 'Vue d\'ensemble',
            contenu: response,
          },
        ],
        recommandations: [],
      };
    }
  }

  /**
   * Analyse des tendances du marché
   */
  async analyzeMarketTrends(secteur: string = 'réparation automobile'): Promise<{
    tendances: string[];
    opportunites: string[];
    menaces: string[];
    recommendations: string[];
  }> {
    console.log('📈 Analyse tendances marché:', secteur);

    const systemPrompt = `Tu es un analyste de marché expert.
Analyse les tendances actuelles et futures du secteur.
Réponds en JSON:
{
  "tendances": ["tendance1", "tendance2"],
  "opportunites": ["opportunité1", "opportunité2"],
  "menaces": ["menace1", "menace2"],
  "recommendations": ["action1", "action2"]
}`;

    const response = await this.chat(
      [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: `Analyse les tendances du secteur: ${secteur}\nFocus sur les petits artisans et indépendants.`,
        },
      ],
      PERPLEXITY_MODELS.SONAR_PRO // Utilise la recherche web
    );

    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON');
      return JSON.parse(jsonMatch[0]);
    } catch {
      return {
        tendances: ['Digitalisation croissante', 'Demande de services rapides'],
        opportunites: ['Services en ligne', 'Transparence tarifaire'],
        menaces: ['Concurrence accrue', 'Pression sur les prix'],
        recommendations: ['Investir dans le digital', 'Différenciation par la qualité'],
      };
    }
  }

  /**
   * Assistant de rédaction d'emails professionnels
   */
  async composeEmail(context: {
    destinataire: string;
    sujet: string;
    contexte: string;
    ton: 'formel' | 'amical' | 'commercial';
    objectif: string;
  }): Promise<string> {
    console.log('✉️ Rédaction email pour:', context.destinataire);

    const systemPrompt = `Tu es un assistant de rédaction professionnelle.
Rédige un email parfait en français, bien structuré et adapté au contexte.`;

    const userPrompt = `Destinataire: ${context.destinataire}
Sujet: ${context.sujet}
Contexte: ${context.contexte}
Ton: ${context.ton}
Objectif: ${context.objectif}

Rédige l'email complet.`;

    return await this.chat(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      PERPLEXITY_MODELS.LLAMA_70B
    );
  }

  /**
   * Détection d'anomalies dans les données
   */
  async detectAnomalies(metrics: {
    nom: string;
    valeur: number;
    historique: number[];
  }[]): Promise<{
    anomalies: Array<{
      metrique: string;
      valeurActuelle: number;
      valeurAttendue: number;
      deviation: number;
      severite: 'low' | 'medium' | 'high';
      explication: string;
    }>;
  }> {
    console.log('🔍 Détection anomalies -', metrics.length, 'métriques');

    const systemPrompt = `Tu es un expert en détection d'anomalies statistiques.
Identifie les valeurs anormales par rapport à l'historique.
Réponds en JSON avec la liste des anomalies détectées.`;

    const metricsStr = metrics
      .map(m => {
        const avg = m.historique.reduce((a, b) => a + b, 0) / m.historique.length;
        return `${m.nom}: actuel=${m.valeur}, moyenne=${avg.toFixed(2)}`;
      })
      .join('\n');

    const response = await this.chat(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Métriques:\n${metricsStr}\n\nDétecte les anomalies.` },
      ],
      PERPLEXITY_MODELS.LLAMA_70B
    );

    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON');
      return JSON.parse(jsonMatch[0]);
    } catch {
      const anomalies = metrics
        .map(m => {
          const avg = m.historique.reduce((a, b) => a + b, 0) / m.historique.length;
          const deviation = ((m.valeur - avg) / avg) * 100;
          const isAnomaly = Math.abs(deviation) > 30;

          if (!isAnomaly) return null;

          return {
            metrique: m.nom,
            valeurActuelle: m.valeur,
            valeurAttendue: avg,
            deviation,
            severite: Math.abs(deviation) > 50 ? ('high' as const) : ('medium' as const),
            explication: `Déviation de ${deviation.toFixed(1)}% par rapport à la moyenne`,
          };
        })
        .filter((a): a is NonNullable<typeof a> => a !== null);

      return { anomalies };
    }
  }

  /**
   * Clear cache (utilitaire)
   */
  clearCache(): void {
    responseCache.clear();
    console.log('🗑️ Cache IA vidé');
  }

  /**
   * Statistiques d'utilisation
   */
  getStats(): {
    requestCount: number;
    cacheSize: number;
  } {
    return {
      requestCount: this.requestCount,
      cacheSize: responseCache.size,
    };
  }
}

export const perplexityService = new PerplexityService();
