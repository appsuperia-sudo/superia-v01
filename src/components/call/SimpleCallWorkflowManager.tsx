/**
 * 📞 SIMPLE CALL WORKFLOW MANAGER - Gestionnaire workflow appel simple
 *
 * Intègre CallManager plugin + transcription native + popup actions
 * Version SIMPLE qui MARCHE vraiment
 */

import { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import CallManager from '@/plugins/CallManager';
import { useSimpleCallWorkflow } from '@/hooks/useSimpleCallWorkflow';
import { PostCallActionPopup } from './PostCallActionPopup';

export function SimpleCallWorkflowManager() {
  const {
    isInCall,
    isTranscribing,
    showActionPopup,
    transcription,
    clientId,
    isNewClient,
    phoneNumber,
    initialize,
    startCall,
    endCall,
    closeActionPopup,
  } = useSimpleCallWorkflow();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) {
      console.log('⚠️ SimpleCallWorkflowManager désactivé (pas de plateforme native)');
      return;
    }

    // Initialiser service transcription
    initialize();

    // Démarrer écoute des appels
    setupCallListener();
  }, [initialize]);

  /**
   * Setup listener appels Android
   */
  const setupCallListener = async () => {
    try {
      await CallManager.startCallListener();
      console.log('📞 Listener appels activé');

      // Écouter événements
      await CallManager.addListener('callStateChanged', handleCallStateChange);

    } catch (error) {
      console.error('❌ Erreur setup listener:', error);
    }
  };

  /**
   * Handler changement état appel
   */
  const handleCallStateChange = async (event: {
    phoneNumber: string;
    direction: 'incoming' | 'outgoing';
    state: 'ringing' | 'offhook' | 'idle';
    callerName?: string;
  }) => {
    console.log('📞 Call state changed:', event);

    // Appel décroché (RINGING → OFFHOOK)
    if (event.state === 'offhook' && !isInCall) {
      await startCall(event.phoneNumber, event.direction);
    }

    // Appel terminé (OFFHOOK → IDLE)
    if (event.state === 'idle' && isInCall) {
      await endCall();
    }
  };

  return (
    <>
      {/* Popup actions post-appel */}
      {showActionPopup && transcription && (
        <PostCallActionPopup
          open={showActionPopup}
          onClose={closeActionPopup}
          transcription={transcription}
          clientId={clientId || undefined}
          isNewClient={isNewClient}
        />
      )}

      {/* Indicateur transcription en cours (optionnel) */}
      {isTranscribing && (
        <div className="fixed bottom-20 right-4 z-50">
          <div className="bg-red-600 text-white px-4 py-2 rounded-full shadow-lg flex items-center gap-2 animate-pulse">
            <div className="h-3 w-3 rounded-full bg-white"></div>
            <span className="text-sm font-medium">Transcription en cours...</span>
          </div>
        </div>
      )}
    </>
  );
}
