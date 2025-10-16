/**
 * 📅 CALENDAR PLUGIN - Capacitor
 *
 * Accès natif au calendrier Android
 * - Créer calendrier "SUPERIA"
 * - CRUD événements
 * - Sync bidirectionnelle
 */

import { registerPlugin } from '@capacitor/core';

export interface CalendarEvent {
  id?: string;
  title: string;
  description?: string;
  location?: string;
  startDate: number; // timestamp
  endDate: number;
  allDay?: boolean;
  calendarId?: string;
}

export interface Calendar {
  id: string;
  name: string;
  displayName: string;
  accountName: string;
  color?: string;
  isPrimary?: boolean;
}

export interface CalendarPlugin {
  /**
   * Vérifier permission calendrier
   */
  checkPermissions(): Promise<{ granted: boolean }>;

  /**
   * Demander permission calendrier
   */
  requestPermissions(): Promise<{ granted: boolean }>;

  /**
   * Lister tous les calendriers
   */
  listCalendars(): Promise<{ calendars: Calendar[] }>;

  /**
   * Trouver ou créer calendrier "SUPERIA"
   */
  getOrCreateSuperiaCalendar(): Promise<{ calendar: Calendar }>;

  /**
   * Créer un événement
   */
  createEvent(options: {
    event: CalendarEvent;
    calendarId?: string;
  }): Promise<{ eventId: string }>;

  /**
   * Mettre à jour un événement
   */
  updateEvent(options: {
    eventId: string;
    event: CalendarEvent;
  }): Promise<{ success: boolean }>;

  /**
   * Supprimer un événement
   */
  deleteEvent(options: {
    eventId: string;
  }): Promise<{ success: boolean }>;

  /**
   * Lire événements d'un calendrier
   */
  getEvents(options: {
    calendarId: string;
    startDate: number;
    endDate: number;
  }): Promise<{ events: CalendarEvent[] }>;

  /**
   * Lire un événement par ID
   */
  getEventById(options: {
    eventId: string;
  }): Promise<{ event: CalendarEvent | null }>;
}

const CalendarPluginNative = registerPlugin<CalendarPlugin>('CalendarPlugin', {
  web: () => import('./CalendarPluginWeb').then(m => new m.CalendarPluginWeb()),
});

export default CalendarPluginNative;
