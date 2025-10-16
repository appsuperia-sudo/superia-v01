/**
 * 📞 CALL HISTORY SERVICE
 *
 * Gestion complète de l'historique d'appels
 * - Lecture journal Android (READ_CALL_LOG)
 * - Sync avec base Supabase
 * - Détection appels manqués + notifications
 * - Statistiques par client
 * - Résumés avec abréviations
 */

import CallLogPlugin, { type AndroidCallLog } from '@/plugins/CallLogPlugin';
import PhoneCallPlugin from '@/plugins/PhoneCallPlugin';
import { Capacitor } from '@capacitor/core';
import { supabase } from '@/lib/supabase';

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
  smsBeforeCall?: boolean; // SMS reçu avant appel
  smsAfterCall?: boolean; // SMS reçu après appel
  synced: boolean;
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
  abbreviation: string; // "ent", "sor", "manq"
  icon: string;
  color: string;
  label: string;
}

class CallHistoryService {
  private isNative: boolean = false;
  private cache: Map<string, CallRecord[]> = new Map();

  constructor() {
    this.isNative = Capacitor.isNativePlatform();
    console.log('[CallHistory] Mode:', this.isNative ? 'NATIVE' : 'WEB');
  }

  // ===========================
  // PERMISSIONS
  // ===========================

  async checkPermissions(): Promise<{ callLog: boolean; callPhone: boolean }> {
    if (!this.isNative) return { callLog: false, callPhone: false };

    try {
      const [callLog, callPhone] = await Promise.all([
        CallLogPlugin.checkPermissions(),
        PhoneCallPlugin.checkPermissions(),
      ]);

      return {
        callLog: callLog.granted,
        callPhone: callPhone.granted,
      };
    } catch (error) {
      console.error('[CallHistory] Error checking permissions:', error);
      return { callLog: false, callPhone: false };
    }
  }

  async requestPermissions(): Promise<{ callLog: boolean; callPhone: boolean }> {
    if (!this.isNative) return { callLog: false, callPhone: false };

    try {
      const [callLog, callPhone] = await Promise.all([
        CallLogPlugin.requestPermissions(),
        PhoneCallPlugin.requestPermissions(),
      ]);

      console.log('[CallHistory] Permissions:', { callLog: callLog.granted, callPhone: callPhone.granted });

      return {
        callLog: callLog.granted,
        callPhone: callPhone.granted,
      };
    } catch (error) {
      console.error('[CallHistory] Error requesting permissions:', error);
      return { callLog: false, callPhone: false };
    }
  }

  // ===========================
  // LECTURE JOURNAL ANDROID
  // ===========================

  /**
   * Récupérer historique d'appels Android
   */
  async getAndroidCallLogs(options?: {
    limit?: number;
    startDate?: number;
    endDate?: number;
  }): Promise<AndroidCallLog[]> {
    if (!this.isNative) {
      console.log('[CallHistory] Mode web, retour mock');
      return [];
    }

    try {
      const permissions = await this.checkPermissions();
      if (!permissions.callLog) {
        const granted = await this.requestPermissions();
        if (!granted.callLog) {
          throw new Error('Permission READ_CALL_LOG refusée');
        }
      }

      const { calls } = await CallLogPlugin.getCallLogs(options || { limit: 100 });

      console.log(`[CallHistory] ✅ ${calls.length} appels Android récupérés`);

      return calls;
    } catch (error) {
      console.error('[CallHistory] Error getting Android calls:', error);
      return [];
    }
  }

  /**
   * Récupérer appels d'un numéro spécifique
   */
  async getAndroidCallsFromNumber(phoneNumber: string, limit = 50): Promise<AndroidCallLog[]> {
    if (!this.isNative) return [];

    try {
      const { calls } = await CallLogPlugin.getCallsFromNumber({ phoneNumber, limit });

      console.log(`[CallHistory] ✅ ${calls.length} appels pour ${phoneNumber}`);

      return calls;
    } catch (error) {
      console.error('[CallHistory] Error getting calls from number:', error);
      return [];
    }
  }

  /**
   * Récupérer uniquement appels manqués
   */
  async getAndroidMissedCalls(limit = 50): Promise<AndroidCallLog[]> {
    if (!this.isNative) return [];

    try {
      const { calls } = await CallLogPlugin.getMissedCalls({ limit });

      console.log(`[CallHistory] ✅ ${calls.length} appels manqués`);

      return calls;
    } catch (error) {
      console.error('[CallHistory] Error getting missed calls:', error);
      return [];
    }
  }

  // ===========================
  // SYNC AVEC CLIENTS
  // ===========================

  /**
   * Enrichir appels Android avec données clients Supabase
   */
  async enrichCallsWithClients(androidCalls: AndroidCallLog[]): Promise<CallRecord[]> {
    const enriched: CallRecord[] = [];

    for (const call of androidCalls) {
      // Chercher client dans Supabase par téléphone
      const client = await this.findClientByPhone(call.phoneNumber);

      const record: CallRecord = {
        id: call.id,
        clientId: client?.id,
        clientNom: client?.nom || call.contactName,
        phoneNumber: call.phoneNumber,
        contactName: call.contactName,
        type: call.type,
        duration: call.duration,
        timestamp: call.timestamp,
        date: call.date,
        synced: false,
      };

      enriched.push(record);
    }

    console.log(`[CallHistory] ✅ ${enriched.length} appels enrichis avec clients`);

    return enriched;
  }

  /**
   * Trouver client par numéro de téléphone
   */
  private async findClientByPhone(phoneNumber: string): Promise<any | null> {
    try {
      const normalized = phoneNumber.replace(/[\s\-\(\)]/g, '');

      const { data, error } = await supabase
        .from('clients')
        .select('*')
        .or(`telephone.eq.${normalized}`)
        .limit(1)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        console.error('[CallHistory] Error finding client:', error);
      }

      return data;
    } catch (error) {
      console.error('[CallHistory] Error finding client:', error);
      return null;
    }
  }

  // ===========================
  // HISTORIQUE PAR CLIENT
  // ===========================

  /**
   * Récupérer historique complet d'un client
   * (Android + Supabase)
   */
  async getClientCallHistory(clientId: string, phoneNumber?: string): Promise<CallRecord[]> {
    try {
      // 1. Récupérer depuis Android si téléphone fourni
      let androidCalls: CallRecord[] = [];

      if (phoneNumber && this.isNative) {
        const rawCalls = await this.getAndroidCallsFromNumber(phoneNumber);
        androidCalls = rawCalls.map(c => ({
          id: c.id,
          clientId,
          phoneNumber: c.phoneNumber,
          contactName: c.contactName,
          type: c.type,
          duration: c.duration,
          timestamp: c.timestamp,
          date: c.date,
          synced: false,
        }));
      }

      // 2. Récupérer depuis Supabase (notes manuelles)
      // TODO: Créer table call_logs dans Supabase
      // Pour l'instant, retourner uniquement Android

      // 3. Merger et trier par timestamp desc
      const merged = [...androidCalls];
      merged.sort((a, b) => b.timestamp - a.timestamp);

      console.log(`[CallHistory] ✅ ${merged.length} appels pour client ${clientId}`);

      // Cache
      this.cache.set(clientId, merged);

      return merged;
    } catch (error) {
      console.error('[CallHistory] Error getting client call history:', error);
      return [];
    }
  }

  /**
   * Statistiques appels d'un client
   */
  async getClientCallStats(clientId: string, phoneNumber?: string): Promise<CallStats> {
    const calls = await this.getClientCallHistory(clientId, phoneNumber);

    if (calls.length === 0) {
      return {
        total: 0,
        incoming: 0,
        outgoing: 0,
        missed: 0,
        totalDuration: 0,
        averageDuration: 0,
        lastCallDate: null,
      };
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

  // ===========================
  // APPELS MANQUÉS
  // ===========================

  /**
   * Récupérer appels manqués récents avec clients identifiés
   */
  async getMissedCallsWithClients(limit = 20): Promise<CallRecord[]> {
    const missedAndroid = await this.getAndroidMissedCalls(limit);
    const enriched = await this.enrichCallsWithClients(missedAndroid);

    console.log(`[CallHistory] ✅ ${enriched.length} appels manqués avec clients`);

    return enriched;
  }

  /**
   * Vérifier nouveaux appels manqués depuis dernière vérification
   */
  async checkNewMissedCalls(): Promise<CallRecord[]> {
    const lastCheck = this.getLastMissedCheckTimestamp();
    const now = Date.now();

    const allMissed = await this.getMissedCallsWithClients(50);

    // Filtrer uniquement nouveaux (depuis lastCheck)
    const newMissed = allMissed.filter(c => c.timestamp > lastCheck);

    if (newMissed.length > 0) {
      console.log(`[CallHistory] 🔔 ${newMissed.length} nouveaux appels manqués !`);
    }

    // Sauvegarder timestamp
    this.saveLastMissedCheckTimestamp(now);

    return newMissed;
  }

  private getLastMissedCheckTimestamp(): number {
    const saved = localStorage.getItem('superia_last_missed_check');
    return saved ? parseInt(saved, 10) : Date.now() - 24 * 3600000; // 24h par défaut
  }

  private saveLastMissedCheckTimestamp(timestamp: number) {
    localStorage.setItem('superia_last_missed_check', timestamp.toString());
  }

  // ===========================
  // INITIER APPELS
  // ===========================

  /**
   * Appeler un client (ouvre le composeur ou appelle directement)
   */
  async callClient(phoneNumber: string, direct = false): Promise<boolean> {
    if (!this.isNative) {
      console.log('[CallHistory] Mode web, simulation appel');
      if (typeof window !== 'undefined') {
        window.location.href = `tel:${phoneNumber}`;
      }
      return true;
    }

    try {
      const permissions = await this.checkPermissions();

      if (direct) {
        // Appel direct (nécessite CALL_PHONE)
        if (!permissions.callPhone) {
          const granted = await this.requestPermissions();
          if (!granted.callPhone) {
            throw new Error('Permission CALL_PHONE refusée');
          }
        }

        const { success } = await PhoneCallPlugin.makeCall({ phoneNumber });
        console.log('[CallHistory] ✅ Appel direct:', phoneNumber);
        return success;
      } else {
        // Ouvrir composeur (pas de permission nécessaire)
        const { success } = await PhoneCallPlugin.openDialer({ phoneNumber });
        console.log('[CallHistory] ✅ Composeur ouvert:', phoneNumber);
        return success;
      }
    } catch (error) {
      console.error('[CallHistory] Error calling client:', error);
      return false;
    }
  }

  // ===========================
  // RÉSUMÉS & FORMATTING
  // ===========================

  /**
   * Résumé abrégé d'un appel
   */
  getCallSummary(call: CallRecord): CallSummary {
    const summaries: Record<CallRecord['type'], CallSummary> = {
      incoming: {
        abbreviation: 'ent',
        icon: '📲',
        color: 'text-green-400',
        label: 'Entrant',
      },
      outgoing: {
        abbreviation: 'sor',
        icon: '📞',
        color: 'text-blue-400',
        label: 'Sortant',
      },
      missed: {
        abbreviation: 'manq',
        icon: '📵',
        color: 'text-red-400',
        label: 'Manqué',
      },
    };

    return summaries[call.type];
  }

  /**
   * Formater durée (secondes → texte)
   */
  formatDuration(seconds: number): string {
    if (seconds === 0) return '-';
    if (seconds < 60) return `${seconds}s`;

    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;

    return secs === 0 ? `${mins}min` : `${mins}min ${secs}s`;
  }

  /**
   * Formater date relative (il y a X min/heures/jours)
   */
  formatRelativeTime(timestamp: number): string {
    const now = Date.now();
    const diff = now - timestamp;

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'À l\'instant';
    if (minutes < 60) return `Il y a ${minutes}min`;
    if (hours < 24) return `Il y a ${hours}h`;
    if (days < 7) return `Il y a ${days}j`;

    // Sinon date exacte
    return new Date(timestamp).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
    });
  }

  /**
   * Générer texte résumé concis pour page dédiée
   * Format: "ent 2min Jean M. - cl fx"
   */
  generateConciseSummary(call: CallRecord, context?: string): string {
    const summary = this.getCallSummary(call);
    const parts: string[] = [];

    // Type abrégé
    parts.push(summary.abbreviation);

    // Durée (sauf manqués)
    if (call.type !== 'missed' && call.duration > 0) {
      parts.push(this.formatDuration(call.duration));
    }

    // Nom client ou contact
    const name = call.clientNom || call.contactName || call.phoneNumber;
    parts.push(name);

    // Contexte optionnel (ex: "cl fx" = clignotants fixe)
    if (context) {
      parts.push(`- ${context}`);
    }

    return parts.join(' ');
  }
}

export const callHistoryService = new CallHistoryService();
export default callHistoryService;
