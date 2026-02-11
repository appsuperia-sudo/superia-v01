import { COM_CATALOG_DATA } from "../constants/comCatalog";

export interface BrandInfo {
  brand: string;
  models: {
    name: string;
    years: string[];
  }[];
}

/**
 * Génère dynamiquement la liste des véhicules pour les menus déroulants
 * à partir de la source unique du catalogue COM.
 */
export const getVehiclesFromCatalog = (): BrandInfo[] => {
  const brandsMap = new Map<string, Map<string, Set<string>>>();

  COM_CATALOG_DATA.forEach((entry) => {
    if (!brandsMap.has(entry.brand)) {
      brandsMap.set(entry.brand, new Map());
    }

    const modelsMap = brandsMap.get(entry.brand)!;
    if (!modelsMap.has(entry.model)) {
      modelsMap.set(entry.model, new Set());
    }

    const yearsSet = modelsMap.get(entry.model)!;
    
    // Déterminer la plage d'années
    const start = entry.yearStart;
    const end = typeof entry.yearEnd === 'number' 
      ? entry.yearEnd 
      : (entry.yearEnd.endsWith('+') ? new Date().getFullYear() : parseInt(entry.yearEnd));

    for (let y = start; y <= end; y++) {
      yearsSet.add(y.toString());
    }
  });

  // Convertir la Map en tableau structuré
  return Array.from(brandsMap.entries()).map(([brand, modelsMap]) => ({
    brand,
    models: Array.from(modelsMap.entries()).map(([name, yearsSet]) => ({
      name,
      years: Array.from(yearsSet).sort((a, b) => parseInt(b) - parseInt(a)), // Années décroissantes
    })).sort((a, b) => a.name.localeCompare(b.name)),
  })).sort((a, b) => a.brand.localeCompare(b.brand));
};
