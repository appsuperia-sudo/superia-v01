/**
 * SERVICE AUTO-JOURNALISATION APPELS
 * Détecte appels clients automatiquement
 * Propose popup post-appel pour ajouter note
 * Sauvegarde historique dans fiche client
 */

import { Capacitor } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';

export interface CallRecord {
  id: string;
  clientId: string;
  phoneNumber: string;
  type: 'incoming' | 'outgoing' | 'missed';
  duration: number; // secondes
  timestamp: Date;
  note?: string;
  createdBy: string;
}

export interface CallStats {
  totalCalls: number;
  totalDuration: number; // minutes
  incomingCalls: number;
  outgoingCalls: number;
  missedCalls: number;
  averageDuration: number; // minutes
  lastCallDate: Date | null;
}

class CallLogService {
  /**
   * Vérifier support
   */
  async isSupported(): Promise<boolean> {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  }

  /**
   * Demander permission READ_CALL_LOG
   */
  async requestPermission(): Promise<boolean> {
    if (!await this.isSupported()) {
      console.warn('⚠️ Call Log uniquement sur Android');
      return false;
    }

    // Utiliser plugin Capacitor natif ou plugin communauté
    // Pour l'instant: placeholder
    // TODO: Implémenter avec @capacitor-community/call-log ou plugin custom

    console.log('📞 Permission CALL_LOG à implémenter avec plugin natif');
    return true;
  }

  /**
   * Enregistrer appel manuellement (appelé depuis UI)
   */
  async logCall(callData: {
    clientId: string;
    phoneNumber: string;
    type: 'incoming' | 'outgoing' | 'missed';
    duration: number;
    note?: string;
  }): Promise<CallRecord> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non authentifié');

      const callRecord: CallRecord = {
        id: crypto.randomUUID(),
        clientId: callData.clientId,
        phoneNumber: callData.phoneNumber,
        type: callData.type,
        duration: callData.duration,
        timestamp: new Date(),
        note: callData.note,
        createdBy: user.id,
      };

      const { error } = await supabase.from('call_logs').insert({
        id: callRecord.id,
        client_id: callRecord.clientId,
        phone_number: callRecord.phoneNumber,
        call_type: callRecord.type,
        duration_seconds: callRecord.duration,
        timestamp: callRecord.timestamp.toISOString(),
        note: callRecord.note,
        created_by: callRecord.createdBy,
      });

      if (error) throw error;

      console.log('📞 Appel enregistré:', callRecord.phoneNumber);
      return callRecord;

    } catch (error) {
      console.error('Erreur enregistrement appel:', error);
      throw error;
    }
  }

  /**
   * Récupérer historique appels client
   */
  async getClientCallHistory(clientId: string): Promise<CallRecord[]> {
    try {
      const { data, error } = await supabase
        .from('call_logs')
        .select('*')
        .eq('client_id', clientId)
        .order('timestamp', { ascending: false });

      if (error) throw error;

      return data.map((call) => ({
        id: call.id,
        clientId: call.client_id,
        phoneNumber: call.phone_number,
        type: call.call_type,
        duration: call.duration_seconds,
        timestamp: new Date(call.timestamp),
        note: call.note,
        createdBy: call.created_by,
      }));

    } catch (error) {
      console.error('Erreur récupération historique appels:', error);
      return [];
    }
  }

  /**
   * Chercher client par numéro téléphone
   */
  async findClientByPhone(phoneNumber: string): Promise<any | null> {
    try {
      // Normaliser numéro (retirer espaces, tirets)
      const normalized = phoneNumber.replace(/[\s\-\(\)]/g, '');

      const { data, error } = await supabase
        .from('clients')
        .select('*')
        .or(`telephone.eq.${normalized},telephone_mobile.eq.${normalized}`)
        .limit(1)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // Pas de résultat
          return null;
        }
        throw error;
      }

      return data;

    } catch (error) {
      console.error('Erreur recherche client:', error);
      return null;
    }
  }

  /**
   * Calculer statistiques téléphonie client
   */
  async getClientCallStats(clientId: string): Promise<CallStats> {
    try {
      const calls = await this.getClientCallHistory(clientId);

      if (calls.length === 0) {
        return {
          totalCalls: 0,
          totalDuration: 0,
          incomingCalls: 0,
          outgoingCalls: 0,
          missedCalls: 0,
          averageDuration: 0,
          lastCallDate: null,
        };
      }

      const totalDuration = calls.reduce((sum, call) => sum + call.duration, 0);

      return {
        totalCalls: calls.length,
        totalDuration: Math.round(totalDuration / 60), // minutes
        incomingCalls: calls.filter((c) => c.type === 'incoming').length,
        outgoingCalls: calls.filter((c) => c.type === 'outgoing').length,
        missedCalls: calls.filter((c) => c.type === 'missed').length,
        averageDuration: Math.round(totalDuration / calls.length / 60), // minutes
        lastCallDate: calls[0].timestamp,
      };

    } catch (error) {
      console.error('Erreur calcul stats appels:', error);
      throw error;
    }
  }

  /**
   * Formater durée appel (secondes → mm:ss)
   */
  formatDuration(seconds: number): string {
    if (seconds < 60) {
      return `${seconds}s`;
    }

    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;

    if (secs === 0) {
      return `${mins}min`;
    }

    return `${mins}min ${secs}s`;
  }

  /**
   * Icône selon type appel
   */
  getCallTypeIcon(type: 'incoming' | 'outgoing' | 'missed'): string {
    switch (type) {
      case 'incoming':
        return '📲';
      case 'outgoing':
        return '📞';
      case 'missed':
        return '📵';
    }
  }

  /**
   * Couleur selon type appel
   */
  getCallTypeColor(type: 'incoming' | 'outgoing' | 'missed'): string {
    switch (type) {
      case 'incoming':
        return 'text-green-400';
      case 'outgoing':
        return 'text-blue-400';
      case 'missed':
        return 'text-red-400';
    }
  }

  /**
   * Label type appel
   */
  getCallTypeLabel(type: 'incoming' | 'outgoing' | 'missed'): string {
    switch (type) {
      case 'incoming':
        return 'Appel entrant';
      case 'outgoing':
        return 'Appel sortant';
      case 'missed':
        return 'Appel manqué';
    }
  }

  /**
   * Ajouter note à appel existant
   */
  async addNoteToCall(callId: string, note: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('call_logs')
        .update({ note })
        .eq('id', callId);

      if (error) throw error;

      console.log('📝 Note ajoutée à appel:', callId);

    } catch (error) {
      console.error('Erreur ajout note appel:', error);
      throw error;
    }
  }

  /**
   * Supprimer appel
   */
  async deleteCall(callId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('call_logs')
        .delete()
        .eq('id', callId);

      if (error) throw error;

      console.log('🗑️ Appel supprimé:', callId);

    } catch (error) {
      console.error('Erreur suppression appel:', error);
      throw error;
    }
  }

  /**
   * Click-to-call enrichi
   * Affiche historique avant d'appeler
   */
  async initiateCall(clientId: string, phoneNumber: string): Promise<{
    client: any;
    lastCalls: CallRecord[];
    stats: CallStats;
  }> {
    try {
      // Récupérer infos client
      const { data: client, error: clientError } = await supabase
        .from('clients')
        .select('*')
        .eq('id', clientId)
        .single();

      if (clientError) throw clientError;

      // Récupérer 5 derniers appels
      const allCalls = await this.getClientCallHistory(clientId);
      const lastCalls = allCalls.slice(0, 5);

      // Stats
      const stats = await this.getClientCallStats(clientId);

      return {
        client,
        lastCalls,
        stats,
      };

    } catch (error) {
      console.error('Erreur préparation appel:', error);
      throw error;
    }
  }

  /**
   * Lancer appel natif
   */
  openDialer(phoneNumber: string): void {
    if (!Capacitor.isNativePlatform()) {
      console.warn('⚠️ Appel uniquement sur mobile');
      return;
    }

    // Ouvrir numéroteur avec numéro pré-rempli
    window.location.href = `tel:${phoneNumber}`;
  }
}

export const callLogService = new CallLogService();
