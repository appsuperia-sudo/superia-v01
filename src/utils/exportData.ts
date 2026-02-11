/**
 * Utilitaires d'export de données
 */

import type { Client } from '@/services/clientService';

/**
 * Convertir données en CSV
 */
export const exportToCSV = <T extends Record<string, unknown>>(data: T[], filename: string) => {
  console.log('Export CSV:', filename, data.length, 'lignes');

  if (data.length === 0) {
    console.warn('Export CSV - Aucune donnee a exporter');
    return;
  }

  const headers = Object.keys(data[0]);
  const csvHeaders = headers.join(',');

  const csvRows = data.map(row => {
    return headers.map(header => {
      const value = row[header];

      if (value === null || value === undefined) return '';
      if (typeof value === 'object') return JSON.stringify(value).replace(/"/g, '""');

      const stringValue = String(value);
      if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
        return `"${stringValue.replace(/"/g, '""')}"`;
      }

      return stringValue;
    }).join(',');
  });

  const csv = [csvHeaders, ...csvRows].join('\n');

  downloadFile(csv, filename, 'text/csv;charset=utf-8;');
  console.log('Export CSV reussi');
};

/**
 * Convertir données en JSON
 */
export const exportToJSON = <T>(data: T[], filename: string) => {
  console.log('Export JSON:', filename, Array.isArray(data) ? data.length : 0, 'items');

  const json = JSON.stringify(data, null, 2);
  downloadFile(json, filename, 'application/json');
  console.log('Export JSON reussi');
};

/**
 * Télécharger fichier
 */
const downloadFile = (content: string, filename: string, mimeType: string) => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();

  setTimeout(() => URL.revokeObjectURL(url), 100);
};

/**
 * Formater nom fichier avec timestamp
 */
export const formatFilename = (base: string, extension: string) => {
  const now = new Date();
  const timestamp = now.toISOString().replace(/[:.]/g, '-').slice(0, -5);
  return `${base}_${timestamp}.${extension}`;
};

/**
 * Export clients
 */
export const exportClients = (clients: Client[], format: 'csv' | 'json' = 'csv') => {
  console.log('Export clients:', format, clients.length, 'clients');

  const formatted = clients.map(c => ({
    ID: c.id,
    Nom: c.nom,
    Prenom: c.prenom || '',
    Email: c.email || '',
    Telephone: c.telephone || '',
    Adresse: c.adresse_rue || '',
    'Code Postal': c.adresse_code_postal || '',
    Ville: c.adresse_ville || '',
    Statut: c.statut,
    'CA Total': c.ca_total || 0,
    'Nb Interventions': c.nombre_interventions || 0,
    'Date Creation': c.created_at,
  }));

  const filename = formatFilename('clients_superia', format);

  if (format === 'csv') {
    exportToCSV(formatted, filename);
  } else {
    exportToJSON(formatted, filename);
  }
};

interface InterventionExport {
  numero_intervention: string;
  client?: { nom: string; prenom?: string };
  reference_commodo?: string;
  probleme_reporte: string;
  diagnostic?: string;
  statut: string;
  priorite: string;
  date_reception: string;
  date_debut_travail?: string;
  date_fin_travail?: string;
  prix_estime?: number;
  prix_final?: number;
  cout_main_oeuvre: number;
  cout_pieces: number;
}

/**
 * Export interventions
 */
export const exportInterventions = (interventions: InterventionExport[], format: 'csv' | 'json' = 'csv') => {
  console.log('Export interventions:', format, interventions.length, 'interventions');

  const formatted = interventions.map(i => ({
    Numero: i.numero_intervention,
    Client: i.client ? `${i.client.nom} ${i.client.prenom || ''}`.trim() : '',
    'Ref Commodo': i.reference_commodo || '',
    Probleme: i.probleme_reporte,
    Diagnostic: i.diagnostic || '',
    Statut: i.statut,
    Priorite: i.priorite,
    'Date Reception': i.date_reception,
    'Date Debut': i.date_debut_travail || '',
    'Date Fin': i.date_fin_travail || '',
    'Prix Estime': i.prix_estime || 0,
    'Prix Final': i.prix_final || 0,
    'Cout Main Oeuvre': i.cout_main_oeuvre,
    'Cout Pieces': i.cout_pieces,
  }));

  const filename = formatFilename('interventions_superia', format);

  if (format === 'csv') {
    exportToCSV(formatted, filename);
  } else {
    exportToJSON(formatted, filename);
  }
};

interface FactureExport {
  numero_facture: string;
  client?: { nom: string; prenom?: string };
  montant_ht: number;
  taux_tva: number;
  montant_ttc: number;
  statut: string;
  date_emission: string;
  date_echeance: string;
  date_paiement?: string;
  mode_paiement?: string;
}

/**
 * Export factures
 */
export const exportFactures = (factures: FactureExport[], format: 'csv' | 'json' = 'csv') => {
  console.log('Export factures:', format, factures.length, 'factures');

  const formatted = factures.map(f => ({
    Numero: f.numero_facture,
    Client: f.client ? `${f.client.nom} ${f.client.prenom || ''}`.trim() : '',
    'Montant HT': f.montant_ht,
    'Taux TVA': f.taux_tva,
    'Montant TTC': f.montant_ttc,
    Statut: f.statut,
    'Date Emission': f.date_emission,
    'Date Echeance': f.date_echeance,
    'Date Paiement': f.date_paiement || '',
    'Mode Paiement': f.mode_paiement || '',
  }));

  const filename = formatFilename('factures_superia', format);

  if (format === 'csv') {
    exportToCSV(formatted, filename);
  } else {
    exportToJSON(formatted, filename);
  }
};

interface PieceExport {
  reference: string;
  nom: string;
  description?: string;
  categorie?: string;
  prix_achat?: number;
  prix_vente: number;
  stock_actuel: number;
  stock_minimum: number;
  fournisseur?: string;
  emplacement?: string;
}

/**
 * Export stock
 */
export const exportStock = (pieces: PieceExport[], format: 'csv' | 'json' = 'csv') => {
  console.log('Export stock:', format, pieces.length, 'pieces');

  const formatted = pieces.map(p => ({
    Reference: p.reference,
    Nom: p.nom,
    Description: p.description || '',
    Categorie: p.categorie || '',
    'Prix Achat': p.prix_achat || 0,
    'Prix Vente': p.prix_vente,
    'Stock Actuel': p.stock_actuel,
    'Stock Minimum': p.stock_minimum,
    Fournisseur: p.fournisseur || '',
    Emplacement: p.emplacement || '',
  }));

  const filename = formatFilename('stock_superia', format);

  if (format === 'csv') {
    exportToCSV(formatted, filename);
  } else {
    exportToJSON(formatted, filename);
  }
};
