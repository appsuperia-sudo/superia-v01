/**
 * Constantes de l'entreprise Électro Services 35
 * Informations issues des factures réelles et carte de visite
 */

export const COMPANY_INFO = {
  name: 'ÉLECTRO SERVICES 35',
  owner: 'Johann DANIAUX',
  address: {
    street: '9 Ter Les Noës',
    postalCode: '35890',
    city: 'BOURG-DES-COMPTES',
  },
  contact: {
    phone: '06 52 87 67 84',
    email: 'electroservices35@gmail.com',
  },
  siret: '841869019R35',
  regime: 'Auto-Entrepreneur',
  tva: {
    applicable: false,
    mention: 'TVA non-applicable, article 293B du CGI',
  },
  speciality: 'Spécialiste dans la réparation des commandes au volant de',
  brands: ['PEUGEOT', 'DS AUTOMOBILES', 'CITROËN'],
} as const;

export const BRAND_COLORS = {
  primary: '#00D9FF', // Cyan électrique
  secondary: '#001829', // Bleu foncé
  dark: '#003049',
  light: '#67E8F9',
} as const;

export const INVOICE_CONFIG = {
  garantieMention: 'Garantie pièces et main d\'œuvre',
  fraisPortDefaut: 10, // Frais de port par défaut en euros
  delaiPaiement: 30, // Délai de paiement en jours
} as const;
