/**
 * IMPLÉMENTATION WEB (MOCK)
 * Simulation pour développement web
 */

import { WebPlugin } from '@capacitor/core';
import type { CallManagerPlugin, CallerInfo, OverlayClientData, OverlayFormData, OverlayFormResult, PendingFormDataResult } from './CallManager';

export class CallManagerWeb extends WebPlugin implements CallManagerPlugin {
  async startCallListener(): Promise<{ success: boolean; message: string }> {
    console.log('CallManager web - startCallListener (mock)');
    return { success: true, message: 'Web platform (mock)' };
  }

  async stopCallListener(): Promise<{ success: boolean; message: string }> {
    console.log('CallManager web - stopCallListener (mock)');
    return { success: true, message: 'Web platform (mock)' };
  }

  async setSpeakerphoneOn(options: {
    enabled: boolean;
  }): Promise<{ success: boolean; speakerphoneOn: boolean }> {
    console.log('CallManager web - setSpeakerphoneOn (mock)', options);
    return { success: true, speakerphoneOn: options.enabled };
  }

  async isSpeakerphoneOn(): Promise<{ speakerphoneOn: boolean }> {
    console.log('CallManager web - isSpeakerphoneOn (mock)');
    return { speakerphoneOn: false };
  }

  async getCallerInfo(options: { phoneNumber: string }): Promise<CallerInfo> {
    console.log('CallManager web - getCallerInfo (mock)', options);
    return {
      phoneNumber: options.phoneNumber,
      name: 'Mock Company',
      photoUri: undefined,
      source: 'unknown'
    };
  }

  async getPendingOverlayAction(): Promise<{ action: string | null; phoneNumber?: string }> {
    return { action: null };
  }

  async checkLaunchIntent(): Promise<{ action: string | null; phone?: string }> {
    return { action: null };
  }

  async setMicrophoneMute(options: { muted: boolean }): Promise<{ success: boolean; muted: boolean }> {
    return { success: true, muted: options.muted };
  }

  async isMicrophoneMute(): Promise<{ muted: boolean }> {
    return { muted: false };
  }

  async endCall(): Promise<{ success: boolean }> {
    return { success: true };
  }

  async answerCall(): Promise<{ success: boolean }> {
    return { success: true };
  }

  async getQuickNotes(): Promise<{ nom: string | null; notes?: string; phone?: string }> {
    return { nom: null };
  }

  async clearKeepScreenOn(): Promise<{ success: boolean }> {
    return { success: true };
  }

  async updateOverlayClientData(options: OverlayClientData): Promise<{ success: boolean }> {
    console.log('CallManager web - updateOverlayClientData (mock)', options);
    return { success: true };
  }

  async getPendingFormData(): Promise<PendingFormDataResult> {
    return { hasPendingData: false };
  }

  async saveClientFromOverlay(options: OverlayFormData): Promise<OverlayFormResult> {
    console.log('CallManager web - saveClientFromOverlay (mock)', options);
    return {
      success: true,
      comId: options.comId,
      phoneNumber: options.phoneNumber,
      marque: options.marque,
      modele: options.modele,
      annee: options.annee,
      cp: options.cp,
      ratingComm: options.ratingComm,
      ratingInterest: options.ratingInterest,
      notes: options.notes,
      action: options.action,
      defauts: options.defauts,
      timestamp: Date.now(),
    };
  }
}
