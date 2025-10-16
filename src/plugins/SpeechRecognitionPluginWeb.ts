/**
 * 🎙️ SPEECH RECOGNITION PLUGIN WEB - Mock
 */

import type {
  SpeechRecognitionPlugin,
  SpeechRecognitionOptions,
  SpeechRecognitionResult,
} from './SpeechRecognitionPlugin';

export class SpeechRecognitionPluginWeb implements SpeechRecognitionPlugin {
  private recognition: any = null; // SpeechRecognition
  private isListeningState: boolean = false;

  constructor() {
    // Vérifier si Web Speech API disponible
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      this.recognition = new SpeechRecognition();
    }
  }

  async startListening(options?: SpeechRecognitionOptions): Promise<{ success: boolean }> {
    console.log('[SpeechRecognition Web] startListening', options);

    if (!this.recognition) {
      console.error('[SpeechRecognition Web] Web Speech API non disponible');
      return { success: false };
    }

    try {
      // Configuration
      this.recognition.lang = options?.language || 'fr-FR';
      this.recognition.maxAlternatives = options?.maxResults || 3;
      this.recognition.interimResults = options?.partialResults ?? true;
      this.recognition.continuous = options?.continuous ?? false;

      // Events
      this.recognition.onresult = (event: any) => {
        const results: SpeechRecognitionResult[] = [];

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const transcript = result[0].transcript;
          const confidence = result[0].confidence;
          const isFinal = result.isFinal;

          const alternatives: string[] = [];
          for (let j = 1; j < result.length; j++) {
            alternatives.push(result[j].transcript);
          }

          results.push({
            transcript,
            confidence,
            isFinal,
            alternatives,
          });

          console.log('[SpeechRecognition Web] Résultat:', transcript, 'Confiance:', confidence);
        }

        // Émettre événement personnalisé pour listeners
        window.dispatchEvent(
          new CustomEvent('speechRecognitionResult', { detail: results })
        );
      };

      this.recognition.onerror = (event: any) => {
        console.error('[SpeechRecognition Web] Erreur:', event.error);
        this.isListeningState = false;
      };

      this.recognition.onend = () => {
        console.log('[SpeechRecognition Web] Écoute terminée');
        this.isListeningState = false;
      };

      // Démarrer
      this.recognition.start();
      this.isListeningState = true;

      console.log('[SpeechRecognition Web] ✅ Écoute démarrée');

      return { success: true };
    } catch (error) {
      console.error('[SpeechRecognition Web] Erreur démarrage:', error);
      return { success: false };
    }
  }

  async stopListening(): Promise<{ success: boolean }> {
    console.log('[SpeechRecognition Web] stopListening');

    if (!this.recognition) {
      return { success: false };
    }

    try {
      this.recognition.stop();
      this.isListeningState = false;
      return { success: true };
    } catch (error) {
      console.error('[SpeechRecognition Web] Erreur arrêt:', error);
      return { success: false };
    }
  }

  async isListening(): Promise<{ listening: boolean }> {
    return { listening: this.isListeningState };
  }

  async isOnDeviceAvailable(): Promise<{ available: boolean }> {
    console.log('[SpeechRecognition Web] isOnDeviceAvailable');
    // Web Speech API utilise cloud par défaut
    return { available: false };
  }

  async downloadLanguageModel(options: { language: string }): Promise<{ success: boolean }> {
    console.log('[SpeechRecognition Web] downloadLanguageModel', options.language);
    // Pas applicable en web
    return { success: false };
  }
}
