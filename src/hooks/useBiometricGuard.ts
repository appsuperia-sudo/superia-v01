/**
 * 🔐 USE BIOMETRIC GUARD HOOK
 *
 * Hook pour protéger les actions critiques par authentification biométrique.
 * - Vérifie disponibilité biométrie
 * - Affiche prompt biométrique natif
 * - Fallback: Continue sans bio si indisponible
 * - Logs détaillés pour debugging
 */

import { useState, useCallback } from 'react';
import { biometricAuthService } from '@/services/biometricAuthService';
import { useToast } from './use-toast';

export interface BiometricGuardOptions {
  /**
   * Titre affiché dans le prompt biométrique natif
   */
  title?: string;

  /**
   * Description de l'action critique
   */
  description?: string;

  /**
   * Si true, skip biométrie et exécute directement l'action
   * (utile pour désactiver temporairement la protection)
   * @default false
   */
  skipBiometric?: boolean;

  /**
   * Si true, affiche toast informatif avant le prompt bio
   * @default true
   */
  showToast?: boolean;
}

export interface BiometricGuardResult {
  /**
   * Exécute l'action critique avec protection biométrique
   */
  executeWithBiometric: <T>(
    action: () => Promise<T> | T,
    options?: BiometricGuardOptions
  ) => Promise<T | null>;

  /**
   * Vérifie uniquement si biométrie disponible (sans exécuter action)
   */
  checkAvailability: () => Promise<boolean>;

  /**
   * Loading state pendant le prompt biométrique
   */
  isAuthenticating: boolean;
}

export function useBiometricGuard(): BiometricGuardResult {
  const { toast } = useToast();
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  /**
   * Vérifier disponibilité biométrie
   */
  const checkAvailability = useCallback(async (): Promise<boolean> => {
    try {
      const availability = await biometricAuthService.isAvailable();
      console.log('🔐 Biometric availability:', availability);
      return availability.isAvailable;
    } catch (error: unknown) {
      console.error('❌ Error checking biometric availability:', error);
      return false;
    }
  }, []);

  /**
   * Exécuter action avec protection biométrique
   */
  const executeWithBiometric = useCallback(
    async <T,>(
      action: () => Promise<T> | T,
      options: BiometricGuardOptions = {}
    ): Promise<T | null> => {
      const {
        title = 'Action critique',
        description = 'Authentification requise',
        skipBiometric = false,
        showToast = true,
      } = options;

      // Si skip activé, exécute directement
      if (skipBiometric) {
        console.log('⏭️ Biometric guard skipped');
        return await Promise.resolve(action());
      }

      setIsAuthenticating(true);

      try {
        // 1. Vérifier disponibilité
        const isAvailable = await checkAvailability();

        if (!isAvailable) {
          console.log('⚠️ Biometric not available, continuing without auth');
          if (showToast) {
            toast({
              title: 'Authentification biométrique indisponible',
              description: 'Action autorisée sans authentification.',
            });
          }
          // Continue sans bio
          return await Promise.resolve(action());
        }

        // 2. Afficher toast informatif
        if (showToast) {
          toast({
            title: '🔐 Authentification requise',
            description: 'Veuillez vous authentifier pour continuer.',
          });
        }

        // 3. Demander authentification biométrique
        console.log(`🔐 Requesting biometric auth: ${title}`);
        const verified = await biometricAuthService.validateAction(
          description,
          title
        );

        if (!verified) {
          console.log('❌ Biometric authentication failed');
          toast({
            title: '❌ Authentification échouée',
            description: 'Action annulée.',
            variant: 'destructive',
          });
          return null;
        }

        // 4. Authentification réussie, exécuter action
        console.log('✅ Biometric authentication successful');
        toast({
          title: '✅ Authentification réussie',
          description: 'Exécution de l\'action...',
        });

        return await Promise.resolve(action());
      } catch (error: unknown) {
        console.error('❌ Biometric guard error:', error);

        // En cas d'erreur, on continue quand même (fail-safe)
        toast({
          title: '⚠️ Erreur d\'authentification',
          description: 'Action autorisée sans authentification.',
        });

        return await Promise.resolve(action());
      } finally {
        setIsAuthenticating(false);
      }
    },
    [checkAvailability, toast]
  );

  return {
    executeWithBiometric,
    checkAvailability,
    isAuthenticating,
  };
}
