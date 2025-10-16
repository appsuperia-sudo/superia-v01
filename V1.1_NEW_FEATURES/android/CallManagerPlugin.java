package com.superia.com2000;

import android.Manifest;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.media.AudioManager;
import android.net.Uri;
import android.provider.ContactsContract;
import android.telephony.TelephonyManager;
import android.os.Build;
import android.util.Log;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;

import java.io.InputStream;

/**
 * PLUGIN NATIF ANDROID - GESTION APPELS
 *
 * Fonctionnalités:
 * - Détection appels entrants/sortants automatique
 * - Activation/désactivation haut-parleur
 * - Récupération numéro appelant
 * - Gestion état appel (ringing, offhook, idle)
 * - Enrichissement Caller ID (nom entreprise, photo/logo)
 */
@CapacitorPlugin(
    name = "CallManager",
    permissions = {
        @Permission(
            strings = {
                Manifest.permission.READ_PHONE_STATE,
                Manifest.permission.READ_CALL_LOG,
                Manifest.permission.MODIFY_AUDIO_SETTINGS
            },
            alias = "phone"
        )
    }
)
public class CallManagerPlugin extends Plugin {

    private static final String TAG = "CallManagerPlugin";
    private AudioManager audioManager;
    private PhoneStateReceiver phoneStateReceiver;
    private boolean isListening = false;

    @Override
    public void load() {
        super.load();
        audioManager = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
    }

    /**
     * Récupérer infos Caller ID enrichies (nom, photo)
     */
    @PluginMethod
    public void getCallerInfo(PluginCall call) {
        String phoneNumber = call.getString("phoneNumber");

        if (phoneNumber == null || phoneNumber.isEmpty()) {
            call.reject("Phone number required");
            return;
        }

        try {
            JSObject callerInfo = lookupCallerID(phoneNumber);
            call.resolve(callerInfo);

        } catch (Exception e) {
            Log.e(TAG, "Error looking up caller info", e);
            call.reject("Failed to lookup caller info: " + e.getMessage());
        }
    }

    /**
     * Lookup Caller ID via Contacts + Google Phone API
     */
    private JSObject lookupCallerID(String phoneNumber) {
        JSObject result = new JSObject();
        result.put("phoneNumber", phoneNumber);

        // 1. Chercher dans Contacts Android
        JSObject contactInfo = lookupInContacts(phoneNumber);
        if (contactInfo != null) {
            result.put("name", contactInfo.getString("name"));
            result.put("photoUri", contactInfo.getString("photoUri"));
            result.put("source", "contacts");
            return result;
        }

        // 2. TODO: Chercher via Google Phone Lookup API
        // (nécessite API key Google Places ou Phone Number Lookup)
        result.put("name", null);
        result.put("photoUri", null);
        result.put("source", "unknown");

        return result;
    }

    /**
     * Chercher numéro dans Contacts Android
     */
    private JSObject lookupInContacts(String phoneNumber) {
        Uri uri = Uri.withAppendedPath(
            ContactsContract.PhoneLookup.CONTENT_FILTER_URI,
            Uri.encode(phoneNumber)
        );

        String[] projection = {
            ContactsContract.PhoneLookup.DISPLAY_NAME,
            ContactsContract.PhoneLookup.PHOTO_URI,
            ContactsContract.PhoneLookup._ID
        };

        try (Cursor cursor = getContext().getContentResolver().query(
            uri, projection, null, null, null
        )) {
            if (cursor != null && cursor.moveToFirst()) {
                JSObject contact = new JSObject();

                int nameIndex = cursor.getColumnIndex(ContactsContract.PhoneLookup.DISPLAY_NAME);
                int photoIndex = cursor.getColumnIndex(ContactsContract.PhoneLookup.PHOTO_URI);

                String name = nameIndex >= 0 ? cursor.getString(nameIndex) : null;
                String photoUri = photoIndex >= 0 ? cursor.getString(photoIndex) : null;

                contact.put("name", name);
                contact.put("photoUri", photoUri);

                Log.d(TAG, "✅ Contact trouvé: " + name);
                return contact;
            }
        } catch (Exception e) {
            Log.e(TAG, "Erreur lookup contacts", e);
        }

        return null;
    }

    /**
     * Démarrer écoute des appels
     */
    @PluginMethod
    public void startCallListener(PluginCall call) {
        if (isListening) {
            call.resolve(createResult(true, "Already listening"));
            return;
        }

        // Vérifier permissions
        if (!hasPhonePermissions()) {
            call.reject("Missing phone permissions");
            return;
        }

        try {
            // Créer receiver
            phoneStateReceiver = new PhoneStateReceiver();

            // Enregistrer receiver
            IntentFilter filter = new IntentFilter();
            filter.addAction(TelephonyManager.ACTION_PHONE_STATE_CHANGED);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                getContext().registerReceiver(phoneStateReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
            } else {
                getContext().registerReceiver(phoneStateReceiver, filter);
            }

            isListening = true;
            call.resolve(createResult(true, "Call listener started"));

        } catch (Exception e) {
            call.reject("Failed to start listener: " + e.getMessage());
        }
    }

    /**
     * Arrêter écoute des appels
     */
    @PluginMethod
    public void stopCallListener(PluginCall call) {
        if (!isListening) {
            call.resolve(createResult(true, "Not listening"));
            return;
        }

        try {
            if (phoneStateReceiver != null) {
                getContext().unregisterReceiver(phoneStateReceiver);
                phoneStateReceiver = null;
            }

            isListening = false;
            call.resolve(createResult(true, "Call listener stopped"));

        } catch (Exception e) {
            call.reject("Failed to stop listener: " + e.getMessage());
        }
    }

    /**
     * Activer haut-parleur
     */
    @PluginMethod
    public void setSpeakerphoneOn(PluginCall call) {
        Boolean enabled = call.getBoolean("enabled", true);

        try {
            audioManager.setMode(AudioManager.MODE_IN_CALL);
            audioManager.setSpeakerphoneOn(enabled);

            JSObject result = new JSObject();
            result.put("success", true);
            result.put("speakerphoneOn", enabled);
            call.resolve(result);

        } catch (Exception e) {
            call.reject("Failed to set speakerphone: " + e.getMessage());
        }
    }

    /**
     * Vérifier si haut-parleur activé
     */
    @PluginMethod
    public void isSpeakerphoneOn(PluginCall call) {
        try {
            boolean isOn = audioManager.isSpeakerphoneOn();

            JSObject result = new JSObject();
            result.put("speakerphoneOn", isOn);
            call.resolve(result);

        } catch (Exception e) {
            call.reject("Failed to check speakerphone: " + e.getMessage());
        }
    }

    /**
     * Vérifier permissions téléphone
     */
    private boolean hasPhonePermissions() {
        return ContextCompat.checkSelfPermission(
            getContext(),
            Manifest.permission.READ_PHONE_STATE
        ) == PackageManager.PERMISSION_GRANTED;
    }

    /**
     * Créer objet résultat
     */
    private JSObject createResult(boolean success, String message) {
        JSObject result = new JSObject();
        result.put("success", success);
        result.put("message", message);
        return result;
    }

    /**
     * BROADCAST RECEIVER - DÉTECTION ÉTAT TÉLÉPHONE
     */
    private class PhoneStateReceiver extends BroadcastReceiver {
        private String lastState = TelephonyManager.EXTRA_STATE_IDLE;

        @Override
        public void onReceive(Context context, Intent intent) {
            String action = intent.getAction();

            if (TelephonyManager.ACTION_PHONE_STATE_CHANGED.equals(action)) {
                String state = intent.getStringExtra(TelephonyManager.EXTRA_STATE);
                String phoneNumber = intent.getStringExtra(TelephonyManager.EXTRA_INCOMING_NUMBER);

                // Éviter duplicatas
                if (state != null && !state.equals(lastState)) {
                    lastState = state;
                    handlePhoneStateChange(state, phoneNumber);
                }
            }
        }

        private void handlePhoneStateChange(String state, String phoneNumber) {
            JSObject data = new JSObject();

            // État appel
            String callState = "idle";
            if (TelephonyManager.EXTRA_STATE_RINGING.equals(state)) {
                callState = "ringing";
            } else if (TelephonyManager.EXTRA_STATE_OFFHOOK.equals(state)) {
                callState = "offhook"; // Décroché
            } else if (TelephonyManager.EXTRA_STATE_IDLE.equals(state)) {
                callState = "idle"; // Terminé
            }

            data.put("state", callState);
            data.put("phoneNumber", phoneNumber != null ? phoneNumber : "");
            data.put("direction", callState.equals("ringing") ? "incoming" : "outgoing");
            data.put("timestamp", System.currentTimeMillis());

            // Enrichir avec Caller ID si disponible
            if (phoneNumber != null && !phoneNumber.isEmpty()) {
                JSObject callerInfo = lookupCallerID(phoneNumber);
                data.put("callerName", callerInfo.getString("name"));
                data.put("callerPhotoUri", callerInfo.getString("photoUri"));
                data.put("callerSource", callerInfo.getString("source"));
            }

            // Émettre événement vers JS
            notifyListeners("callStateChanged", data);
        }
    }
}
