package com.superia.com2000;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.provider.Telephony;
import android.telephony.SmsMessage;
import android.util.Log;

/**
 * BROADCAST RECEIVER STATIQUE - SMS
 *
 * Déclaré dans AndroidManifest.xml
 * Android 8+ REQUIERT une déclaration statique pour SMS_RECEIVED
 *
 * Ce receiver fonctionne MÊME SI l'app est fermée
 */
public class SMSStaticReceiver extends BroadcastReceiver {

    private static final String TAG = "SMSStaticReceiver";

    @Override
    public void onReceive(Context context, Intent intent) {
        Log.d(TAG, "========================================");
        Log.d(TAG, "🔥🔥🔥 SMS BROADCAST REÇU !!! 🔥🔥🔥");
        Log.d(TAG, "========================================");

        if (intent.getAction() == null) {
            Log.w(TAG, "⚠️ Intent action null");
            return;
        }

        Log.d(TAG, "Action: " + intent.getAction());

        if (!Telephony.Sms.Intents.SMS_RECEIVED_ACTION.equals(intent.getAction())) {
            Log.w(TAG, "⚠️ Action incorrecte: " + intent.getAction());
            return;
        }

        try {
            // Extraire messages SMS
            Bundle bundle = intent.getExtras();
            if (bundle == null) {
                Log.e(TAG, "❌ Bundle null");
                return;
            }

            SmsMessage[] messages = Telephony.Sms.Intents.getMessagesFromIntent(intent);

            if (messages == null || messages.length == 0) {
                Log.e(TAG, "❌ Aucun message extrait");
                return;
            }

            Log.d(TAG, "📩 Nombre de messages: " + messages.length);

            for (SmsMessage message : messages) {
                if (message == null) {
                    Log.w(TAG, "⚠️ Message null, skip");
                    continue;
                }

                String phoneNumber = message.getDisplayOriginatingAddress();
                String messageBody = message.getMessageBody();
                long timestamp = message.getTimestampMillis();

                Log.d(TAG, "========================================");
                Log.d(TAG, "📱 NOUVEAU SMS DÉTECTÉ");
                Log.d(TAG, "========================================");
                Log.d(TAG, "De: " + phoneNumber);
                Log.d(TAG, "Message: " + messageBody);
                Log.d(TAG, "Timestamp: " + timestamp);
                Log.d(TAG, "========================================");

                // TODO: Relayer vers plugin Capacitor si app active
                // Pour l'instant, juste logger
            }

        } catch (Exception e) {
            Log.e(TAG, "❌❌❌ ERREUR traitement SMS", e);
            e.printStackTrace();
        }
    }
}
