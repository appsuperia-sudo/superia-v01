package com.superia.com2000.callcom;

import android.app.role.RoleManager;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.telecom.Call;
import android.telecom.CallAudioState;
import android.telecom.TelecomManager;
import android.util.Log;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.List;

/**
 * Plugin Capacitor pour CALLCOM
 * Permet de contrôler les appels depuis React/TypeScript
 */
@CapacitorPlugin(name = "CallCom")
public class CallComPlugin extends Plugin {
    private static final String TAG = "CallComPlugin";
    private static final int REQUEST_CODE_SET_DEFAULT_DIALER = 1001;

    @Override
    public void load() {
        super.load();
        Log.e(TAG, "📞 CallComPlugin chargé !");

        // Configurer le listener pour recevoir les événements d'appel
        CallComService.setListener(new CallComService.CallComListener() {
            @Override
            public void onCallAdded(Call call) {
                JSObject data = new JSObject();
                data.put("event", "callAdded");
                data.put("phoneNumber", CallComService.getPhoneNumber(call));
                data.put("state", call.getState());
                data.put("stateString", CallComService.getStateString(call.getState()));
                data.put("isIncoming", CallComService.isIncoming(call));
                notifyListeners("callEvent", data);
            }

            @Override
            public void onCallRemoved(Call call) {
                JSObject data = new JSObject();
                data.put("event", "callRemoved");
                data.put("phoneNumber", CallComService.getPhoneNumber(call));
                data.put("duration", CallComService.getCallDuration(call));
                notifyListeners("callEvent", data);
            }

            @Override
            public void onCallStateChanged(Call call, int state) {
                JSObject data = new JSObject();
                data.put("event", "callStateChanged");
                data.put("phoneNumber", CallComService.getPhoneNumber(call));
                data.put("state", state);
                data.put("stateString", CallComService.getStateString(state));
                notifyListeners("callEvent", data);
            }

            @Override
            public void onAudioStateChanged(CallAudioState audioState) {
                JSObject data = new JSObject();
                data.put("event", "audioStateChanged");
                data.put("isMuted", audioState.isMuted());
                data.put("route", audioState.getRoute());
                data.put("isSpeaker", audioState.getRoute() == CallAudioState.ROUTE_SPEAKER);
                notifyListeners("callEvent", data);
            }
        });
    }

    /**
     * Vérifier si Superia est le Default Dialer
     */
    @PluginMethod
    public void isDefaultDialer(PluginCall call) {
        boolean isDefault = false;
        try {
            TelecomManager telecomManager = (TelecomManager)
                getContext().getSystemService(Context.TELECOM_SERVICE);
            if (telecomManager != null) {
                String defaultDialer = telecomManager.getDefaultDialerPackage();
                isDefault = getContext().getPackageName().equals(defaultDialer);
            }
        } catch (Exception e) {
            Log.e(TAG, "Erreur vérification default dialer: " + e.getMessage());
        }

        JSObject ret = new JSObject();
        ret.put("isDefault", isDefault);
        call.resolve(ret);
    }

    /**
     * Demander à devenir le Default Dialer
     */
    @PluginMethod
    public void requestDefaultDialer(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                // Android 10+ : Utiliser RoleManager
                RoleManager roleManager = getContext().getSystemService(RoleManager.class);
                if (roleManager != null && roleManager.isRoleAvailable(RoleManager.ROLE_DIALER)) {
                    if (!roleManager.isRoleHeld(RoleManager.ROLE_DIALER)) {
                        Intent intent = roleManager.createRequestRoleIntent(RoleManager.ROLE_DIALER);
                        getActivity().startActivityForResult(intent, REQUEST_CODE_SET_DEFAULT_DIALER);
                    }
                }
            } else {
                // Android 9 et moins
                Intent intent = new Intent(TelecomManager.ACTION_CHANGE_DEFAULT_DIALER);
                intent.putExtra(TelecomManager.EXTRA_CHANGE_DEFAULT_DIALER_PACKAGE_NAME,
                    getContext().getPackageName());
                getActivity().startActivityForResult(intent, REQUEST_CODE_SET_DEFAULT_DIALER);
            }
            call.resolve();
        } catch (Exception e) {
            Log.e(TAG, "Erreur request default dialer: " + e.getMessage());
            call.reject("Erreur: " + e.getMessage());
        }
    }

    /**
     * Obtenir les appels actifs
     */
    @PluginMethod
    public void getActiveCalls(PluginCall call) {
        JSObject ret = new JSObject();
        List<Call> calls = CallComService.getActiveCalls();

        org.json.JSONArray callsArray = new org.json.JSONArray();
        for (Call c : calls) {
            JSObject callObj = new JSObject();
            callObj.put("phoneNumber", CallComService.getPhoneNumber(c));
            callObj.put("state", c.getState());
            callObj.put("stateString", CallComService.getStateString(c.getState()));
            callObj.put("isIncoming", CallComService.isIncoming(c));
            callObj.put("duration", CallComService.getCallDuration(c));
            callsArray.put(callObj);
        }

        ret.put("calls", callsArray);
        ret.put("count", calls.size());
        call.resolve(ret);
    }

    /**
     * Répondre à l'appel en cours
     */
    @PluginMethod
    public void answerCall(PluginCall call) {
        try {
            List<Call> calls = CallComService.getActiveCalls();
            for (Call c : calls) {
                if (c.getState() == Call.STATE_RINGING) {
                    CallComService.answerCall(c);
                    call.resolve();
                    return;
                }
            }
            call.reject("Aucun appel entrant à répondre");
        } catch (Exception e) {
            call.reject("Erreur: " + e.getMessage());
        }
    }

    /**
     * Refuser l'appel en cours
     */
    @PluginMethod
    public void rejectCall(PluginCall call) {
        try {
            List<Call> calls = CallComService.getActiveCalls();
            for (Call c : calls) {
                if (c.getState() == Call.STATE_RINGING) {
                    CallComService.rejectCall(c);
                    call.resolve();
                    return;
                }
            }
            call.reject("Aucun appel entrant à refuser");
        } catch (Exception e) {
            call.reject("Erreur: " + e.getMessage());
        }
    }

    /**
     * Raccrocher l'appel actif
     */
    @PluginMethod
    public void hangupCall(PluginCall call) {
        try {
            List<Call> calls = CallComService.getActiveCalls();
            for (Call c : calls) {
                if (c.getState() == Call.STATE_ACTIVE ||
                    c.getState() == Call.STATE_DIALING ||
                    c.getState() == Call.STATE_CONNECTING) {
                    CallComService.hangupCall(c);
                    call.resolve();
                    return;
                }
            }
            // Si pas d'appel actif, raccrocher n'importe quel appel
            if (!calls.isEmpty()) {
                CallComService.hangupCall(calls.get(0));
                call.resolve();
                return;
            }
            call.reject("Aucun appel à raccrocher");
        } catch (Exception e) {
            call.reject("Erreur: " + e.getMessage());
        }
    }

    /**
     * Mettre en attente / reprendre
     */
    @PluginMethod
    public void toggleHold(PluginCall call) {
        try {
            List<Call> calls = CallComService.getActiveCalls();
            for (Call c : calls) {
                if (c.getState() == Call.STATE_ACTIVE) {
                    CallComService.holdCall(c);
                    call.resolve();
                    return;
                } else if (c.getState() == Call.STATE_HOLDING) {
                    CallComService.unholdCall(c);
                    call.resolve();
                    return;
                }
            }
            call.reject("Aucun appel à mettre en attente");
        } catch (Exception e) {
            call.reject("Erreur: " + e.getMessage());
        }
    }

    /**
     * Activer/désactiver le mute
     */
    @PluginMethod
    public void toggleMute(PluginCall call) {
        try {
            CallComService service = CallComService.getInstance();
            if (service != null) {
                CallAudioState audioState = service.getCallAudioState();
                if (audioState != null) {
                    service.setMutedState(!audioState.isMuted());
                    call.resolve();
                    return;
                }
            }
            call.reject("Service non disponible");
        } catch (Exception e) {
            call.reject("Erreur: " + e.getMessage());
        }
    }

    /**
     * Activer/désactiver le haut-parleur
     */
    @PluginMethod
    public void toggleSpeaker(PluginCall call) {
        try {
            CallComService service = CallComService.getInstance();
            if (service != null) {
                CallAudioState audioState = service.getCallAudioState();
                if (audioState != null) {
                    int currentRoute = audioState.getRoute();
                    int newRoute = (currentRoute == CallAudioState.ROUTE_SPEAKER)
                        ? CallAudioState.ROUTE_EARPIECE
                        : CallAudioState.ROUTE_SPEAKER;
                    service.setAudioRoute(newRoute);
                    call.resolve();
                    return;
                }
            }
            call.reject("Service non disponible");
        } catch (Exception e) {
            call.reject("Erreur: " + e.getMessage());
        }
    }

    /**
     * Obtenir l'état audio actuel
     */
    @PluginMethod
    public void getAudioState(PluginCall call) {
        try {
            CallComService service = CallComService.getInstance();
            if (service != null) {
                CallAudioState audioState = service.getCallAudioState();
                if (audioState != null) {
                    JSObject ret = new JSObject();
                    ret.put("isMuted", audioState.isMuted());
                    ret.put("route", audioState.getRoute());
                    ret.put("isSpeaker", audioState.getRoute() == CallAudioState.ROUTE_SPEAKER);
                    ret.put("isBluetooth", audioState.getRoute() == CallAudioState.ROUTE_BLUETOOTH);
                    call.resolve(ret);
                    return;
                }
            }
            call.reject("Service non disponible");
        } catch (Exception e) {
            call.reject("Erreur: " + e.getMessage());
        }
    }

    /**
     * Envoyer un DTMF
     */
    @PluginMethod
    public void sendDtmf(PluginCall call) {
        String digit = call.getString("digit");
        if (digit == null || digit.isEmpty()) {
            call.reject("Digit requis");
            return;
        }

        try {
            List<Call> calls = CallComService.getActiveCalls();
            for (Call c : calls) {
                if (c.getState() == Call.STATE_ACTIVE) {
                    CallComService.sendDtmf(c, digit.charAt(0));
                    call.resolve();
                    return;
                }
            }
            call.reject("Aucun appel actif");
        } catch (Exception e) {
            call.reject("Erreur: " + e.getMessage());
        }
    }
}
