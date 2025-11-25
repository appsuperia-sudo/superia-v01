/**
 * SERVICE ENREGISTREMENT APPELS INTELLIGENT
 * Mode 1: Haut-parleur + enregistrement micro (1 clic)
 * Mode 2: Service accessibilité (automatique)
 * Détection automatique du mode disponible
 */

import { Capacitor } from '@capacitor/core';
import { VoiceRecorder } from 'capacitor-voice-recorder';
import { supabase } from '@/integrations/supabase/client';
import CallManager from '@/plugins/CallManager';

export interface CallRecording {
  id: string;
  phoneNumber: string;
  clientId?: string;
  direction: 'incoming' | 'outgoing';
  duration: number;
  audioUrl: string;
  transcription?: string;
  summary?: string;
  isNewClient: boolean;
  createdAt: Date;
}

export interface CallDetection {
  phoneNumber: string;
  direction: 'incoming' | 'outgoing';
  state: 'ringing' | 'offhook' | 'idle';
  timestamp: Date;
}

export type RecordingMode = 'speaker' | 'accessibility' | null;

class CallRecordingService {
  private isRecording = false;
  private currentRecordingMode: RecordingMode = null;
  private callStartTime: number | null = null;
  private currentPhoneNumber: string | null = null;
  private currentDirection: 'incoming' | 'outgoing' | null = null;

  // Callbacks pour UI
  private onCallDetected: ((call: CallDetection) => void) | null = null;
  private onRecordingStarted: (() => void) | null = null;
  private onRecordingStopped: ((recording: CallRecording) => void) | null = null;

  /**
   * Initialiser service avec callbacks
   */
  initialize(callbacks: {
    onCallDetected?: (call: CallDetection) => void;
    onRecordingStarted?: () => void;
    onRecordingStopped?: (recording: CallRecording) => void;
  }) {
    this.onCallDetected = callbacks.onCallDetected || null;
    this.onRecordingStarted = callbacks.onRecordingStarted || null;
    this.onRecordingStopped = callbacks.onRecordingStopped || null;

    // Démarrer écoute des appels
    this.startCallListener();
  }

  /**
   * Démarrer écoute des appels entrants/sortants
   * Utilise plugin natif CallManager
   */
  private async startCallListener() {
    if (!Capacitor.isNativePlatform()) return;

    try {
      // Démarrer listener natif Android
      await CallManager.startCallListener();

      // Écouter événements changement état
      await CallManager.addListener('callStateChanged', (event) => {
        this.handleCallDetected({
          phoneNumber: event.phoneNumber,
          direction: event.direction,
          state: event.state,
          callerName: event.callerName,
          callerPhotoUri: event.callerPhotoUri,
          callerSource: event.callerSource,
          isSpam: event.isSpam,
          spamConfidence: event.spamConfidence,
        });
      });

      console.log('🎧 Écoute des appels activée');

    } catch (error) {
      console.error('Erreur activation listener appels:', error);
    }
  }

  /**
   * Handler appel détecté
   */
  async handleCallDetected(callInfo: {
    phoneNumber: string;
    direction: 'incoming' | 'outgoing';
    state: 'ringing' | 'offhook' | 'idle';
    callerName?: string;
    callerPhotoUri?: string;
    callerSource?: 'contacts' | 'google' | 'unknown';
    isSpam?: boolean;
    spamConfidence?: number;
  }) {
    const detection: CallDetection = {
      phoneNumber: callInfo.phoneNumber,
      direction: callInfo.direction,
      state: callInfo.state,
      timestamp: new Date(),
    };

    console.log('📞 Appel détecté:', detection);

    // Enrichir avec Caller ID
    if (callInfo.callerName) {
      console.log('📇 Caller ID enrichi:', callInfo.callerName, `(source: ${callInfo.callerSource})`);
    }

    // Gérer détection SPAM
    if (callInfo.isSpam) {
      console.warn(`🚨 SPAM détecté! Confiance: ${Math.round((callInfo.spamConfidence || 0) * 100)}%`);
      // Ici, on pourrait déclencher une notification UI spécifique pour le spam
    }

    // Notifier UI
    if (this.onCallDetected) {
      this.onCallDetected(detection);
    }

    // Si appel décroche (offhook)
    if (callInfo.state === 'offhook') {
      this.currentPhoneNumber = callInfo.phoneNumber;
      this.currentDirection = callInfo.direction;
      this.callStartTime = Date.now();

      // Sauvegarder infos Caller ID pour enrichissement fiche client
      if (callInfo.callerName || callInfo.callerPhotoUri) {
        await this.saveCallerIDToClient(
          callInfo.phoneNumber,
          callInfo.callerName,
          callInfo.callerPhotoUri,
          callInfo.callerSource
        );
      }

      // Popup "Enregistrer cet appel ?"
      // → Géré par UI (CallRecordingPopup.tsx)
    }

    // Si appel terminé (idle)
    if (callInfo.state === 'idle' && this.isRecording) {
      await this.stopRecording();
    }
  }

  /**
   * Sauvegarder infos Caller ID dans fiche client.
   * Met à jour systématiquement le nom et la photo d'identification de l'appelant
   * avec les dernières informations reçues (notamment de Google).
   */
  private async saveCallerIDToClient(
    phoneNumber: string,
    callerName?: string,
    callerPhotoUri?: string,
    callerSource?: 'contacts' | 'google' | 'unknown'
  ) {
    // On ne sauvegarde que si on a au moins un nom ou une photo
    if (!callerName && !callerPhotoUri) return;

    try {
      const normalized = phoneNumber.replace(/[\s\-\(\)]/g, '');

      // Chercher client existant
      const { data: client } = await supabase
        .from('clients')
        .select('id, nom, caller_id_name, caller_id_photo_url')
        .or(`telephone.eq.${normalized},telephone_mobile.eq.${normalized}`)
        .limit(1)
        .single();

      if (client) {
        const updates: {
          caller_id_name?: string;
          caller_id_photo_url?: string;
        } = {};

        // Mettre à jour le nom d'identification si une nouvelle valeur est fournie
        if (callerName) {
          updates.caller_id_name = callerName;
          console.log(`💾 Mise à jour nom Caller ID pour ${client.id}:`, callerName, `(Source: ${callerSource})`);
        }

        // Mettre à jour la photo d'identification si une nouvelle valeur est fournie
        if (callerPhotoUri) {
          updates.caller_id_photo_url = callerPhotoUri;
          console.log(`💾 Mise à jour photo Caller ID pour ${client.id}`);
        }

        if (Object.keys(updates).length > 0) {
          await supabase
            .from('clients')
            .update(updates)
            .eq('id', client.id);

          console.log(`✅ Fiche client ${client.id} enrichie avec Caller ID.`);
        }
      }

    } catch (error) {
      console.error('Erreur sauvegarde Caller ID:', error);
    }
  }

  /**
   * Démarrer enregistrement appel
   * Mode 1: Haut-parleur (prioritaire)
   * Mode 2: Accessibilité (fallback)
   */
  async startRecording(forceSpeakerMode: boolean = true): Promise<RecordingMode> {
    try {
      if (this.isRecording) {
        console.warn('⚠️ Enregistrement déjà en cours');
        return this.currentRecordingMode;
      }

      // Mode 1: Haut-parleur + enregistrement micro
      if (forceSpeakerMode && await this.canUseSpeakerMode()) {
        await this.startSpeakerRecording();
        this.currentRecordingMode = 'speaker';
        console.log('🔊 Mode haut-parleur activé');
      }
      // Mode 2: Service accessibilité
      else if (await this.canUseAccessibilityMode()) {
        await this.startAccessibilityRecording();
        this.currentRecordingMode = 'accessibility';
        console.log('♿ Mode accessibilité activé');
      }
      else {
        throw new Error('Aucun mode enregistrement disponible');
      }

      this.isRecording = true;

      // Notifier UI
      if (this.onRecordingStarted) {
        this.onRecordingStarted();
      }

      return this.currentRecordingMode;

    } catch (error) {
      console.error('Erreur démarrage enregistrement:', error);
      throw error;
    }
  }

  /**
   * Mode 1: Enregistrement haut-parleur
   */
  private async startSpeakerRecording(): Promise<void> {
    // 1. Activer haut-parleur automatiquement
    await this.enableSpeakerphone();

    // 2. Démarrer enregistrement micro
    const hasPermission = await VoiceRecorder.requestAudioRecordingPermission();
    if (!hasPermission.value) {
      throw new Error('Permission microphone refusée');
    }

    await VoiceRecorder.startRecording();
  }

  /**
   * Mode 2: Enregistrement accessibilité
   */
  private async startAccessibilityRecording(): Promise<void> {
    // TODO: Implémenter avec service accessibilité Android
    // Nécessite plugin custom natif

    console.log('♿ Service accessibilité - enregistrement démarré');

    // Démarrer enregistrement normal (capte micro uniquement)
    await VoiceRecorder.startRecording();
  }

  /**
   * Activer haut-parleur pendant appel
   */
  private async enableSpeakerphone(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;

    try {
      await CallManager.setSpeakerphoneOn({ enabled: true });
      console.log('🔊 Haut-parleur activé');
    } catch (error) {
      console.error('Erreur activation haut-parleur:', error);
      throw error;
    }
  }

  /**
   * Désactiver haut-parleur
   */
  private async disableSpeakerphone(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;

    try {
      await CallManager.setSpeakerphoneOn({ enabled: false });
      console.log('🔇 Haut-parleur désactivé');
    } catch (error) {
      console.error('Erreur désactivation haut-parleur:', error);
    }
  }

  /**
   * Arrêter enregistrement
   */
  async stopRecording(): Promise<CallRecording | null> {
    try {
      if (!this.isRecording) {
        console.warn('⚠️ Aucun enregistrement en cours');
        return null;
      }

      // Arrêter enregistrement
      const result = await VoiceRecorder.stopRecording();

      // Désactiver haut-parleur si mode speaker
      if (this.currentRecordingMode === 'speaker') {
        await this.disableSpeakerphone();
      }

      this.isRecording = false;

      if (!result.value || !result.value.recordDataBase64) {
        console.error('❌ Pas de données audio');
        return null;
      }

      // Calculer durée
      const duration = this.callStartTime
        ? Math.round((Date.now() - this.callStartTime) / 1000)
        : 0;

      // Sauvegarder enregistrement
      const recording = await this.saveRecording(
        this.currentPhoneNumber!,
        this.currentDirection!,
        result.value.recordDataBase64,
        duration
      );

      // Réinitialiser état
      this.currentRecordingMode = null;
      this.callStartTime = null;
      this.currentPhoneNumber = null;
      this.currentDirection = null;

      // Notifier UI
      if (this.onRecordingStopped) {
        this.onRecordingStopped(recording);
      }

      return recording;

    } catch (error) {
      console.error('Erreur arrêt enregistrement:', error);
      throw error;
    }
  }

  /**
   * Sauvegarder enregistrement + identifier client
   */
  private async saveRecording(
    phoneNumber: string,
    direction: 'incoming' | 'outgoing',
    audioBase64: string,
    duration: number
  ): Promise<CallRecording> {
    try {
      // 1. Identifier client (existant ou nouveau)
      const clientMatch = await this.identifyClient(phoneNumber);

      // 2. Upload audio Supabase Storage
      const audioUrl = await this.uploadAudio(audioBase64, phoneNumber);

      // 3. Créer enregistrement en DB
      const recording: CallRecording = {
        id: crypto.randomUUID(),
        phoneNumber,
        clientId: clientMatch.clientId,
        direction,
        duration,
        audioUrl,
        isNewClient: clientMatch.isNewClient,
        createdAt: new Date(),
      };

      const { error } = await supabase.from('call_recordings').insert({
        id: recording.id,
        phone_number: recording.phoneNumber,
        client_id: recording.clientId,
        direction: recording.direction,
        duration_seconds: recording.duration,
        audio_url: recording.audioUrl,
        is_new_client: recording.isNewClient,
        created_at: recording.createdAt.toISOString(),
      });

      if (error) throw error;

      console.log('💾 Enregistrement sauvegardé:', recording.id);

      // 4. Lancer transcription en arrière-plan
      this.transcribeRecording(recording.id, audioUrl);

      return recording;

    } catch (error) {
      console.error('Erreur sauvegarde enregistrement:', error);
      throw error;
    }
  }

  /**
   * Identifier client par numéro (IA)
   */
  private async identifyClient(phoneNumber: string): Promise<{
    clientId?: string;
    isNewClient: boolean;
  }> {
    try {
      // Normaliser numéro
      const normalized = phoneNumber.replace(/[\s\-\(\)]/g, '');

      // Chercher client existant
      const { data: client, error } = await supabase
        .from('clients')
        .select('id')
        .or(`telephone.eq.${normalized},telephone_mobile.eq.${normalized}`)
        .limit(1)
        .single();

      if (client) {
        console.log('👤 Client existant trouvé:', client.id);
        return {
          clientId: client.id,
          isNewClient: false,
        };
      }

      // Nouveau client → créer fiche automatiquement
      console.log('🆕 Nouveau client détecté:', phoneNumber);

      const { data: newClient, error: createError } = await supabase
        .from('clients')
        .insert({
          telephone: normalized,
          // Nom/prénom NULL → remplir plus tard
          // Référence COM générée automatiquement par trigger
        })
        .select('id')
        .single();

      if (createError) throw createError;

      console.log('✅ Fiche client créée:', newClient.id);

      return {
        clientId: newClient.id,
        isNewClient: true,
      };

    } catch (error) {
      console.error('Erreur identification client:', error);
      return { isNewClient: false };
    }
  }

  /**
   * Upload audio vers Supabase Storage
   */
  private async uploadAudio(base64: string, phoneNumber: string): Promise<string> {
    try {
      const timestamp = Date.now();
      const filename = `call_${phoneNumber}_${timestamp}.aac`;
      const filepath = `call-recordings/${filename}`;

      // Convertir base64 en Blob
      const byteCharacters = atob(base64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'audio/aac' });

      // Upload
      const { data, error } = await supabase.storage
        .from('calls')
        .upload(filepath, blob, {
          contentType: 'audio/aac',
          upsert: false,
        });

      if (error) throw error;

      // URL publique
      const { data: urlData } = supabase.storage
        .from('calls')
        .getPublicUrl(filepath);

      return urlData.publicUrl;

    } catch (error) {
      console.error('Erreur upload audio:', error);
      throw error;
    }
  }

  /**
   * Transcrire enregistrement (Speech-to-Text)
   */
  private async transcribeRecording(recordingId: string, audioUrl: string): Promise<void> {
    try {
      console.log('🎙️ Transcription en cours:', recordingId);

      // TODO: Appeler API Speech-to-Text
      // - Google Cloud Speech-to-Text
      // - OpenAI Whisper
      // - Azure Speech Services

      // Placeholder: simulation transcription
      setTimeout(async () => {
        const mockTranscription = 'Bonjour, je souhaite un devis pour une réparation...';

        await supabase
          .from('call_recordings')
          .update({ transcription: mockTranscription })
          .eq('id', recordingId);

        console.log('✅ Transcription terminée');

        // Générer résumé IA
        await this.generateSummary(recordingId, mockTranscription);
      }, 5000);

    } catch (error) {
      console.error('Erreur transcription:', error);
    }
  }

  /**
   * Générer résumé IA de l'appel
   */
  private async generateSummary(recordingId: string, transcription: string): Promise<void> {
    try {
      // TODO: Appeler IA (OpenAI, Perplexity, etc.)
      // Résumé: Demande client, urgence, type intervention, budget

      const mockSummary = 'Client demande devis réparation chaudière. Urgence: normale. Budget: ~500€';

      await supabase
        .from('call_recordings')
        .update({ summary: mockSummary })
        .eq('id', recordingId);

      console.log('✅ Résumé généré');

    } catch (error) {
      console.error('Erreur génération résumé:', error);
    }
  }

  /**
   * Vérifier si mode haut-parleur disponible
   */
  private async canUseSpeakerMode(): Promise<boolean> {
    if (!Capacitor.isNativePlatform()) return false;

    // @ts-ignore
    return !!window.AndroidAudioManager;
  }

  /**
   * Vérifier si mode accessibilité disponible
   */
  private async canUseAccessibilityMode(): Promise<boolean> {
    if (!Capacitor.isNativePlatform()) return false;

    // TODO: Vérifier si service accessibilité activé
    return true; // Toujours disponible en fallback
  }

  /**
   * État enregistrement
   */
  getRecordingState(): {
    isRecording: boolean;
    mode: RecordingMode;
    phoneNumber: string | null;
    duration: number;
  } {
    const duration = this.callStartTime
      ? Math.round((Date.now() - this.callStartTime) / 1000)
      : 0;

    return {
      isRecording: this.isRecording,
      mode: this.currentRecordingMode,
      phoneNumber: this.currentPhoneNumber,
      duration,
    };
  }
}

export const callRecordingService = new CallRecordingService();
