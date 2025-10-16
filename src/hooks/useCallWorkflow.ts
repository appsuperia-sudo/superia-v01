/**
 * HOOK: useCallWorkflow
 * ======================
 * Gère le workflow complet d'un appel avec IA:
 * 1. Détection appel entrant
 * 2. Identification appelant multi-source
 * 3. Enrichissement contexte (SMS, prédictif)
 * 4. Transcription temps réel (optionnel)
 * 5. Génération résumé post-appel
 * 6. Validation & sauvegarde
 *
 * Usage:
 * const { startCallWorkflow, endCallWorkflow, currentCall } = useCallWorkflow();
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  aiCallAnalysisService,
  CallerIdentification
} from '@/services/ai/aiCallAnalysisService';
import {
  aiConversationSummaryService,
  ConversationSummary,
  ConversationData
} from '@/services/ai/aiConversationSummaryService';
import { aiSmsContextService } from '@/services/ai/aiSmsContextService';
import { aiPredictiveService, PredictiveAnalysis } from '@/services/ai/aiPredictiveService';
import { aiVoiceNotesService } from '@/services/ai/aiVoiceNotesService';
import { smartSMSService } from '@/services/smartSMSService';
import { useToast } from './use-toast';

interface CallWorkflowState {
  // État général
  isInCall: boolean;
  callStartTime: Date | null;

  // Identification
  caller: CallerIdentification | null;
  callerContext: {
    smsContext?: Awaited<ReturnType<typeof aiSmsContextService.enrichCallerContext>>;
    predictiveAnalysis?: PredictiveAnalysis | null;
  };

  // Transcription
  isRecording: boolean;
  voiceNoteId?: string;

  // Post-appel
  showSummaryPopup: boolean;
  summary: ConversationSummary | null;
}

interface CallWorkflowOptions {
  enableAutoTranscription?: boolean; // Active transcription auto
  enablePredictiveAnalysis?: boolean; // Active analyse prédictive
}

export const useCallWorkflow = (options: CallWorkflowOptions = {}) => {
  const {
    enableAutoTranscription = false,
    enablePredictiveAnalysis = true
  } = options;

  const [state, setState] = useState<CallWorkflowState>({
    isInCall: false,
    callStartTime: null,
    caller: null,
    callerContext: {},
    isRecording: false,
    showSummaryPopup: false,
    summary: null
  });

  const { toast } = useToast();
  const conversationDataRef = useRef<Partial<ConversationData>>({});

  /**
   * DÉMARRER WORKFLOW APPEL
   */
  const startCallWorkflow = useCallback(async (phoneNumber: string) => {
    try {
      console.log('📞 Démarrage workflow appel:', phoneNumber);

      const callStartTime = new Date();

      setState(prev => ({
        ...prev,
        isInCall: true,
        callStartTime,
        caller: null,
        callerContext: {}
      }));

      // 1. Identifier appelant (multi-source)
      toast({
        title: '🔍 Identification appelant...',
        duration: 2000
      });

      const caller = await aiCallAnalysisService.identifyCaller(phoneNumber);

      setState(prev => ({ ...prev, caller }));

      // 2. Si client connu, enrichir contexte
      if (caller.type === 'client' && caller.clientId) {

        // 2a. Contexte SMS
        const smsContext = await aiSmsContextService.enrichCallerContext(caller.clientId);

        // 2b. Analyse prédictive (si activée)
        let predictiveAnalysis: PredictiveAnalysis | null = null;
        if (enablePredictiveAnalysis) {
          predictiveAnalysis = await aiPredictiveService.analyzePanneRisk(caller.clientId);
        }

        setState(prev => ({
          ...prev,
          callerContext: {
            smsContext,
            predictiveAnalysis
          }
        }));

        // Toast contexte important
        if (smsContext.urgentIssues.length > 0) {
          toast({
            title: '⚠️ Issues urgents détectés',
            description: smsContext.urgentIssues[0],
            variant: 'default',
            duration: 5000
          });
        }

        if (predictiveAnalysis && predictiveAnalysis.prediction.riskLevel === 'critical') {
          toast({
            title: '🚨 Risque panne critique',
            description: `Probabilité: ${Math.round(predictiveAnalysis.prediction.probabilityPanne * 100)}%`,
            variant: 'destructive',
            duration: 6000
          });
        }
      }

      // 3. Démarrer transcription (si activée)
      if (enableAutoTranscription) {
        try {
          const voiceNote = await aiVoiceNotesService.startRecording({
            clientId: caller.clientId,
            autoAnalyze: true
          });

          setState(prev => ({
            ...prev,
            isRecording: true,
            voiceNoteId: voiceNote.id
          }));

          toast({
            title: '🎤 Transcription activée',
            duration: 2000
          });
        } catch (error) {
          console.warn('Transcription non disponible:', error);
        }
      }

      console.log('✅ Workflow appel démarré');

    } catch (error) {
      console.error('Erreur démarrage workflow:', error);
      toast({
        title: '❌ Erreur workflow appel',
        description: 'Impossible d\'identifier l\'appelant',
        variant: 'destructive'
      });
    }
  }, [enableAutoTranscription, enablePredictiveAnalysis, toast]);

  /**
   * TERMINER APPEL & GÉNÉRER RÉSUMÉ
   */
  const endCallWorkflow = useCallback(async (
    conversationData?: Partial<ConversationData>
  ) => {
    try {
      console.log('📞 Fin appel, génération résumé...');

      if (!state.caller || !state.callStartTime) {
        throw new Error('Pas d\'appel en cours');
      }

      // 1. Arrêter transcription si active
      let transcription: string | undefined;
      if (state.isRecording && state.voiceNoteId) {
        try {
          const voiceNote = await aiVoiceNotesService.stopRecording();
          transcription = voiceNote.transcription;
        } catch (error) {
          console.warn('Erreur arrêt transcription:', error);
        }
      }

      // 2. Merger données conversation
      const finalConversationData: ConversationData = {
        vehiculeMarque: conversationData?.vehiculeMarque,
        vehiculeModele: conversationData?.vehiculeModele,
        vehiculeAnnee: conversationData?.vehiculeAnnee,
        commodoReference: conversationData?.commodoReference,
        pannes: conversationData?.pannes || [],
        localite: conversationData?.localite,
        preference: conversationData?.preference || 'piece-seule',
        isUrgent: conversationData?.isUrgent || false,
        notes: conversationData?.notes || transcription,
        rdv: conversationData?.rdv,
        distanceKm: conversationData?.distanceKm
      };

      // 3. Générer résumé avec IA
      toast({
        title: '🤖 Génération résumé IA...',
        duration: 2000
      });

      const summary = await aiConversationSummaryService.generateSummary(
        state.caller,
        finalConversationData
      );

      // 4. Afficher popup validation
      setState(prev => ({
        ...prev,
        isInCall: false,
        isRecording: false,
        showSummaryPopup: true,
        summary
      }));

      console.log('✅ Résumé généré:', summary.reference);

    } catch (error) {
      console.error('Erreur fin workflow:', error);
      toast({
        title: '❌ Erreur génération résumé',
        description: 'Impossible de générer le résumé',
        variant: 'destructive'
      });

      // Réinitialiser état
      setState(prev => ({
        ...prev,
        isInCall: false,
        isRecording: false
      }));
    }
  }, [state, toast]);

  /**
   * VALIDER RÉSUMÉ & SAUVEGARDER
   */
  const validateSummary = useCallback(async (summary: ConversationSummary) => {
    try {
      console.log('✅ Validation résumé:', summary.reference);

      toast({
        title: '💾 Sauvegarde intervention...',
        duration: 2000
      });

      // 1. Sauvegarder intervention
      const interventionId = await aiConversationSummaryService.saveIntervention(summary);

      // 2. Envoyer SMS
      const smsSent = await smartSMSService.sendSMS(
        state.caller!.phoneNumber,
        summary.smsToSend.message
      );

      if (smsSent) {
        toast({
          title: '✅ Intervention créée',
          description: `Référence: ${summary.reference} - SMS envoyé`,
          duration: 5000
        });
      } else {
        toast({
          title: '⚠️ Intervention créée',
          description: `Référence: ${summary.reference} - Erreur envoi SMS`,
          variant: 'default',
          duration: 5000
        });
      }

      // 3. Réinitialiser état
      setState({
        isInCall: false,
        callStartTime: null,
        caller: null,
        callerContext: {},
        isRecording: false,
        showSummaryPopup: false,
        summary: null
      });

      conversationDataRef.current = {};

      console.log('✅ Workflow terminé avec succès');

    } catch (error) {
      console.error('Erreur validation résumé:', error);
      toast({
        title: '❌ Erreur sauvegarde',
        description: 'Impossible de sauvegarder l\'intervention',
        variant: 'destructive'
      });
    }
  }, [state.caller, toast]);

  /**
   * ANNULER RÉSUMÉ
   */
  const cancelSummary = useCallback(() => {
    console.log('❌ Résumé annulé');

    setState(prev => ({
      ...prev,
      showSummaryPopup: false,
      summary: null
    }));

    // Garder les données au cas où
  }, []);

  /**
   * METTRE À JOUR DONNÉES CONVERSATION (pendant appel)
   */
  const updateConversationData = useCallback((data: Partial<ConversationData>) => {
    conversationDataRef.current = {
      ...conversationDataRef.current,
      ...data
    };
  }, []);

  /**
   * COLLER TRANSCRIPTION MANUELLE (HyperOS)
   */
  const pasteManualTranscription = useCallback(async (transcription: string) => {
    if (!state.voiceNoteId) {
      console.warn('Pas de note vocale active');
      return;
    }

    try {
      await aiVoiceNotesService.pasteTranscription(state.voiceNoteId, transcription);

      toast({
        title: '✅ Transcription collée',
        duration: 2000
      });
    } catch (error) {
      console.error('Erreur paste transcription:', error);
    }
  }, [state.voiceNoteId, toast]);

  return {
    // État
    ...state,
    conversationData: conversationDataRef.current,

    // Actions
    startCallWorkflow,
    endCallWorkflow,
    validateSummary,
    cancelSummary,
    updateConversationData,
    pasteManualTranscription
  };
};
