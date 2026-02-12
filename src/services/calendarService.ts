/**
 * 📅 CALENDAR SERVICE
 *
 * Gestion des rendez-vous dans le calendrier
 * - Sync automatique RDV Supabase ↔ Calendrier
 * - Support Google Calendar + Android natif
 * - Création événements auto
 */

import { localStorageService } from '@/services/localStorageService';
import CalendarPlugin, { type CalendarEvent, type Calendar } from '@/plugins/CalendarPlugin';
import { Capacitor } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';

export interface RDV {
  id: string;
  client_id: string;
  client_nom: string;
  date: string; // ISO date
  heure: string; // HH:mm
  duree_minutes: number;
  service: string;
  adresse?: string;
  statut: 'confirme' | 'en_attente' | 'annule' | 'termine';
  calendar_event_id?: string;
}

export interface CalendarSettings {
  enabled: boolean;
  calendarType: 'google' | 'android' | 'both';
  autoCreateEvents: boolean;
  reminderMinutes: number;
  superiaCalendarId?: string;
}

class CalendarService {
  private isNative: boolean = false;
  private settings: CalendarSettings = {
    enabled: true,
    calendarType: 'both',
    autoCreateEvents: true,
    reminderMinutes: 10,
  };
  private superiaCalendar: Calendar | null = null;

  constructor() {
    this.isNative = Capacitor.isNativePlatform();
    console.log('[CalendarService] Mode:', this.isNative ? 'NATIVE' : 'WEB');
    this.loadSettings();
  }

  // ===========================
  // CONFIGURATION
  // ===========================

  private loadSettings() {
    const saved = localStorageService.get<Partial<CalendarSettings>>('superia_calendar_settings');
    if (saved) {
      this.settings = { ...this.settings, ...saved };
    }
  }

  saveSettings(settings: Partial<CalendarSettings>) {
    this.settings = { ...this.settings, ...settings };
    localStorageService.set('superia_calendar_settings', this.settings);
    console.log('[CalendarService] Settings saved:', this.settings);
  }

  getSettings(): CalendarSettings {
    return { ...this.settings };
  }

  // ===========================
  // PERMISSIONS
  // ===========================

  async checkPermissions(): Promise<boolean> {
    if (!this.isNative) return true;

    try {
      const { granted } = await CalendarPlugin.checkPermissions();
      console.log('[CalendarService] Permissions:', granted ? '✅' : '❌');
      return granted;
    } catch (error) {
      console.error('[CalendarService] Error checking permissions:', error);
      return false;
    }
  }

  async requestPermissions(): Promise<boolean> {
    if (!this.isNative) return true;

    try {
      const { granted } = await CalendarPlugin.requestPermissions();
      console.log('[CalendarService] Permissions requested:', granted ? '✅' : '❌');
      return granted;
    } catch (error) {
      console.error('[CalendarService] Error requesting permissions:', error);
      return false;
    }
  }

  // ===========================
  // CALENDRIER SUPERIA
  // ===========================

  async initSuperiaCalendar(): Promise<Calendar | null> {
    if (!this.isNative) return null;
    if (!this.settings.enabled) return null;

    try {
      const hasPermission = await this.checkPermissions();
      if (!hasPermission) {
        const granted = await this.requestPermissions();
        if (!granted) {
          console.error('[CalendarService] Permission refusée');
          return null;
        }
      }

      const { calendar } = await CalendarPlugin.getOrCreateSuperiaCalendar();
      this.superiaCalendar = calendar;
      this.settings.superiaCalendarId = calendar.id;
      this.saveSettings(this.settings);

      console.log('[CalendarService] ✅ Calendrier SUPERIA prêt:', calendar.id);
      return calendar;
    } catch (error) {
      console.error('[CalendarService] Error init calendar:', error);
      return null;
    }
  }

  async getSuperiaCalendar(): Promise<Calendar | null> {
    if (this.superiaCalendar) return this.superiaCalendar;
    return await this.initSuperiaCalendar();
  }

  // ===========================
  // GESTION ÉVÉNEMENTS
  // ===========================

  async createEventFromRDV(rdv: RDV): Promise<string | null> {
    if (!this.isNative) {
      console.log('[CalendarService] Mode web, simulation création événement');
      return `web-event-${rdv.id}`;
    }

    if (!this.settings.enabled || !this.settings.autoCreateEvents) {
      console.log('[CalendarService] Création auto désactivée');
      return null;
    }

    try {
      const calendar = await this.getSuperiaCalendar();
      if (!calendar) {
        console.error('[CalendarService] Calendrier SUPERIA non disponible');
        return null;
      }

      // Parser date + heure
      const dateStr = `${rdv.date}T${rdv.heure}:00`;
      const startDate = new Date(dateStr);
      const endDate = new Date(startDate.getTime() + rdv.duree_minutes * 60000);

      const event: CalendarEvent = {
        title: `RDV ${rdv.client_nom}`,
        description: `Service: ${rdv.service}\nStatut: ${rdv.statut}`,
        location: rdv.adresse || '',
        startDate: startDate.getTime(),
        endDate: endDate.getTime(),
        allDay: false,
      };

      const { eventId } = await CalendarPlugin.createEvent({
        event,
        calendarId: calendar.id,
      });

      console.log('[CalendarService] ✅ Événement créé:', eventId);

      // Sauvegarder eventId dans RDV Supabase
      await this.linkEventToRDV(rdv.id, eventId);

      return eventId;
    } catch (error) {
      console.error('[CalendarService] Error creating event:', error);
      return null;
    }
  }

  async updateEventFromRDV(rdv: RDV): Promise<boolean> {
    if (!this.isNative || !rdv.calendar_event_id) return false;

    try {
      const dateStr = `${rdv.date}T${rdv.heure}:00`;
      const startDate = new Date(dateStr);
      const endDate = new Date(startDate.getTime() + rdv.duree_minutes * 60000);

      const event: CalendarEvent = {
        title: `RDV ${rdv.client_nom}`,
        description: `Service: ${rdv.service}\nStatut: ${rdv.statut}`,
        location: rdv.adresse || '',
        startDate: startDate.getTime(),
        endDate: endDate.getTime(),
      };

      const { success } = await CalendarPlugin.updateEvent({
        eventId: rdv.calendar_event_id,
        event,
      });

      console.log('[CalendarService] Événement mis à jour:', success ? '✅' : '❌');
      return success;
    } catch (error) {
      console.error('[CalendarService] Error updating event:', error);
      return false;
    }
  }

  async deleteEventFromRDV(rdv: RDV): Promise<boolean> {
    if (!this.isNative || !rdv.calendar_event_id) return false;

    try {
      const { success } = await CalendarPlugin.deleteEvent({
        eventId: rdv.calendar_event_id,
      });

      console.log('[CalendarService] Événement supprimé:', success ? '✅' : '❌');

      if (success) {
        // Retirer lien Supabase
        await this.linkEventToRDV(rdv.id, null);
      }

      return success;
    } catch (error) {
      console.error('[CalendarService] Error deleting event:', error);
      return false;
    }
  }

  // ===========================
  // SYNC SUPABASE
  // ===========================

  private async linkEventToRDV(rdvId: string, eventId: string | null) {
    try {
      // TODO: Créer table 'rdv' dans Supabase si n'existe pas
      // Pour l'instant, stockage localStorage
      const key = `rdv_event_${rdvId}`;
      if (eventId) {
        localStorageService.set(key, eventId);
      } else {
        localStorageService.remove(key);
      }
    } catch (error) {
      console.error('[CalendarService] Error linking event:', error);
    }
  }

  async syncAllRDV(): Promise<{ synced: number; errors: number }> {
    console.log('[CalendarService] 🔄 Synchronisation tous RDV...');

    if (!this.isNative || !this.settings.enabled) {
      return { synced: 0, errors: 0 };
    }

    try {
      // Récupérer tous RDV actifs depuis Supabase
      // TODO: Créer table rdv si n'existe pas
      // Pour l'instant, utiliser Planning mock data

      let synced = 0;
      let errors = 0;

      // const rdvs = await getRDVFromSupabase();
      // for (const rdv of rdvs) {
      //   if (!rdv.calendar_event_id && rdv.statut !== 'annule') {
      //     const eventId = await this.createEventFromRDV(rdv);
      //     if (eventId) synced++;
      //     else errors++;
      //   }
      // }

      console.log('[CalendarService] ✅ Sync terminée:', { synced, errors });
      return { synced, errors };
    } catch (error) {
      console.error('[CalendarService] Error syncing RDV:', error);
      return { synced: 0, errors: 1 };
    }
  }

  // ===========================
  // LECTURE ÉVÉNEMENTS
  // ===========================

  async getEventsForMonth(year: number, month: number): Promise<CalendarEvent[]> {
    if (!this.isNative) return [];

    try {
      const calendar = await this.getSuperiaCalendar();
      if (!calendar) return [];

      const startDate = new Date(year, month, 1).getTime();
      const endDate = new Date(year, month + 1, 0, 23, 59, 59).getTime();

      const { events } = await CalendarPlugin.getEvents({
        calendarId: calendar.id,
        startDate,
        endDate,
      });

      console.log(`[CalendarService] ${events.length} événements en ${month + 1}/${year}`);
      return events;
    } catch (error) {
      console.error('[CalendarService] Error getting events:', error);
      return [];
    }
  }

  async getEventById(eventId: string): Promise<CalendarEvent | null> {
    if (!this.isNative) return null;

    try {
      const { event } = await CalendarPlugin.getEventById({ eventId });
      return event;
    } catch (error) {
      console.error('[CalendarService] Error getting event:', error);
      return null;
    }
  }
}

export const calendarService = new CalendarService();
export default calendarService;
