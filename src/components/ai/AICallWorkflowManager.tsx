/**
 * AI CALL WORKFLOW MANAGER
 * =========================
 * Composant global qui gère le workflow IA pour les appels
 * S'intègre avec les listeners existants (CallManager)
 */

import React, { useEffect, useCallback } from 'react';
import { useCallWorkflow } from '@/hooks/useCallWorkflow';
import { CallSummaryPopup } from './CallSummaryPopup';
import { useToast } from '@/hooks/use-toast';
import { Capacitor } from '@capacitor/core';
import CallManager from '@/plugins/CallManager';

export const AICallWorkflowManager: React.FC = () => {
  const { toast } = useToast();

  const {
    isInCall,
    caller,
    callerContext,
    showSummaryPopup,
    summary,
    startCallWorkflow,
    endCallWorkflow,
    validateSummary,
    cancelSummary
  } = useCallWorkflow({
    enableAutoTranscription: false, // Utilise HyperOS 2 paste manuel
    enablePredictiveAnalysis: true
  });

  /**
   * Écouter événements appels du CallManager
   */
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) {
      console.log('⚠️ AICallWorkflow: Mode web, listeners désactivés');
      return;
    }

    let removeListener: (() => void) | null = null;

    const setupCallListener = async () => {
      try {
        console.log('🤖 AICallWorkflow: Configuration listener appels IA...');

        // Écouter changements état appels
        const { remove } = await CallManager.addListener('callStateChanged', handleCallStateChange);
        removeListener = remove;

        console.log('✅ AICallWorkflow: Listener configuré');
      } catch (error) {
        console.error('❌ AICallWorkflow: Erreur configuration listener:', error);
      }
    };

    setupCallListener();

    // Cleanup
    return () => {
      if (removeListener) {
        removeListener();
        console.log('🧹 AICallWorkflow: Listener nettoyé');
      }
    };
  }, []);

  /**
   * Handler changement état appel
   */
  const handleCallStateChange = useCallback(async (event: {
    state: string;
    phoneNumber?: string;
    direction?: string;
    callerName?: string;
  }) => {
    console.log('📞 AICallWorkflow: Changement état:', event);

    // Appel entrant qui commence (RINGING → OFFHOOK)
    if (event.state === 'OFFHOOK' && event.direction === 'INCOMING' && event.phoneNumber) {

      // Ne pas redémarrer si déjà en cours
      if (isInCall) {
        console.log('⚠️ Appel déjà en cours, ignore');
        return;
      }

      console.log('🚀 Démarrage workflow IA pour:', event.phoneNumber);

      try {
        await startCallWorkflow(event.phoneNumber);

        // Toast confirmation démarrage
        toast({
          title: '🤖 Workflow IA activé',
          description: caller?.type === 'client'
            ? `Client: ${caller.name}`
            : 'Identification en cours...',
          duration: 3000
        });
      } catch (error) {
        console.error('❌ Erreur démarrage workflow:', error);
        toast({
          title: '❌ Erreur workflow IA',
          description: 'Impossible de démarrer le workflow',
          variant: 'destructive'
        });
      }
    }

    // Appel terminé (IDLE)
    if (event.state === 'IDLE' && isInCall) {
      console.log('📞 Appel terminé, génération résumé...');

      // Délai 1 seconde pour laisser le temps à l'utilisateur de noter des infos
      setTimeout(async () => {
        try {
          // Générer résumé (sans données conversation pour l'instant)
          // L'utilisateur pourra les ajouter dans le popup si besoin
          await endCallWorkflow();

          console.log('✅ Résumé généré, popup affiché');
        } catch (error) {
          console.error('❌ Erreur fin workflow:', error);
          toast({
            title: '❌ Erreur résumé',
            description: 'Impossible de générer le résumé',
            variant: 'destructive'
          });
        }
      }, 1000);
    }
  }, [isInCall, caller, startCallWorkflow, endCallWorkflow, toast]);

  /**
   * Affichage contexte appelant (si disponible)
   */
  useEffect(() => {
    if (!caller || !callerContext) return;

    // Afficher contexte important
    if (callerContext.smsContext?.urgentIssues && callerContext.smsContext.urgentIssues.length > 0) {
      toast({
        title: '⚠️ Issues urgents détectés',
        description: callerContext.smsContext.urgentIssues[0],
        variant: 'default',
        duration: 6000
      });
    }

    if (callerContext.predictiveAnalysis) {
      const risk = callerContext.predictiveAnalysis.prediction.riskLevel;

      if (risk === 'critical' || risk === 'high') {
        toast({
          title: risk === 'critical' ? '🚨 Risque panne critique' : '⚠️ Risque panne élevé',
          description: `Probabilité: ${Math.round(callerContext.predictiveAnalysis.prediction.probabilityPanne * 100)}% - ${callerContext.predictiveAnalysis.prediction.timeframe}`,
          variant: risk === 'critical' ? 'destructive' : 'default',
          duration: 8000
        });
      }
    }
  }, [caller, callerContext, toast]);

  // Render popup uniquement si nécessaire
  if (!showSummaryPopup || !summary || !caller) {
    return null;
  }

  return (
    <CallSummaryPopup
      caller={caller}
      summary={summary}
      onValidate={validateSummary}
      onCancel={cancelSummary}
      isOpen={showSummaryPopup}
    />
  );
};
