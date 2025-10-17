/**
 * 🎤 Service Vocal Mains Libres avec Web Speech API
 * SUPERIA V1.0 - Assistant Vocal Intelligent
 * Features: Wake Word, Commandes Vocales, TTS, NLP Integration
 */

import { perplexityService } from './perplexityService';
import {
  VoiceCommand,
  VoiceCommandType,
  VoiceRecognitionConfig,
  VoiceResponse,
  VoiceFeedback,
  SpeechSynthesisConfig,
  VOICE_COMMAND_PATTERNS,
  VOICE_MESSAGES,
} from '@/types/voice';

class VoiceService {
  private recognition: SpeechRecognition | null = null;
  private synthesis: SpeechSynthesis | null = null;
  private isInitialized = false;
  private isListening = false;
  private shouldContinueListening = false; // Pour relancer auto après pause
  private wakeWordDetected = false;
  private commandTimeout: NodeJS.Timeout | null = null;

  private config: VoiceRecognitionConfig = {
    continuous: true,
    interimResults: true,
    lang: 'fr-FR',
    maxAlternatives: 3,
    wakeWord: 'hey superia',
    commandTimeout: 5000, // 5s après wake word
  };

  private synthesisConfig: SpeechSynthesisConfig = {
    lang: 'fr-FR',
    pitch: 1,
    rate: 1.1,
    volume: 0.8,
  };

  private feedbackCallbacks: ((feedback: VoiceFeedback) => void)[] = [];
  private commandCallbacks: ((command: VoiceCommand) => void)[] = [];
  private transcriptCallbacks: ((transcript: string, confidence: number) => void)[] = [];

  /**
   * Initialise Web Speech API
   */
  initialize(): boolean {
    console.log('🎤 Initialisation VoiceService...');

    // Check browser support
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      console.error('❌ Web Speech API non supportée');
      return false;
    }

    this.recognition = new SpeechRecognition();
    this.synthesis = window.speechSynthesis;

    // Configuration reconnaissance
    this.recognition.continuous = this.config.continuous;
    this.recognition.interimResults = this.config.interimResults;
    this.recognition.lang = this.config.lang;
    this.recognition.maxAlternatives = this.config.maxAlternatives;

    // Event handlers
    this.recognition.onstart = () => {
      console.log('🎤 Écoute démarrée');
      this.isListening = true;
      this.notifyFeedback({ type: 'listening' });
    };

    this.recognition.onend = () => {
      console.log('🎤 Écoute terminée');
      this.isListening = false;
      this.wakeWordDetected = false;

      // Si mode continu activé, relancer automatiquement après pause
      if (this.shouldContinueListening) {
        console.log('🔄 Relance automatique écoute dans 1s...');
        setTimeout(() => {
          if (this.shouldContinueListening && !this.isListening) {
            try {
              this.recognition?.start();
            } catch (error) {
              console.error('❌ Erreur relance:', error);
              // Si erreur, arrêter mode continu
              this.shouldContinueListening = false;
              this.notifyFeedback({ type: 'idle' });
            }
          }
        }, 1000); // 1 seconde pour éviter bips répétés
      } else {
        this.notifyFeedback({ type: 'idle' });
      }
    };

    this.recognition.onerror = (event) => {
      console.error('❌ Erreur reconnaissance:', event.error);
      this.notifyFeedback({
        type: 'error',
        message: `Erreur: ${event.error}`
      });
    };

    this.recognition.onresult = (event) => {
      this.handleRecognitionResult(event);
    };

    this.isInitialized = true;
    console.log('✅ VoiceService initialisé');
    return true;
  }

  /**
   * Démarre l'écoute continue
   */
  startListening(): void {
    if (!this.isInitialized) {
      throw new Error('VoiceService non initialisé');
    }

    if (this.isListening) {
      console.warn('⚠️ Écoute déjà active');
      return;
    }

    try {
      this.shouldContinueListening = true; // Activer relance auto
      this.recognition?.start();
      console.log('🎤 Écoute activée - Mode continu avec relance auto');
    } catch (error) {
      console.error('❌ Erreur démarrage écoute:', error);
      this.shouldContinueListening = false;
    }
  }

  /**
   * Arrête l'écoute
   */
  stopListening(): void {
    this.shouldContinueListening = false; // Désactiver relance auto
    if (this.recognition && this.isListening) {
      this.recognition.stop();
      this.wakeWordDetected = false;
      if (this.commandTimeout) {
        clearTimeout(this.commandTimeout);
        this.commandTimeout = null;
      }
      console.log('🎤 Écoute désactivée');
    }
  }

  /**
   * Traite les résultats de reconnaissance
   */
  private handleRecognitionResult(event: SpeechRecognitionEvent): void {
    const result = event.results[event.results.length - 1];
    const transcript = result[0].transcript.toLowerCase().trim();
    const confidence = result[0].confidence;
    const isFinal = result.isFinal;

    console.log('🎤 Reconnu:', transcript, `(${(confidence * 100).toFixed(0)}%)`);

    // Notifier toutes les transcriptions brutes (pour tests)
    if (isFinal) {
      this.notifyTranscript(transcript, confidence);
    }

    // Phase 1: Détection du wake word
    if (!this.wakeWordDetected) {
      if (transcript.includes(this.config.wakeWord)) {
        console.log('🔔 Wake word détecté!');
        this.wakeWordDetected = true;
        this.speak(VOICE_MESSAGES.wake_detected);
        this.notifyFeedback({
          type: 'listening',
          message: 'Wake word détecté',
          confidence
        });

        // Timeout pour commande
        this.commandTimeout = setTimeout(() => {
          console.log('⏱️ Timeout commande');
          this.wakeWordDetected = false;
          this.speak("Je n'ai pas entendu de commande");
        }, this.config.commandTimeout);
      }
      return;
    }

    // Phase 2: Reconnaissance de commande (après wake word)
    if (isFinal && this.wakeWordDetected) {
      // Clear timeout
      if (this.commandTimeout) {
        clearTimeout(this.commandTimeout);
        this.commandTimeout = null;
      }

      // Parse commande
      this.parseCommand(transcript, confidence);
      this.wakeWordDetected = false;
    }
  }

  /**
   * Parse et exécute une commande vocale
   */
  private async parseCommand(transcript: string, confidence: number): Promise<void> {
    console.log('🔍 Parse commande:', transcript);
    this.notifyFeedback({ type: 'processing' });

    // Pattern matching simple
    let commandType: VoiceCommandType = 'unknown';
    let params: Record<string, any> = {};

    // Recherche dans les patterns
    for (const [type, patterns] of Object.entries(VOICE_COMMAND_PATTERNS)) {
      for (const pattern of patterns) {
        const match = transcript.match(pattern);
        if (match) {
          commandType = type as VoiceCommandType;
          // Extraire paramètres des groupes de capture
          if (match.length > 1) {
            params.query = match[1]?.trim();
            if (match[2]) params.target = match[2].trim();
          }
          break;
        }
      }
      if (commandType !== 'unknown') break;
    }

    // Si pattern simple échoue, utiliser NLP Perplexity
    if (commandType === 'unknown') {
      try {
        const nlpResult = await this.parseWithNLP(transcript);
        commandType = nlpResult.type;
        params = nlpResult.params;
      } catch (error) {
        console.error('❌ Erreur NLP:', error);
      }
    }

    const command: VoiceCommand = {
      type: commandType,
      raw: transcript,
      confidence,
      params,
      timestamp: new Date(),
    };

    console.log('✅ Commande parsée:', command);

    // Notifier les listeners
    this.notifyCommand(command);

    // Feedback vocal
    if (commandType === 'unknown') {
      this.speak(VOICE_MESSAGES.not_understood);
    } else {
      this.speak(VOICE_MESSAGES.processing);
    }
  }

  /**
   * Parse commande avec NLP Perplexity
   */
  private async parseWithNLP(transcript: string): Promise<{ type: VoiceCommandType; params: Record<string, any> }> {
    console.log('🧠 NLP Parse via Perplexity:', transcript);

    const messages = [
      {
        role: 'system' as const,
        content: `Tu es un parseur de commandes vocales pour SUPERIA (app de réparation COM2000).
Commandes possibles: search_client, create_intervention, send_sms, show_planning, check_stock, create_facture.
Réponds UNIQUEMENT en JSON: {"type": "...", "params": {...}}`,
      },
      {
        role: 'user' as const,
        content: `Parse cette commande: "${transcript}"`,
      },
    ];

    try {
      const response = await perplexityService.chat(messages, undefined, {
        useCache: false,
        maxTokens: 200,
      });

      // Extraire JSON de la réponse
      const jsonMatch = response.match(/\{[^}]+\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          type: parsed.type || 'unknown',
          params: parsed.params || {},
        };
      }
    } catch (error) {
      console.error('❌ NLP parse error:', error);
    }

    return { type: 'unknown', params: {} };
  }

  /**
   * Prononce un texte (Text-to-Speech)
   */
  speak(text: string, config?: Partial<SpeechSynthesisConfig>): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.synthesis) {
        console.warn('⚠️ Speech Synthesis non disponible');
        resolve();
        return;
      }

      // Cancel previous speech
      this.synthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      const finalConfig = { ...this.synthesisConfig, ...config };

      utterance.lang = finalConfig.lang;
      utterance.pitch = finalConfig.pitch;
      utterance.rate = finalConfig.rate;
      utterance.volume = finalConfig.volume;

      // Sélection de la voix française si disponible
      const voices = this.synthesis.getVoices();
      const frenchVoice = voices.find(v => v.lang.startsWith('fr'));
      if (frenchVoice) {
        utterance.voice = frenchVoice;
      }

      utterance.onstart = () => {
        console.log('🔊 Parole:', text);
        this.notifyFeedback({ type: 'speaking', message: text });
      };

      utterance.onend = () => {
        console.log('🔊 Parole terminée');
        resolve();
      };

      utterance.onerror = (event) => {
        console.error('❌ Erreur TTS:', event.error);
        reject(event.error);
      };

      this.synthesis.speak(utterance);
    });
  }

  /**
   * Abonne un listener aux feedbacks
   */
  onFeedback(callback: (feedback: VoiceFeedback) => void): () => void {
    this.feedbackCallbacks.push(callback);
    return () => {
      this.feedbackCallbacks = this.feedbackCallbacks.filter(cb => cb !== callback);
    };
  }

  /**
   * Abonne un listener aux commandes
   */
  onCommand(callback: (command: VoiceCommand) => void): () => void {
    this.commandCallbacks.push(callback);
    return () => {
      this.commandCallbacks = this.commandCallbacks.filter(cb => cb !== callback);
    };
  }

  /**
   * Abonne un listener aux transcriptions brutes (pour tests)
   */
  onTranscript(callback: (transcript: string, confidence: number) => void): () => void {
    this.transcriptCallbacks.push(callback);
    return () => {
      this.transcriptCallbacks = this.transcriptCallbacks.filter(cb => cb !== callback);
    };
  }

  /**
   * Notifie tous les listeners de feedback
   */
  private notifyFeedback(feedback: VoiceFeedback): void {
    this.feedbackCallbacks.forEach(cb => cb(feedback));
  }

  /**
   * Notifie tous les listeners de transcription
   */
  private notifyTranscript(transcript: string, confidence: number): void {
    this.transcriptCallbacks.forEach(cb => cb(transcript, confidence));
  }

  /**
   * Notifie tous les listeners de commande
   */
  private notifyCommand(command: VoiceCommand): void {
    this.commandCallbacks.forEach(cb => cb(command));
  }

  /**
   * Getters
   */
  get listening(): boolean {
    return this.isListening;
  }

  get initialized(): boolean {
    return this.isInitialized;
  }

  get awake(): boolean {
    return this.wakeWordDetected;
  }
}

// Singleton
export const voiceService = new VoiceService();
