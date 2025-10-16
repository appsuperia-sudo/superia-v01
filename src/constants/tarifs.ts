/**
 * 💰 TARIFS ET GARANTIES SUPERIA COM2000
 * Configuration centralisée des prix et conditions
 */

// 🔧 Options de service
export const OPTIONS_SERVICE = {
  INTERVENTION_VEHICULE: {
    prix: 50,
    label: "Intervention sur véhicule (démontage + remontage + tests)",
    duree: 15, // 15min
  },
  ENVOI_POSTAL: {
    prix: 10,
    label: "Frais de ports",
    duree: 60, // 1h
  },
  REGULATEUR_VITESSE: {
    prix: 130,
    label: "Installation régulateur de vitesse",
    duree: 60, // 1h
  },
  DIAGNOSTIC: {
    prix: 30,
    label: "Diagnostic électronique",
    duree: 30, // 30min
  },
  CHANGEMENT_AMPOULE: {
    prix: 10,
    label: "Changement d'ampoule",
    duree: 15, // 15min
  },
} as const;

// 📅 Seuil année véhicule
export const SEUIL_ANNEE_VEHICULE = 2012;

// 💵 Tarifs réparations (basés sur factures réelles)
export const TARIFS_REPARATION = {
  // Toutes réparations COM2000 standard
  STANDARD: {
    COM2000: {
      prix: 170,
      description: "Réparation COM2000 standard",
      duree: 90, // 1h30
      garantie: 6, // 6 mois
    },
    AIRBAG_COMMODO: {
      prix: 210,
      description: "Réparation airbag commodo",
      duree: 120, // 2h
      garantie: 6, // 6 mois
    },
    COM2008_VALEO: {
      prix: 270,
      description: "Réparation COM2008 Valéo",
      duree: 150, // 2h30
      garantie: 12, // 1 an
    },
  },
  // Véhicules AVANT 2013 (compatibilité ancienne logique)
  AVANT_2013: {
    SIMPLE: {
      prix: 170,
      description: "Réparation simple COM2000",
      duree: 90, // 1h30
    },
    COMPLEXE: {
      prix: 210,
      description: "Réparation airbag/ESP",
      duree: 120, // 2h
    },
  },
  // Véhicules APRÈS 2012
  APRES_2012: {
    SIMPLE: {
      prix: 220, // Tarif réel après 2012 (confirmé)
      description: "Réparation simple COM2000",
      duree: 90, // 1h30
    },
    COMPLEXE: {
      prix: 260, // Tarif réel après 2012 (confirmé)
      description: "Réparation complexe COM2000",
      duree: 150, // 2h30
    },
  },
} as const;

// 🛡️ Garanties (en mois)
export const GARANTIES = {
  // Intervention SUPERIA sur véhicule
  INTERVENTION_SUPERIA: {
    AVANT_2013: 24, // 2 ans
    APRES_2012: 12, // 1 an
  },
  // Client fait l'intervention lui-même
  CLIENT_INTERVENTION: 6, // 6 mois (tous véhicules)
} as const;

// 🔍 Classification des pannes
export const TYPES_PANNE = {
  SIMPLE: {
    code: "SIMPLE",
    label: "Réparation simple",
    exemples: [
      "Feux de position",
      "Clignotants",
      "Phares",
      "Essuie-glaces",
      "Klaxon",
      "Témoins lumineux basiques",
    ],
  },
  COMPLEXE: {
    code: "COMPLEXE",
    label: "Réparation complexe",
    exemples: [
      "Airbag défaillant",
      "ESP/ASR inopérant",
      "Ordinateur de bord HS",
      "Coupure CAN-BUS",
      "Problèmes électroniques multiples",
      "Réparation circuits intégrés",
    ],
  },
} as const;

// 🧮 Fonctions de calcul
export const calculerTarif = ({
  anneeVehicule,
  typeReparation,
  avecInterventionVehicule,
  avecEnvoiPostal,
}: {
  anneeVehicule: number;
  typeReparation: "SIMPLE" | "COMPLEXE";
  avecInterventionVehicule: boolean;
  avecEnvoiPostal: boolean;
}) => {
  // Tarif de base réparation
  const categorieVehicule = anneeVehicule <= SEUIL_ANNEE_VEHICULE ? "AVANT_2013" : "APRES_2012";
  const tarifBase = TARIFS_REPARATION[categorieVehicule][typeReparation].prix;
  const dureeReparation = TARIFS_REPARATION[categorieVehicule][typeReparation].duree;

  // Options
  const coutIntervention = avecInterventionVehicule ? OPTIONS_SERVICE.INTERVENTION_VEHICULE.prix : 0;
  const coutEnvoi = avecEnvoiPostal ? OPTIONS_SERVICE.ENVOI_POSTAL.prix : 0;

  // Total
  const total = tarifBase + coutIntervention + coutEnvoi;

  // Garantie
  const garantieMois = avecInterventionVehicule
    ? GARANTIES.INTERVENTION_SUPERIA[categorieVehicule]
    : GARANTIES.CLIENT_INTERVENTION;

  return {
    tarifBase,
    coutIntervention,
    coutEnvoi,
    total,
    garantieMois,
    dureeReparation,
    categorieVehicule,
  };
};

// 📊 Exemples de calcul
export const EXEMPLES_TARIFS = [
  {
    titre: "Peugeot 208 (2015) - Problème clignotants",
    description: "Client fait l'intervention lui-même, envoi postal",
    calcul: calculerTarif({
      anneeVehicule: 2015,
      typeReparation: "SIMPLE",
      avecInterventionVehicule: false,
      avecEnvoiPostal: true,
    }),
  },
  {
    titre: "Citroën C3 (2010) - Airbag défaillant",
    description: "Intervention SUPERIA sur véhicule",
    calcul: calculerTarif({
      anneeVehicule: 2010,
      typeReparation: "COMPLEXE",
      avecInterventionVehicule: true,
      avecEnvoiPostal: false,
    }),
  },
  {
    titre: "DS3 (2014) - Problème ESP + feux",
    description: "Intervention SUPERIA sur véhicule",
    calcul: calculerTarif({
      anneeVehicule: 2014,
      typeReparation: "COMPLEXE",
      avecInterventionVehicule: true,
      avecEnvoiPostal: false,
    }),
  },
];

// 🏷️ Export types
export type TypeReparation = "SIMPLE" | "COMPLEXE";
export type CategorieVehicule = "AVANT_2013" | "APRES_2012";
export type CalculTarif = ReturnType<typeof calculerTarif>;
