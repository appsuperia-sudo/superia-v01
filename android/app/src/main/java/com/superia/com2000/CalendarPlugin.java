package com.superia.com2000;

import android.Manifest;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.database.Cursor;
import android.net.Uri;
import android.provider.CalendarContract;
import android.util.Log;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;

import java.util.TimeZone;

@CapacitorPlugin(
    name = "CalendarPlugin",
    permissions = {
        @Permission(strings = { Manifest.permission.READ_CALENDAR }, alias = "read"),
        @Permission(strings = { Manifest.permission.WRITE_CALENDAR }, alias = "write")
    }
)
public class CalendarPlugin extends Plugin {
    private static final String TAG = "CalendarPlugin";
    private static final String SUPERIA_CALENDAR_NAME = "SUPERIA";
    private static final String SUPERIA_CALENDAR_DISPLAY_NAME = "SUPERIA - Rendez-vous";

    @PluginMethod
    public void checkPermissions(PluginCall call) {
        Log.d(TAG, "📅 checkPermissions");

        boolean readGranted = getPermissionState("read") == com.getcapacitor.PermissionState.GRANTED;
        boolean writeGranted = getPermissionState("write") == com.getcapacitor.PermissionState.GRANTED;

        JSObject ret = new JSObject();
        ret.put("granted", readGranted && writeGranted);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestPermissions(PluginCall call) {
        Log.d(TAG, "📅 requestPermissions");

        if (getPermissionState("read") != com.getcapacitor.PermissionState.GRANTED ||
            getPermissionState("write") != com.getcapacitor.PermissionState.GRANTED) {
            requestAllPermissions(call, "permissionCallback");
        } else {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
        }
    }

    @PluginMethod
    public void permissionCallback(PluginCall call) {
        boolean granted = getPermissionState("read") == com.getcapacitor.PermissionState.GRANTED &&
                         getPermissionState("write") == com.getcapacitor.PermissionState.GRANTED;

        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void listCalendars(PluginCall call) {
        Log.d(TAG, "📅 listCalendars");

        try {
            ContentResolver cr = getContext().getContentResolver();
            Uri uri = CalendarContract.Calendars.CONTENT_URI;

            String[] projection = new String[] {
                CalendarContract.Calendars._ID,
                CalendarContract.Calendars.NAME,
                CalendarContract.Calendars.CALENDAR_DISPLAY_NAME,
                CalendarContract.Calendars.ACCOUNT_NAME,
                CalendarContract.Calendars.CALENDAR_COLOR,
                CalendarContract.Calendars.IS_PRIMARY
            };

            Cursor cursor = cr.query(uri, projection, null, null, null);
            JSArray calendars = new JSArray();

            if (cursor != null) {
                while (cursor.moveToNext()) {
                    JSObject calendar = new JSObject();
                    calendar.put("id", cursor.getString(0));
                    calendar.put("name", cursor.getString(1));
                    calendar.put("displayName", cursor.getString(2));
                    calendar.put("accountName", cursor.getString(3));
                    calendar.put("color", cursor.getInt(4));
                    calendar.put("isPrimary", cursor.getInt(5) == 1);
                    calendars.put(calendar);
                }
                cursor.close();
            }

            JSObject ret = new JSObject();
            ret.put("calendars", calendars);
            call.resolve(ret);

        } catch (Exception e) {
            Log.e(TAG, "❌ Error listCalendars", e);
            call.reject("Failed to list calendars", e);
        }
    }

    @PluginMethod
    public void getOrCreateSuperiaCalendar(PluginCall call) {
        Log.d(TAG, "📅 getOrCreateSuperiaCalendar");

        try {
            ContentResolver cr = getContext().getContentResolver();

            // Chercher calendrier existant
            Uri uri = CalendarContract.Calendars.CONTENT_URI;
            String[] projection = new String[] {
                CalendarContract.Calendars._ID,
                CalendarContract.Calendars.NAME,
                CalendarContract.Calendars.CALENDAR_DISPLAY_NAME,
                CalendarContract.Calendars.ACCOUNT_NAME,
                CalendarContract.Calendars.CALENDAR_COLOR
            };

            String selection = CalendarContract.Calendars.NAME + " = ?";
            String[] selectionArgs = new String[] { SUPERIA_CALENDAR_NAME };

            Cursor cursor = cr.query(uri, projection, selection, selectionArgs, null);

            if (cursor != null && cursor.moveToFirst()) {
                // Calendrier existe
                JSObject calendar = new JSObject();
                calendar.put("id", cursor.getString(0));
                calendar.put("name", cursor.getString(1));
                calendar.put("displayName", cursor.getString(2));
                calendar.put("accountName", cursor.getString(3));
                calendar.put("color", cursor.getInt(4));
                cursor.close();

                JSObject ret = new JSObject();
                ret.put("calendar", calendar);
                call.resolve(ret);
                return;
            }

            if (cursor != null) cursor.close();

            // Créer nouveau calendrier SUPERIA
            ContentValues values = new ContentValues();
            values.put(CalendarContract.Calendars.ACCOUNT_NAME, "SUPERIA_LOCAL");
            values.put(CalendarContract.Calendars.ACCOUNT_TYPE, CalendarContract.ACCOUNT_TYPE_LOCAL);
            values.put(CalendarContract.Calendars.NAME, SUPERIA_CALENDAR_NAME);
            values.put(CalendarContract.Calendars.CALENDAR_DISPLAY_NAME, SUPERIA_CALENDAR_DISPLAY_NAME);
            values.put(CalendarContract.Calendars.CALENDAR_COLOR, 0xFF8B5CF6); // Violet
            values.put(CalendarContract.Calendars.CALENDAR_ACCESS_LEVEL, CalendarContract.Calendars.CAL_ACCESS_OWNER);
            values.put(CalendarContract.Calendars.OWNER_ACCOUNT, "SUPERIA");
            values.put(CalendarContract.Calendars.CALENDAR_TIME_ZONE, TimeZone.getDefault().getID());
            values.put(CalendarContract.Calendars.SYNC_EVENTS, 1);
            values.put(CalendarContract.Calendars.VISIBLE, 1);

            Uri calendarUri = cr.insert(CalendarContract.Calendars.CONTENT_URI, values);
            long calendarId = Long.parseLong(calendarUri.getLastPathSegment());

            Log.d(TAG, "✅ Calendrier SUPERIA créé: " + calendarId);

            JSObject calendar = new JSObject();
            calendar.put("id", String.valueOf(calendarId));
            calendar.put("name", SUPERIA_CALENDAR_NAME);
            calendar.put("displayName", SUPERIA_CALENDAR_DISPLAY_NAME);
            calendar.put("accountName", "SUPERIA_LOCAL");
            calendar.put("color", 0xFF8B5CF6);

            JSObject ret = new JSObject();
            ret.put("calendar", calendar);
            call.resolve(ret);

        } catch (Exception e) {
            Log.e(TAG, "❌ Error getOrCreateSuperiaCalendar", e);
            call.reject("Failed to get/create SUPERIA calendar", e);
        }
    }

    @PluginMethod
    public void createEvent(PluginCall call) {
        Log.d(TAG, "📅 createEvent");

        try {
            JSObject event = call.getObject("event");
            String calendarId = call.getString("calendarId");

            if (calendarId == null) {
                // Utiliser calendrier SUPERIA par défaut
                // TODO: récupérer ID calendrier SUPERIA
                call.reject("Calendar ID required");
                return;
            }

            ContentResolver cr = getContext().getContentResolver();
            ContentValues values = new ContentValues();

            values.put(CalendarContract.Events.DTSTART, event.getLong("startDate"));
            values.put(CalendarContract.Events.DTEND, event.getLong("endDate"));
            values.put(CalendarContract.Events.TITLE, event.getString("title"));
            values.put(CalendarContract.Events.DESCRIPTION, event.getString("description", ""));
            values.put(CalendarContract.Events.EVENT_LOCATION, event.getString("location", ""));
            values.put(CalendarContract.Events.CALENDAR_ID, calendarId);
            values.put(CalendarContract.Events.EVENT_TIMEZONE, TimeZone.getDefault().getID());
            values.put(CalendarContract.Events.ALL_DAY, event.getBoolean("allDay", false) ? 1 : 0);

            Uri eventUri = cr.insert(CalendarContract.Events.CONTENT_URI, values);
            long eventId = Long.parseLong(eventUri.getLastPathSegment());

            Log.d(TAG, "✅ Événement créé: " + eventId);

            JSObject ret = new JSObject();
            ret.put("eventId", String.valueOf(eventId));
            call.resolve(ret);

        } catch (Exception e) {
            Log.e(TAG, "❌ Error createEvent", e);
            call.reject("Failed to create event", e);
        }
    }

    @PluginMethod
    public void updateEvent(PluginCall call) {
        Log.d(TAG, "📅 updateEvent");

        try {
            String eventId = call.getString("eventId");
            JSObject event = call.getObject("event");

            ContentResolver cr = getContext().getContentResolver();
            ContentValues values = new ContentValues();

            if (event.has("startDate")) values.put(CalendarContract.Events.DTSTART, event.getLong("startDate"));
            if (event.has("endDate")) values.put(CalendarContract.Events.DTEND, event.getLong("endDate"));
            if (event.has("title")) values.put(CalendarContract.Events.TITLE, event.getString("title"));
            if (event.has("description")) values.put(CalendarContract.Events.DESCRIPTION, event.getString("description"));
            if (event.has("location")) values.put(CalendarContract.Events.EVENT_LOCATION, event.getString("location"));

            Uri updateUri = ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, Long.parseLong(eventId));
            int rows = cr.update(updateUri, values, null, null);

            Log.d(TAG, "✅ Événement mis à jour: " + eventId + " (" + rows + " rows)");

            JSObject ret = new JSObject();
            ret.put("success", rows > 0);
            call.resolve(ret);

        } catch (Exception e) {
            Log.e(TAG, "❌ Error updateEvent", e);
            call.reject("Failed to update event", e);
        }
    }

    @PluginMethod
    public void deleteEvent(PluginCall call) {
        Log.d(TAG, "📅 deleteEvent");

        try {
            String eventId = call.getString("eventId");

            ContentResolver cr = getContext().getContentResolver();
            Uri deleteUri = ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, Long.parseLong(eventId));
            int rows = cr.delete(deleteUri, null, null);

            Log.d(TAG, "✅ Événement supprimé: " + eventId + " (" + rows + " rows)");

            JSObject ret = new JSObject();
            ret.put("success", rows > 0);
            call.resolve(ret);

        } catch (Exception e) {
            Log.e(TAG, "❌ Error deleteEvent", e);
            call.reject("Failed to delete event", e);
        }
    }

    @PluginMethod
    public void getEvents(PluginCall call) {
        Log.d(TAG, "📅 getEvents");

        try {
            String calendarId = call.getString("calendarId");
            Long startDate = call.getLong("startDate");
            Long endDate = call.getLong("endDate");

            ContentResolver cr = getContext().getContentResolver();
            Uri uri = CalendarContract.Events.CONTENT_URI;

            String[] projection = new String[] {
                CalendarContract.Events._ID,
                CalendarContract.Events.TITLE,
                CalendarContract.Events.DESCRIPTION,
                CalendarContract.Events.EVENT_LOCATION,
                CalendarContract.Events.DTSTART,
                CalendarContract.Events.DTEND,
                CalendarContract.Events.ALL_DAY
            };

            String selection = CalendarContract.Events.CALENDAR_ID + " = ? AND " +
                              CalendarContract.Events.DTSTART + " >= ? AND " +
                              CalendarContract.Events.DTSTART + " <= ?";
            String[] selectionArgs = new String[] {
                calendarId,
                String.valueOf(startDate),
                String.valueOf(endDate)
            };

            Cursor cursor = cr.query(uri, projection, selection, selectionArgs, CalendarContract.Events.DTSTART + " ASC");
            JSArray events = new JSArray();

            if (cursor != null) {
                while (cursor.moveToNext()) {
                    JSObject event = new JSObject();
                    event.put("id", cursor.getString(0));
                    event.put("title", cursor.getString(1));
                    event.put("description", cursor.getString(2));
                    event.put("location", cursor.getString(3));
                    event.put("startDate", cursor.getLong(4));
                    event.put("endDate", cursor.getLong(5));
                    event.put("allDay", cursor.getInt(6) == 1);
                    events.put(event);
                }
                cursor.close();
            }

            Log.d(TAG, "✅ " + events.length() + " événements trouvés");

            JSObject ret = new JSObject();
            ret.put("events", events);
            call.resolve(ret);

        } catch (Exception e) {
            Log.e(TAG, "❌ Error getEvents", e);
            call.reject("Failed to get events", e);
        }
    }

    @PluginMethod
    public void getEventById(PluginCall call) {
        Log.d(TAG, "📅 getEventById");

        try {
            String eventId = call.getString("eventId");

            ContentResolver cr = getContext().getContentResolver();
            Uri uri = ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, Long.parseLong(eventId));

            String[] projection = new String[] {
                CalendarContract.Events._ID,
                CalendarContract.Events.TITLE,
                CalendarContract.Events.DESCRIPTION,
                CalendarContract.Events.EVENT_LOCATION,
                CalendarContract.Events.DTSTART,
                CalendarContract.Events.DTEND,
                CalendarContract.Events.ALL_DAY
            };

            Cursor cursor = cr.query(uri, projection, null, null, null);

            if (cursor != null && cursor.moveToFirst()) {
                JSObject event = new JSObject();
                event.put("id", cursor.getString(0));
                event.put("title", cursor.getString(1));
                event.put("description", cursor.getString(2));
                event.put("location", cursor.getString(3));
                event.put("startDate", cursor.getLong(4));
                event.put("endDate", cursor.getLong(5));
                event.put("allDay", cursor.getInt(6) == 1);
                cursor.close();

                JSObject ret = new JSObject();
                ret.put("event", event);
                call.resolve(ret);
                return;
            }

            if (cursor != null) cursor.close();

            JSObject ret = new JSObject();
            ret.put("event", JSObject.NULL);
            call.resolve(ret);

        } catch (Exception e) {
            Log.e(TAG, "❌ Error getEventById", e);
            call.reject("Failed to get event", e);
        }
    }
}
