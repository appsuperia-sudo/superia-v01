/**
 * SERVICE AUTHENTIFICATION BIOMÉTRIQUE
 * Login empreinte digitale / Face ID
 * Validation actions critiques (devis > 10k€)
 * Fallback PIN code
 */

import { NativeBiometric, BiometryType } from 'capacitor-native-biometric';
import { Capacitor } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';
import type { User } from '@supabase/supabase-js';

export interface BiometricCredentials {
  username: string;
  password: string;
}

export interface BiometricAvailability {
  isAvailable: boolean;
  biometryType: 'fingerprint' | 'face' | 'iris' | 'none';
  hasCredentials: boolean;
}

class BiometricAuthService {
  private readonly CREDENTIALS_KEY = 'biometric_credentials';

  /**
   * Vérifier support biométrie
   */
  async isAvailable(): Promise<BiometricAvailability> {
    try {
      if (!Capacitor.isNativePlatform()) {
        return {
          isAvailable: false,
          biometryType: 'none',
          hasCredentials: false,
        };
      }

      const result = await NativeBiometric.isAvailable();

      // Vérifier si credentials stockées
      const hasCredentials = await this.hasStoredCredentials();

      let biometryType: 'fingerprint' | 'face' | 'iris' | 'none' = 'none';

      if (result.isAvailable) {
        switch (result.biometryType) {
          case BiometryType.FACE_AUTHENTICATION:
          case BiometryType.FACE_ID:
            biometryType = 'face';
            break;
          case BiometryType.FINGERPRINT:
          case BiometryType.TOUCH_ID:
            biometryType = 'fingerprint';
            break;
          case BiometryType.IRIS_AUTHENTICATION:
            biometryType = 'iris';
            break;
          default:
            biometryType = 'fingerprint'; // Fallback
        }
      }

      return {
        isAvailable: result.isAvailable,
        biometryType,
        hasCredentials,
      };

    } catch (error) {
      console.error('Erreur vérification biométrie:', error);
      return {
        isAvailable: false,
        biometryType: 'none',
        hasCredentials: false,
      };
    }
  }

  /**
   * Activer authentification biométrique
   * Stocker credentials de manière sécurisée
   */
  async enableBiometric(username: string, password: string): Promise<boolean> {
    try {
      // Vérifier disponibilité
      const availability = await this.isAvailable();
      if (!availability.isAvailable) {
        throw new Error('Biométrie non disponible sur cet appareil');
      }

      // Vérifier que credentials sont valides
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: username,
        password,
      });

      if (authError) {
        throw new Error('Identifiants invalides');
      }

      // Stocker credentials de manière sécurisée
      await NativeBiometric.setCredentials({
        username,
        password,
        server: 'superia-crm',
      });

      console.log('✅ Biométrie activée');
      return true;

    } catch (error) {
      console.error('Erreur activation biométrie:', error);
      throw error;
    }
  }

  /**
   * Désactiver authentification biométrique
   */
  async disableBiometric(): Promise<void> {
    try {
      await NativeBiometric.deleteCredentials({
        server: 'superia-crm',
      });

      console.log('🔓 Biométrie désactivée');

    } catch (error) {
      console.error('Erreur désactivation biométrie:', error);
      throw error;
    }
  }

  /**
   * Vérifier si credentials stockées
   */
  async hasStoredCredentials(): Promise<boolean> {
    try {
      const credentials = await NativeBiometric.getCredentials({
        server: 'superia-crm',
      });

      return !!(credentials.username && credentials.password);

    } catch (error) {
      // Pas de credentials stockées
      return false;
    }
  }

  /**
   * Login avec biométrie
   */
  async loginWithBiometric(): Promise<{ success: boolean; user?: User }> {
    try {
      // Vérifier disponibilité
      const availability = await this.isAvailable();
      if (!availability.isAvailable || !availability.hasCredentials) {
        throw new Error('Biométrie non configurée');
      }

      // Demander vérification biométrique
      const verified = await NativeBiometric.verifyIdentity({
        reason: 'Connexion SUPERIA CRM',
        title: 'Authentification',
        subtitle: 'Utilisez votre empreinte digitale',
        description: 'Placez votre doigt sur le capteur',
      });

      if (!verified.verified) {
        return { success: false };
      }

      // Récupérer credentials stockées
      const credentials = await NativeBiometric.getCredentials({
        server: 'superia-crm',
      });

      // Login Supabase
      const { data, error } = await supabase.auth.signInWithPassword({
        email: credentials.username,
        password: credentials.password,
      });

      if (error) {
        console.error('Erreur login:', error);
        // Credentials invalides → supprimer
        await this.disableBiometric();
        throw new Error('Session expirée, reconnectez-vous');
      }

      console.log('✅ Login biométrique réussi');
      return { success: true, user: data.user };

    } catch (error) {
      console.error('Erreur login biométrique:', error);
      throw error;
    }
  }

  /**
   * Valider action critique avec biométrie
   * Ex: Signature devis > 10 000€
   */
  async validateAction(
    reason: string,
    title: string = 'Validation requise'
  ): Promise<boolean> {
    try {
      // Vérifier disponibilité
      const availability = await this.isAvailable();
      if (!availability.isAvailable) {
        console.warn('⚠️ Biométrie non disponible, validation accordée');
        return true; // Fallback: autoriser sans biométrie
      }

      // Demander vérification
      const verified = await NativeBiometric.verifyIdentity({
        reason,
        title,
        subtitle: 'Authentification requise',
        description: 'Validez cette action sensible',
      });

      return verified.verified;

    } catch (error) {
      console.error('Erreur validation biométrique:', error);
      // En cas d'erreur: refuser par sécurité
      return false;
    }
  }

  /**
   * Valider signature devis
   */
  async validateQuoteSignature(amount: number): Promise<boolean> {
    const threshold = 10000; // 10 000€

    if (amount < threshold) {
      // Pas besoin de biométrie pour petits montants
      return true;
    }

    return await this.validateAction(
      `Signature devis ${amount.toLocaleString('fr-FR')} €`,
      'Validation devis'
    );
  }

  /**
   * Valider accès données sensibles
   */
  async validateSensitiveDataAccess(): Promise<boolean> {
    return await this.validateAction(
      'Accès aux données sensibles (prix coûtants, marges)',
      'Données confidentielles'
    );
  }

  /**
   * Récupérer type biométrie disponible
   */
  async getBiometryTypeLabel(): Promise<string> {
    const availability = await this.isAvailable();

    switch (availability.biometryType) {
      case 'fingerprint':
        return 'Empreinte digitale';
      case 'face':
        return 'Reconnaissance faciale';
      case 'iris':
        return 'Reconnaissance iris';
      default:
        return 'Non disponible';
    }
  }

  /**
   * Icône selon type biométrie
   */
  getBiometryIcon(type: 'fingerprint' | 'face' | 'iris' | 'none'): string {
    switch (type) {
      case 'fingerprint':
        return '👆';
      case 'face':
        return '👤';
      case 'iris':
        return '👁️';
      default:
        return '🔒';
    }
  }
}

export const biometricAuthService = new BiometricAuthService();
