/**
 * 📧 EMAIL SERVICE
 *
 * Service pour l'envoi d'emails via le plugin capacitor-email-composer.
 * - Envoi de factures PDF par email
 * - Gestion des pièces jointes
 * - Vérification de la disponibilité du client email
 */

import { EmailComposer } from '@/plugins/EmailComposer';
import { Capacitor } from '@capacitor/core';

export interface EmailOptions {
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  body: string;
  isHtml?: boolean;
  attachments?: EmailAttachment[];
}

export interface EmailAttachment {
  path: string; // Chemin absolu du fichier
  type?: string; // MIME type (ex: 'application/pdf')
  name?: string; // Nom du fichier affiché dans l'email
}

class EmailService {
  private isNative: boolean = false;

  constructor() {
    this.isNative = Capacitor.isNativePlatform();
    console.log('📧 EmailService initialized (native:', this.isNative, ')');
  }

  /**
   * Vérifier si un client email est disponible
   */
  async hasAccount(): Promise<boolean> {
    if (!this.isNative) {
      console.warn('📧 hasAccount() non disponible sur web');
      return false;
    }

    try {
      const result = await EmailComposer.hasAccount();
      console.log('📧 Email account available:', result.hasAccount);
      return result.hasAccount;
    } catch (error: unknown) {
      console.error('❌ Erreur vérification compte email:', error);
      return false;
    }
  }

  /**
   * Ouvrir le composeur d'email natif avec les options spécifiées
   */
  async open(options: EmailOptions): Promise<void> {
    if (!this.isNative) {
      throw new Error('📧 L\'envoi d\'email n\'est disponible que sur mobile');
    }

    try {
      console.log('📧 Ouverture composeur email:', {
        to: options.to,
        subject: options.subject,
        attachments: options.attachments?.length || 0,
      });

      // Vérifier disponibilité compte email
      const hasAccount = await this.hasAccount();
      if (!hasAccount) {
        throw new Error('Aucun compte email configuré sur cet appareil. Veuillez configurer un compte email dans les paramètres Android.');
      }

      // Ouvrir le composeur
      await EmailComposer.open({
        to: options.to,
        cc: options.cc,
        bcc: options.bcc,
        subject: options.subject,
        body: options.body,
        isHtml: options.isHtml || false,
        attachments: options.attachments?.map(att => ({
          path: att.path,
          type: att.type,
          name: att.name,
        })) || [],
      });

      console.log('✅ Composeur email ouvert avec succès');
    } catch (error: unknown) {
      console.error('❌ Erreur ouverture composeur email:', error);
      throw error;
    }
  }

  /**
   * Envoyer une facture PDF par email
   */
  async sendInvoice(params: {
    clientEmail: string;
    clientNom: string;
    clientPrenom: string;
    numeroFacture: string;
    montantTTC: number;
    pdfPath: string;
  }): Promise<void> {
    console.log('📧 Envoi facture par email:', params.numeroFacture);

    const subject = `Facture ${params.numeroFacture} - Superia COM2000`;

    const body = `Bonjour ${params.clientPrenom} ${params.clientNom},

Veuillez trouver ci-joint votre facture n°${params.numeroFacture} d'un montant de ${params.montantTTC.toFixed(2)}€ TTC.

Merci de votre confiance.

Cordialement,
L'équipe Superia COM2000`;

    await this.open({
      to: [params.clientEmail],
      subject,
      body,
      isHtml: false,
      attachments: [
        {
          path: params.pdfPath,
          type: 'application/pdf',
          name: `facture_${params.numeroFacture}.pdf`,
        },
      ],
    });
  }

  /**
   * Envoyer un email générique avec pièce jointe
   */
  async sendWithAttachment(params: {
    to: string[];
    subject: string;
    body: string;
    attachmentPath: string;
    attachmentName?: string;
    attachmentType?: string;
  }): Promise<void> {
    console.log('📧 Envoi email avec pièce jointe:', params.subject);

    await this.open({
      to: params.to,
      subject: params.subject,
      body: params.body,
      isHtml: false,
      attachments: [
        {
          path: params.attachmentPath,
          type: params.attachmentType || 'application/octet-stream',
          name: params.attachmentName,
        },
      ],
    });
  }

  /**
   * Envoyer un email simple (sans pièce jointe)
   */
  async send(params: {
    to: string[];
    cc?: string[];
    subject: string;
    body: string;
    isHtml?: boolean;
  }): Promise<void> {
    console.log('📧 Envoi email simple:', params.subject);

    await this.open({
      to: params.to,
      cc: params.cc,
      subject: params.subject,
      body: params.body,
      isHtml: params.isHtml,
    });
  }
}

// Export singleton
export const emailService = new EmailService();
export default emailService;
