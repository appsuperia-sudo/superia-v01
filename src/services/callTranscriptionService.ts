/**
 * 🎤 SERVICE TRANSCRIPTION APPELS TEMPS RÉEL
 *
 * Utilise Android SpeechRecognizer natif pour transcription gratuite
 * Transcription temps réel pendant l'appel (pas d'upload audio)
 */

import { Capacitor } from '@capacitor/core';
import SpeechRecognizer from '@/plugins/SpeechRecognizerPlugin';
import type { TranscriptionResult, TranscriptionError } from '@/plugins/SpeechRecognizerPlugin';
import { supabase } from '@/integrations/supabase/client';

export interface CallTranscription {
  id: string;
  callId?: string;
  phoneNumber: string;
  direction: 'incoming' | 'outgoing';
  fullTranscription: string;
  partialTranscription: string;
  isComplete: boolean;
  timestamp: Date;
}

class CallTranscriptionService {
  private isTranscribing = false;
  private currentTranscription: CallTranscription | null = null;
  private listeners: {
    onPartialResult?: (text: string) => void;
    onFinalResult?: (text: string) => void;
    onComplete?: (transcription: CallTranscription) => void;
    onError?: (error: string) => void;
  } = {};

  /**
   * Initialiser avec callbacks
   */
  initialize(callbacks: {
    onPartialResult?: (text: string) => void;
    onFinalResult?: (text: string) => void;
    onComplete?: (transcription: CallTranscription) => void;
    onError?: (error: string) => void;
  }) {
    this.listeners = callbacks;

    // Écouter événements plugin
    this.setupPluginListeners();
  }

  /**
   * Setup listeners plugin
   */
  private setupPluginListeners() {
    // @ts-ignore - Events Capacitor
    window.addEventListener('onPartialResults', (event: CustomEvent) => {
      const result = event.detail as TranscriptionResult;
      this.handlePartialResult(result.transcription);
    });

    // @ts-ignore
    window.addEventListener('onResults', (event: CustomEvent) => {
      const result = event.detail as TranscriptionResult;
      this.handleFinalResult(result.transcription, result.fullTranscription);
    });

    // @ts-ignore
    window.addEventListener('onError', (event: CustomEvent) => {
      const error = event.detail as TranscriptionError;
      this.handleError(error.error);
    });
  }

  /**
   * Vérifier disponibilité transcription
   */
  async isAvailable(): Promise<boolean> {
    if (!Capacitor.isNativePlatform()) {
      // Web fallback disponible
      return true;
    }

    try {
      const { available } = await SpeechRecognizer.isAvailable();
      return available;
    } catch (error) {
      console.error('Erreur vérification disponibilité:', error);
      return false;
    }
  }

  /**
   * Démarrer transcription pendant appel
   */
  async startTranscription(phoneNumber: string, direction: 'incoming' | 'outgoing'): Promise<void> {
    if (this.isTranscribing) {
      console.warn('⚠️ Transcription déjà en cours');
      return;
    }

    try {
      // Vérifier disponibilité
      const available = await this.isAvailable();
      if (!available) {
        throw new Error('Transcription non disponible sur cet appareil');
      }

      // Créer transcription
      this.currentTranscription = {
        id: crypto.randomUUID(),
        phoneNumber,
        direction,
        fullTranscription: '',
        partialTranscription: '',
        isComplete: false,
        timestamp: new Date(),
      };

      // Démarrer reconnaissance vocale
      await SpeechRecognizer.startListening();
      this.isTranscribing = true;

      console.log('🎤 Transcription démarrée:', phoneNumber);

    } catch (error: unknown) {
      console.error('Erreur démarrage transcription:', error);
      if (this.listeners.onError) {
        const message = error instanceof Error ? error.message : 'Erreur démarrage transcription';
        this.listeners.onError(message);
      }
      throw error;
    }
  }

  /**
   * Arrêter transcription et sauvegarder
   */
  async stopTranscription(): Promise<CallTranscription | null> {
    if (!this.isTranscribing || !this.currentTranscription) {
      console.warn('⚠️ Aucune transcription en cours');
      return null;
    }

    try {
      // Arrêter reconnaissance
      const { transcription } = await SpeechRecognizer.stopListening();

      // Finaliser transcription
      this.currentTranscription.fullTranscription = transcription;
      this.currentTranscription.isComplete = true;

      console.log('🛑 Transcription arrêtée:', transcription.substring(0, 100) + '...');

      // Sauvegarder en DB
      const saved = await this.saveTranscription(this.currentTranscription);

      // Notifier callback
      if (this.listeners.onComplete) {
        this.listeners.onComplete(saved);
      }

      // Reset
      const result = this.currentTranscription;
      this.currentTranscription = null;
      this.isTranscribing = false;

      return result;

    } catch (error: unknown) {
      console.error('Erreur arrêt transcription:', error);
      if (this.listeners.onError) {
        const message = error instanceof Error ? error.message : 'Erreur arrêt transcription';
        this.listeners.onError(message);
      }
      throw error;
    }
  }

  /**
   * Handler résultat partiel (temps réel)
   */
  private handlePartialResult(text: string) {
    if (!this.currentTranscription) return;

    console.log('🔄 Transcription partielle:', text);

    // Mettre à jour transcription partielle
    this.currentTranscription.partialTranscription = text;

    // Notifier callback
    if (this.listeners.onPartialResult) {
      this.listeners.onPartialResult(text);
    }
  }

  /**
   * Handler résultat final (segment complet)
   */
  private handleFinalResult(text: string, fullText?: string) {
    if (!this.currentTranscription) return;

    console.log('✅ Transcription finale segment:', text);

    // Ajouter à transcription complète
    if (fullText) {
      this.currentTranscription.fullTranscription = fullText;
    } else {
      // Append au texte existant
      if (this.currentTranscription.fullTranscription) {
        this.currentTranscription.fullTranscription += ' ' + text;
      } else {
        this.currentTranscription.fullTranscription = text;
      }
    }

    // Reset partiel
    this.currentTranscription.partialTranscription = '';

    // Notifier callback
    if (this.listeners.onFinalResult) {
      this.listeners.onFinalResult(this.currentTranscription.fullTranscription);
    }
  }

  /**
   * Handler erreur
   */
  private handleError(error: string) {
    console.error('❌ Erreur transcription:', error);

    // Notifier callback
    if (this.listeners.onError) {
      this.listeners.onError(error);
    }

    // Erreurs non-bloquantes (timeout, no match)
    // → Le plugin redémarre automatiquement
  }

  /**
   * Sauvegarder transcription en DB
   */
  private async saveTranscription(transcription: CallTranscription): Promise<CallTranscription> {
    try {
      // Chercher client par téléphone
      const normalized = transcription.phoneNumber.replace(/[\s\-\(\)]/g, '');

      const { data: client } = await supabase
        .from('clients')
        .select('id')
        .or(`telephone.eq.${normalized},telephone_mobile.eq.${normalized}`)
        .limit(1)
        .single();

      // Sauvegarder transcription
      const { error } = await supabase
        .from('call_transcriptions')
        .insert({
          id: transcription.id,
          phone_number: transcription.phoneNumber,
          client_id: client?.id,
          direction: transcription.direction,
          full_transcription: transcription.fullTranscription,
          created_at: transcription.timestamp.toISOString(),
        });

      if (error) throw error;

      console.log('💾 Transcription sauvegardée:', transcription.id);

      return transcription;

    } catch (error) {
      console.error('Erreur sauvegarde transcription:', error);
      throw error;
    }
  }

  /**
   * Récupérer transcription en cours
   */
  getCurrentTranscription(): CallTranscription | null {
    return this.currentTranscription;
  }

  /**
   * État transcription
   */
  getState(): {
    isTranscribing: boolean;
    phoneNumber: string | null;
    currentText: string;
  } {
    return {
      isTranscribing: this.isTranscribing,
      phoneNumber: this.currentTranscription?.phoneNumber || null,
      currentText: this.currentTranscription?.fullTranscription || '',
    };
  }
}

export const callTranscriptionService = new CallTranscriptionService();
