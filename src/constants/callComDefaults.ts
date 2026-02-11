/**
 * CallCom - Constantes et options du workflow d'appel
 *
 * Defauts commodo, options expedition, raisons rappel, echelles sentiment
 */

// ===========================
// DEFAUTS COMMODO (checkboxes)
// ===========================

export interface DefautOption {
  id: string;
  label: string;
  abbr: string; // Abreviation pour format "com XXXX"
  category: 'simple' | 'complexe';
}

export const DEFAUTS_COMMODO: DefautOption[] = [
  { id: 'Cl', label: 'Cl', abbr: 'cl', category: 'simple' },
  { id: 'Fx', label: 'Fx', abbr: 'fx', category: 'simple' },
  { id: '@', label: '@', abbr: '@', category: 'simple' },
  { id: '@~', label: '@~', abbr: '@~', category: 'simple' },
  { id: 'Kx', label: 'Kx', abbr: 'kx', category: 'simple' },
  { id: 'CV', label: 'CV', abbr: 'cv', category: 'simple' },
  { id: 'ESP', label: 'ESP', abbr: 'esp', category: 'simple' },
  { id: 'HP', label: 'HP', abbr: 'hp', category: 'simple' },
  { id: 'AntiD', label: 'AntiD', abbr: 'antiD', category: 'simple' },
  { id: 'AntiB', label: 'AntiB', abbr: 'antiB', category: 'complexe' }, // Sous-choix Av/Ar
  { id: 'Eg', label: 'Eg', abbr: 'eg', category: 'complexe' },        // Sous-choix Av/Ar
  { id: 'Lg', label: 'Lg', abbr: 'lg', category: 'complexe' },        // Sous-choix Av/Ar
  { id: 'CR', label: 'CR', abbr: 'cr', category: 'simple' },
  { id: 'RV', label: 'RV', abbr: 'rv', category: 'simple' },
  { id: 'Ajout', label: 'Ajout', abbr: 'ajout', category: 'complexe' }, // Sous-choix RV/ODB
];

// ===========================
// OPTIONS EXPEDITION
// ===========================

export type ExpeditionMode = 'envoi' | 'sur_place';
export type EnvoiType = 'la_poste' | 'mondial_relay' | 'autre';
export type SurPlaceType = 'sur_rdv' | 'sans_rdv';
export type PeriodeJournee = 'matin' | 'midi' | 'apres_midi' | 'soir';

export interface ExpeditionEnvoi {
  mode: 'envoi';
  type: EnvoiType;
  notes?: string;
}

export interface ExpeditionSurPlace {
  mode: 'sur_place';
  type: SurPlaceType;
  date?: string; // ISO date
  heure?: string; // HH:MM (pour sur_rdv)
  periode?: PeriodeJournee; // Pour sans_rdv
}

export type ExpeditionData = ExpeditionEnvoi | ExpeditionSurPlace;

export const ENVOI_OPTIONS: { value: EnvoiType; label: string }[] = [
  { value: 'la_poste', label: 'La Poste' },
  { value: 'mondial_relay', label: 'Mondial Relay' },
  { value: 'autre', label: 'Autre transporteur' },
];

export const SUR_PLACE_OPTIONS: { value: SurPlaceType; label: string }[] = [
  { value: 'sur_rdv', label: 'Sur RDV (date + heure)' },
  { value: 'sans_rdv', label: 'Sans RDV (date + période)' },
];

export const PERIODES_JOURNEE: { value: PeriodeJournee; label: string }[] = [
  { value: 'matin', label: 'Matin (8h-12h)' },
  { value: 'midi', label: 'Midi (12h-14h)' },
  { value: 'apres_midi', label: 'Après-midi (14h-18h)' },
  { value: 'soir', label: 'Soir (18h-20h)' },
];

// ===========================
// RAISONS RAPPEL / CALLBACK
// ===========================

export type CallbackReason = 'manque_infos' | 'rdv' | 'reflechir' | 'autre';

export const CALLBACK_OPTIONS: { value: CallbackReason; label: string; icon: string }[] = [
  { value: 'manque_infos', label: "Manque d'infos", icon: '❓' },
  { value: 'rdv', label: 'RDV à fixer', icon: '📅' },
  { value: 'reflechir', label: 'Doit réfléchir', icon: '🤔' },
  { value: 'autre', label: 'Autre raison', icon: '📝' },
];

// ===========================
// SENTIMENT POST-APPEL
// ===========================

export interface PostCallSentiment {
  communication: 1 | 2 | 3;
  interet: 1 | 2 | 3;
  callback?: CallbackReason;
  callback_notes?: string;
}

export const COMMUNICATION_LEVELS: { value: 1 | 2 | 3; label: string; color: string }[] = [
  { value: 1, label: 'Difficile', color: '#EF4444' },
  { value: 2, label: 'Normal', color: '#F59E0B' },
  { value: 3, label: 'Excellent', color: '#22C55E' },
];

export const INTERET_LEVELS: { value: 1 | 2 | 3; label: string; color: string }[] = [
  { value: 1, label: 'Peu intéressé', color: '#EF4444' },
  { value: 2, label: 'Intéressé', color: '#F59E0B' },
  { value: 3, label: 'Très intéressé', color: '#22C55E' },
];

// ===========================
// NOTES RAPIDES (boutons toggle)
// ===========================

export interface NoteRapideOption {
  id: string;
  label: string;
  icon: string;
  category: 'client' | 'technique' | 'commercial';
}

export const NOTES_RAPIDES: NoteRapideOption[] = [
  // Client
  { id: 'demande_devis', label: 'Demande devis', icon: '💰', category: 'client' },
  { id: 'cherche_prix', label: 'Cherche prix', icon: '🔍', category: 'client' },
  { id: 'urgent', label: 'Urgent / Presse', icon: '🚨', category: 'client' },
  { id: 'compare', label: 'Compare', icon: '⚖️', category: 'client' },
  // Technique
  { id: 'commodo_en_main', label: 'Commodo en main', icon: '🔧', category: 'technique' },
  { id: 'vehicule_en_panne', label: 'Vehicule en panne', icon: '🚗', category: 'technique' },
  { id: 'deja_repare', label: 'Deja repare ailleurs', icon: '🔄', category: 'technique' },
  { id: 'besoin_diag', label: 'Besoin diagnostic', icon: '🩺', category: 'technique' },
  // Commercial
  { id: 'pro_garage', label: 'Pro / Garage', icon: '🏭', category: 'commercial' },
  { id: 'recommande', label: 'Recommande', icon: '👥', category: 'commercial' },
  { id: 'vu_internet', label: 'Vu sur internet', icon: '🌐', category: 'commercial' },
  { id: 'deja_appele', label: 'Deja appele', icon: '📞', category: 'commercial' },
];

// ===========================
// MARQUES VEHICULES (avec "Autre")
// ===========================

export const MARQUES_COMMODO = ['Peugeot', 'Citroën', 'DS Automobile', 'Fiat', 'Autre'] as const;
export type MarqueCommodo = typeof MARQUES_COMMODO[number];
