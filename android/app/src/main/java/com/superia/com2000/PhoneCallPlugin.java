package com.superia.com2000;

import android.Manifest;
import android.content.Intent;
import android.net.Uri;
import android.util.Log;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;

@CapacitorPlugin(
    name = "PhoneCallPlugin",
    permissions = {
        @Permission(strings = { Manifest.permission.CALL_PHONE }, alias = "call")
    }
)
public class PhoneCallPlugin extends Plugin {
    private static final String TAG = "PhoneCallPlugin";

    @PluginMethod
    public void checkPermissions(PluginCall call) {
        Log.d(TAG, "📞 checkPermissions");

        boolean granted = getPermissionState("call") == com.getcapacitor.PermissionState.GRANTED;

        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestPermissions(PluginCall call) {
        Log.d(TAG, "📞 requestPermissions");

        if (getPermissionState("call") != com.getcapacitor.PermissionState.GRANTED) {
            requestAllPermissions(call, "permissionCallback");
        } else {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
        }
    }

    @PluginMethod
    public void permissionCallback(PluginCall call) {
        boolean granted = getPermissionState("call") == com.getcapacitor.PermissionState.GRANTED;

        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void makeCall(PluginCall call) {
        String phoneNumber = call.getString("phoneNumber");

        if (phoneNumber == null || phoneNumber.isEmpty()) {
            call.reject("Phone number required");
            return;
        }

        Log.d(TAG, "📞 makeCall: " + phoneNumber);

        try {
            // Vérifier permission
            if (getPermissionState("call") != com.getcapacitor.PermissionState.GRANTED) {
                call.reject("CALL_PHONE permission not granted");
                return;
            }

            // Créer Intent pour appeler
            Intent callIntent = new Intent(Intent.ACTION_CALL);
            callIntent.setData(Uri.parse("tel:" + phoneNumber));

            // Vérifier si une app peut gérer l'Intent
            if (callIntent.resolveActivity(getContext().getPackageManager()) != null) {
                getContext().startActivity(callIntent);

                Log.d(TAG, "✅ Appel initié: " + phoneNumber);

                JSObject ret = new JSObject();
                ret.put("success", true);
                call.resolve(ret);
            } else {
                call.reject("No app can handle phone calls");
            }

        } catch (Exception e) {
            Log.e(TAG, "❌ Error making call", e);
            call.reject("Failed to make call", e);
        }
    }

    @PluginMethod
    public void openDialer(PluginCall call) {
        String phoneNumber = call.getString("phoneNumber");

        if (phoneNumber == null || phoneNumber.isEmpty()) {
            call.reject("Phone number required");
            return;
        }

        Log.d(TAG, "📞 openDialer: " + phoneNumber);

        try {
            // ACTION_DIAL ne nécessite pas de permission, juste ouvre le composeur
            Intent dialIntent = new Intent(Intent.ACTION_DIAL);
            dialIntent.setData(Uri.parse("tel:" + phoneNumber));

            if (dialIntent.resolveActivity(getContext().getPackageManager()) != null) {
                getContext().startActivity(dialIntent);

                Log.d(TAG, "✅ Composeur ouvert: " + phoneNumber);

                JSObject ret = new JSObject();
                ret.put("success", true);
                call.resolve(ret);
            } else {
                call.reject("No dialer app found");
            }

        } catch (Exception e) {
            Log.e(TAG, "❌ Error opening dialer", e);
            call.reject("Failed to open dialer", e);
        }
    }
}
