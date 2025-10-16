/**
 * Mock Supabase pour les tests
 * Fournit des helpers pour mocker le client Supabase
 */

import { vi } from 'vitest';

export interface MockQueryBuilder {
  select: ReturnType<typeof vi.fn>;
  insert: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
  eq: ReturnType<typeof vi.fn>;
  neq: ReturnType<typeof vi.fn>;
  gt: ReturnType<typeof vi.fn>;
  gte: ReturnType<typeof vi.fn>;
  lt: ReturnType<typeof vi.fn>;
  lte: ReturnType<typeof vi.fn>;
  like: ReturnType<typeof vi.fn>;
  ilike: ReturnType<typeof vi.fn>;
  in: ReturnType<typeof vi.fn>;
  is: ReturnType<typeof vi.fn>;
  order: ReturnType<typeof vi.fn>;
  limit: ReturnType<typeof vi.fn>;
  range: ReturnType<typeof vi.fn>;
  single: ReturnType<typeof vi.fn>;
  maybeSingle: ReturnType<typeof vi.fn>;
}

/**
 * Créé un query builder chainable mocké
 */
export const createMockQueryBuilder = (finalData: any = null, finalError: any = null): MockQueryBuilder => {
  const builder: any = {};

  const methods = [
    'select', 'insert', 'update', 'delete',
    'eq', 'neq', 'gt', 'gte', 'lt', 'lte',
    'like', 'ilike', 'in', 'is',
    'order', 'limit', 'range',
  ];

  // Créer des fonctions chainables
  methods.forEach(method => {
    builder[method] = vi.fn(() => builder);
  });

  // single() et maybeSingle() retournent le résultat final
  builder.single = vi.fn(() => Promise.resolve({ data: finalData, error: finalError }));
  builder.maybeSingle = vi.fn(() => Promise.resolve({ data: finalData, error: finalError }));

  // Pour les requêtes qui retournent directement (pas single)
  builder.then = vi.fn((resolve) => {
    resolve({ data: finalData, error: finalError });
    return Promise.resolve({ data: finalData, error: finalError });
  });

  return builder as MockQueryBuilder;
};

/**
 * Mock du client Supabase complet
 */
export const createMockSupabaseClient = () => {
  return {
    from: vi.fn((table: string) => {
      // Retourne un query builder par défaut
      return createMockQueryBuilder();
    }),
    auth: {
      getSession: vi.fn(() => Promise.resolve({
        data: { session: null },
        error: null,
      })),
      getUser: vi.fn(() => Promise.resolve({
        data: { user: null },
        error: null,
      })),
      signInWithPassword: vi.fn(),
      signOut: vi.fn(),
      onAuthStateChange: vi.fn(() => ({
        data: { subscription: { unsubscribe: vi.fn() } },
      })),
    },
    storage: {
      from: vi.fn(() => ({
        upload: vi.fn(),
        download: vi.fn(),
        remove: vi.fn(),
        getPublicUrl: vi.fn(),
      })),
    },
  };
};

/**
 * Helper pour mocker une réponse Supabase réussie
 */
export const mockSuccessResponse = <T>(data: T) => ({
  data,
  error: null,
});

/**
 * Helper pour mocker une erreur Supabase
 */
export const mockErrorResponse = (message: string, code?: string) => ({
  data: null,
  error: {
    message,
    code: code || 'PGRST116',
    details: '',
    hint: '',
  },
});

/**
 * Mock data factory pour tests
 */
export const mockDataFactory = {
  client: (overrides = {}) => ({
    id: 'client-123',
    nom: 'Dupont',
    prenom: 'Jean',
    email: 'jean.dupont@example.com',
    telephone: '0612345678',
    adresse: '10 Rue de Paris',
    code_postal: '75001',
    ville: 'Paris',
    statut: 'commun',
    ca_total: 0,
    nombre_interventions: 0,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
    ...overrides,
  }),

  intervention: (overrides = {}) => ({
    id: 'int-123',
    numero: 'INT-2024-001',
    client_id: 'client-123',
    statut: 'en_cours',
    probleme_reporte: 'Clignotants ne fonctionnent pas',
    diagnostic: '',
    date_prise_en_charge: '2024-01-01',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
    ...overrides,
  }),

  stock: (overrides = {}) => ({
    id: 'stock-123',
    reference: 'COM2000-PSA',
    designation: 'Commodo COM2000 Peugeot/Citroën',
    quantite: 10,
    prix_achat: 50.00,
    prix_vente: 100.00,
    seuil_alerte: 5,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
    ...overrides,
  }),

  facture: (overrides = {}) => ({
    id: 'facture-123',
    numero: 'FACT-2024-001',
    client_id: 'client-123',
    intervention_id: 'int-123',
    montant_ht: 200.00,
    taux_tva: 20,
    montant_ttc: 240.00,
    statut: 'en_attente',
    date_emission: '2024-01-15',
    date_echeance: '2024-02-14',
    created_at: '2024-01-15T00:00:00Z',
    updated_at: '2024-01-15T00:00:00Z',
    ...overrides,
  }),

  piece: (overrides = {}) => ({
    id: 'piece-123',
    reference: 'REF-COM2000',
    nom: 'COM2000 Standard',
    description: 'Module commande au volant',
    marque: 'Peugeot',
    categorie: 'Electronique',
    marques_compatibles: ['Peugeot', 'Citroën', 'DS'],
    modeles_compatibles: ['208', '308', 'C3', 'DS3'],
    prix_achat: 50.00,
    prix_vente: 100.00,
    stock_actuel: 10,
    stock_minimum: 5,
    fournisseur: 'Fournisseur Test',
    emplacement: 'A1-B2',
    code_barre: '1234567890123',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
    ...overrides,
  }),
};
