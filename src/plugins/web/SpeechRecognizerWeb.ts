/**
 * 🌐 SPEECH RECOGNIZER WEB FALLBACK
 *
 * Implémentation Web Speech API pour développement
 * En production Android, le plugin natif sera utilisé
 */

import { WebPlugin } from '@capacitor/core';
import type { SpeechRecognizerPlugin } from '../SpeechRecognizerPlugin';

export class SpeechRecognizerWeb extends WebPlugin implements SpeechRecognizerPlugin {
  private recognition: any = null;
  private fullTranscription = '';

  async startListening(): Promise<void> {
    // @ts-ignore - Web Speech API
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      throw new Error('Speech recognition not available in this browser');
    }

    this.recognition = new SpeechRecognition();
    this.recognition.lang = 'fr-FR';
    this.recognition.continuous = true;
    this.recognition.interimResults = true;

    this.recognition.onresult = (event: any) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript + ' ';
        } else {
          interimTranscript += transcript;
        }
      }

      if (finalTranscript) {
        this.fullTranscription += finalTranscript;
        this.notifyListeners('onResults', {
          transcription: finalTranscript.trim(),
          isFinal: true,
          fullTranscription: this.fullTranscription.trim(),
        });
      }

      if (interimTranscript) {
        this.notifyListeners('onPartialResults', {
          transcription: interimTranscript,
          isFinal: false,
        });
      }
    };

    this.recognition.onerror = (event: any) => {
      this.notifyListeners('onError', {
        error: event.error,
        code: -1,
      });
    };

    this.recognition.onend = () => {
      this.notifyListeners('onEndOfSpeech', {});
    };

    this.recognition.start();
    this.notifyListeners('onReadyForSpeech', {});
  }

  async stopListening(): Promise<{ transcription: string; success: boolean }> {
    if (this.recognition) {
      this.recognition.stop();
    }

    const result = {
      transcription: this.fullTranscription.trim(),
      success: true,
    };

    this.fullTranscription = '';
    return result;
  }

  async isAvailable(): Promise<{ available: boolean }> {
    // @ts-ignore
    const hasAPI = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
    return { available: hasAPI };
  }
}
