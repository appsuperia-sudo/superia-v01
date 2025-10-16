/**
 * 🎤 VOICE RECORDER PLUGIN WEB - Mock
 */

import type {
  VoiceRecorderPlugin,
  RecordingOptions,
  RecordingResult,
} from './VoiceRecorderPlugin';

export class VoiceRecorderPluginWeb implements VoiceRecorderPlugin {
  private mediaRecorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];
  private startTime: number = 0;
  private stream: MediaStream | null = null;

  async startRecording(options?: RecordingOptions): Promise<{ success: boolean }> {
    console.log('[VoiceRecorder Web] startRecording', options);

    try {
      // Demander permission microphone
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Créer MediaRecorder
      const mimeType = options?.encoding === 'wav' ? 'audio/wav' :
                       options?.encoding === 'mp3' ? 'audio/mp3' :
                       'audio/webm'; // Défaut

      this.mediaRecorder = new MediaRecorder(this.stream, {
        mimeType: mimeType,
      });

      this.audioChunks = [];

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      };

      this.mediaRecorder.start();
      this.startTime = Date.now();

      console.log('[VoiceRecorder Web] ✅ Enregistrement démarré');

      return { success: true };
    } catch (error) {
      console.error('[VoiceRecorder Web] ❌ Erreur démarrage:', error);
      return { success: false };
    }
  }

  async stopRecording(): Promise<RecordingResult> {
    console.log('[VoiceRecorder Web] stopRecording');

    return new Promise((resolve, reject) => {
      if (!this.mediaRecorder) {
        reject(new Error('Pas d\'enregistrement en cours'));
        return;
      }

      this.mediaRecorder.onstop = () => {
        const duration = (Date.now() - this.startTime) / 1000;

        // Créer blob audio
        const audioBlob = new Blob(this.audioChunks, {
          type: this.mediaRecorder?.mimeType || 'audio/webm',
        });

        // Créer URL blob
        const filePath = URL.createObjectURL(audioBlob);

        // Arrêter stream
        if (this.stream) {
          this.stream.getTracks().forEach(track => track.stop());
        }

        const result: RecordingResult = {
          filePath,
          duration,
          size: audioBlob.size,
          mimeType: audioBlob.type,
        };

        console.log('[VoiceRecorder Web] ✅ Enregistrement arrêté:', result);

        resolve(result);
      };

      this.mediaRecorder.stop();
    });
  }

  async pauseRecording(): Promise<{ success: boolean }> {
    console.log('[VoiceRecorder Web] pauseRecording');

    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
      this.mediaRecorder.pause();
      return { success: true };
    }

    return { success: false };
  }

  async resumeRecording(): Promise<{ success: boolean }> {
    console.log('[VoiceRecorder Web] resumeRecording');

    if (this.mediaRecorder && this.mediaRecorder.state === 'paused') {
      this.mediaRecorder.resume();
      return { success: true };
    }

    return { success: false };
  }

  async isRecording(): Promise<{ recording: boolean }> {
    const recording = this.mediaRecorder?.state === 'recording';
    return { recording };
  }

  async getCurrentDuration(): Promise<{ duration: number }> {
    const duration = this.mediaRecorder
      ? (Date.now() - this.startTime) / 1000
      : 0;

    return { duration };
  }

  async checkPermission(): Promise<{ granted: boolean }> {
    console.log('[VoiceRecorder Web] checkPermission');

    try {
      const result = await navigator.permissions.query({ name: 'microphone' as PermissionName });
      return { granted: result.state === 'granted' };
    } catch (error) {
      console.warn('[VoiceRecorder Web] Permission query not supported');
      return { granted: true }; // Assumer granted pour web
    }
  }

  async requestPermission(): Promise<{ granted: boolean }> {
    console.log('[VoiceRecorder Web] requestPermission');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop());
      return { granted: true };
    } catch (error) {
      console.error('[VoiceRecorder Web] Permission refusée:', error);
      return { granted: false };
    }
  }
}
