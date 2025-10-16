package com.superia.com2000;

import android.Manifest;
import android.content.Context;
import android.media.MediaRecorder;
import android.os.Build;
import android.util.Log;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;

import java.io.File;
import java.io.IOException;

/**
 * 🎤 VOICE RECORDER PLUGIN
 *
 * Enregistrement audio haute qualité
 * Permission: RECORD_AUDIO
 */
@CapacitorPlugin(
    name = "VoiceRecorderPlugin",
    permissions = {
        @Permission(alias = "microphone", strings = { Manifest.permission.RECORD_AUDIO })
    }
)
public class VoiceRecorderPlugin extends Plugin {
    private static final String TAG = "VoiceRecorderPlugin";

    private MediaRecorder mediaRecorder;
    private String currentFilePath;
    private long recordingStartTime;
    private boolean isRecording = false;
    private boolean isPaused = false;

    @PluginMethod
    public void startRecording(PluginCall call) {
        Log.d(TAG, "🎤 startRecording");

        // Vérifier permission
        if (!hasRequiredPermissions()) {
            call.reject("RECORD_AUDIO permission not granted");
            return;
        }

        try {
            // Générer nom fichier unique
            String fileName = "voice_note_" + System.currentTimeMillis() + ".m4a";
            File audioDir = new File(getContext().getExternalFilesDir(null), "SUPERIA/VoiceNotes");

            if (!audioDir.exists()) {
                audioDir.mkdirs();
            }

            File audioFile = new File(audioDir, fileName);
            currentFilePath = audioFile.getAbsolutePath();

            // Configurer MediaRecorder
            mediaRecorder = new MediaRecorder();

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                mediaRecorder.setAudioSource(MediaRecorder.AudioSource.MIC);
            } else {
                mediaRecorder.setAudioSource(MediaRecorder.AudioSource.MIC);
            }

            // Format AAC (haute qualité, compatible Android)
            mediaRecorder.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4);
            mediaRecorder.setAudioEncoder(MediaRecorder.AudioEncoder.AAC);

            // Qualité audio
            Integer sampleRate = call.getInt("sampleRate", 44100);
            Integer channels = call.getInt("channels", 1); // Mono par défaut
            Integer bitRate = 128000; // 128 kbps

            mediaRecorder.setAudioSamplingRate(sampleRate);
            mediaRecorder.setAudioChannels(channels);
            mediaRecorder.setAudioEncodingBitRate(bitRate);

            mediaRecorder.setOutputFile(currentFilePath);

            // Préparer et démarrer
            mediaRecorder.prepare();
            mediaRecorder.start();

            recordingStartTime = System.currentTimeMillis();
            isRecording = true;
            isPaused = false;

            Log.d(TAG, "✅ Enregistrement démarré: " + currentFilePath);

            JSObject ret = new JSObject();
            ret.put("success", true);
            call.resolve(ret);

        } catch (IOException e) {
            Log.e(TAG, "❌ Erreur démarrage enregistrement", e);
            call.reject("Failed to start recording", e);
        }
    }

    @PluginMethod
    public void stopRecording(PluginCall call) {
        Log.d(TAG, "🛑 stopRecording");

        if (mediaRecorder == null || !isRecording) {
            call.reject("No recording in progress");
            return;
        }

        try {
            mediaRecorder.stop();
            mediaRecorder.release();
            mediaRecorder = null;

            long duration = (System.currentTimeMillis() - recordingStartTime) / 1000;

            // Obtenir taille fichier
            File audioFile = new File(currentFilePath);
            long fileSize = audioFile.length();

            isRecording = false;
            isPaused = false;

            Log.d(TAG, "✅ Enregistrement arrêté: " + duration + "s, " + fileSize + " bytes");

            JSObject ret = new JSObject();
            ret.put("filePath", currentFilePath);
            ret.put("duration", duration);
            ret.put("size", fileSize);
            ret.put("mimeType", "audio/mp4");

            call.resolve(ret);

        } catch (Exception e) {
            Log.e(TAG, "❌ Erreur arrêt enregistrement", e);
            call.reject("Failed to stop recording", e);
        }
    }

    @PluginMethod
    public void pauseRecording(PluginCall call) {
        Log.d(TAG, "⏸️ pauseRecording");

        if (mediaRecorder == null || !isRecording || isPaused) {
            call.reject("Cannot pause recording");
            return;
        }

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                mediaRecorder.pause();
                isPaused = true;

                Log.d(TAG, "✅ Enregistrement en pause");

                JSObject ret = new JSObject();
                ret.put("success", true);
                call.resolve(ret);
            } else {
                call.reject("Pause not supported on Android < 7.0");
            }

        } catch (Exception e) {
            Log.e(TAG, "❌ Erreur pause", e);
            call.reject("Failed to pause recording", e);
        }
    }

    @PluginMethod
    public void resumeRecording(PluginCall call) {
        Log.d(TAG, "▶️ resumeRecording");

        if (mediaRecorder == null || !isRecording || !isPaused) {
            call.reject("Cannot resume recording");
            return;
        }

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                mediaRecorder.resume();
                isPaused = false;

                Log.d(TAG, "✅ Enregistrement repris");

                JSObject ret = new JSObject();
                ret.put("success", true);
                call.resolve(ret);
            } else {
                call.reject("Resume not supported on Android < 7.0");
            }

        } catch (Exception e) {
            Log.e(TAG, "❌ Erreur resume", e);
            call.reject("Failed to resume recording", e);
        }
    }

    @PluginMethod
    public void isRecording(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("recording", isRecording && !isPaused);
        call.resolve(ret);
    }

    @PluginMethod
    public void getCurrentDuration(PluginCall call) {
        long duration = isRecording
            ? (System.currentTimeMillis() - recordingStartTime) / 1000
            : 0;

        JSObject ret = new JSObject();
        ret.put("duration", duration);
        call.resolve(ret);
    }

    @PluginMethod
    public void checkPermission(PluginCall call) {
        boolean granted = hasRequiredPermissions();

        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        requestPermissionForAlias("microphone", call, "permissionCallback");
    }

    private void permissionCallback(PluginCall call) {
        boolean granted = hasRequiredPermissions();

        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    /**
     * Cleanup quand plugin détruit
     */
    @Override
    protected void handleOnDestroy() {
        if (mediaRecorder != null) {
            try {
                if (isRecording) {
                    mediaRecorder.stop();
                }
                mediaRecorder.release();
            } catch (Exception e) {
                Log.e(TAG, "Erreur cleanup", e);
            }
        }
        super.handleOnDestroy();
    }
}
