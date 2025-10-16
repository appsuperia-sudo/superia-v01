/**
 * 🎤 AI VOICE NOTES SERVICE
 *
 * Notes vocales intelligentes avec transcription
 * - Enregistrement audio haute qualité
 * - Transcription on-device (Speech Recognition)
 * - Extraction points clés IA
 * - Attachement automatique intervention
 */

import VoiceRecorderPlugin from '@/plugins/VoiceRecorderPlugin';
import SpeechRecognitionPlugin from '@/plugins/SpeechRecognitionPlugin';
import { aiCore } from './aiCore';
import { Capacitor } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';

export interface VoiceNote {
  id: string;
  clientId?: string;
  interventionId?: string;
  audioPath: string;
  duration: number;
  size: number;
  transcription?: string;
  keyPoints?: string[];
  timestamp: number;
  status: 'recording' | 'processing' | 'completed' | 'error';
}

export interface VoiceNoteMetadata {
  vehicule?: string;
  pannes?: string[];
  localite?: string;
  observations?: string;
}

class AIVoiceNotesService {
  private isNative: boolean = false;
  private currentRecording: VoiceNote | null = null;
  private transcriptionBuffer: string = '';

  constructor() {
    this.isNative = Capacitor.isNativePlatform();
    console.log('[AIVoiceNotes] Mode:', this.isNative ? 'NATIVE' : 'WEB');
  }

  // ===========================
  // ENREGISTREMENT
  // ===========================

  /**
   * Démarrer enregistrement note vocale
   */
  async startRecording(options?: {
    clientId?: string;
    interventionId?: string;
  }): Promise<VoiceNote> {
    console.log('[AIVoiceNotes] 🎤 Démarrage enregistrement...');

    try {
      // Vérifier permission
      const { granted } = await VoiceRecorderPlugin.checkPermission();
      if (!granted) {
        const result = await VoiceRecorderPlugin.requestPermission();
        if (!result.granted) {
          throw new Error('Permission RECORD_AUDIO refusée');
        }
      }

      // Créer note vocale
      this.currentRecording = {
        id: `voice_${Date.now()}`,
        clientId: options?.clientId,
        interventionId: options?.interventionId,
        audioPath: '',
        duration: 0,
        size: 0,
        timestamp: Date.now(),
        status: 'recording',
      };

      // Démarrer enregistrement audio
      await VoiceRecorderPlugin.startRecording({
        sampleRate: 44100,
        channels: 1, // Mono
        encoding: 'aac',
      });

      // Démarrer transcription temps réel
      await this.startRealtimeTranscription();

      console.log('[AIVoiceNotes] ✅ Enregistrement démarré');

      return this.currentRecording;
    } catch (error) {
      console.error('[AIVoiceNotes] ❌ Erreur démarrage:', error);
      throw error;
    }
  }

  /**
   * Arrêter enregistrement
   */
  async stopRecording(): Promise<VoiceNote> {
    console.log('[AIVoiceNotes] 🛑 Arrêt enregistrement...');

    if (!this.currentRecording) {
      throw new Error('Aucun enregistrement en cours');
    }

    try {
      // Arrêter enregistrement audio
      const result = await VoiceRecorderPlugin.stopRecording();

      // Arrêter transcription
      await this.stopRealtimeTranscription();

      // Mettre à jour note
      this.currentRecording.audioPath = result.filePath;
      this.currentRecording.duration = result.duration;
      this.currentRecording.size = result.size;
      this.currentRecording.transcription = this.transcriptionBuffer;
      this.currentRecording.status = 'processing';

      console.log('[AIVoiceNotes] ✅ Enregistrement arrêté:', result.duration, 's');

      // Traiter avec IA
      await this.processWithAI(this.currentRecording);

      const completed = this.currentRecording;
      this.currentRecording = null;
      this.transcriptionBuffer = '';

      return completed;
    } catch (error) {
      console.error('[AIVoiceNotes] ❌ Erreur arrêt:', error);

      if (this.currentRecording) {
        this.currentRecording.status = 'error';
      }

      throw error;
    }
  }

  /**
   * Obtenir durée actuelle
   */
  async getCurrentDuration(): Promise<number> {
    if (!this.currentRecording) return 0;

    try {
      const { duration } = await VoiceRecorderPlugin.getCurrentDuration();
      return duration;
    } catch (error) {
      return 0;
    }
  }

  // ===========================
  // TRANSCRIPTION TEMPS RÉEL
  // ===========================

  /**
   * Démarrer transcription temps réel
   */
  private async startRealtimeTranscription() {
    console.log('[AIVoiceNotes] 🎙️ Transcription temps réel...');

    try {
      // Vérifier si on-device disponible
      const { available } = await SpeechRecognitionPlugin.isOnDeviceAvailable();

      // Démarrer reconnaissance vocale
      await SpeechRecognitionPlugin.startListening({
        language: 'fr-FR',
        partialResults: true,
        continuous: true,
        offlineMode: available, // Préférer on-device
      });

      // Écouter résultats via événements Capacitor
      // Note: Les événements sont émis par le plugin natif
      // Ils seront capturés dans handleTranscriptionResult()

      console.log('[AIVoiceNotes] ✅ Transcription démarrée');
    } catch (error) {
      console.warn('[AIVoiceNotes] ⚠️ Transcription temps réel non disponible:', error);
    }
  }

  /**
   * Arrêter transcription temps réel
   */
  private async stopRealtimeTranscription() {
    try {
      await SpeechRecognitionPlugin.stopListening();
      console.log('[AIVoiceNotes] Transcription arrêtée');
    } catch (error) {
      console.warn('[AIVoiceNotes] Erreur arrêt transcription:', error);
    }
  }

  /**
   * Handler résultats transcription (appelé par événements)
   */
  handleTranscriptionResult(results: any[]) {
    if (!results || results.length === 0) return;

    // Prendre meilleur résultat
    const best = results[0];

    if (best.isFinal) {
      // Résultat final: ajouter au buffer
      this.transcriptionBuffer += (this.transcriptionBuffer ? ' ' : '') + best.transcript;
      console.log('[AIVoiceNotes] 📝 Transcription:', best.transcript);
    } else {
      // Résultat partiel: juste logger
      console.log('[AIVoiceNotes] ⚡ Partiel:', best.transcript);
    }
  }

  // ===========================
  // TRAITEMENT IA
  // ===========================

  /**
   * Traiter note vocale avec IA
   */
  private async processWithAI(note: VoiceNote) {
    console.log('[AIVoiceNotes] 🤖 Traitement IA...');

    try {
      if (!note.transcription) {
        note.status = 'completed';
        return;
      }

      // Extraire entités (véhicule, pannes, localité)
      const entities = await aiCore.extractEntities(note.transcription);

      // Extraire points clés avec IA
      const keyPoints = await this.extractKeyPoints(note.transcription);

      note.keyPoints = keyPoints;
      note.status = 'completed';

      console.log('[AIVoiceNotes] ✅ Traitement terminé');
      console.log('Entités:', entities);
      console.log('Points clés:', keyPoints);

      // Sauvegarder en DB
      await this.saveNote(note, entities);
    } catch (error) {
      console.error('[AIVoiceNotes] ❌ Erreur traitement IA:', error);
      note.status = 'error';
    }
  }

  /**
   * Extraire points clés de la transcription
   */
  private async extractKeyPoints(transcription: string): Promise<string[]> {
    try {
      // Prompt IA pour extraction points clés
      const prompt = `Extrais les points clés importants de cette note vocale d'un technicien automobile (max 5 points, format: liste à puces):

"${transcription}"

Points clés:`;

      const result = await aiCore.prompt(prompt, {
        temperature: 0.3,
        maxTokens: 200,
      });

      // Parser réponse (liste à puces)
      const points = result.text
        .split('\n')
        .map(line => line.replace(/^[-•*]\s*/, '').trim())
        .filter(line => line.length > 0)
        .slice(0, 5);

      return points;
    } catch (error) {
      console.error('[AIVoiceNotes] Erreur extraction points clés:', error);

      // Fallback: phrases courtes
      return transcription
        .split(/[.!?]/)
        .map(s => s.trim())
        .filter(s => s.length > 10 && s.length < 100)
        .slice(0, 5);
    }
  }

  // ===========================
  // PERSISTENCE
  // ===========================

  /**
   * Sauvegarder note en DB
   */
  private async saveNote(note: VoiceNote, metadata: any) {
    try {
      await supabase.from('voice_notes').insert({
        id: note.id,
        client_id: note.clientId,
        intervention_id: note.interventionId,
        audio_path: note.audioPath,
        duration_seconds: note.duration,
        file_size: note.size,
        transcription: note.transcription,
        key_points: note.keyPoints,
        metadata,
        timestamp: new Date(note.timestamp).toISOString(),
        status: note.status,
      });

      console.log('[AIVoiceNotes] 💾 Note sauvegardée');
    } catch (error) {
      console.error('[AIVoiceNotes] Erreur sauvegarde:', error);
    }
  }

  /**
   * Récupérer notes d'une intervention
   */
  async getNotesByIntervention(interventionId: string): Promise<VoiceNote[]> {
    try {
      const { data, error } = await supabase
        .from('voice_notes')
        .select('*')
        .eq('intervention_id', interventionId)
        .order('timestamp', { ascending: false });

      if (error) throw error;

      return data.map(item => ({
        id: item.id,
        clientId: item.client_id,
        interventionId: item.intervention_id,
        audioPath: item.audio_path,
        duration: item.duration_seconds,
        size: item.file_size,
        transcription: item.transcription,
        keyPoints: item.key_points,
        timestamp: new Date(item.timestamp).getTime(),
        status: item.status,
      }));
    } catch (error) {
      console.error('[AIVoiceNotes] Erreur récupération notes:', error);
      return [];
    }
  }

  /**
   * Supprimer note
   */
  async deleteNote(noteId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('voice_notes')
        .delete()
        .eq('id', noteId);

      if (error) throw error;

      console.log('[AIVoiceNotes] 🗑️ Note supprimée');
      return true;
    } catch (error) {
      console.error('[AIVoiceNotes] Erreur suppression:', error);
      return false;
    }
  }

  // ===========================
  // UTILS
  // ===========================

  /**
   * Coller transcription manuelle (fallback HyperOS)
   */
  async pasteTranscription(noteId: string, transcription: string): Promise<boolean> {
    try {
      // Mettre à jour transcription
      const { error } = await supabase
        .from('voice_notes')
        .update({
          transcription,
          status: 'processing',
        })
        .eq('id', noteId);

      if (error) throw error;

      // Créer objet note pour traitement IA
      const note: VoiceNote = {
        id: noteId,
        audioPath: '',
        duration: 0,
        size: 0,
        transcription,
        timestamp: Date.now(),
        status: 'processing',
      };

      // Traiter avec IA
      await this.processWithAI(note);

      console.log('[AIVoiceNotes] ✅ Transcription collée et traitée');
      return true;
    } catch (error) {
      console.error('[AIVoiceNotes] Erreur paste transcription:', error);
      return false;
    }
  }

  /**
   * Obtenir statistiques
   */
  async getStats(): Promise<{
    totalNotes: number;
    totalDuration: number;
    byIntervention: Map<string, number>;
  }> {
    try {
      const { data, error } = await supabase
        .from('voice_notes')
        .select('intervention_id, duration_seconds');

      if (error) throw error;

      const byIntervention = new Map<string, number>();
      let totalDuration = 0;

      data.forEach(item => {
        if (item.intervention_id) {
          const current = byIntervention.get(item.intervention_id) || 0;
          byIntervention.set(item.intervention_id, current + 1);
        }
        totalDuration += item.duration_seconds || 0;
      });

      return {
        totalNotes: data.length,
        totalDuration,
        byIntervention,
      };
    } catch (error) {
      console.error('[AIVoiceNotes] Erreur stats:', error);
      return {
        totalNotes: 0,
        totalDuration: 0,
        byIntervention: new Map(),
      };
    }
  }
}

export const aiVoiceNotesService = new AIVoiceNotesService();
export default aiVoiceNotesService;
