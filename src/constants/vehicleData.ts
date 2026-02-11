/**
 * Données véhicules Stellantis - Commodos COM2000/2002/2003/2005/2008
 * Source: stellantis_commodos_psa.csv (complet)
 */

export interface Variante {
  nom: string;           // "Gen1", "Phase 2", "Gen2 Phase 1", etc.
  annees: string;        // "2007-2013"
  anneeDebut: number;
  anneeFin: number | null;
  commodo: string;
}

export interface Modele {
  nom: string;           // "308", "3008", "C3"
  variantes: Variante[];
}

export interface MarqueData {
  modeles: Modele[];
}

// Toutes les marques disponibles
export const MARQUES = ['Peugeot', 'Citroën', 'DS', 'Fiat', 'Lancia', 'Autre'] as const;

// Types de commodos
export const TYPES_COMMODO = ['COM2000', 'COM2002', 'COM2003', 'COM2005', 'COM2008'] as const;

// Défauts courants (boutons courts V1.4)
export const DEFAUTS_COURANTS = [
  'Cl', 'Fx', '@', '@~', 'Kx', 'CV', 'ESP', 'HP', 'AntiD',
  'AntiB', 'Eg', 'Lg', 'CR', 'RV', 'Ajout'
] as const;

// Données complètes par marque
export const DONNEES_VEHICULES: Record<string, MarqueData> = {
  'Peugeot': {
    modeles: [
      {
        nom: '206',
        variantes: [
          { nom: 'Phase 1', annees: '1998-2003', anneeDebut: 1998, anneeFin: 2003, commodo: 'COM2000' },
          { nom: 'Phase 2', annees: '2003-2009', anneeDebut: 2003, anneeFin: 2009, commodo: 'COM2000' },
          { nom: '+ Refresh', annees: '2009-2015', anneeDebut: 2009, anneeFin: 2015, commodo: 'COM2000' },
        ]
      },
      {
        nom: '207',
        variantes: [
          { nom: '', annees: '2006-2014', anneeDebut: 2006, anneeFin: 2014, commodo: 'COM2000' },
        ]
      },
      {
        nom: '208',
        variantes: [
          { nom: 'Gen1', annees: '2011-2019', anneeDebut: 2011, anneeFin: 2019, commodo: 'COM2008' },
          { nom: 'Gen2', annees: '2019-2026+', anneeDebut: 2019, anneeFin: null, commodo: 'COM2008' },
        ]
      },
      {
        nom: '307',
        variantes: [
          { nom: 'Phase 1', annees: '2001-2005', anneeDebut: 2001, anneeFin: 2005, commodo: 'COM2000' },
          { nom: 'Phase 2', annees: '2005-2007', anneeDebut: 2005, anneeFin: 2007, commodo: 'COM2000' },
        ]
      },
      {
        nom: '308',
        variantes: [
          { nom: 'Gen1', annees: '2007-2013', anneeDebut: 2007, anneeFin: 2013, commodo: 'COM2005' },
          { nom: 'Gen2', annees: '2013-2021', anneeDebut: 2013, anneeFin: 2021, commodo: 'COM2008' },
          { nom: 'Gen3', annees: '2021-2029+', anneeDebut: 2021, anneeFin: null, commodo: 'COM2008' },
        ]
      },
      {
        nom: '406',
        variantes: [
          { nom: '', annees: '1999-2008', anneeDebut: 1999, anneeFin: 2008, commodo: 'COM2000' },
        ]
      },
      {
        nom: '407',
        variantes: [
          { nom: 'Phase 1', annees: '2004-2008', anneeDebut: 2004, anneeFin: 2008, commodo: 'COM2003' },
          { nom: 'Phase 2', annees: '2008-2012', anneeDebut: 2008, anneeFin: 2012, commodo: 'COM2005' },
        ]
      },
      {
        nom: '508',
        variantes: [
          { nom: 'Gen1', annees: '2010-2017', anneeDebut: 2010, anneeFin: 2017, commodo: 'COM2008' },
          { nom: 'Gen2', annees: '2018-2026+', anneeDebut: 2018, anneeFin: null, commodo: 'COM2008' },
        ]
      },
      {
        nom: '3008',
        variantes: [
          { nom: 'Gen1', annees: '2009-2015', anneeDebut: 2009, anneeFin: 2015, commodo: 'COM2005' },
          { nom: 'Gen2', annees: '2016-2023', anneeDebut: 2016, anneeFin: 2023, commodo: 'COM2008' },
          { nom: 'Gen3', annees: '2023-2026+', anneeDebut: 2023, anneeFin: null, commodo: 'COM2008' },
        ]
      },
      {
        nom: '5008',
        variantes: [
          { nom: 'Gen1', annees: '2009-2017', anneeDebut: 2009, anneeFin: 2017, commodo: 'COM2005' },
          { nom: 'Gen2/3', annees: '2017-2026+', anneeDebut: 2017, anneeFin: null, commodo: 'COM2008' },
        ]
      },
      {
        nom: 'RCZ',
        variantes: [
          { nom: 'Phase 1', annees: '2010-2012', anneeDebut: 2010, anneeFin: 2012, commodo: 'COM2005' },
          { nom: 'Phase 2', annees: '2012-2015', anneeDebut: 2012, anneeFin: 2015, commodo: 'COM2005' },
        ]
      },
      {
        nom: 'Partner',
        variantes: [
          { nom: 'Gen1', annees: '1996-2003', anneeDebut: 1996, anneeFin: 2003, commodo: 'COM2000' },
          { nom: 'Gen1 Ph2', annees: '2003-2008', anneeDebut: 2003, anneeFin: 2008, commodo: 'COM2000' },
          { nom: 'Gen2', annees: '2018-2026+', anneeDebut: 2018, anneeFin: null, commodo: 'COM2008' },
        ]
      },
      {
        nom: 'Expert',
        variantes: [
          { nom: 'Gen1', annees: '1995-2006', anneeDebut: 1995, anneeFin: 2006, commodo: 'COM2000' },
          { nom: 'Gen1 Ph2', annees: '2006-2016', anneeDebut: 2006, anneeFin: 2016, commodo: 'COM2005' },
          { nom: 'Gen2', annees: '2016-2026+', anneeDebut: 2016, anneeFin: null, commodo: 'COM2008' },
        ]
      },
      {
        nom: 'Traveller',
        variantes: [
          { nom: '', annees: '2015-2026+', anneeDebut: 2015, anneeFin: null, commodo: 'COM2008' },
        ]
      },
      {
        nom: 'Rifter',
        variantes: [
          { nom: '', annees: '2018-2026+', anneeDebut: 2018, anneeFin: null, commodo: 'COM2008' },
        ]
      },
    ]
  },
  'Citroën': {
    modeles: [
      {
        nom: 'Xsara',
        variantes: [
          { nom: '', annees: '1997-2005', anneeDebut: 1997, anneeFin: 2005, commodo: 'COM2000' },
        ]
      },
      {
        nom: 'Xsara Picasso',
        variantes: [
          { nom: '', annees: '2000-2010', anneeDebut: 2000, anneeFin: 2010, commodo: 'COM2000' },
        ]
      },
      {
        nom: 'C1',
        variantes: [
          { nom: 'Gen1', annees: '2005-2014', anneeDebut: 2005, anneeFin: 2014, commodo: 'COM2000' },
          { nom: 'Gen2', annees: '2014-2020', anneeDebut: 2014, anneeFin: 2020, commodo: 'COM2008' },
          { nom: 'Gen3', annees: '2020-2026+', anneeDebut: 2020, anneeFin: null, commodo: 'COM2008' },
        ]
      },
      {
        nom: 'C2',
        variantes: [
          { nom: 'Phase 1-2', annees: '2003-2008', anneeDebut: 2003, anneeFin: 2008, commodo: 'COM2002' },
        ]
      },
      {
        nom: 'C3',
        variantes: [
          { nom: 'Gen1 Phase 1-2', annees: '2002-2009', anneeDebut: 2002, anneeFin: 2009, commodo: 'COM2000' },
          { nom: 'Gen2 Phase 1-2', annees: '2009-2017', anneeDebut: 2009, anneeFin: 2017, commodo: 'COM2005' },
          { nom: 'Gen3', annees: '2016-2026+', anneeDebut: 2016, anneeFin: null, commodo: 'COM2008' },
        ]
      },
      {
        nom: 'C4',
        variantes: [
          { nom: 'Gen1 Phase 1-2', annees: '2004-2010', anneeDebut: 2004, anneeFin: 2010, commodo: 'COM2000' },
          { nom: 'Gen2 Phase 1-2', annees: '2010-2021', anneeDebut: 2010, anneeFin: 2021, commodo: 'COM2008' },
          { nom: 'Gen3', annees: '2020-2029', anneeDebut: 2020, anneeFin: 2029, commodo: 'COM2008' },
        ]
      },
      {
        nom: 'C5',
        variantes: [
          { nom: '', annees: '2001-2004', anneeDebut: 2001, anneeFin: 2004, commodo: 'COM2003' },
        ]
      },
      {
        nom: 'C6',
        variantes: [
          { nom: '', annees: '2005-2012', anneeDebut: 2005, anneeFin: 2012, commodo: 'COM2000' },
        ]
      },
      {
        nom: 'C8',
        variantes: [
          { nom: 'Phase 1-2', annees: '2002-2014', anneeDebut: 2002, anneeFin: 2014, commodo: 'COM2000' },
        ]
      },
      {
        nom: 'Berlingo',
        variantes: [
          { nom: 'Gen1', annees: '1996-2003', anneeDebut: 1996, anneeFin: 2003, commodo: 'COM2000' },
          { nom: 'Gen2 Phase 1', annees: '2003-2013', anneeDebut: 2003, anneeFin: 2013, commodo: 'COM2005' },
          { nom: 'Gen2 Phase 2', annees: '2013-2026+', anneeDebut: 2013, anneeFin: null, commodo: 'COM2008' },
        ]
      },
      {
        nom: 'Jumpy',
        variantes: [
          { nom: '', annees: '2003-2006', anneeDebut: 2003, anneeFin: 2006, commodo: 'COM2003' },
        ]
      },
      {
        nom: 'Jumper',
        variantes: [
          { nom: 'Gen1', annees: '2002-2005', anneeDebut: 2002, anneeFin: 2005, commodo: 'COM2000' },
          { nom: 'Gen2', annees: '2006-2008', anneeDebut: 2006, anneeFin: 2008, commodo: 'COM2005' },
          { nom: 'Gen3', annees: '2021-2026+', anneeDebut: 2021, anneeFin: null, commodo: 'COM2008' },
        ]
      },
    ]
  },
  'DS': {
    modeles: [
      {
        nom: 'DS3',
        variantes: [
          { nom: 'Gen1 Ph1/Ph2', annees: '2009-2015', anneeDebut: 2009, anneeFin: 2015, commodo: 'COM2008' },
          { nom: 'Gen2', annees: '2019-2026+', anneeDebut: 2019, anneeFin: null, commodo: 'COM2008' },
        ]
      },
      {
        nom: 'DS4',
        variantes: [
          { nom: 'Gen1', annees: '2015-2023', anneeDebut: 2015, anneeFin: 2023, commodo: 'COM2008' },
          { nom: 'Gen2', annees: '2023-2026+', anneeDebut: 2023, anneeFin: null, commodo: 'COM2008' },
        ]
      },
      {
        nom: 'DS5',
        variantes: [
          { nom: '', annees: '2011-2019', anneeDebut: 2011, anneeFin: 2019, commodo: 'COM2008' },
        ]
      },
      {
        nom: 'DS7 Crossback',
        variantes: [
          { nom: '', annees: '2015-2026+', anneeDebut: 2015, anneeFin: null, commodo: 'COM2008' },
        ]
      },
      {
        nom: 'DS8',
        variantes: [
          { nom: '', annees: '2022-2026+', anneeDebut: 2022, anneeFin: null, commodo: 'COM2008' },
        ]
      },
      {
        nom: 'DS9',
        variantes: [
          { nom: '', annees: '2022-2026+', anneeDebut: 2022, anneeFin: null, commodo: 'COM2008' },
        ]
      },
    ]
  },
  'Fiat': {
    modeles: [
      {
        nom: 'Ducato',
        variantes: [
          { nom: 'Gen2', annees: '1994-2006', anneeDebut: 1994, anneeFin: 2006, commodo: 'COM2000' },
        ]
      },
      {
        nom: 'Scudo',
        variantes: [
          { nom: 'Gen1', annees: '1995-2006', anneeDebut: 1995, anneeFin: 2006, commodo: 'COM2000' },
        ]
      },
      {
        nom: 'Ulysse',
        variantes: [
          { nom: 'Gen1', annees: '1994-2002', anneeDebut: 1994, anneeFin: 2002, commodo: 'COM2000' },
          { nom: 'Gen2', annees: '2002-2010', anneeDebut: 2002, anneeFin: 2010, commodo: 'COM2005' },
          { nom: 'Gen3', annees: '2021-2026+', anneeDebut: 2021, anneeFin: null, commodo: 'COM2008' },
        ]
      },
    ]
  },
  'Lancia': {
    modeles: [
      {
        nom: 'Phedra',
        variantes: [
          { nom: '', annees: '2011-2014', anneeDebut: 2011, anneeFin: 2014, commodo: 'COM2005' },
        ]
      },
      {
        nom: 'Zeta',
        variantes: [
          { nom: '', annees: '1994-2008', anneeDebut: 1994, anneeFin: 2008, commodo: 'COM2000' },
        ]
      },
    ]
  },
  'Autre': {
    modeles: []
  }
};

/**
 * Récupère tous les modèles d'une marque (juste les noms)
 */
export function getModelesPourMarque(marque: string): string[] {
  const data = DONNEES_VEHICULES[marque];
  if (!data) return [];
  return data.modeles.map(m => m.nom);
}

/**
 * Récupère les variantes d'un modèle
 */
export function getVariantesPourModele(marque: string, modele: string): Variante[] {
  const data = DONNEES_VEHICULES[marque];
  if (!data) return [];
  const m = data.modeles.find(mod => mod.nom === modele);
  return m?.variantes || [];
}

/**
 * Trouve la variante correspondant à une année
 */
export function trouverVarianteParAnnee(marque: string, modele: string, annee: number): Variante | null {
  const variantes = getVariantesPourModele(marque, modele);
  for (const v of variantes) {
    const fin = v.anneeFin || 2030;
    if (annee >= v.anneeDebut && annee <= fin) {
      return v;
    }
  }
  return null;
}

/**
 * Génère les années possibles pour un modèle (toutes variantes confondues)
 */
export function getAnneesPourModele(marque: string, modele: string): number[] {
  const variantes = getVariantesPourModele(marque, modele);
  if (variantes.length === 0) {
    // Fallback: 1990 à aujourd'hui
    const currentYear = new Date().getFullYear();
    return Array.from({ length: currentYear - 1990 + 2 }, (_, i) => currentYear + 1 - i);
  }

  let minYear = 3000;
  let maxYear = 0;
  for (const v of variantes) {
    if (v.anneeDebut < minYear) minYear = v.anneeDebut;
    const fin = v.anneeFin || new Date().getFullYear() + 1;
    if (fin > maxYear) maxYear = fin;
  }

  const years: number[] = [];
  for (let y = maxYear; y >= minYear; y--) {
    years.push(y);
  }
  return years;
}

/**
 * Retourne la période d'années pour une variante
 */
export function getPeriodePourVariante(variante: Variante): string {
  return variante.annees;
}

/**
 * Retourne la période globale d'un modèle (toutes variantes)
 */
export function getPeriodePourModele(marque: string, modele: string): string {
  const variantes = getVariantesPourModele(marque, modele);
  if (variantes.length === 0) return '';

  let minYear = 3000;
  let maxYear = 0;
  let enCours = false;

  for (const v of variantes) {
    if (v.anneeDebut < minYear) minYear = v.anneeDebut;
    if (v.anneeFin === null) {
      enCours = true;
      const currentYear = new Date().getFullYear();
      if (currentYear > maxYear) maxYear = currentYear;
    } else if (v.anneeFin > maxYear) {
      maxYear = v.anneeFin;
    }
  }

  return `${minYear}-${enCours ? 'auj.' : maxYear}`;
}

/**
 * Map marque -> liste de noms de modeles (pour dropdowns)
 */
export const MODELES_PAR_MARQUE: Record<string, string[]> = Object.fromEntries(
  Object.entries(DONNEES_VEHICULES).map(([marque, data]) => [
    marque,
    data.modeles.map(m => m.nom),
  ])
);

/**
 * Suggere la plage d'annees pour un marque/modele
 */
export function suggestYearRange(marque: string, modele: string): string {
  return getPeriodePourModele(marque, modele);
}

/**
 * Suggere le type de commodo pour un marque/modele/annee
 */
export function suggestCommodo(marque: string, modele: string, annee?: number): string {
  if (annee) {
    const variante = trouverVarianteParAnnee(marque, modele, annee);
    if (variante) return variante.commodo;
  }
  const variantes = getVariantesPourModele(marque, modele);
  if (variantes.length > 0) return variantes[variantes.length - 1].commodo;
  return '';
}

/**
 * Recherche vehicules par match partiel sur marque et modele
 */
export function findVehiclesByPartialMatch(marque: string, modele: string): Modele[] {
  const marqueData = DONNEES_VEHICULES[marque];
  if (!marqueData) return [];
  const lower = modele.toLowerCase();
  return marqueData.modeles.filter(m => m.nom.toLowerCase().includes(lower));
}
