/**
 * 📄 PDF EXPORT SERVICE
 *
 * Génération PDF pour factures et attestations
 * - Factures avec logo SUPERIA
 * - Attestations de garantie
 * - Export local + partage
 */

import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export interface FactureData {
  numero: string;
  date_emission: string;
  date_echeance: string;
  client: {
    nom: string;
    prenom?: string;
    adresse?: string;
    ville?: string;
    code_postal?: string;
    telephone: string;
    email?: string;
  };
  intervention: {
    numero_reference: string;
    vehicule_marque: string;
    vehicule_modele: string;
    immatriculation?: string;
    pannes: string[];
    date_intervention: string;
  };
  items: {
    designation: string;
    quantite: number;
    prix_unitaire: number;
    total: number;
  }[];
  totaux: {
    ht: number;
    tva: number;
    tva_taux: number; // 20%
    ttc: number;
  };
  paiement: {
    mode?: string; // CB, Espèces, Virement, Chèque
    statut: 'payee' | 'en_attente' | 'partielle';
    montant_regle?: number;
  };
  notes?: string;
}

export interface AttestationData {
  numero_reference: string;
  date: string;
  client: {
    nom: string;
    prenom?: string;
    telephone: string;
  };
  vehicule: {
    marque: string;
    modele: string;
    immatriculation?: string;
  };
  intervention: {
    pannes: string[];
    pieces_remplacees: string[];
    garantie_mois: number; // 12 mois par défaut
  };
  technicien: string;
}

class PDFExportService {
  private isNative: boolean = false;

  // Informations entreprise (depuis .env)
  private readonly ENTREPRISE = {
    nom: import.meta.env.VITE_ENTREPRISE_NOM || 'SUPERIA',
    activite: import.meta.env.VITE_ENTREPRISE_ACTIVITE || 'Réparation électronique automobile',
    specialite: import.meta.env.VITE_ENTREPRISE_SPECIALITE || 'COM2000 Commodo Stellantis',
    telephone: import.meta.env.VITE_ENTREPRISE_TEL || '',
    email: import.meta.env.VITE_ENTREPRISE_EMAIL || '',
    adresse: import.meta.env.VITE_ENTREPRISE_ADRESSE || '',
    ville: import.meta.env.VITE_ENTREPRISE_VILLE || '',
    code_postal: import.meta.env.VITE_ENTREPRISE_CODE_POSTAL || '',
    siret: import.meta.env.VITE_ENTREPRISE_SIRET || '',
    tva: import.meta.env.VITE_ENTREPRISE_TVA || '',
  };

  constructor() {
    this.isNative = Capacitor.isNativePlatform();
    console.log('[PDFExport] Mode:', this.isNative ? 'NATIVE' : 'WEB');
  }

  // ===========================
  // FACTURES
  // ===========================

  /**
   * Générer facture PDF
   */
  async generateFacture(facture: FactureData): Promise<string> {
    console.log('[PDFExport] 📄 Génération facture:', facture.numero);

    try {
      // Charger jsPDF dynamiquement
      const jsPDF = await this.loadJsPDF();

      // Créer document PDF
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      // Construire contenu
      this.buildFactureContent(doc, facture);

      // Sauvegarder PDF
      const pdfData = doc.output('datauristring');
      const fileName = `facture_${facture.numero}.pdf`;

      const filePath = await this.savePDF(fileName, pdfData);

      console.log('[PDFExport] ✅ Facture générée:', filePath);

      return filePath;
    } catch (error) {
      console.error('[PDFExport] ❌ Error generating facture:', error);
      throw error;
    }
  }

  /**
   * Construire contenu facture
   */
  private buildFactureContent(doc: any, facture: FactureData) {
    const pageWidth = doc.internal.pageSize.getWidth();
    let y = 20;

    // Header - Logo + Infos entreprise
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.text('SUPERIA', 20, y);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    y += 7;
    doc.text('Réparation électronique automobile', 20, y);
    y += 5;
    doc.text('Spécialiste COM2000 Commodo Stellantis', 20, y);

    // Infos entreprise (droite)
    doc.setFontSize(9);
    const rightX = pageWidth - 20;
    let rightY = 20;

    if (this.ENTREPRISE.telephone) {
      doc.text(`Tél: ${this.ENTREPRISE.telephone}`, rightX, rightY, { align: 'right' });
      rightY += 5;
    }
    if (this.ENTREPRISE.email) {
      doc.text(this.ENTREPRISE.email, rightX, rightY, { align: 'right' });
      rightY += 5;
    }
    if (this.ENTREPRISE.siret) {
      doc.text(`SIRET: ${this.ENTREPRISE.siret}`, rightX, rightY, { align: 'right' });
      rightY += 5;
    }

    y += 15;

    // Titre FACTURE
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('FACTURE', pageWidth / 2, y, { align: 'center' });

    y += 10;

    // Numéro et dates
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`N° ${facture.numero}`, 20, y);
    doc.text(`Date: ${this.formatDate(facture.date_emission)}`, rightX, y, { align: 'right' });

    y += 6;
    doc.text(
      `Échéance: ${this.formatDate(facture.date_echeance)}`,
      rightX,
      y,
      { align: 'right' }
    );

    y += 15;

    // Bloc Client
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('CLIENT', 20, y);

    y += 7;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');

    const nomComplet = facture.client.prenom
      ? `${facture.client.prenom} ${facture.client.nom}`
      : facture.client.nom;
    doc.text(nomComplet, 20, y);

    y += 5;
    if (facture.client.adresse) {
      doc.text(facture.client.adresse, 20, y);
      y += 5;
    }
    if (facture.client.code_postal && facture.client.ville) {
      doc.text(`${facture.client.code_postal} ${facture.client.ville}`, 20, y);
      y += 5;
    }

    doc.text(`Tél: ${facture.client.telephone}`, 20, y);
    y += 5;

    if (facture.client.email) {
      doc.text(`Email: ${facture.client.email}`, 20, y);
      y += 5;
    }

    y += 10;

    // Bloc Intervention
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('INTERVENTION', 20, y);

    y += 7;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');

    doc.text(`Référence: ${facture.intervention.numero_reference}`, 20, y);
    y += 5;

    const vehicule = `${facture.intervention.vehicule_marque} ${facture.intervention.vehicule_modele}`;
    doc.text(`Véhicule: ${vehicule}`, 20, y);
    y += 5;

    if (facture.intervention.immatriculation) {
      doc.text(`Immatriculation: ${facture.intervention.immatriculation}`, 20, y);
      y += 5;
    }

    doc.text(
      `Date intervention: ${this.formatDate(facture.intervention.date_intervention)}`,
      20,
      y
    );
    y += 5;

    doc.text(`Pannes: ${facture.intervention.pannes.join(', ')}`, 20, y);
    y += 5;

    y += 10;

    // Tableau items
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('DÉTAIL', 20, y);

    y += 7;

    // Header tableau
    doc.setFillColor(240, 240, 240);
    doc.rect(20, y - 5, pageWidth - 40, 7, 'F');

    doc.setFontSize(9);
    doc.text('Désignation', 22, y);
    doc.text('Qté', pageWidth - 80, y, { align: 'right' });
    doc.text('Prix Unit.', pageWidth - 60, y, { align: 'right' });
    doc.text('Total', pageWidth - 25, y, { align: 'right' });

    y += 7;

    // Items
    doc.setFont('helvetica', 'normal');

    facture.items.forEach((item) => {
      // Vérifier si besoin nouvelle page
      if (y > 270) {
        doc.addPage();
        y = 20;
      }

      doc.text(item.designation, 22, y);
      doc.text(item.quantite.toString(), pageWidth - 80, y, { align: 'right' });
      doc.text(this.formatCurrency(item.prix_unitaire), pageWidth - 60, y, { align: 'right' });
      doc.text(this.formatCurrency(item.total), pageWidth - 25, y, { align: 'right' });

      y += 6;
    });

    y += 5;

    // Ligne séparation
    doc.setDrawColor(200, 200, 200);
    doc.line(20, y, pageWidth - 20, y);

    y += 10;

    // Totaux
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);

    doc.text('Total HT', pageWidth - 60, y, { align: 'right' });
    doc.text(this.formatCurrency(facture.totaux.ht), pageWidth - 25, y, { align: 'right' });

    y += 6;

    doc.text(`TVA ${facture.totaux.tva_taux}%`, pageWidth - 60, y, { align: 'right' });
    doc.text(this.formatCurrency(facture.totaux.tva), pageWidth - 25, y, { align: 'right' });

    y += 8;

    // Total TTC (gros)
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Total TTC', pageWidth - 60, y, { align: 'right' });
    doc.text(this.formatCurrency(facture.totaux.ttc), pageWidth - 25, y, { align: 'right' });

    y += 10;

    // Statut paiement
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);

    if (facture.paiement.statut === 'payee') {
      doc.setTextColor(0, 150, 0);
      doc.text('✓ PAYÉE', pageWidth - 25, y, { align: 'right' });

      if (facture.paiement.mode) {
        y += 5;
        doc.text(`Mode: ${facture.paiement.mode}`, pageWidth - 25, y, { align: 'right' });
      }
    } else if (facture.paiement.statut === 'partielle') {
      doc.setTextColor(255, 150, 0);
      doc.text('PARTIELLE', pageWidth - 25, y, { align: 'right' });

      if (facture.paiement.montant_regle) {
        y += 5;
        doc.setTextColor(0, 0, 0);
        const reste = facture.totaux.ttc - facture.paiement.montant_regle;
        doc.text(
          `Reste: ${this.formatCurrency(reste)}`,
          pageWidth - 25,
          y,
          { align: 'right' }
        );
      }
    } else {
      doc.setTextColor(255, 0, 0);
      doc.text('EN ATTENTE', pageWidth - 25, y, { align: 'right' });
    }

    doc.setTextColor(0, 0, 0);

    y += 15;

    // Notes
    if (facture.notes) {
      doc.setFontSize(9);
      doc.setFont('helvetica', 'italic');
      doc.text('Notes:', 20, y);
      y += 5;
      doc.text(facture.notes, 20, y);
      y += 10;
    }

    // Footer
    const footerY = doc.internal.pageSize.getHeight() - 20;

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 100, 100);

    doc.text(
      'Conditions de paiement: J+14 - Pénalités de retard: 3x taux BCE',
      pageWidth / 2,
      footerY,
      { align: 'center' }
    );

    doc.text('Merci de votre confiance', pageWidth / 2, footerY + 5, { align: 'center' });
  }

  // ===========================
  // ATTESTATIONS
  // ===========================

  /**
   * Générer attestation de garantie PDF
   */
  async generateAttestation(attestation: AttestationData): Promise<string> {
    console.log('[PDFExport] 📋 Génération attestation:', attestation.numero_reference);

    try {
      const jsPDF = await this.loadJsPDF();

      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      this.buildAttestationContent(doc, attestation);

      const pdfData = doc.output('datauristring');
      const fileName = `attestation_${attestation.numero_reference}.pdf`;

      const filePath = await this.savePDF(fileName, pdfData);

      console.log('[PDFExport] ✅ Attestation générée:', filePath);

      return filePath;
    } catch (error) {
      console.error('[PDFExport] ❌ Error generating attestation:', error);
      throw error;
    }
  }

  /**
   * Construire contenu attestation
   */
  private buildAttestationContent(doc: any, attestation: AttestationData) {
    const pageWidth = doc.internal.pageSize.getWidth();
    let y = 30;

    // Titre
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('ATTESTATION DE GARANTIE', pageWidth / 2, y, { align: 'center' });

    y += 15;

    // Encadré informations
    doc.setDrawColor(150, 150, 150);
    doc.setLineWidth(0.5);
    doc.rect(20, y, pageWidth - 40, 80);

    y += 10;

    // Infos
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Référence:', 25, y);
    doc.setFont('helvetica', 'normal');
    doc.text(attestation.numero_reference, 70, y);

    y += 8;
    doc.setFont('helvetica', 'bold');
    doc.text('Date:', 25, y);
    doc.setFont('helvetica', 'normal');
    doc.text(this.formatDate(attestation.date), 70, y);

    y += 10;
    doc.setFont('helvetica', 'bold');
    doc.text('CLIENT', 25, y);

    y += 6;
    doc.setFont('helvetica', 'normal');
    const nomClient = attestation.client.prenom
      ? `${attestation.client.prenom} ${attestation.client.nom}`
      : attestation.client.nom;
    doc.text(nomClient, 25, y);

    y += 6;
    doc.text(`Tél: ${attestation.client.telephone}`, 25, y);

    y += 10;
    doc.setFont('helvetica', 'bold');
    doc.text('VÉHICULE', 25, y);

    y += 6;
    doc.setFont('helvetica', 'normal');
    const vehicule = `${attestation.vehicule.marque} ${attestation.vehicule.modele}`;
    doc.text(vehicule, 25, y);

    if (attestation.vehicule.immatriculation) {
      y += 6;
      doc.text(`Immat: ${attestation.vehicule.immatriculation}`, 25, y);
    }

    y += 15;

    // Intervention
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('INTERVENTION RÉALISÉE', 20, y);

    y += 8;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');

    doc.text('Pannes traitées:', 25, y);
    y += 6;

    attestation.intervention.pannes.forEach((panne) => {
      doc.text(`• ${panne}`, 30, y);
      y += 5;
    });

    y += 5;

    doc.text('Pièces remplacées:', 25, y);
    y += 6;

    attestation.intervention.pieces_remplacees.forEach((piece) => {
      doc.text(`• ${piece}`, 30, y);
      y += 5;
    });

    y += 10;

    // Garantie (encadré important)
    doc.setFillColor(255, 245, 200);
    doc.rect(20, y, pageWidth - 40, 25, 'F');

    doc.setDrawColor(200, 150, 0);
    doc.setLineWidth(1);
    doc.rect(20, y, pageWidth - 40, 25);

    y += 8;

    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(200, 100, 0);
    doc.text(
      `GARANTIE ${attestation.intervention.garantie_mois} MOIS`,
      pageWidth / 2,
      y,
      { align: 'center' }
    );

    y += 8;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0, 0, 0);
    doc.text(
      'Pièces et main d\'œuvre garanties contre tout défaut de fabrication',
      pageWidth / 2,
      y,
      { align: 'center' }
    );

    y += 30;

    // Technicien
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.text(`Technicien: ${attestation.technicien}`, 20, y);

    y += 15;

    // Signature
    doc.text('Signature et cachet:', 20, y);

    y += 20;

    doc.setDrawColor(150, 150, 150);
    doc.line(20, y, 90, y);

    // Footer
    const footerY = doc.internal.pageSize.getHeight() - 20;

    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text('SUPERIA - Réparation électronique automobile', pageWidth / 2, footerY, {
      align: 'center',
    });
    doc.text('Spécialiste COM2000 Commodo Stellantis', pageWidth / 2, footerY + 4, {
      align: 'center',
    });
  }

  // ===========================
  // SAUVEGARDE & PARTAGE
  // ===========================

  /**
   * Sauvegarder PDF
   */
  private async savePDF(fileName: string, pdfDataUri: string): Promise<string> {
    try {
      if (this.isNative) {
        // Sauvegarder sur device
        const base64Data = pdfDataUri.split(',')[1];

        const result = await Filesystem.writeFile({
          path: `SUPERIA/Factures/${fileName}`,
          data: base64Data,
          directory: Directory.Documents,
          recursive: true,
        });

        console.log('[PDFExport] ✅ PDF sauvegardé:', result.uri);

        return result.uri;
      } else {
        // Download dans navigateur
        const link = document.createElement('a');
        link.href = pdfDataUri;
        link.download = fileName;
        link.click();

        console.log('[PDFExport] ✅ PDF téléchargé:', fileName);

        return fileName;
      }
    } catch (error) {
      console.error('[PDFExport] Error saving PDF:', error);
      throw error;
    }
  }

  /**
   * Partager PDF (email, WhatsApp, etc.)
   */
  async sharePDF(filePath: string, title: string = 'Document SUPERIA'): Promise<boolean> {
    if (!this.isNative) {
      console.warn('[PDFExport] Partage disponible seulement sur mobile');
      return false;
    }

    try {
      await Share.share({
        title,
        url: filePath,
        dialogTitle: 'Partager le document',
      });

      console.log('[PDFExport] ✅ PDF partagé');

      return true;
    } catch (error) {
      console.error('[PDFExport] Error sharing PDF:', error);
      return false;
    }
  }

  // ===========================
  // UTILS
  // ===========================

  /**
   * Charger jsPDF dynamiquement
   */
  private async loadJsPDF(): Promise<any> {
    try {
      // Import dynamique de jsPDF
      const { jsPDF } = await import('jspdf');
      console.log('[PDFExport] ✅ jsPDF chargé');
      return jsPDF;
    } catch (error) {
      console.error('[PDFExport] ❌ Erreur chargement jsPDF:', error);
      throw new Error('jsPDF non disponible. Installer avec: npm install jspdf');
    }
  }

  private formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    return date.toLocaleDateString('fr-FR');
  }

  private formatCurrency(amount: number): string {
    return `${amount.toFixed(2)} €`;
  }
}

export const pdfExportService = new PDFExportService();
export default pdfExportService;
