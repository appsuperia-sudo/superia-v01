import { COM_CATALOG_DATA } from "../constants/comCatalog";
import { ComEntry } from "../types/catalog";

export const getComMatch = (brand?: string, model?: string, year?: number | string): ComEntry | null => {
  if (!brand || !model) return null;

  const numericYear = typeof year === 'string' ? parseInt(year) : year;
  
  // Normalisation pour la recherche
  const searchBrand = brand.toLowerCase();
  const searchModel = model.toLowerCase();

  return COM_CATALOG_DATA.find(entry => {
    const brandMatch = entry.brand.toLowerCase() === searchBrand;
    const modelMatch = searchModel.includes(entry.model.toLowerCase()) || entry.model.toLowerCase().includes(searchModel);
    
    let yearMatch = true;
    if (numericYear) {
      let endYear: number;
      
      if (typeof entry.yearEnd === 'string') {
        if (entry.yearEnd === 'Present') {
          endYear = new Date().getFullYear();
        } else if (entry.yearEnd.endsWith('+')) {
          endYear = new Date().getFullYear(); // Treat '2016+' as ongoing
        } else {
          endYear = parseInt(entry.yearEnd);
        }
      } else {
        endYear = entry.yearEnd;
      }
      
      yearMatch = numericYear >= entry.yearStart && numericYear <= endYear;
    }

    return brandMatch && modelMatch && yearMatch;
  }) || null;
};
