package com.superia.com2000;

import android.Manifest;
import android.content.Intent;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.util.Log;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;

import java.util.ArrayList;
import java.util.Locale;

/**
 * Plugin Capacitor pour transcription vocale native Android
 * Utilise SpeechRecognizer pour convertir speech en texte
 * Optimisé pour appels téléphoniques et mains libres
 */
@CapacitorPlugin(
    name = "SpeechRecognizerPlugin",
    permissions = {
        @Permission(alias = "microphone", strings = { Manifest.permission.RECORD_AUDIO })
    }
)
public class SpeechRecognizerPlugin extends Plugin {
    private static final String TAG = "SpeechRecognizer";
    private SpeechRecognizer speechRecognizer;
    private boolean isListening = false;
    private StringBuilder fullTranscription = new StringBuilder();

    @PluginMethod
    public void startListening(PluginCall call) {
        if (!SpeechRecognizer.isRecognitionAvailable(getContext())) {
            call.reject("Speech recognition not available on this device");
            return;
        }

        if (isListening) {
            call.reject("Already listening");
            return;
        }

        // Vérifier permission
        if (getPermissionState("microphone") != com.getcapacitor.PermissionState.GRANTED) {
            requestAllPermissions(call, "microphonePermsCallback");
            return;
        }

        startRecognition(call);
    }

    @PluginMethod
    public void stopListening(PluginCall call) {
        if (!isListening) {
            call.reject("Not currently listening");
            return;
        }

        stopRecognition();

        JSObject result = new JSObject();
        result.put("transcription", fullTranscription.toString());
        result.put("success", true);
        call.resolve(result);

        // Reset pour prochaine session
        fullTranscription = new StringBuilder();
    }

    @PluginMethod
    public void isAvailable(PluginCall call) {
        JSObject result = new JSObject();
        result.put("available", SpeechRecognizer.isRecognitionAvailable(getContext()));
        call.resolve(result);
    }

    // Callback après demande permission
    private void microphonePermsCallback(PluginCall call) {
        if (getPermissionState("microphone") == com.getcapacitor.PermissionState.GRANTED) {
            startRecognition(call);
        } else {
            call.reject("Microphone permission denied");
        }
    }

    private void startRecognition(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            speechRecognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
            speechRecognizer.setRecognitionListener(createRecognitionListener(call));

            Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale.FRENCH);
            intent.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getContext().getPackageName());
            intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true); // Résultats partiels temps réel
            intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);

            speechRecognizer.startListening(intent);
            isListening = true;

            Log.d(TAG, "✅ Transcription démarrée");
        });
    }

    private void stopRecognition() {
        if (speechRecognizer != null) {
            speechRecognizer.stopListening();
            speechRecognizer.destroy();
            speechRecognizer = null;
        }
        isListening = false;
        Log.d(TAG, "⏹️ Transcription arrêtée");
    }

    private RecognitionListener createRecognitionListener(PluginCall call) {
        return new RecognitionListener() {
            @Override
            public void onReadyForSpeech(Bundle params) {
                Log.d(TAG, "📡 Ready for speech");
                notifyListeners("onReadyForSpeech", new JSObject());
            }

            @Override
            public void onBeginningOfSpeech() {
                Log.d(TAG, "🎤 Beginning of speech");
                notifyListeners("onBeginningOfSpeech", new JSObject());
            }

            @Override
            public void onRmsChanged(float rmsdB) {
                // Volume micro (optionnel)
            }

            @Override
            public void onBufferReceived(byte[] buffer) {
                // Audio data (optionnel)
            }

            @Override
            public void onEndOfSpeech() {
                Log.d(TAG, "🔇 End of speech");
                notifyListeners("onEndOfSpeech", new JSObject());
            }

            @Override
            public void onError(int error) {
                String errorMessage = getErrorMessage(error);
                Log.e(TAG, "❌ Error: " + errorMessage);

                JSObject errorObj = new JSObject();
                errorObj.put("error", errorMessage);
                errorObj.put("code", error);
                notifyListeners("onError", errorObj);

                // Si erreur non-bloquante, redémarrer automatiquement
                if (error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) {
                    // Redémarrer écoute après timeout
                    getActivity().runOnUiThread(() -> {
                        if (isListening) {
                            stopRecognition();
                            startRecognition(call);
                        }
                    });
                } else {
                    isListening = false;
                }
            }

            @Override
            public void onResults(Bundle results) {
                ArrayList<String> matches = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                if (matches != null && !matches.isEmpty()) {
                    String bestMatch = matches.get(0);
                    Log.d(TAG, "✅ Transcription finale: " + bestMatch);

                    // Ajouter à transcription complète
                    if (fullTranscription.length() > 0) {
                        fullTranscription.append(" ");
                    }
                    fullTranscription.append(bestMatch);

                    // Envoyer résultat partiel à JS
                    JSObject result = new JSObject();
                    result.put("transcription", bestMatch);
                    result.put("isFinal", true);
                    result.put("fullTranscription", fullTranscription.toString());

                    JSArray allMatches = new JSArray();
                    for (String match : matches) {
                        allMatches.put(match);
                    }
                    result.put("matches", allMatches);

                    notifyListeners("onResults", result);

                    // Redémarrer écoute automatiquement pour transcription continue
                    if (isListening) {
                        getActivity().runOnUiThread(() -> {
                            stopRecognition();
                            startRecognition(call);
                        });
                    }
                }
            }

            @Override
            public void onPartialResults(Bundle partialResults) {
                ArrayList<String> matches = partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                if (matches != null && !matches.isEmpty()) {
                    String partialText = matches.get(0);
                    Log.d(TAG, "🔄 Transcription partielle: " + partialText);

                    JSObject result = new JSObject();
                    result.put("transcription", partialText);
                    result.put("isFinal", false);
                    notifyListeners("onPartialResults", result);
                }
            }

            @Override
            public void onEvent(int eventType, Bundle params) {
                // Événements custom (optionnel)
            }
        };
    }

    private String getErrorMessage(int error) {
        switch (error) {
            case SpeechRecognizer.ERROR_AUDIO:
                return "Audio recording error";
            case SpeechRecognizer.ERROR_CLIENT:
                return "Client side error";
            case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:
                return "Insufficient permissions";
            case SpeechRecognizer.ERROR_NETWORK:
                return "Network error";
            case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
                return "Network timeout";
            case SpeechRecognizer.ERROR_NO_MATCH:
                return "No speech match";
            case SpeechRecognizer.ERROR_RECOGNIZER_BUSY:
                return "RecognitionService busy";
            case SpeechRecognizer.ERROR_SERVER:
                return "Server error";
            case SpeechRecognizer.ERROR_SPEECH_TIMEOUT:
                return "Speech timeout";
            default:
                return "Unknown error (" + error + ")";
        }
    }

    @Override
    protected void handleOnDestroy() {
        if (speechRecognizer != null) {
            stopRecognition();
        }
        super.handleOnDestroy();
    }
}
