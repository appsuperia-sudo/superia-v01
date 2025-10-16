/**
 * 🎤 Hook React pour Assistant Vocal
 * SUPERIA V1.0 - Gestion état reconnaissance vocale
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { voiceService } from '@/services/voiceService';
import { VoiceCommand, VoiceFeedback } from '@/types/voice';
import { useToast } from '@/components/ui/use-toast';

export interface UseVoiceCommandsOptions {
  autoStart?: boolean;           // Démarrer automatiquement
  enableFeedback?: boolean;      // Feedback toast
  enableTTS?: boolean;           // Réponses vocales
  onCommand?: (command: VoiceCommand) => void; // Callback commande
}

export interface UseVoiceCommandsReturn {
  isListening: boolean;
  isAwake: boolean;              // Wake word détecté
  feedback: VoiceFeedback | null;
  lastCommand: VoiceCommand | null;
  commands: VoiceCommand[];      // Historique commandes
  start: () => void;
  stop: () => void;
  speak: (text: string) => Promise<void>;
  clearHistory: () => void;
}

export function useVoiceCommands(
  options: UseVoiceCommandsOptions = {}
): UseVoiceCommandsReturn {
  const {
    autoStart = false,
    enableFeedback = true,
    enableTTS = true,
    onCommand,
  } = options;

  const { toast } = useToast();

  const [isListening, setIsListening] = useState(false);
  const [isAwake, setIsAwake] = useState(false);
  const [feedback, setFeedback] = useState<VoiceFeedback | null>(null);
  const [lastCommand, setLastCommand] = useState<VoiceCommand | null>(null);
  const [commands, setCommands] = useState<VoiceCommand[]>([]);

  const isInitialized = useRef(false);

  /**
   * Initialisation du service vocal
   */
  useEffect(() => {
    if (!isInitialized.current) {
      console.log('🎤 useVoiceCommands - Initialisation');
      const success = voiceService.initialize();

      if (!success) {
        console.error('❌ Impossible d\'initialiser le service vocal');
        if (enableFeedback) {
          toast({
            title: 'Erreur vocal',
            description: 'Votre navigateur ne supporte pas la reconnaissance vocale',
            variant: 'destructive',
          });
        }
        return;
      }

      isInitialized.current = true;

      // Auto-start si demandé
      if (autoStart) {
        start();
      }
    }
  }, [autoStart, enableFeedback, toast]);

  /**
   * Écoute des feedbacks du service
   */
  useEffect(() => {
    const unsubscribe = voiceService.onFeedback((fb) => {
      console.log('🔔 Feedback:', fb);
      setFeedback(fb);

      // Sync état listening
      if (fb.type === 'listening') {
        setIsListening(true);
      } else if (fb.type === 'idle' || fb.type === 'error') {
        setIsListening(false);
        setIsAwake(false);
      }

      // Toast feedback
      if (enableFeedback && fb.message) {
        const toastConfig: any = {
          description: fb.message,
        };

        if (fb.type === 'error') {
          toastConfig.variant = 'destructive';
          toastConfig.title = 'Erreur vocale';
        } else if (fb.type === 'listening') {
          toastConfig.title = '🎤 Écoute active';
        } else if (fb.type === 'processing') {
          toastConfig.title = '🧠 Traitement...';
        } else if (fb.type === 'speaking') {
          toastConfig.title = '🔊 SUPERIA parle';
        }

        toast(toastConfig);
      }
    });

    return unsubscribe;
  }, [enableFeedback, toast]);

  /**
   * Écoute des commandes
   */
  useEffect(() => {
    const unsubscribe = voiceService.onCommand((command) => {
      console.log('📝 Commande reçue:', command);

      setLastCommand(command);
      setCommands(prev => [...prev, command]);

      // Callback externe
      if (onCommand) {
        onCommand(command);
      }

      // Toast notification
      if (enableFeedback) {
        const commandLabel = {
          search_client: '🔍 Recherche client',
          create_intervention: '➕ Créer intervention',
          send_sms: '📱 Envoyer SMS',
          show_planning: '📅 Afficher planning',
          check_stock: '📦 Vérifier stock',
          create_facture: '🧾 Créer facture',
          unknown: '❓ Commande inconnue',
        }[command.type];

        toast({
          title: commandLabel,
          description: command.raw,
        });
      }
    });

    return unsubscribe;
  }, [onCommand, enableFeedback, toast]);

  /**
   * Démarre l'écoute
   */
  const start = useCallback(() => {
    try {
      voiceService.startListening();
      setIsListening(true);
      console.log('🎤 Écoute démarrée');
    } catch (error) {
      console.error('❌ Erreur start listening:', error);
      if (enableFeedback) {
        toast({
          title: 'Erreur',
          description: 'Impossible de démarrer l\'écoute vocale',
          variant: 'destructive',
        });
      }
    }
  }, [enableFeedback, toast]);

  /**
   * Arrête l'écoute
   */
  const stop = useCallback(() => {
    voiceService.stopListening();
    setIsListening(false);
    setIsAwake(false);
    console.log('🎤 Écoute arrêtée');
  }, []);

  /**
   * Prononce un texte
   */
  const speak = useCallback(async (text: string) => {
    if (!enableTTS) {
      console.log('🔇 TTS désactivé, texte:', text);
      return;
    }

    try {
      await voiceService.speak(text);
    } catch (error) {
      console.error('❌ Erreur TTS:', error);
    }
  }, [enableTTS]);

  /**
   * Efface l'historique des commandes
   */
  const clearHistory = useCallback(() => {
    setCommands([]);
    setLastCommand(null);
    console.log('🗑️ Historique effacé');
  }, []);

  /**
   * Sync état awake
   */
  useEffect(() => {
    if (isListening) {
      const interval = setInterval(() => {
        setIsAwake(voiceService.awake);
      }, 100);

      return () => clearInterval(interval);
    }
  }, [isListening]);

  return {
    isListening,
    isAwake,
    feedback,
    lastCommand,
    commands,
    start,
    stop,
    speak,
    clearHistory,
  };
}
