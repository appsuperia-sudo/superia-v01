/**
 * 📄 Générateur PDF Factures Électro Services 35
 * Auto-entrepreneur - TVA non-applicable (article 293B du CGI)
 * Utilise window.print() pour générer des PDFs sans dépendances externes
 */

import { COMPANY_INFO, BRAND_COLORS, INVOICE_CONFIG } from '../constants/company';

export interface ArticleFacture {
  designation: string;
  quantite: number;
  prix_unitaire: number;
  total: number;
}

export interface FactureData {
  numero: string;
  date_emission: string;
  date_echeance: string;
  client: {
    nom: string;
    prenom: string;
    adresse?: string;
    code_postal?: string;
    ville?: string;
    telephone: string;
    email?: string;
  };
  intervention?: {
    numero: string;
    probleme: string;
    diagnostic: string;
    garantie_mois?: number;
  };
  articles?: ArticleFacture[];
  montant_ht: number;
  taux_tva: number; // Conservé pour compatibilité mais non utilisé (auto-entrepreneur)
  montant_ttc: number;
  frais_port?: number;
  mode_paiement?: string;
  date_paiement?: string;
  notes?: string;
}

/**
 * Génère le HTML pour une facture Électro Services 35
 */
export const generateFactureHTML = (facture: FactureData): string => {
  // Calcul du montant total (en auto-entrepreneur, pas de distinction HT/TTC)
  const montantTotal = facture.montant_ttc;
  const fraisPort = facture.frais_port || 0;
  const solde = montantTotal + fraisPort;

  return `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Facture ${facture.numero} - ${COMPANY_INFO.name}</title>
  <style>
    @page {
      size: A4;
      margin: 20mm;
    }

    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: 'Arial', sans-serif;
      font-size: 11pt;
      line-height: 1.6;
      color: #333;
      background: linear-gradient(135deg, ${BRAND_COLORS.secondary} 0%, ${BRAND_COLORS.dark} 100%);
      background-attachment: fixed;
    }

    .container {
      max-width: 210mm;
      margin: 0 auto;
      padding: 20px;
      background: white;
      box-shadow: 0 10px 50px rgba(0, 0, 0, 0.3);
    }

    .header {
      position: relative;
      display: flex;
      justify-content: space-between;
      align-items: start;
      margin-bottom: 40px;
      padding: 30px;
      background: url('/assets/circuit-background.png') center/cover;
      background-color: ${BRAND_COLORS.secondary};
      border-bottom: 4px solid ${BRAND_COLORS.primary};
    }

    .header::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: ${BRAND_COLORS.secondary};
      opacity: 0.92;
      z-index: 0;
    }

    .header > * {
      position: relative;
      z-index: 1;
    }

    .logo {
      font-size: 28pt;
      font-weight: bold;
      color: ${BRAND_COLORS.primary};
      text-shadow: 0 0 20px rgba(0, 217, 255, 0.5);
      letter-spacing: 2px;
    }

    .logo-subtitle {
      font-size: 9pt;
      color: ${BRAND_COLORS.light};
      margin-top: 5px;
    }

    .logo-brands {
      font-size: 8pt;
      color: #fff;
      margin-top: 3px;
      opacity: 0.8;
    }

    .company-info {
      text-align: right;
      font-size: 9pt;
      color: #fff;
    }

    .company-info strong {
      color: ${BRAND_COLORS.primary};
      font-size: 10pt;
    }

    .invoice-title {
      font-size: 20pt;
      font-weight: bold;
      color: ${BRAND_COLORS.secondary};
      margin-bottom: 30px;
      text-align: center;
      padding: 15px;
      background: linear-gradient(90deg, transparent, ${BRAND_COLORS.primary}15, transparent);
      border-left: 4px solid ${BRAND_COLORS.primary};
      border-right: 4px solid ${BRAND_COLORS.primary};
    }

    .parties {
      display: flex;
      justify-content: space-between;
      margin-bottom: 40px;
      gap: 20px;
    }

    .party {
      width: 48%;
    }

    .party-title {
      font-weight: bold;
      font-size: 10pt;
      color: ${BRAND_COLORS.secondary};
      margin-bottom: 10px;
      text-transform: uppercase;
      padding-bottom: 5px;
      border-bottom: 2px solid ${BRAND_COLORS.primary};
    }

    .party-content {
      background: #f8fafc;
      padding: 15px;
      border-left: 3px solid ${BRAND_COLORS.primary};
      min-height: 120px;
    }

    .invoice-info {
      background: ${BRAND_COLORS.primary}15;
      padding: 15px;
      margin-bottom: 30px;
      border-radius: 5px;
      border: 1px solid ${BRAND_COLORS.primary}40;
    }

    .invoice-info table {
      width: 100%;
    }

    .invoice-info td {
      padding: 5px 0;
    }

    .invoice-info td:first-child {
      font-weight: bold;
      width: 150px;
    }

    .articles-table {
      width: 100%;
      border-collapse: collapse;
      margin: 30px 0;
    }

    .articles-table thead {
      background: ${BRAND_COLORS.secondary};
      color: white;
    }

    .articles-table th {
      padding: 12px;
      text-align: left;
      font-size: 10pt;
      font-weight: bold;
    }

    .articles-table td {
      padding: 10px 12px;
      border-bottom: 1px solid #e2e8f0;
    }

    .articles-table tbody tr:hover {
      background: ${BRAND_COLORS.primary}08;
    }

    .articles-table .text-right {
      text-align: right;
    }

    .articles-table .text-center {
      text-align: center;
    }

    .details {
      margin-bottom: 30px;
    }

    .details-title {
      font-weight: bold;
      font-size: 11pt;
      color: ${BRAND_COLORS.secondary};
      margin-bottom: 10px;
      text-transform: uppercase;
      padding-bottom: 5px;
      border-bottom: 2px solid ${BRAND_COLORS.primary};
    }

    .details-content {
      background: #f8fafc;
      padding: 15px;
      border-left: 3px solid ${BRAND_COLORS.primary};
    }

    .totals {
      margin-top: 40px;
      margin-left: auto;
      width: 350px;
    }

    .totals table {
      width: 100%;
      border-collapse: collapse;
    }

    .totals td {
      padding: 10px;
      border-bottom: 1px solid #e2e8f0;
    }

    .totals td:first-child {
      text-align: left;
      font-weight: 500;
    }

    .totals td:last-child {
      text-align: right;
      font-weight: bold;
    }

    .solde-du {
      background: #6b7280;
      color: white;
      font-size: 14pt;
    }

    .footer {
      margin-top: 60px;
      padding-top: 20px;
      border-top: 2px solid ${BRAND_COLORS.primary};
      font-size: 8pt;
      color: #666;
      text-align: center;
    }

    .footer strong {
      color: ${BRAND_COLORS.secondary};
    }

    .tva-note {
      background: #fef3c7;
      padding: 10px;
      margin: 20px 0;
      border-left: 3px solid #f59e0b;
      font-size: 9pt;
      font-style: italic;
    }

    .payment-status {
      display: inline-block;
      padding: 8px 20px;
      background: #10b981;
      color: white;
      border-radius: 25px;
      font-size: 10pt;
      font-weight: bold;
      margin-bottom: 20px;
      box-shadow: 0 4px 15px rgba(16, 185, 129, 0.3);
    }

    .payment-status.unpaid {
      background: #f59e0b;
      box-shadow: 0 4px 15px rgba(245, 158, 11, 0.3);
    }

    @media print {
      body {
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
        background: white;
      }

      .container {
        padding: 0;
        box-shadow: none;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <!-- Header -->
    <div class="header">
      <div>
        <div class="logo">${COMPANY_INFO.name}</div>
        <div class="logo-subtitle">${COMPANY_INFO.speciality}</div>
        <div class="logo-brands">${COMPANY_INFO.brands.join(' • ')}</div>
      </div>
      <div class="company-info">
        <strong>${COMPANY_INFO.owner}</strong><br>
        ${COMPANY_INFO.address.street}<br>
        ${COMPANY_INFO.address.postalCode} ${COMPANY_INFO.address.city}<br>
        SIRET: ${COMPANY_INFO.siret}<br>
        ${COMPANY_INFO.contact.phone}<br>
        ${COMPANY_INFO.contact.email}
      </div>
    </div>

    <!-- Invoice Title -->
    <div class="invoice-title">FACTURE ${facture.numero}</div>

    ${facture.date_paiement
      ? '<div style="text-align: center;"><div class="payment-status">✓ PAYÉE</div></div>'
      : '<div style="text-align: center;"><div class="payment-status unpaid">⏳ EN ATTENTE DE PAIEMENT</div></div>'
    }

    <!-- Invoice Info -->
    <div class="invoice-info">
      <table>
        <tr>
          <td>Date d'émission :</td>
          <td>${new Date(facture.date_emission).toLocaleDateString('fr-FR')}</td>
        </tr>
        <tr>
          <td>Date d'échéance :</td>
          <td>${new Date(facture.date_echeance).toLocaleDateString('fr-FR')}</td>
        </tr>
        ${facture.intervention ? `
        <tr>
          <td>N° Intervention :</td>
          <td><strong>${facture.intervention.numero}</strong></td>
        </tr>
        ` : ''}
      </table>
    </div>

    <!-- Parties -->
    <div class="parties">
      <!-- Vendeur -->
      <div class="party">
        <div class="party-title">Prestataire</div>
        <div class="party-content">
          <strong>${COMPANY_INFO.name}</strong><br>
          ${COMPANY_INFO.owner}<br>
          ${COMPANY_INFO.address.street}<br>
          ${COMPANY_INFO.address.postalCode} ${COMPANY_INFO.address.city}<br>
          ${COMPANY_INFO.contact.phone}<br>
          ${COMPANY_INFO.contact.email}
        </div>
      </div>

      <!-- Client -->
      <div class="party">
        <div class="party-title">Client</div>
        <div class="party-content">
          <strong>${facture.client.nom} ${facture.client.prenom}</strong><br>
          ${facture.client.adresse || ''}<br>
          ${facture.client.code_postal && facture.client.ville
            ? `${facture.client.code_postal} ${facture.client.ville}<br>`
            : ''
          }
          ${facture.client.telephone}<br>
          ${facture.client.email || ''}
        </div>
      </div>
    </div>

    <!-- Articles -->
    ${facture.articles && facture.articles.length > 0 ? `
    <table class="articles-table">
      <thead>
        <tr>
          <th>DÉSIGNATION</th>
          <th class="text-center">QTÉ</th>
          <th class="text-right">P.U.</th>
          <th class="text-right">TOTAL</th>
        </tr>
      </thead>
      <tbody>
        ${facture.articles.map(article => `
        <tr>
          <td>${article.designation}</td>
          <td class="text-center">${article.quantite}</td>
          <td class="text-right">${article.prix_unitaire.toFixed(2)} €</td>
          <td class="text-right">${article.total.toFixed(2)} €</td>
        </tr>
        `).join('')}
      </tbody>
    </table>
    ` : ''}

    <!-- Détails intervention -->
    ${facture.intervention ? `
    <div class="details">
      <div class="details-title">Détails de la réparation</div>
      <div class="details-content">
        <strong>Problème :</strong> ${facture.intervention.probleme}<br>
        ${facture.intervention.diagnostic ? `<strong>Diagnostic :</strong> ${facture.intervention.diagnostic}<br>` : ''}
        ${facture.intervention.garantie_mois ? `<strong>Garantie :</strong> ${facture.intervention.garantie_mois} mois pièces et main d'œuvre` : ''}
      </div>
    </div>
    ` : ''}

    <!-- Note TVA -->
    <div class="tva-note">
      ${COMPANY_INFO.regime} - ${COMPANY_INFO.tva.mention}
    </div>

    <!-- Notes -->
    ${facture.notes ? `
    <div class="details">
      <div class="details-title">Notes</div>
      <div class="details-content">
        ${facture.notes}
      </div>
    </div>
    ` : ''}

    <!-- Totaux -->
    <div class="totals">
      <table>
        <tr>
          <td>Montant réparation :</td>
          <td>${montantTotal.toFixed(2)} €</td>
        </tr>
        ${fraisPort > 0 ? `
        <tr>
          <td>Frais de port :</td>
          <td>${fraisPort.toFixed(2)} €</td>
        </tr>
        ` : ''}
        <tr class="solde-du">
          <td>SOLDE DÛ :</td>
          <td>${solde.toFixed(2)} €</td>
        </tr>
      </table>
    </div>

    ${facture.date_paiement ? `
    <div style="margin-top: 20px; padding: 15px; background: #d1fae5; border-left: 3px solid #10b981;">
      <strong>Paiement reçu le ${new Date(facture.date_paiement).toLocaleDateString('fr-FR')}</strong><br>
      Mode : ${facture.mode_paiement || 'Non spécifié'}
    </div>
    ` : `
    <div style="margin-top: 20px; padding: 15px; background: #fef3c7; border-left: 3px solid #f59e0b;">
      <strong>Paiement attendu avant le ${new Date(facture.date_echeance).toLocaleDateString('fr-FR')}</strong><br>
      Modes acceptés : Virement bancaire, Chèque, Espèces
    </div>
    `}

    <!-- Footer -->
    <div class="footer">
      <p>
        <strong>${COMPANY_INFO.name}</strong> - ${COMPANY_INFO.owner}<br>
        ${COMPANY_INFO.address.street}, ${COMPANY_INFO.address.postalCode} ${COMPANY_INFO.address.city}<br>
        SIRET: ${COMPANY_INFO.siret} | ${COMPANY_INFO.contact.phone} | ${COMPANY_INFO.contact.email}<br>
        ${INVOICE_CONFIG.garantieMention} | Délai de paiement : ${INVOICE_CONFIG.delaiPaiement} jours<br>
        <small>Document généré le ${new Date().toLocaleDateString('fr-FR')}</small>
      </p>
    </div>
  </div>
</body>
</html>
  `;
};

/**
 * Ouvre la fenêtre d'impression pour générer le PDF
 */
export const printFacture = (facture: FactureData): void => {
  const html = generateFactureHTML(facture);

  // Créer une nouvelle fenêtre
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    throw new Error('Popup bloquée. Autorisez les popups pour imprimer.');
  }

  printWindow.document.write(html);
  printWindow.document.close();

  // Attendre que le contenu soit chargé puis imprimer
  printWindow.onload = () => {
    setTimeout(() => {
      printWindow.print();
    }, 250);
  };
};

/**
 * Télécharge la facture en HTML (peut être sauvegardé en PDF via navigateur)
 */
export const downloadFactureHTML = (facture: FactureData): void => {
  const html = generateFactureHTML(facture);
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Facture_${facture.numero}_ElectroServices35.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
