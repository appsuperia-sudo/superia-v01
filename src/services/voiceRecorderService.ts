/**
 * SERVICE ENREGISTREMENT VOCAL INTERVENTIONS
 * Utilise @capacitor-community/voice-recorder
 * Format: AAC optimisé mobile
 * Stockage: Supabase Storage
 */

import { VoiceRecorder, VoiceRecorderPlugin, RecordingData, GenericResponse } from 'capacitor-voice-recorder';
import { Capacitor } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';

export interface VoiceNote {
  id: string;
  interventionId: string;
  clientId: string;
  filename: string;
  duration: number; // secondes
  size: number; // bytes
  url: string;
  createdAt: Date;
  transcription?: string; // Optionnel: transcription Speech-to-Text
}

export interface RecordingState {
  isRecording: boolean;
  isPaused: boolean;
  duration: number;
  currentInterventionId: string | null;
}

class VoiceRecorderService {
  private recordingState: RecordingState = {
    isRecording: false,
    isPaused: false,
    duration: 0,
    currentInterventionId: null,
  };

  private recordingStartTime: number | null = null;
  private durationInterval: NodeJS.Timeout | null = null;

  /**
   * Vérifier si plateforme supporte enregistrement
   */
  async isSupported(): Promise<boolean> {
    if (!Capacitor.isNativePlatform()) {
      console.warn('⚠️ Voice recorder uniquement sur mobile');
      return false;
    }

    return true;
  }

  /**
   * Demander permission microphone
   */
  async requestPermission(): Promise<boolean> {
    try {
      const result: GenericResponse = await VoiceRecorder.requestAudioRecordingPermission();

      if (result.value) {
        console.log('✅ Permission microphone accordée');
        return true;
      } else {
        console.warn('❌ Permission microphone refusée');
        return false;
      }
    } catch (error) {
      console.error('Erreur demande permission microphone:', error);
      return false;
    }
  }

  /**
   * Vérifier permission microphone
   */
  async hasPermission(): Promise<boolean> {
    try {
      const result: GenericResponse = await VoiceRecorder.hasAudioRecordingPermission();
      return result.value || false;
    } catch (error) {
      console.error('Erreur vérification permission:', error);
      return false;
    }
  }

  /**
   * Démarrer enregistrement
   */
  async startRecording(interventionId: string): Promise<boolean> {
    try {
      // Vérifier support
      if (!(await this.isSupported())) {
        throw new Error('Enregistrement non supporté sur cette plateforme');
      }

      // Vérifier permission
      const hasPermission = await this.hasPermission();
      if (!hasPermission) {
        const granted = await this.requestPermission();
        if (!granted) {
          throw new Error('Permission microphone requise');
        }
      }

      // Vérifier si déjà en cours
      if (this.recordingState.isRecording) {
        console.warn('⚠️ Enregistrement déjà en cours');
        return false;
      }

      // Démarrer enregistrement
      await VoiceRecorder.startRecording();

      // Update state
      this.recordingState = {
        isRecording: true,
        isPaused: false,
        duration: 0,
        currentInterventionId: interventionId,
      };

      this.recordingStartTime = Date.now();

      // Démarrer compteur durée
      this.startDurationCounter();

      console.log('🎤 Enregistrement démarré pour intervention:', interventionId);
      return true;

    } catch (error) {
      console.error('Erreur démarrage enregistrement:', error);
      throw error;
    }
  }

  /**
   * Arrêter enregistrement et sauvegarder
   */
  async stopRecording(): Promise<VoiceNote | null> {
    try {
      if (!this.recordingState.isRecording) {
        console.warn('⚠️ Aucun enregistrement en cours');
        return null;
      }

      // Arrêter enregistrement
      const result: RecordingData = await VoiceRecorder.stopRecording();

      // Arrêter compteur
      this.stopDurationCounter();

      const duration = this.recordingState.duration;
      const interventionId = this.recordingState.currentInterventionId!;

      // Reset state
      this.recordingState = {
        isRecording: false,
        isPaused: false,
        duration: 0,
        currentInterventionId: null,
      };
      this.recordingStartTime = null;

      // Vérifier données
      if (!result.value || !result.value.recordDataBase64) {
        console.error('❌ Pas de données audio');
        return null;
      }

      // Sauvegarder sur Supabase
      const voiceNote = await this.saveToSupabase(
        interventionId,
        result.value.recordDataBase64,
        duration
      );

      console.log('✅ Enregistrement sauvegardé:', voiceNote.filename);
      return voiceNote;

    } catch (error) {
      console.error('Erreur arrêt enregistrement:', error);
      throw error;
    }
  }

  /**
   * Pause enregistrement
   */
  async pauseRecording(): Promise<void> {
    try {
      if (!this.recordingState.isRecording || this.recordingState.isPaused) {
        return;
      }

      await VoiceRecorder.pauseRecording();
      this.recordingState.isPaused = true;
      this.stopDurationCounter();

      console.log('⏸️ Enregistrement mis en pause');
    } catch (error) {
      console.error('Erreur pause enregistrement:', error);
      throw error;
    }
  }

  /**
   * Reprendre enregistrement
   */
  async resumeRecording(): Promise<void> {
    try {
      if (!this.recordingState.isRecording || !this.recordingState.isPaused) {
        return;
      }

      await VoiceRecorder.resumeRecording();
      this.recordingState.isPaused = false;
      this.startDurationCounter();

      console.log('▶️ Enregistrement repris');
    } catch (error) {
      console.error('Erreur reprise enregistrement:', error);
      throw error;
    }
  }

  /**
   * État actuel enregistrement
   */
  getRecordingState(): RecordingState {
    return { ...this.recordingState };
  }

  /**
   * Compteur durée
   */
  private startDurationCounter(): void {
    this.durationInterval = setInterval(() => {
      if (this.recordingStartTime) {
        this.recordingState.duration = Math.floor((Date.now() - this.recordingStartTime) / 1000);
      }
    }, 1000);
  }

  private stopDurationCounter(): void {
    if (this.durationInterval) {
      clearInterval(this.durationInterval);
      this.durationInterval = null;
    }
  }

  /**
   * Sauvegarder sur Supabase Storage
   */
  private async saveToSupabase(
    interventionId: string,
    base64Data: string,
    duration: number
  ): Promise<VoiceNote> {
    try {
      // Récupérer infos intervention
      const { data: intervention, error: interventionError } = await supabase
        .from('interventions')
        .select('client_id')
        .eq('id', interventionId)
        .single();

      if (interventionError) throw interventionError;

      // Générer nom fichier unique
      const timestamp = Date.now();
      const filename = `voice_${interventionId}_${timestamp}.aac`;
      const filepath = `voice-notes/${interventionId}/${filename}`;

      // Convertir base64 en Blob
      const byteCharacters = atob(base64Data);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'audio/aac' });

      // Upload Supabase Storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('interventions')
        .upload(filepath, blob, {
          contentType: 'audio/aac',
          upsert: false,
        });

      if (uploadError) throw uploadError;

      // Obtenir URL publique
      const { data: urlData } = supabase.storage
        .from('interventions')
        .getPublicUrl(filepath);

      // Sauvegarder metadata en DB
      const voiceNote: VoiceNote = {
        id: crypto.randomUUID(),
        interventionId,
        clientId: intervention.client_id,
        filename,
        duration,
        size: blob.size,
        url: urlData.publicUrl,
        createdAt: new Date(),
      };

      const { error: dbError } = await supabase.from('voice_notes').insert({
        id: voiceNote.id,
        intervention_id: voiceNote.interventionId,
        client_id: voiceNote.clientId,
        filename: voiceNote.filename,
        duration: voiceNote.duration,
        size: voiceNote.size,
        url: voiceNote.url,
        created_at: voiceNote.createdAt.toISOString(),
      });

      if (dbError) throw dbError;

      return voiceNote;

    } catch (error) {
      console.error('Erreur sauvegarde Supabase:', error);
      throw error;
    }
  }

  /**
   * Récupérer notes vocales intervention
   */
  async getVoiceNotes(interventionId: string): Promise<VoiceNote[]> {
    try {
      const { data, error } = await supabase
        .from('voice_notes')
        .select('*')
        .eq('intervention_id', interventionId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      return data.map((note) => ({
        id: note.id,
        interventionId: note.intervention_id,
        clientId: note.client_id,
        filename: note.filename,
        duration: note.duration,
        size: note.size,
        url: note.url,
        createdAt: new Date(note.created_at),
        transcription: note.transcription,
      }));

    } catch (error) {
      console.error('Erreur récupération notes vocales:', error);
      return [];
    }
  }

  /**
   * Supprimer note vocale
   */
  async deleteVoiceNote(voiceNoteId: string): Promise<boolean> {
    try {
      // Récupérer infos note
      const { data: note, error: noteError } = await supabase
        .from('voice_notes')
        .select('*')
        .eq('id', voiceNoteId)
        .single();

      if (noteError) throw noteError;

      // Supprimer fichier Storage
      const filepath = `voice-notes/${note.intervention_id}/${note.filename}`;
      const { error: storageError } = await supabase.storage
        .from('interventions')
        .remove([filepath]);

      if (storageError) {
        console.warn('⚠️ Erreur suppression fichier:', storageError);
      }

      // Supprimer DB
      const { error: dbError } = await supabase
        .from('voice_notes')
        .delete()
        .eq('id', voiceNoteId);

      if (dbError) throw dbError;

      console.log('🗑️ Note vocale supprimée:', voiceNoteId);
      return true;

    } catch (error) {
      console.error('Erreur suppression note vocale:', error);
      return false;
    }
  }

  /**
   * Formater durée (secondes → mm:ss)
   */
  formatDuration(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  /**
   * Formater taille fichier
   */
  formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
}

export const voiceRecorderService = new VoiceRecorderService();
