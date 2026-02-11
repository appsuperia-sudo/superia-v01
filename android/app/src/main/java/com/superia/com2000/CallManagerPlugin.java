package com.superia.com2000;

import android.Manifest;
import android.content.Context;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.media.AudioManager;
import android.net.Uri;
import android.provider.ContactsContract;
import android.util.Log;

import androidx.core.app.ActivityCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * CallManagerPlugin - Bridge natif pour gestion des appels
 *
 * Fonctionnalités:
 * - Écoute état des appels (ringing, offhook, idle)
 * - Contrôle haut-parleur
 * - Lookup Caller ID (contacts)
 * - Émission événements vers JavaScript
 * - Persistance des événements quand app en arrière-plan
 *
 * SUPERIA V1.1.151
 */
@CapacitorPlugin(name = "CallManager")
public class CallManagerPlugin extends Plugin {

    private static final String TAG = "CallManagerPlugin";
    private static CallManagerPlugin instance;
    private boolean isListening = false;
    private AudioManager audioManager;
    private CallEventStore eventStore;

    // État actuel de l'appel (pour détection direction)
    private String lastState = "idle";
    private String currentPhoneNumber = null;
    private String currentDirection = "incoming";

    @Override
    public void load() {
        super.load();
        instance = this;
        audioManager = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        eventStore = new CallEventStore(getContext());

        // Restaurer l'état depuis le store
        restoreStateFromStore();

        Log.d(TAG, "✅ CallManagerPlugin chargé et prêt");
    }

    /**
     * Restaure l'état de l'appel depuis le store (après redémarrage)
     */
    private void restoreStateFromStore() {
        try {
            lastState = eventStore.getLastState();
            currentPhoneNumber = eventStore.getCurrentPhoneNumber();
            currentDirection = eventStore.getCurrentDirection();

            if (!"idle".equals(lastState)) {
                Log.d(TAG, "📥 État restauré: " + lastState + " | " + currentPhoneNumber);
            }
        } catch (Exception e) {
            Log.e(TAG, "❌ Erreur restauration état: " + e.getMessage());
        }
    }

    /**
     * Obtenir instance statique pour CallReceiver
     */
    public static CallManagerPlugin getInstance() {
        return instance;
    }

    /**
     * Vérifier si l'app a été lancée avec des extras (depuis CallService)
     */
    @PluginMethod
    public void checkLaunchIntent(PluginCall call) {
        android.content.Intent intent = getActivity().getIntent();
        JSObject result = new JSObject();
        
        if (intent != null && intent.hasExtra("action")) {
            String action = intent.getStringExtra("action");
            String phone = intent.getStringExtra("phone");
            
            result.put("action", action);
            result.put("phone", phone);
            
            // Consommer l'extra pour ne pas le relire en boucle
            intent.removeExtra("action");
            Log.d(TAG, "🚀 Launch Intent détecté: " + action);
        } else {
            result.put("action", null);
        }
        
        call.resolve(result);
    }

    /**
     * Démarrer écoute des appels
     * Vérifie les permissions requises (Android 14/15 restrictions)
     */
    @PluginMethod
    public void startCallListener(PluginCall call) {
        Log.d(TAG, "📞 Démarrage écoute appels");

        // Vérifier permissions essentielles (Android 14+ restrictions)
        boolean hasPhoneState = ActivityCompat.checkSelfPermission(
            getContext(), Manifest.permission.READ_PHONE_STATE
        ) == PackageManager.PERMISSION_GRANTED;

        boolean hasCallLog = ActivityCompat.checkSelfPermission(
            getContext(), Manifest.permission.READ_CALL_LOG
        ) == PackageManager.PERMISSION_GRANTED;

        boolean hasPhoneNumbers = ActivityCompat.checkSelfPermission(
            getContext(), Manifest.permission.READ_PHONE_NUMBERS
        ) == PackageManager.PERMISSION_GRANTED;

        Log.d(TAG, "📋 Permissions: PHONE_STATE=" + hasPhoneState +
                   ", CALL_LOG=" + hasCallLog + ", PHONE_NUMBERS=" + hasPhoneNumbers);

        // Warning si permissions manquantes mais continuer
        if (!hasPhoneState) {
            Log.w(TAG, "⚠️ READ_PHONE_STATE manquante - détection appels limitée");
        }
        if (!hasCallLog && !hasPhoneNumbers) {
            Log.w(TAG, "⚠️ READ_CALL_LOG/READ_PHONE_NUMBERS manquantes - numéro peut être masqué (Android 14+)");
        }

        isListening = true;

        // Consommer les événements en attente (persistés quand app était fermée)
        int pendingCount = consumePendingEvents();

        JSObject result = new JSObject();
        result.put("success", true);
        result.put("message", "Call listener started");
        result.put("pendingEventsProcessed", pendingCount);
        result.put("permissions", new JSObject()
            .put("phoneState", hasPhoneState)
            .put("callLog", hasCallLog)
            .put("phoneNumbers", hasPhoneNumbers)
        );
        call.resolve(result);
    }

    /**
     * Consomme et émet les événements en attente
     * @return nombre d'événements traités
     */
    private int consumePendingEvents() {
        if (eventStore == null) return 0;

        java.util.List<CallEventStore.CallEvent> events = eventStore.consumePendingEvents();

        if (events.isEmpty()) {
            Log.d(TAG, "📭 Aucun événement en attente");
            return 0;
        }

        Log.d(TAG, "📬 " + events.size() + " événements en attente à traiter");

        for (CallEventStore.CallEvent event : events) {
            // Ne pas émettre les événements trop vieux (> 5 minutes)
            long age = System.currentTimeMillis() - event.timestamp;
            if (age > 5 * 60 * 1000) {
                Log.d(TAG, "⏰ Événement trop ancien ignoré: " + event.state);
                continue;
            }

            // Construire et émettre l'événement
            JSObject jsEvent = new JSObject();
            jsEvent.put("state", event.state);
            jsEvent.put("phoneNumber", event.phoneNumber);
            jsEvent.put("direction", event.direction);
            jsEvent.put("timestamp", event.timestamp);
            jsEvent.put("fromPersistence", true);

            // Ajouter nom contact si disponible
            if (event.phoneNumber != null && !event.phoneNumber.isEmpty()) {
                String contactName = lookupContactName(event.phoneNumber);
                if (contactName != null) {
                    jsEvent.put("callerName", contactName);
                    jsEvent.put("callerSource", "contacts");
                }
            }

            // Inclure choix overlay pour événement idle persisté
            // Effacer après lecture pour éviter double traitement avec le polling
            if ("idle".equals(event.state) && eventStore != null) {
                String overlayChoice = eventStore.getOverlayChoice();
                if (overlayChoice != null) {
                    jsEvent.put("overlayChoice", overlayChoice);
                    eventStore.clearOverlayChoice();
                    Log.d(TAG, "🎯 Choix overlay inclus dans événement persisté (et nettoyé): " + overlayChoice);
                }
            }

            Log.d(TAG, "📤 Émission événement persisté: " + event.state + " | " + event.phoneNumber);
            notifyListeners("callStateChanged", jsEvent);
        }

        return events.size();
    }

    /**
     * Arrêter écoute des appels
     */
    @PluginMethod
    public void stopCallListener(PluginCall call) {
        Log.d(TAG, "📞 Arrêt écoute appels");
        isListening = false;

        JSObject result = new JSObject();
        result.put("success", true);
        result.put("message", "Call listener stopped");
        call.resolve(result);
    }

    /**
     * Activer/désactiver haut-parleur.
     * Force MODE_IN_COMMUNICATION pour compatibilité Android 12+/Xiaomi.
     */
    @PluginMethod
    public void setSpeakerphoneOn(PluginCall call) {
        Boolean enabled = call.getBoolean("enabled", false);

        if (audioManager != null) {
            try {
                // Forcer le mode communication (nécessaire pour speaker pendant appel)
                int currentMode = audioManager.getMode();
                if (currentMode != AudioManager.MODE_IN_COMMUNICATION && currentMode != AudioManager.MODE_IN_CALL) {
                    audioManager.setMode(AudioManager.MODE_IN_COMMUNICATION);
                    Log.d(TAG, "🔊 Mode audio forcé: MODE_IN_COMMUNICATION");
                }

                audioManager.setSpeakerphoneOn(enabled);
                Log.d(TAG, "🔊 Haut-parleur: " + (enabled ? "ON" : "OFF") + " (mode=" + audioManager.getMode() + ")");
            } catch (Exception e) {
                Log.e(TAG, "❌ Erreur setSpeakerphoneOn: " + e.getMessage());
            }
        } else {
            Log.e(TAG, "❌ AudioManager null!");
        }

        JSObject result = new JSObject();
        result.put("success", audioManager != null);
        result.put("speakerphoneOn", audioManager != null && audioManager.isSpeakerphoneOn());
        call.resolve(result);
    }

    /**
     * Vérifier état haut-parleur
     */
    @PluginMethod
    public void isSpeakerphoneOn(PluginCall call) {
        boolean isOn = audioManager != null && audioManager.isSpeakerphoneOn();

        JSObject result = new JSObject();
        result.put("speakerphoneOn", isOn);
        call.resolve(result);
    }

    /**
     * Activer/désactiver le micro (mute).
     * Force MODE_IN_COMMUNICATION pour compatibilité Android 12+/Xiaomi.
     */
    @PluginMethod
    public void setMicrophoneMute(PluginCall call) {
        Boolean muted = call.getBoolean("muted", false);

        if (audioManager != null) {
            try {
                // Forcer le mode communication (nécessaire pour mute pendant appel)
                int currentMode = audioManager.getMode();
                if (currentMode != AudioManager.MODE_IN_COMMUNICATION && currentMode != AudioManager.MODE_IN_CALL) {
                    audioManager.setMode(AudioManager.MODE_IN_COMMUNICATION);
                    Log.d(TAG, "🎙️ Mode audio forcé: MODE_IN_COMMUNICATION");
                }

                audioManager.setMicrophoneMute(muted);
                Log.d(TAG, "🎙️ Micro: " + (muted ? "MUTE" : "ON") + " (mode=" + audioManager.getMode() + ")");
            } catch (Exception e) {
                Log.e(TAG, "❌ Erreur setMicrophoneMute: " + e.getMessage());
            }
        } else {
            Log.e(TAG, "❌ AudioManager null!");
        }

        JSObject result = new JSObject();
        result.put("success", audioManager != null);
        result.put("muted", audioManager != null && audioManager.isMicrophoneMute());
        call.resolve(result);
    }

    /**
     * Vérifier état du micro
     */
    @PluginMethod
    public void isMicrophoneMute(PluginCall call) {
        boolean isMuted = audioManager != null && audioManager.isMicrophoneMute();

        JSObject result = new JSObject();
        result.put("muted", isMuted);
        call.resolve(result);
    }

    /**
     * Raccrocher l'appel en cours.
     * Essaie plusieurs approches car TelecomManager.endCall() est restreint sur Android 13+.
     *
     * Approche 1: TelecomManager.endCall() (deprecated, nécessite MODIFY_PHONE_STATE sur API 33+)
     * Approche 2: Reflection via TelephonyManager.endCall() (hidden API, marche sur certains OEM)
     * Approche 3: Retourne un message d'erreur clair si rien ne marche
     */
    @PluginMethod
    public void endCall(PluginCall call) {
        boolean ended = false;
        String method = "none";

        // Approche 1: TelecomManager.endCall()
        try {
            android.telecom.TelecomManager tm = (android.telecom.TelecomManager)
                getContext().getSystemService(android.content.Context.TELECOM_SERVICE);

            if (tm != null) {
                ended = tm.endCall();
                method = "TelecomManager";
                Log.d(TAG, "📴 TelecomManager.endCall(): " + ended);
            }
        } catch (SecurityException e) {
            Log.w(TAG, "⚠️ TelecomManager.endCall() SecurityException: " + e.getMessage());
        } catch (Exception e) {
            Log.w(TAG, "⚠️ TelecomManager.endCall() failed: " + e.getMessage());
        }

        // Approche 2: Reflection via TelephonyManager (hidden API, marche sur certains OEM/Xiaomi)
        if (!ended) {
            try {
                android.telephony.TelephonyManager telMgr = (android.telephony.TelephonyManager)
                    getContext().getSystemService(android.content.Context.TELEPHONY_SERVICE);
                if (telMgr != null) {
                    java.lang.reflect.Method endCallMethod = telMgr.getClass().getDeclaredMethod("endCall");
                    endCallMethod.setAccessible(true);
                    Object result = endCallMethod.invoke(telMgr);
                    ended = result instanceof Boolean && (Boolean) result;
                    method = "TelephonyManager-reflection";
                    Log.d(TAG, "📴 TelephonyManager.endCall() via reflection: " + ended);
                }
            } catch (Exception e) {
                Log.w(TAG, "⚠️ Reflection endCall failed: " + e.getMessage());
            }
        }

        // Approche 3: Reflection via ITelephony AIDL (fallback)
        if (!ended) {
            try {
                android.telephony.TelephonyManager telMgr = (android.telephony.TelephonyManager)
                    getContext().getSystemService(android.content.Context.TELEPHONY_SERVICE);
                if (telMgr != null) {
                    java.lang.reflect.Method getITelephony = telMgr.getClass().getDeclaredMethod("getITelephony");
                    getITelephony.setAccessible(true);
                    Object iTelephony = getITelephony.invoke(telMgr);
                    if (iTelephony != null) {
                        java.lang.reflect.Method endCallITel = iTelephony.getClass().getDeclaredMethod("endCall");
                        ended = (Boolean) endCallITel.invoke(iTelephony);
                        method = "ITelephony-reflection";
                        Log.d(TAG, "📴 ITelephony.endCall() via reflection: " + ended);
                    }
                }
            } catch (Exception e) {
                Log.w(TAG, "⚠️ ITelephony reflection failed: " + e.getMessage());
            }
        }

        Log.d(TAG, "📴 Résultat final endCall: ended=" + ended + " method=" + method);

        JSObject result = new JSObject();
        result.put("success", ended);
        result.put("method", method);
        if (!ended) {
            result.put("error", "not_supported");
        }
        call.resolve(result);
    }

    /**
     * Décrocher un appel entrant (sonnerie).
     * Utilise TelecomManager.acceptRingingCall() (nécessite ANSWER_PHONE_CALLS).
     */
    @PluginMethod
    public void answerCall(PluginCall call) {
        boolean answered = false;

        // Approche 1: TelecomManager.acceptRingingCall()
        try {
            android.telecom.TelecomManager tm = (android.telecom.TelecomManager)
                getContext().getSystemService(android.content.Context.TELECOM_SERVICE);

            if (tm != null && android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
                tm.acceptRingingCall();
                answered = true;
                Log.d(TAG, "📞 Appel décroché via TelecomManager");
            }
        } catch (SecurityException e) {
            Log.w(TAG, "⚠️ acceptRingingCall SecurityException: " + e.getMessage());
        } catch (Exception e) {
            Log.w(TAG, "⚠️ acceptRingingCall failed: " + e.getMessage());
        }

        // Approche 2: Reflection via ITelephony.answerRingingCall() (fallback)
        if (!answered) {
            try {
                android.telephony.TelephonyManager telMgr = (android.telephony.TelephonyManager)
                    getContext().getSystemService(android.content.Context.TELEPHONY_SERVICE);
                if (telMgr != null) {
                    java.lang.reflect.Method getITelephony = telMgr.getClass().getDeclaredMethod("getITelephony");
                    getITelephony.setAccessible(true);
                    Object iTelephony = getITelephony.invoke(telMgr);
                    if (iTelephony != null) {
                        java.lang.reflect.Method answerMethod = iTelephony.getClass().getDeclaredMethod("answerRingingCall");
                        answerMethod.invoke(iTelephony);
                        answered = true;
                        Log.d(TAG, "📞 Appel décroché via ITelephony reflection");
                    }
                }
            } catch (Exception e) {
                Log.w(TAG, "⚠️ ITelephony answerRingingCall reflection failed: " + e.getMessage());
            }
        }

        JSObject result = new JSObject();
        result.put("success", answered);
        if (!answered) {
            result.put("error", "not_supported");
        }
        call.resolve(result);
    }

    /**
     * Obtenir infos Caller ID
     */
    @PluginMethod
    public void getCallerInfo(PluginCall call) {
        String phoneNumber = call.getString("phoneNumber", "");

        JSObject result = new JSObject();
        result.put("phoneNumber", phoneNumber);
        result.put("source", "unknown");

        // Lookup dans contacts
        String contactName = lookupContactName(phoneNumber);
        if (contactName != null) {
            result.put("name", contactName);
            result.put("source", "contacts");
            Log.d(TAG, "👤 Contact trouvé: " + contactName);
        }

        call.resolve(result);
    }

    /**
     * Récupérer les notes rapides saisies pendant l'appel via l'overlay natif.
     * Renvoie {nom, notes, phone} ou {nom: null} si rien.
     * Efface les notes après lecture.
     */
    @PluginMethod
    public void getQuickNotes(PluginCall call) {
        JSObject result = new JSObject();

        if (eventStore != null) {
            String[] quickNotes = eventStore.getQuickNotes();
            if (quickNotes != null) {
                result.put("nom", quickNotes[0]);
                result.put("notes", quickNotes[1]);
                result.put("phone", quickNotes[2]);
                eventStore.clearQuickNotes();
                Log.d(TAG, "📝 Notes rapides récupérées: nom=" + quickNotes[0]);
            } else {
                result.put("nom", null);
            }
        } else {
            result.put("nom", null);
        }

        call.resolve(result);
    }

    /**
     * Activer/désactiver le maintien de l'écran allumé (KeepScreenOn)
     */
    @PluginMethod
    public void setKeepScreenOn(PluginCall call) {
        boolean enabled = call.getBoolean("enabled", true);
        android.util.Log.d(TAG, "💡 setKeepScreenOn: " + enabled);

        try {
            MainActivity activity = MainActivity.getInstance();
            if (activity != null) {
                activity.runOnUiThread(() -> {
                    if (enabled) {
                        activity.getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O_MR1) {
                            activity.setTurnScreenOn(true);
                            activity.setShowWhenLocked(true);
                        } else {
                            activity.getWindow().addFlags(
                                android.view.WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON |
                                android.view.WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED |
                                android.view.WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
                            );
                        }
                    } else {
                        activity.clearKeepScreenOn();
                    }
                });
                com.getcapacitor.JSObject result = new com.getcapacitor.JSObject();
                result.put("success", true);
                call.resolve(result);
            } else {
                call.reject("MainActivity instance null");
            }
        } catch (Exception e) {
            android.util.Log.e(TAG, "❌ Erreur setKeepScreenOn: " + e.getMessage());
            call.reject(e.getMessage());
        }
    }

    /**
     * Retirer FLAG_KEEP_SCREEN_ON pour permettre la mise en veille.
     * Appelé depuis JS quand le workflow CallCom se ferme.
     */
    @PluginMethod
    public void clearKeepScreenOn(PluginCall call) {
        try {
            MainActivity activity = MainActivity.getInstance();
            if (activity != null) {
                activity.clearKeepScreenOn();
                Log.d(TAG, "💤 clearKeepScreenOn appelé depuis JS");
            } else {
                Log.w(TAG, "⚠️ MainActivity instance null pour clearKeepScreenOn");
            }
        } catch (Exception e) {
            Log.e(TAG, "❌ Erreur clearKeepScreenOn: " + e.getMessage());
        }

        JSObject result = new JSObject();
        result.put("success", true);
        call.resolve(result);
    }

    // Action overlay en attente (pour récupération au resume)
    private String pendingOverlayAction = null;
    private String pendingOverlayPhone = null;

    /**
     * Notifier une action depuis l'overlay (appelé par CallService)
     */
    public void notifyOverlayAction(String action, String phoneNumber) {
        // 1. Emettre l'event (si l'app est deja active)
        JSObject event = new JSObject();
        event.put("action", action);
        event.put("phoneNumber", phoneNumber);
        event.put("timestamp", System.currentTimeMillis());
        
        Log.d(TAG, "⚡ Action Overlay immédiate: " + action);
        notifyListeners("overlayAction", event);
        
        // 2. Stocker pour recuperation au resume (si l'app etait en pause)
        pendingOverlayAction = action;
        pendingOverlayPhone = phoneNumber;
    }

    /**
     * Récupérer et consommer l'action overlay en attente.
     * Appelé par le polling continu JS (toutes les 500ms).
     * TOUJOURS nettoie TOUTES les sources après lecture pour éviter les doublons.
     */
    @PluginMethod
    public void getPendingOverlayAction(PluginCall call) {
        JSObject result = new JSObject();

        // 1. Vérifier action en mémoire (prioritaire)
        if (pendingOverlayAction != null) {
            result.put("action", pendingOverlayAction);
            result.put("phoneNumber", pendingOverlayPhone);
            pendingOverlayAction = null;
            pendingOverlayPhone = null;
            Log.d(TAG, "📥 Action overlay récupérée (mémoire)");
        }
        // 2. Fallback: vérifier SharedPreferences (cas app en background pendant l'appel)
        else if (eventStore != null) {
            String choice = eventStore.getOverlayChoice();
            if (choice != null) {
                String phone = eventStore.getOverlayChoicePhone();
                result.put("action", choice);
                result.put("phoneNumber", phone != null ? phone : "");
                Log.d(TAG, "📥 Action overlay récupérée (SharedPreferences): " + choice);
            } else {
                result.put("action", null);
            }
        } else {
            result.put("action", null);
        }

        // TOUJOURS nettoyer SharedPreferences après lecture
        // Empêche le polling de retrouver la même action en boucle
        if (eventStore != null) {
            eventStore.clearOverlayChoice();
        }

        call.resolve(result);
    }

    /**
     * Notifier changement état appel (appelé par CallReceiver)
     */
    public void notifyCallStateChange(String state, String phoneNumber) {
        if (!isListening) {
            Log.d(TAG, "⚠️ Listener non actif, événement ignoré");
            return;
        }

        // Déterminer direction
        if ("ringing".equals(state) && "idle".equals(lastState)) {
            // Nouvel appel entrant
            currentDirection = "incoming";
            currentPhoneNumber = phoneNumber;
        } else if ("offhook".equals(state) && "idle".equals(lastState)) {
            // Nouvel appel sortant (pas de RINGING avant)
            currentDirection = "outgoing";
            currentPhoneNumber = phoneNumber;
        }

        // Utiliser le numéro actuel si pas fourni
        if (phoneNumber == null || phoneNumber.isEmpty()) {
            phoneNumber = currentPhoneNumber;
        } else {
            currentPhoneNumber = phoneNumber;
        }

        // Construire événement
        JSObject event = new JSObject();
        event.put("state", state);
        event.put("phoneNumber", phoneNumber != null ? phoneNumber : "");
        event.put("direction", currentDirection);
        event.put("timestamp", System.currentTimeMillis());

        // Ajouter nom contact si disponible
        if (phoneNumber != null && !phoneNumber.isEmpty()) {
            String contactName = lookupContactName(phoneNumber);
            if (contactName != null) {
                event.put("callerName", contactName);
                event.put("callerSource", "contacts");
            }
        }

        // Si idle (fin d'appel), inclure le choix overlay si disponible
        // Effacer après lecture pour éviter double traitement avec le polling
        if ("idle".equals(state) && eventStore != null) {
            String overlayChoice = eventStore.getOverlayChoice();
            if (overlayChoice != null) {
                event.put("overlayChoice", overlayChoice);
                eventStore.clearOverlayChoice();
                Log.d(TAG, "🎯 Choix overlay inclus dans événement idle (et nettoyé): " + overlayChoice);
            }
        }

        // Émettre événement vers JavaScript
        Log.d(TAG, "📤 Émission événement: state=" + state + ", phone=" + phoneNumber + ", dir=" + currentDirection);
        notifyListeners("callStateChanged", event);

        // Mettre à jour état
        lastState = state;

        // Reset si appel terminé
        if ("idle".equals(state)) {
            currentPhoneNumber = null;
            currentDirection = "incoming";
        }
    }

    /**
     * Lookup nom contact par numéro
     */
    private String lookupContactName(String phoneNumber) {
        if (phoneNumber == null || phoneNumber.isEmpty()) {
            return null;
        }

        // Vérifier permission
        if (ActivityCompat.checkSelfPermission(getContext(), Manifest.permission.READ_CONTACTS)
                != PackageManager.PERMISSION_GRANTED) {
            Log.w(TAG, "⚠️ Permission READ_CONTACTS manquante");
            return null;
        }

        try {
            Uri uri = Uri.withAppendedPath(
                ContactsContract.PhoneLookup.CONTENT_FILTER_URI,
                Uri.encode(phoneNumber)
            );

            Cursor cursor = getContext().getContentResolver().query(
                uri,
                new String[]{ContactsContract.PhoneLookup.DISPLAY_NAME},
                null,
                null,
                null
            );

            if (cursor != null) {
                try {
                    if (cursor.moveToFirst()) {
                        return cursor.getString(
                            cursor.getColumnIndexOrThrow(ContactsContract.PhoneLookup.DISPLAY_NAME)
                        );
                    }
                } finally {
                    cursor.close();
                }
            }
        } catch (Exception e) {
            Log.e(TAG, "❌ Erreur lookup contact: " + e.getMessage());
        }

        return null;
    }

    /**
     * V1.2 Caller ID Overlay - Reçoit les données client enrichies depuis JS.
     * Met à jour l'overlay CallService avec les infos business (nom, véhicule, CA, etc.)
     */
    @PluginMethod
    public void updateOverlayClientData(PluginCall call) {
        boolean found = call.getBoolean("found", false);
        String phoneNumber = call.getString("phoneNumber", "");
        String clientId = call.getString("clientId", "");
        String nom = call.getString("nom", "");
        String prenom = call.getString("prenom", "");
        String statut = call.getString("statut", "");
        String vehiculeMarque = call.getString("vehiculeMarque", "");
        String vehiculeModele = call.getString("vehiculeModele", "");
        int vehiculeAnnee = call.getInt("vehiculeAnnee", 0);
        Double caTotalDouble = call.getDouble("caTotal", 0.0);
        double caTotal = caTotalDouble != null ? caTotalDouble : 0.0;
        int nombreInterventions = call.getInt("nombreInterventions", 0);
        String derniereIntervention = call.getString("derniereIntervention", "");
        String risqueArnaque = call.getString("risqueArnaque", "");
        String actionRecommandee = call.getString("actionRecommandee", "");
        String noteSecurite = call.getString("noteSecurite", "");

        Log.d(TAG, "📋 Données client reçues: " + nom + " " + prenom + " (" + statut + ")");

        // Envoyer au CallService via Intent pour mettre à jour l'overlay
        android.content.Intent updateIntent = new android.content.Intent(getContext(), CallService.class);
        updateIntent.setAction("UPDATE_OVERLAY_CLIENT");
        updateIntent.putExtra("found", found);
        updateIntent.putExtra("phoneNumber", phoneNumber);
        updateIntent.putExtra("clientId", clientId);
        updateIntent.putExtra("nom", nom);
        updateIntent.putExtra("prenom", prenom);
        updateIntent.putExtra("statut", statut);
        updateIntent.putExtra("vehiculeMarque", vehiculeMarque);
        updateIntent.putExtra("vehiculeModele", vehiculeModele);
        updateIntent.putExtra("vehiculeAnnee", vehiculeAnnee);
        updateIntent.putExtra("caTotal", caTotal);
        updateIntent.putExtra("nombreInterventions", nombreInterventions);
        updateIntent.putExtra("derniereIntervention", derniereIntervention);
        updateIntent.putExtra("risqueArnaque", risqueArnaque);
        updateIntent.putExtra("actionRecommandee", actionRecommandee);
        updateIntent.putExtra("noteSecurite", noteSecurite);

        try {
            getContext().startService(updateIntent);
        } catch (Exception e) {
            Log.e(TAG, "❌ Erreur envoi données client au service: " + e.getMessage());
        }

        JSObject result = new JSObject();
        result.put("success", true);
        call.resolve(result);
    }

    /**
     * V1.3 DATA BRIDGE - Récupère les données du formulaire persistées par CallService.
     * Appelé par le polling JS (overlayFormService) quand l'app revient au premier plan.
     * Consomme les données après lecture (une seule fois).
     */
    @PluginMethod
    public void getPendingFormData(PluginCall call) {
        JSObject result = new JSObject();

        if (eventStore != null) {
            String formJson = eventStore.getPendingFormData();
            if (formJson != null) {
                try {
                    org.json.JSONObject form = new org.json.JSONObject(formJson);
                    result.put("hasPendingData", true);
                    result.put("comId", form.optString("comId", ""));
                    result.put("phoneNumber", form.optString("phoneNumber", ""));
                    result.put("marque", form.optString("marque", ""));
                    result.put("modele", form.optString("modele", ""));
                    result.put("annee", form.optString("annee", ""));
                    result.put("phase", form.optString("phase", ""));
                    result.put("cp", form.optString("cp", ""));
                    result.put("defauts", form.optString("defauts", "[]"));
                    result.put("ratingComm", form.optInt("ratingComm", 0));
                    result.put("ratingInterest", form.optInt("ratingInterest", 0));
                    result.put("timestamp", form.optLong("timestamp", System.currentTimeMillis()));

                    // Consommer après lecture
                    eventStore.clearFormData();
                    Log.d(TAG, "📋 Données formulaire récupérées et consommées: " + form.optString("comId"));
                } catch (org.json.JSONException e) {
                    Log.e(TAG, "❌ Erreur parsing données formulaire: " + e.getMessage());
                    result.put("hasPendingData", false);
                    eventStore.clearFormData();
                }
            } else {
                result.put("hasPendingData", false);
            }
        } else {
            result.put("hasPendingData", false);
        }

        call.resolve(result);
    }

    /**
     * V1.2 Formulaire Post-Appel Natif
     * Reçoit les données complètes du formulaire natif (marque, modèle, défauts, ratings...)
     * envoyé par CallService après la fin d'un appel.
     * Le JS (overlayFormService) stocke ces données dans Supabase.
     */
    @PluginMethod
    public void saveClientFromOverlay(PluginCall call) {
        String comId = call.getString("comId", "");
        String phoneNumber = call.getString("phoneNumber", "");
        String marque = call.getString("marque", "");
        String modele = call.getString("modele", "");
        String annee = call.getString("annee", "");
        String phase = call.getString("phase", "");
        String cp = call.getString("cp", "");
        int ratingComm = call.getInt("ratingComm", 0);
        int ratingInterest = call.getInt("ratingInterest", 0);
        String notes = call.getString("notes", "");
        String action = call.getString("action", "");

        // Défauts : reçu comme JSON array string
        String defautsJson = call.getString("defauts", "[]");

        Log.d(TAG, "saveClientFromOverlay: comId=" + comId + " marque=" + marque
                + " modele=" + modele + " phase=" + phase
                + " ratingComm=" + ratingComm + " ratingInterest=" + ratingInterest);

        JSObject result = new JSObject();
        result.put("success", true);
        result.put("comId", comId);
        result.put("phoneNumber", phoneNumber);
        result.put("marque", marque);
        result.put("modele", modele);
        result.put("annee", annee);
        result.put("phase", phase);
        result.put("cp", cp);
        result.put("ratingComm", ratingComm);
        result.put("ratingInterest", ratingInterest);
        result.put("notes", notes);
        result.put("action", action);
        result.put("defauts", defautsJson);
        result.put("timestamp", System.currentTimeMillis());

        // Émettre un événement pour que le JS puisse réagir
        JSObject event = new JSObject();
        event.put("comId", comId);
        event.put("phoneNumber", phoneNumber);
        event.put("marque", marque);
        event.put("modele", modele);
        event.put("annee", annee);
        event.put("phase", phase);
        event.put("cp", cp);
        event.put("ratingComm", ratingComm);
        event.put("ratingInterest", ratingInterest);
        event.put("notes", notes);
        event.put("action", action);
        event.put("defauts", defautsJson);
        event.put("timestamp", System.currentTimeMillis());
        notifyListeners("overlayFormSubmitted", event);

        call.resolve(result);
    }
}
