import { COM_CATALOG_DATA } from "@/constants/comCatalog";
import { ComEntry } from "@/types/catalog";

/**
 * Index de recherche rapide pour le catalogue COM.
 * Optimise pour interrogation vocale et recherche fuzzy.
 *
 * Exemples de requetes vocales supportees :
 * - "COM pour 308 2015"
 * - "Quel commodo pour Citroen C4 Picasso"
 * - "Peugeot 207 protocole"
 * - "Tous les vehicules COM2008"
 */

// --- Types ---

interface SearchResult {
  entry: ComEntry;
  score: number;
  matchReason: string;
}

interface CatalogIndex {
  byModel: Map<string, ComEntry[]>;
  byComType: Map<string, ComEntry[]>;
  byBrand: Map<string, ComEntry[]>;
  byProtocol: Map<string, ComEntry[]>;
  keywords: Map<string, ComEntry[]>;
}

// --- Index singleton ---

let cachedIndex: CatalogIndex | null = null;

function buildIndex(): CatalogIndex {
  console.log("[CatalogSearch] Building index for", COM_CATALOG_DATA.length, "entries");

  const byModel = new Map<string, ComEntry[]>();
  const byComType = new Map<string, ComEntry[]>();
  const byBrand = new Map<string, ComEntry[]>();
  const byProtocol = new Map<string, ComEntry[]>();
  const keywords = new Map<string, ComEntry[]>();

  const addToMap = (map: Map<string, ComEntry[]>, key: string, entry: ComEntry) => {
    const normalized = key.toLowerCase().trim();
    if (!normalized) return;
    const existing = map.get(normalized) || [];
    existing.push(entry);
    map.set(normalized, existing);
  };

  for (const entry of COM_CATALOG_DATA) {
    // Index par modele (avec variantes)
    addToMap(byModel, entry.model, entry);
    // Variante sans espaces ("c4picasso" -> C4 Picasso)
    addToMap(byModel, entry.model.replace(/\s+/g, ""), entry);

    // Index par type COM
    addToMap(byComType, entry.comType, entry);

    // Index par marque
    addToMap(byBrand, entry.brand, entry);

    // Index par protocole
    addToMap(byProtocol, entry.protocol, entry);

    // Keywords supplementaires pour recherche vocale
    addToMap(keywords, entry.brand, entry);
    addToMap(keywords, entry.model, entry);
    addToMap(keywords, entry.comType, entry);
    addToMap(keywords, entry.protocol, entry);
    if (entry.notes) {
      const noteWords = entry.notes.split(/\s+/).filter((w) => w.length > 3);
      for (const word of noteWords) {
        addToMap(keywords, word, entry);
      }
    }
    if (entry.manufacturer) {
      for (const m of entry.manufacturer) {
        addToMap(keywords, m, entry);
      }
    }
  }

  console.log("[CatalogSearch] Index built:", keywords.size, "keywords");
  return { byModel, byComType, byBrand, byProtocol, keywords };
}

function getIndex(): CatalogIndex {
  if (!cachedIndex) {
    cachedIndex = buildIndex();
  }
  return cachedIndex;
}

// --- Recherche ---

/**
 * Recherche dans le catalogue par requete en langage naturel.
 * Gere les requetes vocales du type "COM pour 308 2015".
 */
export function searchCatalog(query: string): SearchResult[] {
  console.log("[CatalogSearch] Query:", query);
  const index = getIndex();
  const tokens = query
    .toLowerCase()
    .replace(/[?!.,;:]/g, "")
    .split(/\s+/)
    .filter((t) => t.length > 1);

  if (tokens.length === 0) return [];

  const scoreMap = new Map<string, { entry: ComEntry; score: number; reasons: string[] }>();

  const addScore = (entry: ComEntry, points: number, reason: string) => {
    const existing = scoreMap.get(entry.id);
    if (existing) {
      existing.score += points;
      existing.reasons.push(reason);
    } else {
      scoreMap.set(entry.id, { entry, score: points, reasons: [reason] });
    }
  };

  // Extraire une annee potentielle de la requete
  const yearToken = tokens.find((t) => /^(19|20)\d{2}$/.test(t));
  const year = yearToken ? parseInt(yearToken) : null;

  for (const token of tokens) {
    // Skip mots communs
    if (["pour", "quel", "quelle", "le", "la", "les", "un", "une", "de", "du"].includes(token)) {
      continue;
    }

    // Match exact modele -> score eleve
    const modelMatches = index.byModel.get(token);
    if (modelMatches) {
      for (const entry of modelMatches) addScore(entry, 10, `modele:${token}`);
    }

    // Match exact marque
    const brandMatches = index.byBrand.get(token);
    if (brandMatches) {
      for (const entry of brandMatches) addScore(entry, 5, `marque:${token}`);
    }

    // Match type COM
    const comMatches = index.byComType.get(token);
    if (comMatches) {
      for (const entry of comMatches) addScore(entry, 8, `com:${token}`);
    }

    // Match protocole
    const protoMatches = index.byProtocol.get(token);
    if (protoMatches) {
      for (const entry of protoMatches) addScore(entry, 6, `protocole:${token}`);
    }

    // Match keywords generaux (score plus faible)
    const kwMatches = index.keywords.get(token);
    if (kwMatches) {
      for (const entry of kwMatches) addScore(entry, 2, `keyword:${token}`);
    }
  }

  // Bonus/filtre par annee
  if (year) {
    for (const [id, data] of scoreMap) {
      const entry = data.entry;
      const endYear =
        typeof entry.yearEnd === "number"
          ? entry.yearEnd
          : entry.yearEnd === "Present"
            ? new Date().getFullYear()
            : parseInt(entry.yearEnd);

      if (year >= entry.yearStart && year <= endYear) {
        data.score += 15;
        data.reasons.push(`annee:${year}`);
      } else {
        data.score -= 5;
      }
    }
  }

  const results: SearchResult[] = Array.from(scoreMap.values())
    .filter((d) => d.score > 0)
    .map((d) => ({
      entry: d.entry,
      score: d.score,
      matchReason: d.reasons.join(", "),
    }))
    .sort((a, b) => b.score - a.score);

  console.log("[CatalogSearch] Results:", results.length, "matches");
  return results;
}

/**
 * Recherche rapide par modele + annee (pour assistant vocal).
 * Retourne le meilleur match unique.
 */
export function findComForVehicle(
  brand: string,
  model: string,
  year?: number
): ComEntry | null {
  const query = [brand, model, year?.toString()].filter(Boolean).join(" ");
  const results = searchCatalog(query);
  return results.length > 0 ? results[0].entry : null;
}

/**
 * Genere une reponse textuelle pour l'assistant vocal.
 */
export function getVoiceResponse(query: string): string {
  const results = searchCatalog(query);

  if (results.length === 0) {
    return "Aucun vehicule trouve dans le catalogue pour cette recherche.";
  }

  const best = results[0].entry;
  const comInfo = best.isMultiplexed
    ? `${best.comType} en protocole ${best.protocol}`
    : "non multiplexe, commodos standards";

  let response = `${best.brand} ${best.model} (${best.yearStart}-${best.yearEnd}) : ${comInfo}.`;

  if (best.manufacturer && best.manufacturer.length > 0) {
    response += ` Fabricant${best.manufacturer.length > 1 ? "s" : ""} : ${best.manufacturer.join(", ")}.`;
  }

  if (best.notes) {
    response += ` Note : ${best.notes}`;
  }

  if (results.length > 1) {
    response += ` (${results.length - 1} autre${results.length > 2 ? "s" : ""} resultat${results.length > 2 ? "s" : ""})`;
  }

  return response;
}

/**
 * Invalide le cache d'index (appeler si le catalogue est modifie).
 */
export function invalidateCatalogIndex(): void {
  console.log("[CatalogSearch] Index invalidated");
  cachedIndex = null;
}
