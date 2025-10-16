/**
 * 🌱 Seed Script - Clients Intelligents avec Distribution RFM Réaliste
 * SUPERIA V1.0 - Génère données de démo pour ML Anti-Churn
 *
 * Distribution cible:
 * - 15% Champions (RFM 555, 554, 545)
 * - 20% Fidèles (RFM 543, 444, 435)
 * - 15% Nouveaux (RFM 512, 511, 421)
 * - 10% Besoin attention (RFM 343, 334, 325)
 * - 15% À risque (RFM 255, 244, 243)
 * - 10% VIP critiques (RFM 155, 154, 144)
 * - 10% Hibernation (RFM 232, 231, 241)
 * - 5% Perdus (RFM 111, 121, 131)
 */

import { createClient } from '@supabase/supabase-js';

// Configuration Supabase
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || '';
const SUPABASE_KEY = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || '';

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('❌ Variables VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY requises');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Noms français réalistes
const PRENOMS = [
  'Jean', 'Marie', 'Pierre', 'Sophie', 'Luc', 'Anne', 'Michel', 'Isabelle',
  'François', 'Catherine', 'Jacques', 'Nathalie', 'Philippe', 'Martine',
  'Alain', 'Christine', 'Bernard', 'Sylvie', 'Patrick', 'Monique',
  'Daniel', 'Nicole', 'Christian', 'Françoise', 'Laurent', 'Valérie',
  'Marc', 'Sandrine', 'Olivier', 'Stéphanie', 'Thierry', 'Corinne',
  'Didier', 'Brigitte', 'Bruno', 'Chantal', 'Dominique', 'Véronique',
  'Gérard', 'Pascale', 'André', 'Agnès', 'René', 'Jacqueline', 'Paul', 'Danielle',
];

const NOMS = [
  'Martin', 'Bernard', 'Dubois', 'Thomas', 'Robert', 'Richard', 'Petit',
  'Durand', 'Leroy', 'Moreau', 'Simon', 'Laurent', 'Lefebvre', 'Michel',
  'Garcia', 'David', 'Bertrand', 'Roux', 'Vincent', 'Fournier', 'Morel',
  'Girard', 'André', 'Lefevre', 'Mercier', 'Dupont', 'Lambert', 'Bonnet',
  'François', 'Martinez', 'Legrand', 'Garnier', 'Faure', 'Rousseau', 'Blanc',
  'Guerin', 'Muller', 'Henry', 'Roussel', 'Nicolas', 'Perrin', 'Morin',
  'Mathieu', 'Clement', 'Gauthier', 'Dumont', 'Lopez', 'Fontaine',
];

const VILLES = [
  'Paris', 'Lyon', 'Marseille', 'Toulouse', 'Nice', 'Nantes', 'Strasbourg',
  'Montpellier', 'Bordeaux', 'Lille', 'Rennes', 'Reims', 'Le Havre',
  'Saint-Étienne', 'Toulon', 'Grenoble', 'Dijon', 'Angers', 'Nîmes',
  'Villeurbanne', 'Le Mans', 'Aix-en-Provence', 'Clermont-Ferrand', 'Brest',
];

const MARQUES = ['Peugeot', 'Citroën', 'DS', 'Opel'];

const MODELES: Record<string, string[]> = {
  Peugeot: ['208', '308', '2008', '3008', '5008', '508', '206', '207', '307'],
  Citroën: ['C3', 'C4', 'C5', 'Berlingo', 'Picasso', 'C3 Aircross', 'C4 Cactus'],
  DS: ['DS3', 'DS4', 'DS7', 'DS9'],
  Opel: ['Corsa', 'Astra', 'Mokka', 'Insignia', 'Crossland'],
};

/**
 * Génère un client selon un profil RFM
 */
interface ClientProfile {
  recency: number; // 1-5 (5 = récent)
  frequency: number; // 1-5 (5 = fréquent)
  monetary: number; // 1-5 (5 = gros CA)
  statut: 'commun' | 'interessant' | 'vip';
}

const RFM_PROFILES: Record<string, ClientProfile> = {
  // Champions (15%)
  champion_1: { recency: 5, frequency: 5, monetary: 5, statut: 'vip' },
  champion_2: { recency: 5, frequency: 5, monetary: 4, statut: 'vip' },
  champion_3: { recency: 5, frequency: 4, monetary: 5, statut: 'vip' },

  // Fidèles (20%)
  loyal_1: { recency: 5, frequency: 4, monetary: 3, statut: 'interessant' },
  loyal_2: { recency: 4, frequency: 4, monetary: 4, statut: 'interessant' },
  loyal_3: { recency: 4, frequency: 3, monetary: 5, statut: 'vip' },

  // Nouveaux (15%)
  new_1: { recency: 5, frequency: 1, monetary: 2, statut: 'commun' },
  new_2: { recency: 5, frequency: 1, monetary: 1, statut: 'commun' },
  new_3: { recency: 4, frequency: 2, monetary: 1, statut: 'commun' },

  // Besoin attention (10%)
  attention_1: { recency: 3, frequency: 4, monetary: 3, statut: 'interessant' },
  attention_2: { recency: 3, frequency: 3, monetary: 4, statut: 'interessant' },

  // À risque (15%)
  risk_1: { recency: 2, frequency: 5, monetary: 5, statut: 'vip' },
  risk_2: { recency: 2, frequency: 4, monetary: 4, statut: 'interessant' },
  risk_3: { recency: 2, frequency: 4, monetary: 3, statut: 'interessant' },

  // VIP critiques (10%)
  critical_1: { recency: 1, frequency: 5, monetary: 5, statut: 'vip' },
  critical_2: { recency: 1, frequency: 5, monetary: 4, statut: 'vip' },

  // Hibernation (10%)
  hibernating_1: { recency: 2, frequency: 3, monetary: 2, statut: 'commun' },
  hibernating_2: { recency: 2, frequency: 3, monetary: 1, statut: 'commun' },

  // Perdus (5%)
  lost_1: { recency: 1, frequency: 1, monetary: 1, statut: 'commun' },
  lost_2: { recency: 1, frequency: 2, monetary: 1, statut: 'commun' },
};

/**
 * Convertit score RFM en valeurs réelles
 */
function rfmToRealValues(profile: ClientProfile): {
  nombre_interventions: number;
  ca_total: number;
  derniere_intervention: string;
} {
  // Frequency (1-5) → Nombre interventions
  const frequencyMap: Record<number, number> = {
    1: randomInt(0, 1),
    2: randomInt(2, 3),
    3: randomInt(3, 5),
    4: randomInt(5, 9),
    5: randomInt(10, 15),
  };

  const nombre_interventions = frequencyMap[profile.frequency] || 1;

  // Monetary (1-5) → CA total (basé sur tarifs COM2000: 170-260€)
  const monetaryMap: Record<number, [number, number]> = {
    1: [170, 400], // 1-2 interventions basiques
    2: [400, 700], // 2-3 interventions
    3: [700, 1200], // 3-5 interventions
    4: [1200, 2000], // 5-8 interventions
    5: [2000, 3500], // 10+ interventions
  };

  const [minCA, maxCA] = monetaryMap[profile.monetary] || [200, 500];
  const ca_total = randomInt(minCA, maxCA);

  // Recency (1-5) → Jours depuis dernière intervention
  const recencyMap: Record<number, [number, number]> = {
    1: [181, 365], // > 6 mois
    2: [91, 180], // 3-6 mois
    3: [61, 90], // 2-3 mois
    4: [31, 60], // 1-2 mois
    5: [0, 30], // < 1 mois
  };

  const [minDays, maxDays] = recencyMap[profile.recency] || [30, 90];
  const daysAgo = randomInt(minDays, maxDays);
  const derniere_intervention = new Date(
    Date.now() - daysAgo * 24 * 60 * 60 * 1000
  ).toISOString();

  return {
    nombre_interventions,
    ca_total,
    derniere_intervention,
  };
}

/**
 * Génère un client
 */
function generateClient(profileKey: string): any {
  const profile = RFM_PROFILES[profileKey];
  if (!profile) throw new Error(`Profile ${profileKey} not found`);

  const prenom = randomChoice(PRENOMS);
  const nom = randomChoice(NOMS);
  const marque = randomChoice(MARQUES);
  const modele = randomChoice(MODELES[marque]);

  const { nombre_interventions, ca_total, derniere_intervention } =
    rfmToRealValues(profile);

  return {
    nom: `${nom} ${prenom}`,
    telephone: `06${randomInt(10000000, 99999999)}`,
    email: Math.random() > 0.5 ? `${prenom.toLowerCase()}.${nom.toLowerCase()}@gmail.com` : null,
    statut: profile.statut,
    adresse_ville: randomChoice(VILLES),
    adresse_code_postal: `${randomInt(10000, 95999)}`,
    vehicule_marque: marque,
    vehicule_modele: modele,
    vehicule_annee: randomInt(2008, 2023),
    ca_total,
    nombre_interventions,
    derniere_intervention,
    notes: Math.random() > 0.7 ? 'Client généré automatiquement (seed data)' : null,
    created_at: new Date(
      Date.now() - randomInt(0, 730) * 24 * 60 * 60 * 1000
    ).toISOString(), // 0-2 ans
  };
}

/**
 * Utils
 */
function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomChoice<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Main seed function
 */
async function seedClients() {
  console.log('🌱 Seed Clients Intelligents - SUPERIA V1.0\n');

  // Distribution selon profils
  const distribution = [
    ...Array(12).fill('champion_1'),
    ...Array(3).fill('champion_2'),
    ...Array(3).fill('champion_3'),
    ...Array(10).fill('loyal_1'),
    ...Array(6).fill('loyal_2'),
    ...Array(4).fill('loyal_3'),
    ...Array(8).fill('new_1'),
    ...Array(6).fill('new_2'),
    ...Array(4).fill('new_3'),
    ...Array(5).fill('attention_1'),
    ...Array(5).fill('attention_2'),
    ...Array(6).fill('risk_1'),
    ...Array(5).fill('risk_2'),
    ...Array(4).fill('risk_3'),
    ...Array(5).fill('critical_1'),
    ...Array(5).fill('critical_2'),
    ...Array(5).fill('hibernating_1'),
    ...Array(5).fill('hibernating_2'),
    ...Array(3).fill('lost_1'),
    ...Array(2).fill('lost_2'),
  ];

  console.log(`📊 Distribution RFM:`);
  console.log(`   Champions: ${distribution.filter(p => p.startsWith('champion')).length}`);
  console.log(`   Fidèles: ${distribution.filter(p => p.startsWith('loyal')).length}`);
  console.log(`   Nouveaux: ${distribution.filter(p => p.startsWith('new')).length}`);
  console.log(`   Besoin attention: ${distribution.filter(p => p.startsWith('attention')).length}`);
  console.log(`   À risque: ${distribution.filter(p => p.startsWith('risk')).length}`);
  console.log(`   VIP critiques: ${distribution.filter(p => p.startsWith('critical')).length}`);
  console.log(`   Hibernation: ${distribution.filter(p => p.startsWith('hibernating')).length}`);
  console.log(`   Perdus: ${distribution.filter(p => p.startsWith('lost')).length}`);
  console.log(`   TOTAL: ${distribution.length} clients\n`);

  // Générer clients
  const clients = distribution.map((profileKey) => generateClient(profileKey));

  console.log('💾 Insertion dans Supabase...');

  // Insert batch (50 à la fois pour éviter timeout)
  const batchSize = 50;
  for (let i = 0; i < clients.length; i += batchSize) {
    const batch = clients.slice(i, i + batchSize);

    const { data, error } = await supabase.from('clients').insert(batch);

    if (error) {
      console.error(`❌ Erreur batch ${i / batchSize + 1}:`, error);
      throw error;
    }

    console.log(`   ✅ Batch ${i / batchSize + 1}/${Math.ceil(clients.length / batchSize)} (${batch.length} clients)`);
  }

  console.log('\n✅ Seed complété avec succès!');
  console.log(`🎉 ${clients.length} clients créés avec distribution RFM réaliste`);
  console.log('\n💡 Prochaine étape: Aller sur /churn-prevention pour voir le dashboard ML');
}

// Exécution
seedClients()
  .then(() => {
    console.log('\n✨ Done!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Erreur seed:', error);
    process.exit(1);
  });
