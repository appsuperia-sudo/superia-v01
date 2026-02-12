/**
 * ⏰ ALARM SERVICE
 *
 * Gestion intelligente des alarmes exactes
 * - RDV: 10min avant rendez-vous
 * - SMS: Veille si RDV ≥3 jours
 * - Colis: J+4 après expédition
 * - Factures: J+14 après création si impayée
 */

import AlarmPlugin, { type AlarmOptions } from '@/plugins/AlarmPlugin';
import { Capacitor } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';
import { localStorageService } from '@/services/localStorageService';

export interface AlarmRecord {
  id: string;
  type: 'rdv' | 'sms' | 'colis' | 'facture' | 'backup';
  title: string;
  message: string;
  timestamp: number;
  data?: Record<string, unknown>; // Données contextuelles de l'alarme
  relatedId?: string; // ID du RDV/colis/facture
  status: 'scheduled' | 'triggered' | 'cancelled';
}

interface AlarmScheduleOptions {
  type: AlarmRecord['type'];
  relatedId: string;
  title: string;
  message: string;
  timestamp: number;
  data?: Record<string, unknown>; // Données contextuelles
}

class AlarmService {
  private isNative: boolean = false;
  private cache: Map<string, AlarmRecord> = new Map();

  constructor() {
    this.isNative = Capacitor.isNativePlatform();
    console.log('[AlarmService] Mode:', this.isNative ? 'NATIVE' : 'WEB');

    // Charger cache depuis localStorage
    this.loadCacheFromStorage();
  }

  // ===========================
  // PERMISSIONS
  // ===========================

  async checkPermission(): Promise<boolean> {
    if (!this.isNative) return true;

    try {
      const { granted } = await AlarmPlugin.checkExactAlarmPermission();
      return granted;
    } catch (error) {
      console.error('[AlarmService] Error checking permission:', error);
      return false;
    }
  }

  async requestPermission(): Promise<boolean> {
    if (!this.isNative) return true;

    try {
      const { granted } = await AlarmPlugin.requestExactAlarmPermission();
      console.log('[AlarmService] Permission:', granted);
      return granted;
    } catch (error) {
      console.error('[AlarmService] Error requesting permission:', error);
      return false;
    }
  }

  // ===========================
  // PLANIFICATION GÉNÉRIQUE
  // ===========================

  /**
   * Planifier une alarme générique
   */
  async scheduleAlarm(options: AlarmScheduleOptions): Promise<string | null> {
    try {
      // Vérifier permission
      const hasPermission = await this.checkPermission();
      if (!hasPermission) {
        const granted = await this.requestPermission();
        if (!granted) {
          console.warn('[AlarmService] Permission refusée');
          return null;
        }
      }

      // Générer ID unique
      const alarmId = `${options.type}_${options.relatedId}_${Date.now()}`;

      // Créer alarme
      const alarmOptions: AlarmOptions = {
        id: alarmId,
        title: options.title,
        message: options.message,
        timestamp: options.timestamp,
        data: options.data,
      };

      const { success } = await AlarmPlugin.scheduleAlarm(alarmOptions);

      if (!success) {
        console.error('[AlarmService] Échec planification alarme');
        return null;
      }

      // Sauvegarder record
      const record: AlarmRecord = {
        id: alarmId,
        type: options.type,
        title: options.title,
        message: options.message,
        timestamp: options.timestamp,
        data: options.data,
        relatedId: options.relatedId,
        status: 'scheduled',
      };

      this.cache.set(alarmId, record);
      this.saveCacheToStorage();

      console.log(`[AlarmService] ✅ Alarme planifiée: ${alarmId} à ${new Date(options.timestamp).toLocaleString()}`);

      return alarmId;
    } catch (error) {
      console.error('[AlarmService] Error scheduling alarm:', error);
      return null;
    }
  }

  /**
   * Annuler une alarme
   */
  async cancelAlarm(alarmId: string): Promise<boolean> {
    try {
      const { success } = await AlarmPlugin.cancelAlarm({ id: alarmId });

      if (success) {
        const record = this.cache.get(alarmId);
        if (record) {
          record.status = 'cancelled';
          this.cache.set(alarmId, record);
          this.saveCacheToStorage();
        }

        console.log(`[AlarmService] ✅ Alarme annulée: ${alarmId}`);
      }

      return success;
    } catch (error) {
      console.error('[AlarmService] Error cancelling alarm:', error);
      return false;
    }
  }

  /**
   * Annuler toutes les alarmes d'un type ou pour un ID spécifique
   */
  async cancelAlarmsFor(relatedId: string, type?: AlarmRecord['type']): Promise<number> {
    let count = 0;

    for (const [alarmId, record] of this.cache.entries()) {
      if (record.relatedId === relatedId && (!type || record.type === type)) {
        const cancelled = await this.cancelAlarm(alarmId);
        if (cancelled) count++;
      }
    }

    console.log(`[AlarmService] ✅ ${count} alarmes annulées pour ${relatedId}`);

    return count;
  }

  // ===========================
  // RDV - ALARMES
  // ===========================

  /**
   * Planifier alarmes pour un rendez-vous
   * - Alarme RDV: 10min avant
   * - Alarme SMS: Veille si RDV ≥3 jours
   */
  async scheduleRDVAlarms(rdv: {
    id: string;
    client_nom: string;
    date_rdv: string;
    heure_rdv: string;
    service: string;
  }): Promise<{ rdv: string | null; sms: string | null }> {
    try {
      // Parse date RDV
      const rdvDate = new Date(`${rdv.date_rdv}T${rdv.heure_rdv}`);
      const now = new Date();

      // Vérifier si RDV dans le futur
      if (rdvDate <= now) {
        console.log('[AlarmService] RDV déjà passé, pas d\'alarme');
        return { rdv: null, sms: null };
      }

      // 1. Alarme RDV (10min avant)
      const rdvAlarmTime = new Date(rdvDate.getTime() - 10 * 60 * 1000);

      let rdvAlarmId: string | null = null;

      if (rdvAlarmTime > now) {
        rdvAlarmId = await this.scheduleAlarm({
          type: 'rdv',
          relatedId: rdv.id,
          title: `RDV ${rdv.client_nom}`,
          message: `Rendez-vous dans 10 minutes - ${rdv.service}`,
          timestamp: rdvAlarmTime.getTime(),
          data: { rdvId: rdv.id, clientNom: rdv.client_nom },
        });
      }

      // 2. Alarme SMS (veille si RDV ≥3 jours)
      const daysUntilRDV = Math.ceil((rdvDate.getTime() - now.getTime()) / (24 * 3600 * 1000));

      let smsAlarmId: string | null = null;

      if (daysUntilRDV >= 3) {
        // SMS veille à 10h
        const smsDate = new Date(rdvDate);
        smsDate.setDate(smsDate.getDate() - 1);
        smsDate.setHours(10, 0, 0, 0);

        if (smsDate > now) {
          smsAlarmId = await this.scheduleAlarm({
            type: 'sms',
            relatedId: rdv.id,
            title: `Rappel SMS ${rdv.client_nom}`,
            message: `Envoyer SMS de rappel pour RDV demain`,
            timestamp: smsDate.getTime(),
            data: { rdvId: rdv.id, clientNom: rdv.client_nom },
          });
        }
      }

      console.log(`[AlarmService] ✅ Alarmes RDV planifiées pour ${rdv.client_nom}`);

      return { rdv: rdvAlarmId, sms: smsAlarmId };
    } catch (error) {
      console.error('[AlarmService] Error scheduling RDV alarms:', error);
      return { rdv: null, sms: null };
    }
  }

  /**
   * Annuler alarmes RDV (si RDV annulé ou terminé)
   */
  async cancelRDVAlarms(rdvId: string): Promise<number> {
    return await this.cancelAlarmsFor(rdvId);
  }

  // ===========================
  // COLIS - ALARMES
  // ===========================

  /**
   * Planifier alarme colis (J+4 après expédition)
   */
  async scheduleColisAlarm(colis: {
    id: string;
    numero_suivi: string;
    client_nom: string;
    date_expedition: string;
  }): Promise<string | null> {
    try {
      // Date expédition
      const expeditionDate = new Date(colis.date_expedition);

      // Alarme J+4 à 10h
      const alarmDate = new Date(expeditionDate);
      alarmDate.setDate(alarmDate.getDate() + 4);
      alarmDate.setHours(10, 0, 0, 0);

      const now = new Date();

      if (alarmDate <= now) {
        console.log('[AlarmService] Colis déjà J+4, pas d\'alarme');
        return null;
      }

      const alarmId = await this.scheduleAlarm({
        type: 'colis',
        relatedId: colis.id,
        title: `Colis ${colis.numero_suivi}`,
        message: `Vérifier suivi colis ${colis.client_nom} (J+4)`,
        timestamp: alarmDate.getTime(),
        data: { colisId: colis.id, numeroSuivi: colis.numero_suivi },
      });

      console.log(`[AlarmService] ✅ Alarme colis planifiée pour ${colis.numero_suivi}`);

      return alarmId;
    } catch (error) {
      console.error('[AlarmService] Error scheduling colis alarm:', error);
      return null;
    }
  }

  /**
   * Annuler alarme colis (si livré ou annulé)
   */
  async cancelColisAlarm(colisId: string): Promise<number> {
    return await this.cancelAlarmsFor(colisId, 'colis');
  }

  // ===========================
  // FACTURES - ALARMES
  // ===========================

  /**
   * Planifier alarme facture impayée (J+14)
   */
  async scheduleFactureAlarm(facture: {
    id: string;
    numero: string;
    client_nom: string;
    date_creation: string;
    montant: number;
  }): Promise<string | null> {
    try {
      // Date création
      const creationDate = new Date(facture.date_creation);

      // Alarme J+14 à 10h
      const alarmDate = new Date(creationDate);
      alarmDate.setDate(alarmDate.getDate() + 14);
      alarmDate.setHours(10, 0, 0, 0);

      const now = new Date();

      if (alarmDate <= now) {
        console.log('[AlarmService] Facture déjà J+14, pas d\'alarme');
        return null;
      }

      const alarmId = await this.scheduleAlarm({
        type: 'facture',
        relatedId: facture.id,
        title: `Facture ${facture.numero}`,
        message: `Relancer paiement ${facture.client_nom} (${facture.montant}€)`,
        timestamp: alarmDate.getTime(),
        data: { factureId: facture.id, numero: facture.numero, montant: facture.montant },
      });

      console.log(`[AlarmService] ✅ Alarme facture planifiée pour ${facture.numero}`);

      return alarmId;
    } catch (error) {
      console.error('[AlarmService] Error scheduling facture alarm:', error);
      return null;
    }
  }

  /**
   * Annuler alarme facture (si payée)
   */
  async cancelFactureAlarm(factureId: string): Promise<number> {
    return await this.cancelAlarmsFor(factureId, 'facture');
  }

  // ===========================
  // GESTION CACHE
  // ===========================

  /**
   * Lister toutes les alarmes planifiées
   */
  async listScheduledAlarms(): Promise<AlarmRecord[]> {
    const now = Date.now();

    const scheduled = Array.from(this.cache.values())
      .filter(record => record.status === 'scheduled' && record.timestamp > now)
      .sort((a, b) => a.timestamp - b.timestamp);

    return scheduled;
  }

  /**
   * Lister alarmes par type
   */
  async getAlarmsByType(type: AlarmRecord['type']): Promise<AlarmRecord[]> {
    const alarms = await this.listScheduledAlarms();
    return alarms.filter(a => a.type === type);
  }

  /**
   * Nettoyer alarmes passées
   */
  async cleanupExpiredAlarms(): Promise<number> {
    const now = Date.now();
    let count = 0;

    for (const [alarmId, record] of this.cache.entries()) {
      if (record.timestamp < now && record.status === 'scheduled') {
        record.status = 'triggered';
        this.cache.set(alarmId, record);
        count++;
      }
    }

    if (count > 0) {
      this.saveCacheToStorage();
      console.log(`[AlarmService] 🧹 ${count} alarmes nettoyées`);
    }

    return count;
  }

  /**
   * Charger cache depuis localStorage
   */
  private loadCacheFromStorage() {
    try {
      const cached = localStorageService.get<AlarmRecord[]>('superia_alarms_cache');
      if (cached) {
        cached.forEach(record => this.cache.set(record.id, record));
        console.log(`[AlarmService] ✅ ${cached.length} alarmes chargées depuis cache`);
      }
    } catch (error) {
      console.error('[AlarmService] Error loading cache:', error);
    }
  }

  /**
   * Sauvegarder cache dans localStorage
   */
  private saveCacheToStorage() {
    try {
      const records = Array.from(this.cache.values());
      localStorageService.set('superia_alarms_cache', records);
    } catch (error) {
      console.error('[AlarmService] Error saving cache:', error);
    }
  }

  // ===========================
  // STATISTIQUES
  // ===========================

  /**
   * Statistiques alarmes
   */
  async getStats(): Promise<{
    total: number;
    scheduled: number;
    triggered: number;
    cancelled: number;
    byType: Record<AlarmRecord['type'], number>;
  }> {
    const all = Array.from(this.cache.values());

    const stats = {
      total: all.length,
      scheduled: all.filter(a => a.status === 'scheduled').length,
      triggered: all.filter(a => a.status === 'triggered').length,
      cancelled: all.filter(a => a.status === 'cancelled').length,
      byType: {
        rdv: all.filter(a => a.type === 'rdv').length,
        sms: all.filter(a => a.type === 'sms').length,
        colis: all.filter(a => a.type === 'colis').length,
        facture: all.filter(a => a.type === 'facture').length,
        backup: all.filter(a => a.type === 'backup').length,
      },
    };

    return stats;
  }
}

export const alarmService = new AlarmService();
export default alarmService;
