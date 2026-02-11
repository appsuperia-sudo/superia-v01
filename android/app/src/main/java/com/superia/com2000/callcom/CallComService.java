package com.superia.com2000.callcom;

import android.content.Intent;
import com.superia.com2000.MainActivity;
import android.os.Build;
import android.telecom.Call;
import android.telecom.CallAudioState;
import android.telecom.InCallService;
import android.util.Log;

import java.util.ArrayList;
import java.util.List;

/**
 * CALLCOM - Service de gestion d'appels complet pour Superia
 *
 * Remplace l'écran d'appel natif Android par l'interface Superia.
 * Permet :
 * - Affichage de la fiche client pendant l'appel
 * - Répondre / Refuser les appels
 * - Enregistrement audio
 * - Notes vocales et écrites
 */
public class CallComService extends InCallService {
    private static final String TAG = "CallComService";

    // Singleton pour accès depuis l'UI
    private static CallComService instance;
    private static List<Call> activeCalls = new ArrayList<>();
    private static CallComListener listener;

    public interface CallComListener {
        void onCallAdded(Call call);
        void onCallRemoved(Call call);
        void onCallStateChanged(Call call, int state);
        void onAudioStateChanged(CallAudioState audioState);
    }

    public static CallComService getInstance() {
        return instance;
    }

    public static void setListener(CallComListener l) {
        listener = l;
    }

    public static List<Call> getActiveCalls() {
        return new ArrayList<>(activeCalls);
    }

    @Override
    public void onCreate() {
        super.onCreate();
        instance = this;
        Log.e(TAG, "========================================");
        Log.e(TAG, "🔥 CALLCOM SERVICE CRÉÉ !");
        Log.e(TAG, "========================================");
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        instance = null;
        Log.e(TAG, "🔥 CALLCOM SERVICE DÉTRUIT");
    }

    /**
     * Appelé quand un nouvel appel arrive (entrant ou sortant)
     */
    @Override
    public void onCallAdded(Call call) {
        super.onCallAdded(call);
        activeCalls.add(call);

        String number = getPhoneNumber(call);
        int state = call.getState();
        String stateStr = getStateString(state);

        Log.e(TAG, "========================================");
        Log.e(TAG, "📞 NOUVEL APPEL AJOUTÉ !");
        Log.e(TAG, "📱 Numéro: " + number);
        Log.e(TAG, "📊 État: " + stateStr);
        Log.e(TAG, "========================================");

        // Enregistrer le callback pour suivre les changements d'état
        call.registerCallback(callCallback);

        // Notifier le listener
        if (listener != null) {
            listener.onCallAdded(call);
        }

        // Lancer l'écran d'appel Superia
        launchCallScreen(call, number, state);
    }

    /**
     * Appelé quand un appel se termine
     */
    @Override
    public void onCallRemoved(Call call) {
        super.onCallRemoved(call);
        activeCalls.remove(call);
        call.unregisterCallback(callCallback);

        String number = getPhoneNumber(call);
        Log.e(TAG, "📴 APPEL TERMINÉ: " + number);

        if (listener != null) {
            listener.onCallRemoved(call);
        }
    }

    /**
     * Appelé quand l'état audio change (speaker, mute, etc.)
     */
    @Override
    public void onCallAudioStateChanged(CallAudioState audioState) {
        super.onCallAudioStateChanged(audioState);
        Log.e(TAG, "🔊 Audio state changed: " +
            "muted=" + audioState.isMuted() +
            ", route=" + audioState.getRoute());

        if (listener != null) {
            listener.onAudioStateChanged(audioState);
        }
    }

    /**
     * Callback pour suivre les changements d'état de chaque appel
     */
    private final Call.Callback callCallback = new Call.Callback() {
        @Override
        public void onStateChanged(Call call, int state) {
            String number = getPhoneNumber(call);
            String stateStr = getStateString(state);
            Log.e(TAG, "📞 État changé: " + number + " -> " + stateStr);

            if (listener != null) {
                listener.onCallStateChanged(call, state);
            }

            // Si l'appel devient actif (décroché), mettre à jour l'UI
            if (state == Call.STATE_ACTIVE) {
                Log.e(TAG, "✅ APPEL ACTIF - En communication");
            }
        }
    };

    /**
     * Lancer l'écran d'appel Superia
     */
    private void launchCallScreen(Call call, String number, int state) {
        try {
            Intent intent = new Intent(this, MainActivity.class);
            intent.addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK |
                Intent.FLAG_ACTIVITY_CLEAR_TOP |
                Intent.FLAG_ACTIVITY_SINGLE_TOP |
                Intent.FLAG_ACTIVITY_REORDER_TO_FRONT
            );

            // Mode selon l'état
            String mode = "unknown";
            if (state == Call.STATE_RINGING) {
                mode = "ringing";
                intent.putExtra("ringing_call", true);
            } else if (state == Call.STATE_DIALING || state == Call.STATE_CONNECTING) {
                mode = "dialing";
            } else if (state == Call.STATE_ACTIVE) {
                mode = "active";
            }

            intent.putExtra("from_callcom", true);
            intent.putExtra("callcom_mode", mode);
            intent.putExtra("phone_number", number);
            intent.putExtra("unlock_screen", true);

            Log.e(TAG, "🚀 Lancement écran appel: mode=" + mode + ", number=" + number);
            startActivity(intent);

        } catch (Exception e) {
            Log.e(TAG, "❌ Erreur lancement écran: " + e.getMessage());
        }
    }

    // =========================================================
    // ACTIONS SUR LES APPELS
    // =========================================================

    /**
     * Répondre à un appel entrant
     */
    public static void answerCall(Call call) {
        if (call != null) {
            Log.e(TAG, "📞 RÉPONDRE à l'appel");
            call.answer(0); // 0 = video state none
        }
    }

    /**
     * Refuser un appel entrant
     */
    public static void rejectCall(Call call) {
        if (call != null) {
            Log.e(TAG, "❌ REFUSER l'appel");
            call.reject(false, null);
        }
    }

    /**
     * Raccrocher un appel en cours
     */
    public static void hangupCall(Call call) {
        if (call != null) {
            Log.e(TAG, "📴 RACCROCHER l'appel");
            call.disconnect();
        }
    }

    /**
     * Mettre en attente
     */
    public static void holdCall(Call call) {
        if (call != null) {
            Log.e(TAG, "⏸️ METTRE EN ATTENTE");
            call.hold();
        }
    }

    /**
     * Reprendre un appel en attente
     */
    public static void unholdCall(Call call) {
        if (call != null) {
            Log.e(TAG, "▶️ REPRENDRE l'appel");
            call.unhold();
        }
    }

    /**
     * Activer/désactiver le mute (wrapper)
     */
    public void setMutedState(boolean muted) {
        Log.e(TAG, "🔇 Mute: " + muted);
        super.setMuted(muted);
    }

    /**
     * Activer/désactiver le haut-parleur (wrapper)
     */
    public void setSpeakerOn(boolean speakerOn) {
        Log.e(TAG, "🔊 Speaker: " + speakerOn);
        int route = speakerOn ? CallAudioState.ROUTE_SPEAKER : CallAudioState.ROUTE_EARPIECE;
        super.setAudioRoute(route);
    }

    /**
     * Envoyer un DTMF (touche clavier)
     */
    public static void sendDtmf(Call call, char digit) {
        if (call != null) {
            Log.e(TAG, "🔢 DTMF: " + digit);
            call.playDtmfTone(digit);
            call.stopDtmfTone();
        }
    }

    // =========================================================
    // UTILITAIRES
    // =========================================================

    /**
     * Obtenir le numéro de téléphone d'un appel
     */
    public static String getPhoneNumber(Call call) {
        if (call == null) return "Inconnu";
        try {
            Call.Details details = call.getDetails();
            if (details != null && details.getHandle() != null) {
                return details.getHandle().getSchemeSpecificPart();
            }
        } catch (Exception e) {
            Log.e(TAG, "Erreur récupération numéro: " + e.getMessage());
        }
        return "Inconnu";
    }

    /**
     * Obtenir le nom de l'état en français
     */
    public static String getStateString(int state) {
        switch (state) {
            case Call.STATE_NEW: return "NOUVEAU";
            case Call.STATE_DIALING: return "NUMÉROTATION";
            case Call.STATE_RINGING: return "SONNERIE";
            case Call.STATE_HOLDING: return "EN ATTENTE";
            case Call.STATE_ACTIVE: return "ACTIF";
            case Call.STATE_DISCONNECTED: return "TERMINÉ";
            case Call.STATE_CONNECTING: return "CONNEXION";
            case Call.STATE_DISCONNECTING: return "DÉCONNEXION";
            case Call.STATE_SELECT_PHONE_ACCOUNT: return "SÉLECTION COMPTE";
            case Call.STATE_SIMULATED_RINGING: return "SONNERIE SIMULÉE";
            case Call.STATE_AUDIO_PROCESSING: return "TRAITEMENT AUDIO";
            default: return "INCONNU (" + state + ")";
        }
    }

    /**
     * Vérifier si un appel est entrant
     */
    public static boolean isIncoming(Call call) {
        if (call == null) return false;
        int direction = call.getDetails().getCallDirection();
        return direction == Call.Details.DIRECTION_INCOMING;
    }

    /**
     * Obtenir la durée de l'appel en secondes
     */
    public static long getCallDuration(Call call) {
        if (call == null) return 0;
        try {
            Call.Details details = call.getDetails();
            if (details != null) {
                long connectTime = details.getConnectTimeMillis();
                if (connectTime > 0) {
                    return (System.currentTimeMillis() - connectTime) / 1000;
                }
            }
        } catch (Exception e) {
            Log.e(TAG, "Erreur durée: " + e.getMessage());
        }
        return 0;
    }
}
