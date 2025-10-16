package com.superia.com2000;

import android.Manifest;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.provider.Settings;
import android.util.Log;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;

import org.json.JSONException;
import org.json.JSONObject;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONException;

@CapacitorPlugin(name = "AlarmPlugin")
public class AlarmPlugin extends Plugin {
    private static final String TAG = "AlarmPlugin";
    private static final String PREFS_NAME = "AlarmPlugin";
    private static final String ALARMS_KEY = "alarms";

    @PluginMethod
    public void checkExactAlarmPermission(PluginCall call) {
        Log.d(TAG, "⏰ checkExactAlarmPermission");

        boolean granted = true;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            AlarmManager alarmManager = (AlarmManager) getContext().getSystemService(Context.ALARM_SERVICE);
            granted = alarmManager != null && alarmManager.canScheduleExactAlarms();
        }

        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestExactAlarmPermission(PluginCall call) {
        Log.d(TAG, "⏰ requestExactAlarmPermission");

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            AlarmManager alarmManager = (AlarmManager) getContext().getSystemService(Context.ALARM_SERVICE);

            if (alarmManager != null && !alarmManager.canScheduleExactAlarms()) {
                // Ouvrir les paramètres système pour autoriser alarmes exactes
                Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM);
                getActivity().startActivity(intent);

                // Note: On ne peut pas savoir immédiatement si permission accordée
                // L'utilisateur doit revenir dans l'app et re-check
                JSObject ret = new JSObject();
                ret.put("granted", false);
                call.resolve(ret);
                return;
            }
        }

        JSObject ret = new JSObject();
        ret.put("granted", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void scheduleAlarm(PluginCall call) {
        Log.d(TAG, "⏰ scheduleAlarm");

        try {
            String id = call.getString("id");
            String title = call.getString("title");
            String message = call.getString("message");
            Long timestamp = call.getLong("timestamp");
            JSObject data = call.getObject("data");

            if (id == null || title == null || message == null || timestamp == null) {
                call.reject("Missing required fields");
                return;
            }

            // Vérifier permission
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                AlarmManager alarmManager = (AlarmManager) getContext().getSystemService(Context.ALARM_SERVICE);
                if (alarmManager != null && !alarmManager.canScheduleExactAlarms()) {
                    call.reject("SCHEDULE_EXACT_ALARM permission not granted");
                    return;
                }
            }

            // Créer Intent pour AlarmReceiver
            Intent intent = new Intent(getContext(), AlarmReceiver.class);
            intent.putExtra("id", id);
            intent.putExtra("title", title);
            intent.putExtra("message", message);
            if (data != null) {
                intent.putExtra("data", data.toString());
            }

            // PendingIntent avec ID unique
            int requestCode = id.hashCode();
            PendingIntent pendingIntent = PendingIntent.getBroadcast(
                getContext(),
                requestCode,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            // Planifier alarme exacte
            AlarmManager alarmManager = (AlarmManager) getContext().getSystemService(Context.ALARM_SERVICE);
            if (alarmManager != null) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    alarmManager.setExactAndAllowWhileIdle(
                        AlarmManager.RTC_WAKEUP,
                        timestamp,
                        pendingIntent
                    );
                } else {
                    alarmManager.setExact(
                        AlarmManager.RTC_WAKEUP,
                        timestamp,
                        pendingIntent
                    );
                }

                Log.d(TAG, "✅ Alarme planifiée: " + id + " à " + timestamp);

                // Sauvegarder dans SharedPreferences
                saveAlarm(call.getData());

                JSObject ret = new JSObject();
                ret.put("success", true);
                call.resolve(ret);
            } else {
                call.reject("AlarmManager not available");
            }

        } catch (Exception e) {
            Log.e(TAG, "❌ Error scheduleAlarm", e);
            call.reject("Failed to schedule alarm", e);
        }
    }

    @PluginMethod
    public void cancelAlarm(PluginCall call) {
        Log.d(TAG, "⏰ cancelAlarm");

        try {
            String id = call.getString("id");
            if (id == null) {
                call.reject("Alarm ID required");
                return;
            }

            Intent intent = new Intent(getContext(), AlarmReceiver.class);
            int requestCode = id.hashCode();

            PendingIntent pendingIntent = PendingIntent.getBroadcast(
                getContext(),
                requestCode,
                intent,
                PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE
            );

            if (pendingIntent != null) {
                AlarmManager alarmManager = (AlarmManager) getContext().getSystemService(Context.ALARM_SERVICE);
                if (alarmManager != null) {
                    alarmManager.cancel(pendingIntent);
                    pendingIntent.cancel();

                    Log.d(TAG, "✅ Alarme annulée: " + id);

                    // Retirer de SharedPreferences
                    removeAlarm(id);

                    JSObject ret = new JSObject();
                    ret.put("success", true);
                    call.resolve(ret);
                    return;
                }
            }

            JSObject ret = new JSObject();
            ret.put("success", false);
            call.resolve(ret);

        } catch (Exception e) {
            Log.e(TAG, "❌ Error cancelAlarm", e);
            call.reject("Failed to cancel alarm", e);
        }
    }

    @PluginMethod
    public void cancelAllAlarms(PluginCall call) {
        Log.d(TAG, "⏰ cancelAllAlarms");

        try {
            JSArray alarms = loadAlarms();
            int count = 0;

            for (int i = 0; i < alarms.length(); i++) {
                JSObject alarm = JSObject.fromJSONObject(alarms.getJSONObject(i));
                String id = alarm.getString("id");

                if (id != null) {
                    Intent intent = new Intent(getContext(), AlarmReceiver.class);
                    int requestCode = id.hashCode();

                    PendingIntent pendingIntent = PendingIntent.getBroadcast(
                        getContext(),
                        requestCode,
                        intent,
                        PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE
                    );

                    if (pendingIntent != null) {
                        AlarmManager alarmManager = (AlarmManager) getContext().getSystemService(Context.ALARM_SERVICE);
                        if (alarmManager != null) {
                            alarmManager.cancel(pendingIntent);
                            pendingIntent.cancel();
                            count++;
                        }
                    }
                }
            }

            // Clear SharedPreferences
            getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .remove(ALARMS_KEY)
                .apply();

            Log.d(TAG, "✅ " + count + " alarmes annulées");

            JSObject ret = new JSObject();
            ret.put("success", true);
            ret.put("count", count);
            call.resolve(ret);

        } catch (Exception e) {
            Log.e(TAG, "❌ Error cancelAllAlarms", e);
            call.reject("Failed to cancel all alarms", e);
        }
    }

    @PluginMethod
    public void listAlarms(PluginCall call) {
        Log.d(TAG, "⏰ listAlarms");

        try {
            JSArray alarms = loadAlarms();

            JSObject ret = new JSObject();
            ret.put("alarms", alarms);
            call.resolve(ret);

        } catch (Exception e) {
            Log.e(TAG, "❌ Error listAlarms", e);
            call.reject("Failed to list alarms", e);
        }
    }

    /**
     * Sauvegarder alarme dans SharedPreferences
     */
    private void saveAlarm(JSObject alarmData) {
        try {
            JSArray alarms = loadAlarms();
            alarms.put(alarmData);

            getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .putString(ALARMS_KEY, alarms.toString())
                .apply();

        } catch (Exception e) {
            Log.e(TAG, "Error saving alarm", e);
        }
    }

    /**
     * Retirer alarme de SharedPreferences
     */
    private void removeAlarm(String id) {
        try {
            JSArray alarms = loadAlarms();
            JSArray updated = new JSArray();

            for (int i = 0; i < alarms.length(); i++) {
                JSObject alarm = JSObject.fromJSONObject(alarms.getJSONObject(i));
                if (!id.equals(alarm.getString("id"))) {
                    updated.put(alarm);
                }
            }

            getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .putString(ALARMS_KEY, updated.toString())
                .apply();

        } catch (Exception e) {
            Log.e(TAG, "Error removing alarm", e);
        }
    }

    /**
     * Charger alarmes depuis SharedPreferences
     */
    private JSArray loadAlarms() {
        try {
            String json = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .getString(ALARMS_KEY, "[]");
            return new JSArray(json);
        } catch (JSONException e) {
            Log.e(TAG, "Error loading alarms", e);
            return new JSArray();
        }
    }
}
