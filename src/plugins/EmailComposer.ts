/**
 * 📧 EMAIL COMPOSER PLUGIN
 *
 * TypeScript wrapper pour capacitor-email-composer
 * Documentation: https://github.com/hanskrywaa/capacitor-email-composer
 */

import { registerPlugin } from '@capacitor/core';

export interface EmailComposerPlugin {
  /**
   * Vérifier si un compte email est configuré sur l'appareil
   */
  hasAccount(): Promise<{ hasAccount: boolean }>;

  /**
   * Ouvrir le composeur d'email natif
   */
  open(options: EmailComposerOptions): Promise<void>;
}

export interface EmailComposerOptions {
  /**
   * Destinataires principaux
   */
  to?: string[];

  /**
   * Copie carbone (CC)
   */
  cc?: string[];

  /**
   * Copie carbone invisible (BCC)
   */
  bcc?: string[];

  /**
   * Sujet de l'email
   */
  subject?: string;

  /**
   * Corps de l'email
   */
  body?: string;

  /**
   * Si true, le corps est interprété comme HTML
   * @default false
   */
  isHtml?: boolean;

  /**
   * Pièces jointes
   */
  attachments?: EmailAttachment[];
}

export interface EmailAttachment {
  /**
   * Chemin absolu du fichier sur l'appareil
   * Peut être :
   * - file:///path/to/file.pdf
   * - content://uri/to/file
   * - /storage/emulated/0/path/to/file
   */
  path: string;

  /**
   * MIME type du fichier
   * @example 'application/pdf', 'image/jpeg', 'text/plain'
   */
  type?: string;

  /**
   * Nom du fichier affiché dans l'email
   * @example 'facture_001.pdf'
   */
  name?: string;
}

export const EmailComposer = registerPlugin<EmailComposerPlugin>('EmailComposer', {
  web: () => import('./web/EmailComposerWeb').then(m => new m.EmailComposerWeb()),
});
