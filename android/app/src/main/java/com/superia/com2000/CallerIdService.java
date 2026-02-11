package com.superia.com2000;

import android.content.Intent;
import android.os.Build;
import android.telecom.Call;
import android.telecom.CallScreeningService;
import android.util.Log;

import androidx.annotation.NonNull;
import androidx.annotation.RequiresApi;

/**
 * CallerIdService - CallScreeningService pour identifier les appels entrants
 *
 * C'est le SEUL service qui reçoit le numéro de téléphone sur Android 10+.
 * Il transmet le numéro au CallReceiver via un broadcast interne,
 * puis lance MainActivity avec le numéro pour afficher IncomingCallPage.
 *
 * SUPERIA V1.2
 */
@RequiresApi(api = Build.VERSION_CODES.N)
public class CallerIdService extends CallScreeningService {
    private static final String TAG = "SuperiaCallerIdService";

    // Stockage statique du dernier numéro pour que CallReceiver puisse y accéder
    private static String lastIncomingNumber = null;

    public static String getLastIncomingNumber() {
        return lastIncomingNumber;
    }

    @Override
    public void onScreenCall(@NonNull Call.Details callDetails) {
        String phoneNumber = null;

        // Récupérer le numéro
        if (callDetails.getHandle() != null) {
            phoneNumber = callDetails.getHandle().getSchemeSpecificPart();
            Log.d(TAG, "📞 Appel entrant de: " + phoneNumber);
        } else {
            Log.w(TAG, "⚠️ Pas de numéro dans callDetails");
        }

        // Sauvegarder le numéro pour CallReceiver
        lastIncomingNumber = phoneNumber;

        // Lancer MainActivity avec le numéro pour afficher IncomingCallPage
        if (phoneNumber != null && !phoneNumber.isEmpty()) {
            try {
                Intent activityIntent = new Intent(this, MainActivity.class);
                activityIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                activityIntent.putExtra("action", "incoming_call");
                activityIntent.putExtra("phone", phoneNumber);
                startActivity(activityIntent);
                Log.d(TAG, "🚀 MainActivity lancée avec numéro: " + phoneNumber);
            } catch (Exception e) {
                Log.e(TAG, "❌ Erreur lancement MainActivity: " + e.getMessage());
            }
        }

        // Laisser passer l'appel (ne pas bloquer)
        CallResponse.Builder response = new CallResponse.Builder();
        response.setDisallowCall(false);
        response.setRejectCall(false);
        response.setSkipCallLog(false);
        response.setSkipNotification(false);

        respondToCall(callDetails, response.build());
        Log.d(TAG, "✅ Appel autorisé");
    }
}
