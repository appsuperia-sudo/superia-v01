/**
 * 📅 CALENDAR PLUGIN WEB - Mock
 */

import type { CalendarPlugin, CalendarEvent, Calendar } from './CalendarPlugin';

export class CalendarPluginWeb implements CalendarPlugin {
  private mockCalendar: Calendar = {
    id: 'superia-web-1',
    name: 'SUPERIA',
    displayName: 'SUPERIA - Rendez-vous',
    accountName: 'local',
    color: '#8B5CF6',
    isPrimary: false
  };

  private mockEvents: Map<string, CalendarEvent> = new Map();

  async checkPermissions(): Promise<{ granted: boolean }> {
    console.log('[CalendarPlugin Web] checkPermissions');
    return { granted: true };
  }

  async requestPermissions(): Promise<{ granted: boolean }> {
    console.log('[CalendarPlugin Web] requestPermissions');
    return { granted: true };
  }

  async listCalendars(): Promise<{ calendars: Calendar[] }> {
    console.log('[CalendarPlugin Web] listCalendars');
    return {
      calendars: [
        this.mockCalendar,
        {
          id: 'primary',
          name: 'Primary',
          displayName: 'Calendrier principal',
          accountName: 'user@gmail.com',
          isPrimary: true
        }
      ]
    };
  }

  async getOrCreateSuperiaCalendar(): Promise<{ calendar: Calendar }> {
    console.log('[CalendarPlugin Web] getOrCreateSuperiaCalendar');
    return { calendar: this.mockCalendar };
  }

  async createEvent(options: {
    event: CalendarEvent;
    calendarId?: string;
  }): Promise<{ eventId: string }> {
    const eventId = `web-event-${Date.now()}`;
    const event = { ...options.event, id: eventId };
    this.mockEvents.set(eventId, event);

    console.log('[CalendarPlugin Web] createEvent', event);
    return { eventId };
  }

  async updateEvent(options: {
    eventId: string;
    event: CalendarEvent;
  }): Promise<{ success: boolean }> {
    const existing = this.mockEvents.get(options.eventId);
    if (existing) {
      this.mockEvents.set(options.eventId, { ...existing, ...options.event });
      console.log('[CalendarPlugin Web] updateEvent', options.eventId);
      return { success: true };
    }
    return { success: false };
  }

  async deleteEvent(options: {
    eventId: string;
  }): Promise<{ success: boolean }> {
    const deleted = this.mockEvents.delete(options.eventId);
    console.log('[CalendarPlugin Web] deleteEvent', options.eventId, deleted);
    return { success: deleted };
  }

  async getEvents(options: {
    calendarId: string;
    startDate: number;
    endDate: number;
  }): Promise<{ events: CalendarEvent[] }> {
    const events = Array.from(this.mockEvents.values()).filter(
      e => e.startDate >= options.startDate && e.startDate <= options.endDate
    );
    console.log('[CalendarPlugin Web] getEvents', events.length);
    return { events };
  }

  async getEventById(options: {
    eventId: string;
  }): Promise<{ event: CalendarEvent | null }> {
    const event = this.mockEvents.get(options.eventId) || null;
    console.log('[CalendarPlugin Web] getEventById', options.eventId, event);
    return { event };
  }
}
