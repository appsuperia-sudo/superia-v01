import { calculerTarif, SEUIL_ANNEE_VEHICULE, OPTIONS_SERVICE } from '@/constants/tarifs';

/**
 * Calculateur de tarif intelligent pour interventions
 */
export const calculerTarifIntervention = ({
  anneeVehicule,
  typeProbleme,
  avecIntervention = false,
  avecEnvoi = false,
}: {
  anneeVehicule: number;
  typeProbleme: string;
  avecIntervention?: boolean;
  avecEnvoi?: boolean;
}) => {
  console.log('💰 Calcul tarif:', { anneeVehicule, typeProbleme, avecIntervention, avecEnvoi });

  // Détection automatique type réparation (simple vs complexe)
  const problemesComplexes = [
    'airbag',
    'esp',
    'asr',
    'can-bus',
    'ordinateur',
    'circuit',
    'électronique',
    'multiple',
  ];

  const estComplexe = problemesComplexes.some(mot =>
    typeProbleme.toLowerCase().includes(mot)
  );

  const typeReparation = estComplexe ? 'COMPLEXE' : 'SIMPLE';

  const resultat = calculerTarif({
    anneeVehicule,
    typeReparation,
    avecInterventionVehicule: avecIntervention,
    avecEnvoiPostal: avecEnvoi,
  });

  console.log('✅ Tarif calculé:', resultat);

  return {
    ...resultat,
    typeReparation,
    estComplexe,
  };
};

/**
 * Générer description tarif pour facture
 */
export const genererDescriptionTarif = (calcul: ReturnType<typeof calculerTarifIntervention>) => {
  const lines = [];

  lines.push(`Réparation ${calcul.typeReparation.toLowerCase()} COM2000 (${calcul.categorieVehicule === 'AVANT_2013' ? 'avant 2013' : 'après 2012'}): ${calcul.tarifBase}€`);

  if (calcul.coutIntervention > 0) {
    lines.push(`Intervention sur véhicule (démontage + remontage + tests): ${calcul.coutIntervention}€`);
  }

  if (calcul.coutEnvoi > 0) {
    lines.push(`Envoi postal/point relais: ${calcul.coutEnvoi}€`);
  }

  lines.push(`\nGarantie: ${calcul.garantieMois} mois`);
  lines.push(`Durée estimée: ${calcul.dureeReparation} minutes`);

  return lines.join('\n');
};

/**
 * Calculer coût pièces depuis intervention_pieces
 */
export const calculerCoutPieces = (pieces: Array<{ prix_unitaire: number; quantite: number }>) => {
  return pieces.reduce((total, piece) => total + (piece.prix_unitaire * piece.quantite), 0);
};

/**
 * Calculer main d'oeuvre (60€/heure)
 */
export const calculerMainOeuvre = (heures: number, tauxHoraire = 60) => {
  return Math.round(heures * tauxHoraire * 100) / 100;
};
