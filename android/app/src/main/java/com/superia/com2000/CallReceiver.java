package com.superia.com2000;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.telephony.TelephonyManager;
import android.util.Log;

/**
 * CallReceiver - BroadcastReceiver pour événements téléphoniques
 *
 * Écoute les changements d'état des appels et:
 * 1. Tente d'envoyer au CallManagerPlugin si disponible
 * 2. Sinon, persiste l'événement dans CallEventStore pour traitement ultérieur
 *
 * SUPERIA V1.1.151
 */
public class CallReceiver extends BroadcastReceiver {
    private static final String TAG = "SuperiaCallReceiver";

    // État pour déterminer la direction
    private static String lastState = "idle";
    private static String currentPhoneNumber = null;
    private static String currentDirection = "incoming";

    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent.getAction();
        Log.d(TAG, "📞 Call event received: " + action);

        if (TelephonyManager.ACTION_PHONE_STATE_CHANGED.equals(action)) {
            String state = intent.getStringExtra(TelephonyManager.EXTRA_STATE);
            String phoneNumber = intent.getStringExtra(TelephonyManager.EXTRA_INCOMING_NUMBER);

            Log.d(TAG, "📞 Phone state: " + state + ", Number: " + phoneNumber);

            // Convertir état Android en état simplifié
            String simplifiedState = "idle";
            if (TelephonyManager.EXTRA_STATE_RINGING.equals(state)) {
                simplifiedState = "ringing";
                Log.d(TAG, "📲 Appel entrant de: " + phoneNumber);
            } else if (TelephonyManager.EXTRA_STATE_OFFHOOK.equals(state)) {
                simplifiedState = "offhook";
                Log.d(TAG, "📞 Appel décroché");
            } else if (TelephonyManager.EXTRA_STATE_IDLE.equals(state)) {
                simplifiedState = "idle";
                Log.d(TAG, "📴 Appel terminé");
            }

            // Déterminer la direction
            if ("ringing".equals(simplifiedState) && "idle".equals(lastState)) {
                currentDirection = "incoming";
                currentPhoneNumber = phoneNumber;
            } else if ("offhook".equals(simplifiedState) && "idle".equals(lastState)) {
                currentDirection = "outgoing";
                currentPhoneNumber = phoneNumber;
            }

            // Utiliser le numéro courant si pas fourni
            // Android 10+: EXTRA_INCOMING_NUMBER est souvent null
            // Fallback: récupérer depuis CallerIdService (CallScreeningService)
            if (phoneNumber == null || phoneNumber.isEmpty()) {
                phoneNumber = currentPhoneNumber;
            }
            if (phoneNumber == null || phoneNumber.isEmpty()) {
                phoneNumber = CallerIdService.getLastIncomingNumber();
                if (phoneNumber != null) {
                    Log.d(TAG, "📞 Numéro récupéré depuis CallerIdService: " + phoneNumber);
                }
            }
            if (phoneNumber != null && !phoneNumber.isEmpty()) {
                currentPhoneNumber = phoneNumber;
            }

            // Démarrer le Foreground Service pour maintenir le processus (Android 14+)
            startCallService(context, simplifiedState, phoneNumber);

            // RÉVEIL ÉCRAN ET AFFICHAGE APP : Dès que ça sonne ou qu'on décroche
            if ("ringing".equals(simplifiedState) || "offhook".equals(simplifiedState)) {
                Intent activityIntent = new Intent(context, MainActivity.class);
                activityIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | 
                                      Intent.FLAG_ACTIVITY_SINGLE_TOP | 
                                      Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
                activityIntent.putExtra("action", "incoming_call");
                activityIntent.putExtra("phone", phoneNumber);
                
                // Forcer le réveil du système
                context.startActivity(activityIntent);
                Log.d(TAG, "🚀 MainActivity forcée au premier plan pour: " + simplifiedState);
            }

            // Notifier le plugin ou persister l'événement
            notifyOrPersist(context, simplifiedState, phoneNumber, currentDirection);

            // Mettre à jour l'état
            lastState = simplifiedState;

            // Reset si appel terminé
            if ("idle".equals(simplifiedState)) {
                currentPhoneNumber = null;
                currentDirection = "incoming";
            }

        } else if (Intent.ACTION_NEW_OUTGOING_CALL.equals(action)) {
            String phoneNumber = intent.getStringExtra(Intent.EXTRA_PHONE_NUMBER);
            Log.d(TAG, "📤 Appel sortant vers: " + phoneNumber);
            currentDirection = "outgoing";
            currentPhoneNumber = phoneNumber;
        }
    }

    /**
     * Démarre le Foreground Service pour garder le processus vivant (Android 14+)
     */
    private void startCallService(Context context, String state, String phoneNumber) {
        try {
            Intent serviceIntent = new Intent(context, CallService.class);
            serviceIntent.putExtra("state", state);
            serviceIntent.putExtra("number", phoneNumber);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(serviceIntent);
            } else {
                context.startService(serviceIntent);
            }
            Log.d(TAG, "🚀 CallService démarré: " + state);
        } catch (Exception e) {
            Log.e(TAG, "❌ Erreur démarrage CallService: " + e.getMessage());
        }
    }

    /**
     * Tente d'envoyer au plugin, sinon persiste pour traitement ultérieur
     */
    private void notifyOrPersist(Context context, String state, String phoneNumber, String direction) {
        try {
            CallManagerPlugin plugin = CallManagerPlugin.getInstance();

            if (plugin != null) {
                // Plugin disponible - envoi direct
                plugin.notifyCallStateChange(state, phoneNumber);
                Log.d(TAG, "✅ Événement transmis au plugin: " + state);
            } else {
                // Plugin non disponible - persister l'événement
                Log.w(TAG, "⚠️ Plugin non initialisé - persistance de l'événement");

                CallEventStore store = new CallEventStore(context);
                store.addPendingEvent(state, phoneNumber, direction);
                store.saveCallState(state, phoneNumber, direction);

                Log.d(TAG, "💾 Événement persisté pour traitement ultérieur");
            }
        } catch (Exception e) {
            Log.e(TAG, "❌ Erreur notification/persistance: " + e.getMessage());

            // Fallback: toujours essayer de persister
            try {
                CallEventStore store = new CallEventStore(context);
                store.addPendingEvent(state, phoneNumber, direction);
            } catch (Exception ex) {
                Log.e(TAG, "❌ Échec persistance de secours: " + ex.getMessage());
            }
        }
    }
}
