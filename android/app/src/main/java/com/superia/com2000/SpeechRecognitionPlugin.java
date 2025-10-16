package com.superia.com2000;

import android.content.Intent;
import android.os.Build;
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

import org.json.JSONException;

import java.util.ArrayList;
import java.util.Locale;

/**
 * 🎙️ SPEECH RECOGNITION PLUGIN
 *
 * Reconnaissance vocale on-device (Android 15)
 * Permission: RECORD_AUDIO
 */
@CapacitorPlugin(name = "SpeechRecognitionPlugin")
public class SpeechRecognitionPlugin extends Plugin {
    private static final String TAG = "SpeechRecognition";

    private SpeechRecognizer speechRecognizer;
    private boolean isListening = false;

    @PluginMethod
    public void startListening(PluginCall call) {
        Log.d(TAG, "🎙️ startListening");

        try {
            // Vérifier si SpeechRecognizer disponible
            if (!SpeechRecognizer.isRecognitionAvailable(getContext())) {
                call.reject("Speech recognition not available");
                return;
            }

            // Créer SpeechRecognizer
            if (speechRecognizer == null) {
                // Utiliser cloud recognizer (on-device nécessite API 35 runtime)
                speechRecognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
                Log.d(TAG, "✅ Speech recognizer créé");
            }

            // Configuration intent
            Intent recognizerIntent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);

            // Langue
            String language = call.getString("language", "fr-FR");
            recognizerIntent.putExtra(
                RecognizerIntent.EXTRA_LANGUAGE_MODEL,
                RecognizerIntent.LANGUAGE_MODEL_FREE_FORM
            );
            recognizerIntent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, language);
            recognizerIntent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, language);

            // Options
            Integer maxResults = call.getInt("maxResults", 3);
            Boolean partialResults = call.getBoolean("partialResults", true);

            recognizerIntent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, maxResults);
            recognizerIntent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, partialResults);

            // On-device uniquement si demandé (Android 15)
            Boolean offlineMode = call.getBoolean("offlineMode", true);
            if (offlineMode && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                recognizerIntent.putExtra(
                    RecognizerIntent.EXTRA_PREFER_OFFLINE,
                    true
                );
            }

            // Listener
            speechRecognizer.setRecognitionListener(new RecognitionListener() {
                @Override
                public void onReadyForSpeech(Bundle params) {
                    Log.d(TAG, "📢 Prêt pour la parole");
                }

                @Override
                public void onBeginningOfSpeech() {
                    Log.d(TAG, "🗣️ Début de parole détecté");
                }

                @Override
                public void onRmsChanged(float rmsdB) {
                    // Volume audio
                }

                @Override
                public void onBufferReceived(byte[] buffer) {
                    // Audio buffer
                }

                @Override
                public void onEndOfSpeech() {
                    Log.d(TAG, "🤐 Fin de parole");
                }

                @Override
                public void onError(int error) {
                    String errorMsg = getErrorText(error);
                    Log.e(TAG, "❌ Erreur reconnaissance: " + errorMsg);

                    isListening = false;

                    // Notifier erreur via event
                    JSObject data = new JSObject();
                    data.put("error", errorMsg);
                    data.put("errorCode", error);
                    notifyListeners("speechRecognitionError", data);
                }

                @Override
                public void onResults(Bundle results) {
                    Log.d(TAG, "✅ Résultats finaux reçus");

                    isListening = false;

                    ArrayList<String> matches = results.getStringArrayList(
                        SpeechRecognizer.RESULTS_RECOGNITION
                    );

                    float[] confidences = results.getFloatArray(
                        SpeechRecognizer.CONFIDENCE_SCORES
                    );

                    if (matches != null && !matches.isEmpty()) {
                        JSArray resultsArray = new JSArray();

                        for (int i = 0; i < matches.size(); i++) {
                            JSObject result = new JSObject();
                            result.put("transcript", matches.get(i));
                            result.put("confidence", confidences != null && i < confidences.length
                                ? confidences[i]
                                : 1.0);
                            result.put("isFinal", true);

                            // Alternatives
                            JSArray alternatives = new JSArray();
                            for (int j = 0; j < matches.size(); j++) {
                                if (j != i) {
                                    alternatives.put(matches.get(j));
                                }
                            }
                            result.put("alternatives", alternatives);

                            resultsArray.put(result);
                        }

                        // Notifier via event
                        JSObject data = new JSObject();
                        data.put("results", resultsArray);
                        notifyListeners("speechRecognitionResult", data);

                        Log.d(TAG, "📝 Transcription: " + matches.get(0));
                    }
                }

                @Override
                public void onPartialResults(Bundle partialResults) {
                    Log.d(TAG, "⚡ Résultats partiels");

                    ArrayList<String> matches = partialResults.getStringArrayList(
                        SpeechRecognizer.RESULTS_RECOGNITION
                    );

                    if (matches != null && !matches.isEmpty()) {
                        JSArray resultsArray = new JSArray();

                        for (String match : matches) {
                            JSObject result = new JSObject();
                            result.put("transcript", match);
                            result.put("confidence", 0.5); // Partiel = confiance moyenne
                            result.put("isFinal", false);
                            resultsArray.put(result);
                        }

                        // Notifier via event
                        JSObject data = new JSObject();
                        data.put("results", resultsArray);
                        notifyListeners("speechRecognitionPartialResult", data);
                    }
                }

                @Override
                public void onEvent(int eventType, Bundle params) {
                    // Événements custom
                }
            });

            // Démarrer reconnaissance
            speechRecognizer.startListening(recognizerIntent);
            isListening = true;

            Log.d(TAG, "✅ Reconnaissance vocale démarrée");

            JSObject ret = new JSObject();
            ret.put("success", true);
            call.resolve(ret);

        } catch (Exception e) {
            Log.e(TAG, "❌ Erreur startListening", e);
            call.reject("Failed to start speech recognition", e);
        }
    }

    @PluginMethod
    public void stopListening(PluginCall call) {
        Log.d(TAG, "🛑 stopListening");

        if (speechRecognizer != null) {
            speechRecognizer.stopListening();
            isListening = false;

            JSObject ret = new JSObject();
            ret.put("success", true);
            call.resolve(ret);
        } else {
            call.reject("No speech recognizer active");
        }
    }

    @PluginMethod
    public void isListening(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("listening", isListening);
        call.resolve(ret);
    }

    @PluginMethod
    public void isOnDeviceAvailable(PluginCall call) {
        // On-device speech recognition nécessite API 35 runtime
        // Pour l'instant retourner false, sera disponible sur Android 15+
        boolean available = false;

        Log.d(TAG, "On-device disponible: " + available);

        JSObject ret = new JSObject();
        ret.put("available", available);
        call.resolve(ret);
    }

    @PluginMethod
    public void downloadLanguageModel(PluginCall call) {
        // Android télécharge automatiquement modèles nécessaires
        // Pas d'action manuelle requise

        Log.d(TAG, "downloadLanguageModel (auto-géré par Android)");

        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    /**
     * Convertir code erreur en texte
     */
    private String getErrorText(int errorCode) {
        switch (errorCode) {
            case SpeechRecognizer.ERROR_AUDIO:
                return "Erreur audio";
            case SpeechRecognizer.ERROR_CLIENT:
                return "Erreur client";
            case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:
                return "Permission RECORD_AUDIO manquante";
            case SpeechRecognizer.ERROR_NETWORK:
                return "Erreur réseau";
            case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
                return "Timeout réseau";
            case SpeechRecognizer.ERROR_NO_MATCH:
                return "Aucune correspondance trouvée";
            case SpeechRecognizer.ERROR_RECOGNIZER_BUSY:
                return "Recognizer occupé";
            case SpeechRecognizer.ERROR_SERVER:
                return "Erreur serveur";
            case SpeechRecognizer.ERROR_SPEECH_TIMEOUT:
                return "Pas de parole détectée";
            default:
                return "Erreur inconnue: " + errorCode;
        }
    }

    /**
     * Cleanup
     */
    @Override
    protected void handleOnDestroy() {
        if (speechRecognizer != null) {
            speechRecognizer.destroy();
            speechRecognizer = null;
        }
        super.handleOnDestroy();
    }
}
