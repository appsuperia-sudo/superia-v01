/**
 * WRAPPER TYPESCRIPT POUR PLUGIN NATIF ANDROID
 * Interface JavaScript pour CallManagerPlugin.java
 */

import { registerPlugin } from '@capacitor/core';

export interface CallManagerPlugin {
  /**
   * Démarrer écoute des appels
   */
  startCallListener(): Promise<{ success: boolean; message: string }>;

  /**
   * Arrêter écoute des appels
   */
  stopCallListener(): Promise<{ success: boolean; message: string }>;

  /**
   * Activer/désactiver haut-parleur
   */
  setSpeakerphoneOn(options: { enabled: boolean }): Promise<{
    success: boolean;
    speakerphoneOn: boolean;
  }>;

  /**
   * Vérifier si haut-parleur activé
   */
  isSpeakerphoneOn(): Promise<{ speakerphoneOn: boolean }>;

  /**
   * Activer/désactiver le micro (mute)
   */
  setMicrophoneMute(options: { muted: boolean }): Promise<{ success: boolean; muted: boolean }>;

  /**
   * Vérifier état du micro
   */
  isMicrophoneMute(): Promise<{ muted: boolean }>;

  /**
   * Raccrocher l'appel en cours
   */
  endCall(): Promise<{ success: boolean }>;

  /**
   * Décrocher un appel entrant
   */
  answerCall(): Promise<{ success: boolean }>;

  /**
   * Retirer tous les listeners
   */
  removeAllListeners(): Promise<void>;

  /**
   * Récupérer infos Caller ID enrichies
   */
  getCallerInfo(options: { phoneNumber: string }): Promise<CallerInfo>;

  /**
   * Vérifier si une action overlay est en attente (au resume de l'app)
   */
  getPendingOverlayAction(): Promise<{ action: string | null; phoneNumber?: string }>;

  /**
   * Récupérer les notes rapides saisies pendant l'appel via l'overlay natif
   */
  getQuickNotes(): Promise<{ nom: string | null; notes?: string; phone?: string }>;

  /**
   * Retirer FLAG_KEEP_SCREEN_ON pour permettre la mise en veille
   */
  clearKeepScreenOn(): Promise<{ success: boolean }>;

  /**
   * Activer/désactiver le maintien de l'écran allumé (KeepScreenOn)
   */
  setKeepScreenOn(options: { enabled: boolean }): Promise<{ success: boolean }>;

  /**
   * Vérifier si l'app a été lancée avec un intent CallCom
   */
  checkLaunchIntent(): Promise<{ action: string | null; phone?: string }>;

  /**
   * Pousser les données client enrichies vers l'overlay natif (V1.2 Caller ID)
   * Appelé par CallerIdService après lookup Supabase.
   * Le natif met à jour l'overlay en cours avec ces infos business.
   */
  updateOverlayClientData(options: OverlayClientData): Promise<{ success: boolean }>;

  /**
   * V1.3 DATA BRIDGE - Récupère les données du formulaire persistées par CallService.
   * Appelé en polling quand l'app revient au premier plan.
   */
  getPendingFormData(): Promise<PendingFormDataResult>;

  /**
   * V1.2 Formulaire Post-Appel Natif
   * Reçoit les données du formulaire natif (marque, modèle, défauts, ratings...)
   * envoyé par CallService après la fin d'un appel.
   */
  saveClientFromOverlay(options: OverlayFormData): Promise<OverlayFormResult>;

  /**
   * Écouter événements changement état appel
   */
  addListener(
    eventName: 'callStateChanged',
    listenerFunc: (event: CallStateEvent) => void
  ): Promise<{ remove: () => void }>;

  /**
   * Écouter action immédiate depuis overlay
   */
  addListener(
    eventName: 'overlayAction',
    listenerFunc: (event: { action: string; phoneNumber: string }) => void
  ): Promise<{ remove: () => void }>;

  /**
   * Écouter soumission du formulaire natif post-appel
   */
  addListener(
    eventName: 'overlayFormSubmitted',
    listenerFunc: (event: OverlayFormEvent) => void
  ): Promise<{ remove: () => void }>;
}

/** Données client poussées vers l'overlay natif Android */
export interface OverlayClientData {
  found: boolean;
  phoneNumber: string;
  clientId: string;
  nom: string;
  prenom: string;
  statut: string;
  vehiculeMarque: string;
  vehiculeModele: string;
  vehiculeAnnee: number;
  caTotal: number;
  nombreInterventions: number;
  derniereIntervention: string;
  risqueArnaque: string;
  actionRecommandee: string;
  noteSecurite: string;
}

/** Données du formulaire post-appel natif (envoyé par CallService) */
export interface OverlayFormData {
  comId: string;
  phoneNumber: string;
  marque: string;
  modele: string;
  annee: string;
  phase: string;
  defauts: string;
  cp: string;
  ratingComm: number;
  ratingInterest: number;
  notes: string;
  action: string;
}

/** Résultat retourné par saveClientFromOverlay */
export interface OverlayFormResult {
  success: boolean;
  comId: string;
  phoneNumber: string;
  marque: string;
  modele: string;
  annee: string;
  phase: string;
  cp: string;
  ratingComm: number;
  ratingInterest: number;
  notes: string;
  action: string;
  defauts: string;
  timestamp: number;
}

/** Résultat de getPendingFormData - données formulaire persistées */
export interface PendingFormDataResult {
  hasPendingData: boolean;
  comId?: string;
  phoneNumber?: string;
  marque?: string;
  modele?: string;
  annee?: string;
  phase?: string;
  cp?: string;
  defauts?: string;
  ratingComm?: number;
  ratingInterest?: number;
  timestamp?: number;
}

/** Événement émis quand le formulaire natif est soumis */
export interface OverlayFormEvent {
  comId: string;
  phoneNumber: string;
  marque: string;
  modele: string;
  annee: string;
  phase: string;
  cp: string;
  ratingComm: number;
  ratingInterest: number;
  notes: string;
  action: string;
  defauts: string;
  timestamp: number;
}

export interface CallStateEvent {
  state: 'ringing' | 'offhook' | 'idle';
  phoneNumber: string;
  direction: 'incoming' | 'outgoing';
  timestamp: number;
  callerName?: string;          // Nom enrichi (Contacts ou Google)
  callerPhotoUri?: string;      // Photo/logo URI
  callerSource?: 'contacts' | 'google' | 'unknown';
  isSpam?: boolean;             // Détecté comme spam par Android/Google
  spamConfidence?: number;      // Niveau de confiance du spam (0-1)
  overlayChoice?: 'nouveau' | 'ignorer' | 'spam'; // Choix fait sur l'overlay natif pendant l'appel
  fromPersistence?: boolean;    // Événement restauré depuis SharedPreferences
}

export interface CallerInfo {
  phoneNumber: string;
  name?: string;
  photoUri?: string;
  source: 'contacts' | 'google' | 'unknown';
  isSpam?: boolean;
  spamConfidence?: number;
}

const CallManager = registerPlugin<CallManagerPlugin>('CallManager', {
  web: () => import('./CallManagerWeb').then((m) => new m.CallManagerWeb()),
});

export default CallManager;