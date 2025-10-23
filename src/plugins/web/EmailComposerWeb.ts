/**
 * 📧 EMAIL COMPOSER WEB STUB
 *
 * Implementation web (stub) pour le développement.
 * La fonctionnalité email complète n'est disponible que sur mobile.
 */

import { WebPlugin } from '@capacitor/core';
import type { EmailComposerPlugin, EmailComposerOptions } from '../EmailComposer';

export class EmailComposerWeb extends WebPlugin implements EmailComposerPlugin {
  async hasAccount(): Promise<{ hasAccount: boolean }> {
    console.warn('📧 EmailComposer.hasAccount() is not available on web');
    return { hasAccount: false };
  }

  async open(options: EmailComposerOptions): Promise<void> {
    console.warn('📧 EmailComposer.open() is not available on web');
    console.log('📧 Would open email with options:', options);

    // Sur web, on pourrait ouvrir mailto: mais sans pièce jointe
    if (options.to && options.to.length > 0) {
      const mailto = `mailto:${options.to[0]}?subject=${encodeURIComponent(options.subject || '')}&body=${encodeURIComponent(options.body || '')}`;
      console.log('📧 Web fallback: opening mailto:', mailto);
      // window.location.href = mailto; // Décommenter si besoin
    }

    throw new Error('Email composer is only available on native platforms');
  }
}
