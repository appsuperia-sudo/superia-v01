package com.superia.com2000;

import android.Manifest;
import android.content.pm.PackageManager;
import android.telephony.SmsManager;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * PLUGIN CAPACITOR POUR ENVOI SMS
 * Permet d'envoyer des SMS depuis l'app Android
 */
@CapacitorPlugin(
    name = "SMSSender",
    permissions = {
        @com.getcapacitor.annotation.Permission(
            strings = { Manifest.permission.SEND_SMS },
            alias = "sendSms"
        )
    }
)
public class SMSSenderPlugin extends Plugin {

    private static final String TAG = "SMSSenderPlugin";
    private static final int REQUEST_SEND_SMS = 1001;

    /**
     * Envoyer un SMS
     */
    @PluginMethod
    public void sendSMS(PluginCall call) {
        String phoneNumber = call.getString("phoneNumber");
        String message = call.getString("message");

        if (phoneNumber == null || phoneNumber.isEmpty()) {
            call.reject("phoneNumber requis");
            return;
        }

        if (message == null || message.isEmpty()) {
            call.reject("message requis");
            return;
        }

        // Vérifier permission SEND_SMS
        if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.SEND_SMS)
                != PackageManager.PERMISSION_GRANTED) {

            // Demander permission
            if (!getPermissionState("sendSms").equals("granted")) {
                requestPermissionForAlias("sendSms", call, "sendSMSAfterPermission");
                return;
            }

            call.reject("Permission SEND_SMS refusée");
            return;
        }

        executeSendSMS(call, phoneNumber, message);
    }

    /**
     * Callback après demande de permission
     */
    @PluginMethod
    public void sendSMSAfterPermission(PluginCall call) {
        String phoneNumber = call.getString("phoneNumber");
        String message = call.getString("message");

        if (getPermissionState("sendSms").equals("granted")) {
            executeSendSMS(call, phoneNumber, message);
        } else {
            call.reject("Permission SEND_SMS refusée par l'utilisateur");
        }
    }

    /**
     * Exécuter l'envoi SMS
     */
    private void executeSendSMS(PluginCall call, String phoneNumber, String message) {
        try {
            // SmsManager pour envoyer SMS
            SmsManager smsManager = SmsManager.getDefault();

            // Si message > 160 caractères, diviser en plusieurs parties
            if (message.length() > 160) {
                java.util.ArrayList<String> messageParts = smsManager.divideMessage(message);
                smsManager.sendMultipartTextMessage(
                    phoneNumber,
                    null,
                    messageParts,
                    null,
                    null
                );
            } else {
                smsManager.sendTextMessage(
                    phoneNumber,
                    null,
                    message,
                    null,
                    null
                );
            }

            JSObject result = new JSObject();
            result.put("success", true);
            result.put("message", "SMS envoyé avec succès à " + phoneNumber);
            call.resolve(result);

        } catch (Exception e) {
            call.reject("Erreur envoi SMS: " + e.getMessage(), e);
        }
    }

    /**
     * Vérifier si l'appareil peut envoyer des SMS
     */
    @PluginMethod
    public void canSendSMS(PluginCall call) {
        boolean hasPermission = ContextCompat.checkSelfPermission(
            getContext(),
            Manifest.permission.SEND_SMS
        ) == PackageManager.PERMISSION_GRANTED;

        JSObject result = new JSObject();
        result.put("available", hasPermission);
        call.resolve(result);
    }
}
