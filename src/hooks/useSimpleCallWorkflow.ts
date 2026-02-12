/**
 * 📞 SIMPLE CALL WORKFLOW - Workflow appel simplifié et fonctionnel
 *
 * Version simplifiée qui MARCHE vraiment :
 * 1. Démarre transcription native pendant appel
 * 2. Affiche popup actions post-appel
 * 3. Actions directes : nouveau client, RDV, facture, SMS
 *
 * PAS de complexité inutile. Juste ce qui marche.
 */

import { useState, useCallback } from 'react';
import { callTranscriptionService, CallTranscription } from '@/services/callTranscriptionService';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from './use-toast';

interface SimpleCallWorkflowState {
  isInCall: boolean;
  isTranscribing: boolean;
  phoneNumber: string | null;
  direction: 'incoming' | 'outgoing' | null;
  clientId: string | null;
  isNewClient: boolean;

  // Post-call
  showActionPopup: boolean;
  transcription: CallTranscription | null;
}

export const useSimpleCallWorkflow = () => {
  const [state, setState] = useState<SimpleCallWorkflowState>({
    isInCall: false,
    isTranscribing: false,
    phoneNumber: null,
    direction: null,
    clientId: null,
    isNewClient: false,
    showActionPopup: false,
    transcription: null,
  });

  const { toast } = useToast();

  /**
   * Initialiser service transcription
   */
  const initialize = useCallback(() => {
    callTranscriptionService.initialize({
      onPartialResult: (text: string) => {
        console.log('🔄 Transcription partielle:', text.substring(0, 50) + '...');
        // Affichage temps réel optionnel
      },

      onFinalResult: (text: string) => {
        console.log('✅ Transcription complète:', text.substring(0, 100) + '...');
      },

      onError: (error: string) => {
        console.error('❌ Erreur transcription:', error);
        toast({
          title: '⚠️ Erreur transcription',
          description: error,
          variant: 'default',
        });
      },
    });
  }, [toast]);

  /**
   * Démarrer workflow appel
   */
  const startCall = useCallback(async (phoneNumber: string, direction: 'incoming' | 'outgoing') => {
    try {
      console.log('📞 Démarrage appel:', phoneNumber);

      // Identifier client
      const { clientId, isNewClient } = await identifyClient(phoneNumber);

      setState({
        isInCall: true,
        isTranscribing: false,
        phoneNumber,
        direction,
        clientId,
        isNewClient,
        showActionPopup: false,
        transcription: null,
      });

      // Toast info
      if (isNewClient) {
        toast({
          title: '🆕 Nouveau client',
          description: phoneNumber,
          duration: 3000,
        });
      } else {
        toast({
          title: '👤 Client connu',
          description: phoneNumber,
          duration: 3000,
        });
      }

      // Démarrer transcription automatiquement
      await startTranscription(phoneNumber, direction);

    } catch (error: unknown) {
      console.error('Erreur démarrage appel:', error);
      toast({
        title: '❌ Erreur',
        description: error instanceof Error ? error.message : 'Impossible de démarrer le workflow',
        variant: 'destructive',
      });
    }
  }, [toast]);

  /**
   * Démarrer transcription
   */
  const startTranscription = useCallback(async (phoneNumber: string, direction: 'incoming' | 'outgoing') => {
    try {
      // Vérifier disponibilité
      const available = await callTranscriptionService.isAvailable();

      if (!available) {
        console.warn('⚠️ Transcription non disponible');
        return;
      }

      // Démarrer
      await callTranscriptionService.startTranscription(phoneNumber, direction);

      setState(prev => ({ ...prev, isTranscribing: true }));

      toast({
        title: '🎤 Transcription activée',
        description: 'Votre conversation est transcrite en temps réel',
        duration: 3000,
      });

    } catch (error: unknown) {
      console.error('Erreur transcription:', error);
      toast({
        title: '⚠️ Transcription désactivée',
        description: error instanceof Error ? error.message : 'Impossible de démarrer la transcription',
        variant: 'default',
      });
    }
  }, [toast]);

  /**
   * Terminer appel
   */
  const endCall = useCallback(async () => {
    try {
      console.log('📞 Fin appel');

      // Arrêter transcription
      let transcription: CallTranscription | null = null;

      if (state.isTranscribing) {
        try {
          transcription = await callTranscriptionService.stopTranscription();
          console.log('✅ Transcription sauvegardée:', transcription?.id);
        } catch (error) {
          console.warn('Erreur arrêt transcription:', error);
        }
      }

      // Afficher popup actions
      setState(prev => ({
        ...prev,
        isInCall: false,
        isTranscribing: false,
        showActionPopup: true,
        transcription: transcription || {
          id: crypto.randomUUID(),
          phoneNumber: prev.phoneNumber!,
          direction: prev.direction!,
          fullTranscription: '',
          partialTranscription: '',
          isComplete: false,
          timestamp: new Date(),
        },
      }));

    } catch (error: unknown) {
      console.error('Erreur fin appel:', error);
      toast({
        title: '❌ Erreur',
        description: error instanceof Error ? error.message : 'Impossible de terminer l\'appel',
        variant: 'destructive',
      });

      // Réinitialiser état même en cas d'erreur
      setState(prev => ({
        ...prev,
        isInCall: false,
        isTranscribing: false,
      }));
    }
  }, [state.isTranscribing, toast]);

  /**
   * Fermer popup actions
   */
  const closeActionPopup = useCallback(() => {
    setState(prev => ({
      ...prev,
      showActionPopup: false,
      transcription: null,
      phoneNumber: null,
      direction: null,
      clientId: null,
      isNewClient: false,
    }));
  }, []);

  /**
   * Identifier client par numéro
   */
  const identifyClient = async (phoneNumber: string): Promise<{
    clientId: string | null;
    isNewClient: boolean;
  }> => {
    try {
      const normalized = phoneNumber.replace(/[\s\-\(\)]/g, '');

      const { data: client } = await supabase
        .from('clients')
        .select('id')
        .or(`telephone.eq.${normalized},telephone_mobile.eq.${normalized}`)
        .limit(1)
        .single();

      if (client) {
        return { clientId: client.id, isNewClient: false };
      }

      // Créer nouveau client automatiquement
      const { data: newClient } = await supabase
        .from('clients')
        .insert({ telephone: normalized })
        .select('id')
        .single();

      return {
        clientId: newClient?.id || null,
        isNewClient: true,
      };

    } catch (error) {
      console.error('Erreur identification client:', error);
      return { clientId: null, isNewClient: false };
    }
  };

  return {
    // État
    ...state,

    // Actions
    initialize,
    startCall,
    endCall,
    closeActionPopup,
  };
};
