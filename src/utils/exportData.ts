/**
 * Utilitaires d'export de données
 */

/**
 * Convertir données en CSV
 */
export const exportToCSV = (data: any[], filename: string) => {
  console.log('📥 Export CSV:', filename, data.length, 'lignes');

  if (data.length === 0) {
    console.warn('⚠️ Export CSV - Aucune donnée à exporter');
    return;
  }

  // Headers
  const headers = Object.keys(data[0]);
  const csvHeaders = headers.join(',');

  // Rows
  const csvRows = data.map(row => {
    return headers.map(header => {
      const value = row[header];

      // Échapper les virgules et guillemets
      if (value === null || value === undefined) return '';
      if (typeof value === 'object') return JSON.stringify(value).replace(/"/g, '""');

      const stringValue = String(value);
      if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
        return `"${stringValue.replace(/"/g, '""')}"`;
      }

      return stringValue;
    }).join(',');
  });

  // Combiner
  const csv = [csvHeaders, ...csvRows].join('\n');

  // Télécharger
  downloadFile(csv, filename, 'text/csv;charset=utf-8;');
  console.log('✅ Export CSV réussi');
};

/**
 * Convertir données en JSON
 */
export const exportToJSON = (data: any[], filename: string) => {
  console.log('📥 Export JSON:', filename, data.length, 'items');

  const json = JSON.stringify(data, null, 2);
  downloadFile(json, filename, 'application/json');
  console.log('✅ Export JSON réussi');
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

  // Cleanup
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
export const exportClients = (clients: any[], format: 'csv' | 'json' = 'csv') => {
  console.log('📤 Export clients:', format, clients.length, 'clients');

  const formatted = clients.map(c => ({
    ID: c.id,
    Nom: c.nom,
    Prénom: c.prenom,
    Email: c.email || '',
    Téléphone: c.telephone || '',
    Adresse: c.adresse || '',
    'Code Postal': c.code_postal || '',
    Ville: c.ville || '',
    Statut: c.statut,
    'CA Total': c.ca_total || 0,
    'Nb Interventions': c.nombre_interventions || 0,
    'Date Création': c.created_at,
  }));

  const filename = formatFilename('clients_superia', format);

  if (format === 'csv') {
    exportToCSV(formatted, filename);
  } else {
    exportToJSON(formatted, filename);
  }
};

/**
 * Export interventions
 */
export const exportInterventions = (interventions: any[], format: 'csv' | 'json' = 'csv') => {
  console.log('📤 Export interventions:', format, interventions.length, 'interventions');

  const formatted = interventions.map(i => ({
    Numéro: i.numero_intervention,
    Client: i.client ? `${i.client.nom} ${i.client.prenom}` : '',
    'Réf Commodo': i.reference_commodo || '',
    Problème: i.probleme_reporte,
    Diagnostic: i.diagnostic || '',
    Statut: i.statut,
    Priorité: i.priorite,
    'Date Réception': i.date_reception,
    'Date Début': i.date_debut_travail || '',
    'Date Fin': i.date_fin_travail || '',
    'Prix Estimé': i.prix_estime || 0,
    'Prix Final': i.prix_final || 0,
    'Coût Main Oeuvre': i.cout_main_oeuvre,
    'Coût Pièces': i.cout_pieces,
  }));

  const filename = formatFilename('interventions_superia', format);

  if (format === 'csv') {
    exportToCSV(formatted, filename);
  } else {
    exportToJSON(formatted, filename);
  }
};

/**
 * Export factures
 */
export const exportFactures = (factures: any[], format: 'csv' | 'json' = 'csv') => {
  console.log('📤 Export factures:', format, factures.length, 'factures');

  const formatted = factures.map(f => ({
    Numéro: f.numero_facture,
    Client: f.client ? `${f.client.nom} ${f.client.prenom}` : '',
    'Montant HT': f.montant_ht,
    'Taux TVA': f.taux_tva,
    'Montant TTC': f.montant_ttc,
    Statut: f.statut,
    'Date Émission': f.date_emission,
    'Date Échéance': f.date_echeance,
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

/**
 * Export stock
 */
export const exportStock = (pieces: any[], format: 'csv' | 'json' = 'csv') => {
  console.log('📤 Export stock:', format, pieces.length, 'pièces');

  const formatted = pieces.map(p => ({
    Référence: p.reference,
    Nom: p.nom,
    Description: p.description || '',
    Catégorie: p.categorie || '',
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
