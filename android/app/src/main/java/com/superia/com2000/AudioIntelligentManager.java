package com.superia.com2000;

import android.content.Context;
import android.content.SharedPreferences;
import android.media.AudioManager;
import android.util.Log;

import org.json.JSONException;
import org.json.JSONObject;

import java.util.Calendar;

/**
 * 🔊 AUDIO INTELLIGENT MANAGER
 *
 * Helper statique pour gestion audio intelligente
 * Peut être appelé depuis BroadcastReceivers
 *
 * Logique:
 * - Heures ouvrables: 9h-19h Lun-Ven (marge 10min avant, 5min après)
 * - Si téléphone silencieux pendant heures ouvrables → Force volume MAX
 * - Restaure après appel
 */
public class AudioIntelligentManager {
    private static final String TAG = "AudioIntelligentManager";
    private static final String PREFS_NAME = "AudioIntelligentPrefs";
    private static final String KEY_ENABLED = "enabled";
    private static final String KEY_SAVED_SETTINGS = "saved_settings";
    private static final String KEY_IS_FORCED = "is_forced";

    // Configuration heures ouvrables
    private static final int START_HOUR = 9;
    private static final int END_HOUR = 19;
    private static final int MARGIN_BEFORE_MIN = 10;
    private static final int MARGIN_AFTER_MIN = 5;

    /**
     * Vérifier si on est en heures ouvrables
     */
    public static boolean isBusinessHours() {
        Calendar now = Calendar.getInstance();

        // Vérifier jour de la semaine (1 = Dimanche, 2 = Lundi, etc.)
        int dayOfWeek = now.get(Calendar.DAY_OF_WEEK);

        // Lundi-Vendredi = 2-6
        if (dayOfWeek < Calendar.MONDAY || dayOfWeek > Calendar.FRIDAY) {
            return false;
        }

        // Heure et minute actuelles
        int hour = now.get(Calendar.HOUR_OF_DAY);
        int minute = now.get(Calendar.MINUTE);

        // Convertir en minutes depuis minuit
        int currentMinutes = hour * 60 + minute;

        // Heures ouvrables avec marges
        int startMinutes = START_HOUR * 60 - MARGIN_BEFORE_MIN; // 8h50
        int endMinutes = END_HOUR * 60 + MARGIN_AFTER_MIN; // 19h05

        boolean inRange = currentMinutes >= startMinutes && currentMinutes <= endMinutes;

        Log.d(TAG, String.format("Business hours check: %02d:%02d = %b (range: %02d:%02d - %02d:%02d)",
            hour, minute, inRange,
            startMinutes / 60, startMinutes % 60,
            endMinutes / 60, endMinutes % 60));

        return inRange;
    }

    /**
     * Vérifier si téléphone en mode silencieux
     */
    public static boolean isSilent(Context context) {
        AudioManager audioManager = (AudioManager) context.getSystemService(Context.AUDIO_SERVICE);

        if (audioManager == null) return false;

        int ringerMode = audioManager.getRingerMode();

        return ringerMode == AudioManager.RINGER_MODE_SILENT ||
               ringerMode == AudioManager.RINGER_MODE_VIBRATE;
    }

    /**
     * Gérer appel entrant (RINGING)
     * Force volume MAX si heures ouvrables + téléphone silencieux
     */
    public static boolean handleIncomingCall(Context context) {
        Log.d(TAG, "🔊 handleIncomingCall");

        // Vérifier si service activé
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        boolean enabled = prefs.getBoolean(KEY_ENABLED, true);

        if (!enabled) {
            Log.d(TAG, "Service désactivé");
            return false;
        }

        // Vérifier heures ouvrables
        if (!isBusinessHours()) {
            Log.d(TAG, "Hors heures ouvrables, pas de modification");
            return false;
        }

        // Vérifier si téléphone silencieux
        if (!isSilent(context)) {
            Log.d(TAG, "Téléphone déjà sonore, pas de modification");
            return false;
        }

        // Sauvegarder paramètres actuels
        AudioManager audioManager = (AudioManager) context.getSystemService(Context.AUDIO_SERVICE);

        if (audioManager == null) {
            Log.e(TAG, "AudioManager null");
            return false;
        }

        try {
            JSONObject savedSettings = new JSONObject();
            savedSettings.put("ringerMode", audioManager.getRingerMode());
            savedSettings.put("ringerVolume", audioManager.getStreamVolume(AudioManager.STREAM_RING));

            prefs.edit()
                .putString(KEY_SAVED_SETTINGS, savedSettings.toString())
                .putBoolean(KEY_IS_FORCED, true)
                .apply();

            // Forcer mode NORMAL + volume MAX
            audioManager.setRingerMode(AudioManager.RINGER_MODE_NORMAL);

            int maxVolume = audioManager.getStreamMaxVolume(AudioManager.STREAM_RING);
            audioManager.setStreamVolume(AudioManager.STREAM_RING, maxVolume, 0);

            Log.d(TAG, "✅ Volume forcé MAX (" + maxVolume + ") - Heures ouvrables");

            return true;

        } catch (JSONException e) {
            Log.e(TAG, "❌ Erreur sauvegarde paramètres", e);
            return false;
        }
    }

    /**
     * Gérer fin d'appel (IDLE)
     * Restaure paramètres audio d'origine
     */
    public static boolean handleCallEnded(Context context) {
        Log.d(TAG, "🔇 handleCallEnded");

        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        boolean isForced = prefs.getBoolean(KEY_IS_FORCED, false);

        if (!isForced) {
            Log.d(TAG, "Aucune restauration nécessaire");
            return false;
        }

        String savedSettingsStr = prefs.getString(KEY_SAVED_SETTINGS, null);

        if (savedSettingsStr == null) {
            Log.w(TAG, "Pas de paramètres sauvegardés");
            return false;
        }

        try {
            JSONObject savedSettings = new JSONObject(savedSettingsStr);

            AudioManager audioManager = (AudioManager) context.getSystemService(Context.AUDIO_SERVICE);

            if (audioManager == null) {
                Log.e(TAG, "AudioManager null");
                return false;
            }

            // Restaurer mode
            int ringerMode = savedSettings.getInt("ringerMode");
            audioManager.setRingerMode(ringerMode);

            // Restaurer volume
            int ringerVolume = savedSettings.getInt("ringerVolume");
            audioManager.setStreamVolume(AudioManager.STREAM_RING, ringerVolume, 0);

            // Clear saved state
            prefs.edit()
                .remove(KEY_SAVED_SETTINGS)
                .putBoolean(KEY_IS_FORCED, false)
                .apply();

            Log.d(TAG, "✅ Paramètres restaurés (mode: " + ringerMode + ", volume: " + ringerVolume + ")");

            return true;

        } catch (JSONException e) {
            Log.e(TAG, "❌ Erreur restauration paramètres", e);
            return false;
        }
    }

    /**
     * Activer/désactiver service
     */
    public static void setEnabled(Context context, boolean enabled) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putBoolean(KEY_ENABLED, enabled).apply();

        Log.d(TAG, "Service " + (enabled ? "activé" : "désactivé"));
    }

    /**
     * Vérifier si service activé
     */
    public static boolean isEnabled(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        return prefs.getBoolean(KEY_ENABLED, true);
    }
}
