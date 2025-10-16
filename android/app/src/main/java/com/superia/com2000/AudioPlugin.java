package com.superia.com2000;

import android.content.Context;
import android.media.AudioManager;
import android.util.Log;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * 🔊 AUDIO PLUGIN
 *
 * Gestion intelligente paramètres audio Android
 * Permission: MODIFY_AUDIO_SETTINGS (automatique, pas de runtime request)
 */
@CapacitorPlugin(name = "AudioPlugin")
public class AudioPlugin extends Plugin {
    private static final String TAG = "AudioPlugin";

    private AudioManager getAudioManager() {
        return (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
    }

    @PluginMethod
    public void getAudioSettings(PluginCall call) {
        Log.d(TAG, "🔊 getAudioSettings");

        try {
            AudioManager audioManager = getAudioManager();

            if (audioManager == null) {
                call.reject("AudioManager not available");
                return;
            }

            JSObject settings = new JSObject();

            // Ringer mode
            int ringerMode = audioManager.getRingerMode();
            String ringerModeStr = mapRingerMode(ringerMode);
            settings.put("ringerMode", ringerModeStr);

            // Volumes
            int ringerVolume = audioManager.getStreamVolume(AudioManager.STREAM_RING);
            int mediaVolume = audioManager.getStreamVolume(AudioManager.STREAM_MUSIC);
            int alarmVolume = audioManager.getStreamVolume(AudioManager.STREAM_ALARM);

            settings.put("ringerVolume", ringerVolume);
            settings.put("mediaVolume", mediaVolume);
            settings.put("alarmVolume", alarmVolume);

            Log.d(TAG, "✅ Mode: " + ringerModeStr + ", Volume: " + ringerVolume);

            call.resolve(settings);

        } catch (Exception e) {
            Log.e(TAG, "❌ Error getAudioSettings", e);
            call.reject("Failed to get audio settings", e);
        }
    }

    @PluginMethod
    public void forceRingerMax(PluginCall call) {
        Log.d(TAG, "🔊 forceRingerMax");

        try {
            AudioManager audioManager = getAudioManager();

            if (audioManager == null) {
                call.reject("AudioManager not available");
                return;
            }

            // Sauvegarder paramètres actuels
            JSObject previous = new JSObject();
            previous.put("ringerMode", mapRingerMode(audioManager.getRingerMode()));
            previous.put("ringerVolume", audioManager.getStreamVolume(AudioManager.STREAM_RING));
            previous.put("mediaVolume", audioManager.getStreamVolume(AudioManager.STREAM_MUSIC));
            previous.put("alarmVolume", audioManager.getStreamVolume(AudioManager.STREAM_ALARM));

            // Forcer mode NORMAL
            audioManager.setRingerMode(AudioManager.RINGER_MODE_NORMAL);

            // Forcer volume MAX
            int maxVolume = audioManager.getStreamMaxVolume(AudioManager.STREAM_RING);
            audioManager.setStreamVolume(AudioManager.STREAM_RING, maxVolume, 0);

            Log.d(TAG, "✅ Mode forcé NORMAL, Volume MAX: " + maxVolume);

            JSObject ret = new JSObject();
            ret.put("success", true);
            ret.put("previous", previous);

            call.resolve(ret);

        } catch (Exception e) {
            Log.e(TAG, "❌ Error forceRingerMax", e);
            call.reject("Failed to force ringer max", e);
        }
    }

    @PluginMethod
    public void restoreAudioSettings(PluginCall call) {
        Log.d(TAG, "🔊 restoreAudioSettings");

        try {
            JSObject settings = call.getObject("settings");

            if (settings == null) {
                call.reject("Settings required");
                return;
            }

            AudioManager audioManager = getAudioManager();

            if (audioManager == null) {
                call.reject("AudioManager not available");
                return;
            }

            // Restaurer mode
            String ringerModeStr = settings.getString("ringerMode");
            if (ringerModeStr != null) {
                int ringerMode = unmapRingerMode(ringerModeStr);
                audioManager.setRingerMode(ringerMode);
            }

            // Restaurer volumes
            Integer ringerVolume = settings.getInteger("ringerVolume");
            Integer mediaVolume = settings.getInteger("mediaVolume");
            Integer alarmVolume = settings.getInteger("alarmVolume");

            if (ringerVolume != null) {
                audioManager.setStreamVolume(AudioManager.STREAM_RING, ringerVolume, 0);
            }

            if (mediaVolume != null) {
                audioManager.setStreamVolume(AudioManager.STREAM_MUSIC, mediaVolume, 0);
            }

            if (alarmVolume != null) {
                audioManager.setStreamVolume(AudioManager.STREAM_ALARM, alarmVolume, 0);
            }

            Log.d(TAG, "✅ Paramètres restaurés");

            JSObject ret = new JSObject();
            ret.put("success", true);
            call.resolve(ret);

        } catch (Exception e) {
            Log.e(TAG, "❌ Error restoreAudioSettings", e);
            call.reject("Failed to restore audio settings", e);
        }
    }

    @PluginMethod
    public void setRingerMode(PluginCall call) {
        Log.d(TAG, "🔊 setRingerMode");

        try {
            String modeStr = call.getString("mode");

            if (modeStr == null) {
                call.reject("Mode required");
                return;
            }

            AudioManager audioManager = getAudioManager();

            if (audioManager == null) {
                call.reject("AudioManager not available");
                return;
            }

            int mode = unmapRingerMode(modeStr);
            audioManager.setRingerMode(mode);

            Log.d(TAG, "✅ Mode défini: " + modeStr);

            JSObject ret = new JSObject();
            ret.put("success", true);
            call.resolve(ret);

        } catch (Exception e) {
            Log.e(TAG, "❌ Error setRingerMode", e);
            call.reject("Failed to set ringer mode", e);
        }
    }

    @PluginMethod
    public void setRingerVolume(PluginCall call) {
        Log.d(TAG, "🔊 setRingerVolume");

        try {
            Integer volume = call.getInt("volume");

            if (volume == null) {
                call.reject("Volume required");
                return;
            }

            AudioManager audioManager = getAudioManager();

            if (audioManager == null) {
                call.reject("AudioManager not available");
                return;
            }

            // Clamp 0-max
            int maxVolume = audioManager.getStreamMaxVolume(AudioManager.STREAM_RING);
            int clampedVolume = Math.min(maxVolume, Math.max(0, volume));

            audioManager.setStreamVolume(AudioManager.STREAM_RING, clampedVolume, 0);

            Log.d(TAG, "✅ Volume défini: " + clampedVolume + "/" + maxVolume);

            JSObject ret = new JSObject();
            ret.put("success", true);
            call.resolve(ret);

        } catch (Exception e) {
            Log.e(TAG, "❌ Error setRingerVolume", e);
            call.reject("Failed to set ringer volume", e);
        }
    }

    @PluginMethod
    public void getMaxRingerVolume(PluginCall call) {
        Log.d(TAG, "🔊 getMaxRingerVolume");

        try {
            AudioManager audioManager = getAudioManager();

            if (audioManager == null) {
                call.reject("AudioManager not available");
                return;
            }

            int maxVolume = audioManager.getStreamMaxVolume(AudioManager.STREAM_RING);

            JSObject ret = new JSObject();
            ret.put("maxVolume", maxVolume);

            call.resolve(ret);

        } catch (Exception e) {
            Log.e(TAG, "❌ Error getMaxRingerVolume", e);
            call.reject("Failed to get max ringer volume", e);
        }
    }

    /**
     * Convertir RingerMode Android → String
     */
    private String mapRingerMode(int mode) {
        switch (mode) {
            case AudioManager.RINGER_MODE_SILENT:
                return "silent";
            case AudioManager.RINGER_MODE_VIBRATE:
                return "vibrate";
            case AudioManager.RINGER_MODE_NORMAL:
                return "normal";
            default:
                return "unknown";
        }
    }

    /**
     * Convertir String → RingerMode Android
     */
    private int unmapRingerMode(String mode) {
        switch (mode) {
            case "silent":
                return AudioManager.RINGER_MODE_SILENT;
            case "vibrate":
                return AudioManager.RINGER_MODE_VIBRATE;
            case "normal":
            default:
                return AudioManager.RINGER_MODE_NORMAL;
        }
    }
}
