/**
 * 🧪 TEST DATA - Playwright E2E
 *
 * Données de test pour les scénarios E2E
 * IMPORTANT: Ces credentials doivent exister en base de données de test
 */

export const TEST_USER = {
  email: 'test@superia.com',
  password: 'TestPassword123!',
  nom: 'Test',
  prenom: 'User'
};

export const INVALID_USER = {
  email: 'invalid@example.com',
  password: 'wrongpassword123'
};

export const TEST_CLIENT = {
  nom: 'Test Client E2E',
  prenom: 'Jean',
  telephone: '0612345678',
  email: 'client.test@example.com',
  statut: 'commun' as const,
  adresse_ville: 'Rennes',
  adresse_code_postal: '35000'
};

export const TEST_PIECE = {
  nom: 'Pièce Test E2E',
  reference: 'TEST-E2E-001',
  categorie: 'Electronique',
  prix_achat: 10.00,
  prix_vente: 25.00,
  stock_actuel: 50,
  stock_minimum: 10,
  fournisseur: 'Fournisseur Test'
};

export const TEST_REPARATION = {
  type_appareil: 'Commodo COM2000',
  panne_constatee: 'Test panne E2E',
  statut: 'en_attente' as const,
  priorite: 'normale' as const,
  devis_estime: 150.00
};

/**
 * Timeouts personnalisés pour les tests
 */
export const TIMEOUTS = {
  navigation: 10000,
  action: 5000,
  login: 15000,
  apiCall: 10000
};

/**
 * Sélecteurs communs
 */
export const SELECTORS = {
  login: {
    emailInput: 'input[type="email"]',
    passwordInput: 'input[type="password"]',
    submitButton: 'button[type="submit"]',
    errorMessage: '[role="alert"]',
    loginTitle: 'text=Connexion'
  },
  dashboard: {
    welcomeMessage: 'text=Tableau de bord',
    navigation: 'nav',
    logoutButton: 'button:has-text("Déconnexion")'
  },
  clients: {
    addButton: 'button:has-text("Ajouter")',
    searchInput: 'input[placeholder*="Rechercher"]',
    table: 'table',
    rows: 'tbody tr'
  },
  stock: {
    addButton: 'button:has-text("Ajouter")',
    searchInput: 'input[placeholder*="Rechercher"]',
    scanButton: 'button:has-text("Scanner")'
  }
};
