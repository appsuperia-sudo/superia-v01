package com.superia.com2000;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.telephony.TelephonyManager;
import android.util.Log;

/**
 * BROADCAST RECEIVER STATIQUE - PHONE STATE
 *
 * Déclaré dans AndroidManifest.xml
 * Détecte changements état téléphone (sonnerie, décroché, raccroché)
 *
 * Ce receiver fonctionne MÊME SI l'app est fermée
 */
public class PhoneStaticReceiver extends BroadcastReceiver {

    private static final String TAG = "PhoneStaticReceiver";

    @Override
    public void onReceive(Context context, Intent intent) {
        Log.d(TAG, "========================================");
        Log.d(TAG, "🔥🔥🔥 PHONE STATE BROADCAST REÇU !!! 🔥🔥🔥");
        Log.d(TAG, "========================================");

        if (intent.getAction() == null) {
            Log.w(TAG, "⚠️ Intent action null");
            return;
        }

        Log.d(TAG, "Action: " + intent.getAction());

        if (!TelephonyManager.ACTION_PHONE_STATE_CHANGED.equals(intent.getAction())) {
            Log.w(TAG, "⚠️ Action incorrecte: " + intent.getAction());
            return;
        }

        try {
            String state = intent.getStringExtra(TelephonyManager.EXTRA_STATE);
            String phoneNumber = intent.getStringExtra(TelephonyManager.EXTRA_INCOMING_NUMBER);

            Log.d(TAG, "========================================");
            Log.d(TAG, "📞 CHANGEMENT ÉTAT TÉLÉPHONE DÉTECTÉ");
            Log.d(TAG, "========================================");
            Log.d(TAG, "État: " + state);
            Log.d(TAG, "Numéro: " + (phoneNumber != null ? phoneNumber : "null/masqué"));
            Log.d(TAG, "========================================");

            if (state == null) {
                Log.w(TAG, "⚠️ État null");
                return;
            }

            // Log détaillé selon état
            if (TelephonyManager.EXTRA_STATE_RINGING.equals(state)) {
                Log.d(TAG, "🔔🔔🔔 SONNERIE - Appel entrant !");
                Log.d(TAG, "Appelant: " + (phoneNumber != null ? phoneNumber : "Numéro masqué"));

                // Forcer volume MAX si heures ouvrables + téléphone silencieux
                boolean forced = AudioIntelligentManager.handleIncomingCall(context);
                if (forced) {
                    Log.d(TAG, "✅ Volume audio forcé MAX (heures ouvrables)");
                }

            } else if (TelephonyManager.EXTRA_STATE_OFFHOOK.equals(state)) {
                Log.d(TAG, "📱📱📱 DÉCROCHÉ - Communication en cours");

            } else if (TelephonyManager.EXTRA_STATE_IDLE.equals(state)) {
                Log.d(TAG, "📵📵📵 IDLE - Appel terminé ou aucun appel");

                // Restaurer paramètres audio d'origine
                boolean restored = AudioIntelligentManager.handleCallEnded(context);
                if (restored) {
                    Log.d(TAG, "✅ Paramètres audio restaurés");
                }

            } else {
                Log.d(TAG, "❓ État inconnu: " + state);
            }

            Log.d(TAG, "========================================");

        } catch (Exception e) {
            Log.e(TAG, "❌❌❌ ERREUR traitement phone state", e);
            e.printStackTrace();
        }
    }
}
