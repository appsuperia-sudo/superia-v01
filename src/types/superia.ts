// SUPERIA V0.1 - Types pour gestion COM2000 Stellantis

export interface Client {
  id: string;
  nom: string;
  telephone: string;
  email?: string;
  statut: 'commun' | 'intéressant' | 'vip';
  vehicule?: {
    marque: 'Peugeot' | 'Citroën' | 'DS' | 'Fiat' | 'Autre';
    modele: string;
    annee?: number;
    vin?: string;
  };
  adresse?: {
    rue?: string;
    ville?: string;
    code_postal?: string;
  };
  notes?: string;
  created_at: Date;
  updated_at: Date;
  derniere_intervention?: Date;
  ca_total: number;
  nombre_interventions: number;
}

export interface Reparation {
  id: string;
  client_id: string;
  client?: Client; // Relation
  reference_commodo: string;
  numero_serie?: string;
  probleme_reporte: string;
  diagnostic?: string;
  statut: 'recu' | 'diagnostic' | 'commande_pieces' | 'en_cours' | 'termine' | 'livre' | 'facture';
  prix_estime?: number;
  prix_final?: number;
  pieces_commandees?: {
    nom: string;
    reference: string;
    prix: number;
    quantite: number;
  }[];
  temps_travail?: number; // en heures
  date_reception: Date;
  date_debut_travail?: Date;
  date_fin_travail?: Date;
  date_livraison?: Date;
  priorite: 'normale' | 'urgente' | 'express';
  photos?: string[]; // URLs des photos
  tests_effectues?: {
    nom: string;
    resultat: 'ok' | 'nok' | 'en_cours';
    details?: string;
  }[];
  created_at: Date;
  updated_at: Date;
}

export interface Facture {
  id: string;
  numero: string; // Auto-généré
  client_id: string;
  client?: Client;
  reparation_id?: string;
  reparation?: Reparation;
  montant_ht: number;
  taux_tva: number;
  montant_ttc: number;
  statut: 'brouillon' | 'envoyee' | 'payee' | 'en_retard' | 'annulee';
  date_emission: Date;
  date_echeance: Date;
  date_paiement?: Date;
  mode_paiement?: 'especes' | 'cheque' | 'virement' | 'carte' | 'autre';
  notes?: string;
  created_at: Date;
  updated_at: Date;
}

export interface StockCOM2000 {
  id: string;
  reference: string;
  designation: string;
  marque_compatible: string[]; // ['Peugeot', 'Citroën', etc.]
  modeles_compatible: string[];
  quantite_stock: number;
  quantite_alerte: number;
  prix_achat?: number;
  prix_vente: number;
  fournisseur?: string;
  emplacement?: string;
  date_derniere_entree?: Date;
  notes?: string;
  created_at: Date;
  updated_at: Date;
}

export interface Planning {
  id: string;
  client_id: string;
  client?: Client;
  reparation_id?: string;
  type: 'rdv_diagnostic' | 'travail' | 'livraison' | 'autre';
  titre: string;
  description?: string;
  date_debut: Date;
  date_fin: Date;
  statut: 'planifie' | 'en_cours' | 'termine' | 'annule';
  rappel?: {
    client: boolean;
    delai_heures: number;
  };
  created_at: Date;
  updated_at: Date;
}

export interface Statistiques {
  periode: {
    debut: Date;
    fin: Date;
  };
  ca: {
    total: number;
    objectif?: number;
    evolution_pourcentage: number;
  };
  reparations: {
    total: number;
    en_cours: number;
    terminees: number;
    prix_moyen: number;
    temps_moyen_heures: number;
  };
  clients: {
    total: number;
    nouveaux: number;
    vip: number;
    ca_moyen_par_client: number;
  };
  factures: {
    total: number;
    payees: number;
    en_retard: number;
    montant_impaye: number;
  };
  top_problemes: {
    probleme: string;
    nombre: number;
  }[];
}

// Types pour l'API et les formulaires
export type ClientStatut = Client['statut'];
export type ReparationStatut = Reparation['statut'];
export type FactureStatut = Facture['statut'];
export type PlanningType = Planning['type'];
export type PrioriteReparation = Reparation['priorite'];

// Types pour les filtres et recherches
export interface FiltersClient {
  statut?: ClientStatut[];
  recherche?: string;
  ville?: string;
  date_debut?: Date;
  date_fin?: Date;
}

export interface FiltersReparation {
  statut?: ReparationStatut[];
  priorite?: PrioriteReparation[];
  client_id?: string;
  date_debut?: Date;
  date_fin?: Date;
  recherche?: string;
}

export interface FiltersFacture {
  statut?: FactureStatut[];
  client_id?: string;
  date_debut?: Date;
  date_fin?: Date;
  montant_min?: number;
  montant_max?: number;
}