export interface ComEntry {
  id: string;
  brand: string;
  model: string;
  generation: string;
  phase: string;
  yearStart: number;
  yearEnd: number | string;
  comType: 'COM2000' | 'COM2002' | 'COM2003' | 'COM2005' | 'COM2008' | 'Standard' | 'Autre';
  protocol: 'VAN' | 'CAN' | 'Full CAN' | 'LIN' | 'Filaire';
  manufacturer?: string[]; // ['VALEO', 'DELPHI', 'DAV', etc.]
  isMultiplexed: boolean;
  isVerified: boolean;
  notes?: string;
  suspicious?: boolean;
  suggestedCom?: string;
}

export type BrandCatalog = {
  [brand: string]: ComEntry[];
};
