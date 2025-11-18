/**
 * 📞 CALL SERVICE
 *
 * Service unifié pour la gestion des appels.
 * - Lecture journal natif Android & synchronisation
 * - Journalisation manuelle et automatique dans Supabase
 * - Enrichissement des données, statistiques, etc.
 */

import CallLogPlugin, { type AndroidCallLog } from '@/plugins/CallLogPlugin';
import PhoneCallPlugin from '@/plugins/PhoneCallPlugin';
import { Capacitor } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';

// Interface unifiée pour un enregistrement d'appel
export interface CallRecord {
  id: string;
  clientId?: string;
  clientNom?: string;
  phoneNumber: string;
  contactName?: string;
  type: 'incoming' | 'outgoing' | 'missed';
  duration: number; // secondes
  timestamp: number;
  date: string;
  note?: string;
  synced: boolean;
  createdBy?: string;
}

export interface CallStats {
  total: number;
  incoming: number;
  outgoing: number;
  missed: number;
  totalDuration: number; // minutes
  averageDuration: number; // minutes
  lastCallDate: string | null;
}

export interface CallSummary {
  abbreviation: string;
  icon: string;
  color: string;
  label: string;
}

class CallService {
  private isNative: boolean = false;
  private cache: Map<string, CallRecord[]> = new Map();

  constructor() {
    this.isNative = Capacitor.isNativePlatform();
    console.log('[CallService] Mode:', this.isNative ? 'NATIVE' : 'WEB');
  }

  // ===========================
  // PERMISSIONS
  // ===========================

  async checkPermissions(): Promise<{ callLog: boolean; callPhone: boolean }> {
    if (!this.isNative) return { callLog: false, callPhone: false };
    const [callLog, callPhone] = await Promise.all([
      CallLogPlugin.checkPermissions(),
      PhoneCallPlugin.checkPermissions(),
    ]);
    return { callLog: callLog.granted, callPhone: callPhone.granted };
  }

  async requestPermissions(): Promise<{ callLog: boolean; callPhone: boolean }> {
    if (!this.isNative) return { callLog: false, callPhone: false };
    const [callLog, callPhone] = await Promise.all([
      CallLogPlugin.requestPermissions(),
      PhoneCallPlugin.requestPermissions(),
    ]);
    return { callLog: callLog.granted, callPhone: callPhone.granted };
  }

  // ===========================
  // LECTURE & JOURNALISATION
  // ===========================

  async getClientCallHistory(clientId: string, phoneNumber?: string): Promise<CallRecord[]> {
    // 1. Récupérer depuis Supabase (source de vérité pour les notes, etc.)
    const { data: supabaseCalls, error } = await supabase
      .from('call_logs')
      .select('*')
      .eq('client_id', clientId)
      .order('timestamp', { ascending: false });

    if (error) {
      console.error('[CallService] Error fetching Supabase calls:', error);
      return [];
    }

    const records: CallRecord[] = supabaseCalls.map(c => ({
      id: c.id,
      clientId: c.client_id,
      phoneNumber: c.phone_number,
      type: c.call_type,
      duration: c.duration_seconds,
      timestamp: new Date(c.timestamp).getTime(),
      date: new Date(c.timestamp).toISOString(),
      note: c.note,
      createdBy: c.created_by,
      synced: true,
    }));

    // 2. TODO: Optionnellement, synchroniser avec le journal natif pour trouver des appels non-enregistrés

    this.cache.set(clientId, records);
    return records;
  }

  async logCall(callData: Omit<CallRecord, 'id' | 'timestamp' | 'date' | 'synced'>): Promise<CallRecord> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const timestamp = Date.now();
    const newRecord: CallRecord = {
      ...callData,
      id: crypto.randomUUID(),
      timestamp,
      date: new Date(timestamp).toISOString(),
      createdBy: user.id,
      synced: true,
    };

    const { error } = await supabase.from('call_logs').insert({
      id: newRecord.id,
      client_id: newRecord.clientId,
      phone_number: newRecord.phoneNumber,
      call_type: newRecord.type,
      duration_seconds: newRecord.duration,
      timestamp: newRecord.date,
      note: newRecord.note,
      created_by: newRecord.createdBy,
    });

    if (error) throw error;
    console.log('[CallService] Appel enregistré:', newRecord.id);
    return newRecord;
  }

  async deleteCall(callId: string): Promise<void> {
    const { error } = await supabase.from('call_logs').delete().eq('id', callId);
    if (error) throw error;
    console.log('[CallService] Appel supprimé:', callId);
  }

  async addNoteToCall(callId: string, note: string): Promise<void> {
    const { error } = await supabase.from('call_logs').update({ note }).eq('id', callId);
    if (error) throw error;
    console.log('[CallService] Note ajoutee a l appel:', callId);
  }

  // ===========================
  // STATS & HELPERS
  // ===========================

  async getClientCallStats(clientId: string): Promise<CallStats> {
    const calls = await this.getClientCallHistory(clientId);
    if (calls.length === 0) {
      return { total: 0, incoming: 0, outgoing: 0, missed: 0, totalDuration: 0, averageDuration: 0, lastCallDate: null };
    }
    const totalDuration = calls.reduce((sum, c) => sum + c.duration, 0);
    return {
      total: calls.length,
      incoming: calls.filter(c => c.type === 'incoming').length,
      outgoing: calls.filter(c => c.type === 'outgoing').length,
      missed: calls.filter(c => c.type === 'missed').length,
      totalDuration: Math.round(totalDuration / 60),
      averageDuration: Math.round(totalDuration / calls.length / 60),
      lastCallDate: calls[0].date,
    };
  }

  async findClientByPhone(phoneNumber: string): Promise<any | null> {
    const normalized = phoneNumber.replace(/[\s\-\(\)]/g, '');
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .or(`telephone.eq.${normalized},telephone_mobile.eq.${normalized}`)
      .limit(1)
      .maybeSingle();
    if (error) console.error('[CallService] Error finding client:', error);
    return data;
  }

  async callClient(phoneNumber: string, direct = false): Promise<boolean> {
    if (!this.isNative) {
      window.location.href = `tel:${phoneNumber}`;
      return true;
    }
    const permissions = await this.checkPermissions();
    if (direct) {
      if (!permissions.callPhone) {
        const granted = await this.requestPermissions();
        if (!granted.callPhone) throw new Error('Permission CALL_PHONE refusée');
      }
      const { success } = await PhoneCallPlugin.makeCall({ phoneNumber });
      return success;
    } else {
      const { success } = await PhoneCallPlugin.openDialer({ phoneNumber });
      return success;
    }
  }

  async getGlobalCallStats(): Promise<CallStats> {
    const { data: calls, error } = await supabase
      .from('call_logs')
      .select('*')
      .order('timestamp', { ascending: false }); // Order by timestamp descending

    if (error) {
      console.error('[CallService] Error fetching global calls:', error);
      throw new Error(error.message);
    }

    if (calls.length === 0) {
      return { total: 0, incoming: 0, outgoing: 0, missed: 0, totalDuration: 0, averageDuration: 0, lastCallDate: null };
    }

    const totalDuration = calls.reduce((sum, c) => sum + c.duration_seconds, 0);
    const lastCallDate = calls.length > 0 ? new Date(calls[0].timestamp).toISOString() : null; // First call is the latest due to ordering

    return {
      total: calls.length,
      incoming: calls.filter(c => c.call_type === 'incoming').length,
      outgoing: calls.filter(c => c.call_type === 'outgoing').length,
      missed: calls.filter(c => c.call_type === 'missed').length,
      totalDuration: Math.round(totalDuration / 60), // in minutes
      averageDuration: Math.round(totalDuration / calls.length / 60), // in minutes
      lastCallDate: lastCallDate,
    };
  }

  // ===========================
  // FORMATTING
  // ===========================

  getCallSummary(type: CallRecord['type']): CallSummary {
    const summaries: Record<CallRecord['type'], CallSummary> = {
      incoming: { abbreviation: 'ent', icon: '📲', color: 'text-green-400', label: 'Entrant' },
      outgoing: { abbreviation: 'sor', icon: '📞', color: 'text-blue-400', label: 'Sortant' },
      missed: { abbreviation: 'manq', icon: '📵', color: 'text-red-400', label: 'Manqué' },
    };
    return summaries[type];
  }

  formatDuration(seconds: number): string {
    if (seconds === 0) return '-';
    if (seconds < 60) return `${seconds}s`;
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return secs === 0 ? `${mins}min` : `${mins}min ${secs}s`;
  }

  formatRelativeTime(timestamp: number): string {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return "À l'instant";
    if (minutes < 60) return `Il y a ${minutes}min`;
    if (hours < 24) return `Il y a ${hours}h`;
    if (days < 7) return `Il y a ${days}j`;

    return new Date(timestamp).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  }
}

export const callService = new CallService();
export default callService;
