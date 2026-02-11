package com.superia.com2000;

import android.content.Context;
import android.content.Intent;
import android.provider.Settings;
import android.text.TextUtils;
import android.util.Log;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.List;

/**
 * AIAccessibilityPlugin - Bridge Capacitor pour AIAccessibilityService
 *
 * Permet au JavaScript de contrôler la capture de texte IA
 * SUPERIA V1.1.150
 */
@CapacitorPlugin(name = "AIAccessibility")
public class AIAccessibilityPlugin extends Plugin {

    private static final String TAG = "AIAccessibilityPlugin";

    @Override
    public void load() {
        super.load();
        Log.d(TAG, "✅ AIAccessibilityPlugin chargé");
    }

    /**
     * Vérifie si le service d'accessibilité est activé
     */
    @PluginMethod
    public void isEnabled(PluginCall call) {
        boolean enabled = isAccessibilityServiceEnabled();
        Log.d(TAG, "🔍 Service accessibilité activé: " + enabled);

        JSObject result = new JSObject();
        result.put("enabled", enabled);
        call.resolve(result);
    }

    /**
     * Ouvre les paramètres d'accessibilité
     */
    @PluginMethod
    public void openSettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            Log.d(TAG, "⚙️ Paramètres accessibilité ouverts");
            call.resolve();
        } catch (Exception e) {
            Log.e(TAG, "❌ Erreur ouverture paramètres: " + e.getMessage());
            call.reject("Impossible d'ouvrir les paramètres", e);
        }
    }

    /**
     * Démarre la capture de texte IA
     */
    @PluginMethod
    public void startCapture(PluginCall call) {
        if (!isAccessibilityServiceEnabled()) {
            Log.w(TAG, "⚠️ Service accessibilité non activé");
            JSObject result = new JSObject();
            result.put("success", false);
            call.resolve(result);
            return;
        }

        AIAccessibilityService.startCapture();
        Log.d(TAG, "▶️ Capture démarrée");

        JSObject result = new JSObject();
        result.put("success", true);
        call.resolve(result);
    }

    /**
     * Arrête la capture et retourne les textes
     */
    @PluginMethod
    public void stopCapture(PluginCall call) {
        List<String> texts = AIAccessibilityService.stopCapture();
        Log.d(TAG, "⏹️ Capture arrêtée, " + texts.size() + " textes");

        JSArray textsArray = new JSArray();
        for (String text : texts) {
            textsArray.put(text);
        }

        JSObject result = new JSObject();
        result.put("texts", textsArray);
        call.resolve(result);
    }

    /**
     * Récupère les textes capturés sans arrêter
     */
    @PluginMethod
    public void getCapturedTexts(PluginCall call) {
        List<String> texts = AIAccessibilityService.getCapturedTexts();

        JSArray textsArray = new JSArray();
        for (String text : texts) {
            textsArray.put(text);
        }

        JSObject result = new JSObject();
        result.put("texts", textsArray);
        call.resolve(result);
    }

    /**
     * Vérifie si notre service d'accessibilité est activé dans les paramètres Android
     */
    private boolean isAccessibilityServiceEnabled() {
        Context context = getContext();
        String serviceName = context.getPackageName() + "/" + AIAccessibilityService.class.getName();

        try {
            int enabled = Settings.Secure.getInt(
                context.getContentResolver(),
                Settings.Secure.ACCESSIBILITY_ENABLED
            );

            if (enabled != 1) {
                return false;
            }

            String enabledServices = Settings.Secure.getString(
                context.getContentResolver(),
                Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
            );

            if (enabledServices != null) {
                TextUtils.SimpleStringSplitter splitter = new TextUtils.SimpleStringSplitter(':');
                splitter.setString(enabledServices);

                while (splitter.hasNext()) {
                    String service = splitter.next();
                    if (service.equalsIgnoreCase(serviceName)) {
                        return true;
                    }
                }
            }
        } catch (Settings.SettingNotFoundException e) {
            Log.e(TAG, "❌ Erreur lecture paramètres accessibilité: " + e.getMessage());
        }

        // Fallback: vérifier si l'instance du service existe
        return AIAccessibilityService.isServiceEnabled();
    }
}
