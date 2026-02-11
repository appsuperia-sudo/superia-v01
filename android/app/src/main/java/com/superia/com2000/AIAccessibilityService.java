package com.superia.com2000;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.AccessibilityServiceInfo;
import android.content.Context;
import android.content.Intent;
import android.telephony.TelephonyManager;
import android.util.Log;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;

import java.util.ArrayList;
import java.util.List;

/**
 * 🤖 Service d'Accessibilité pour capturer le texte de HyperAI Xiaomi
 * Lit le contenu des apps IA pendant les appels pour enrichir les notes
 * SUPERIA V1.1.150
 */
public class AIAccessibilityService extends AccessibilityService {
    private static final String TAG = "SuperiaAIAccessibility";

    // Packages à surveiller (Xiaomi AI, Google Assistant, etc.)
    private static final String[] TARGET_PACKAGES = {
        "com.xiaomi.aiasst.vision",      // HyperAI Xiaomi
        "com.google.android.as",          // Google Assistant
        "com.android.systemui"            // System UI (caller info)
    };

    private static AIAccessibilityService instance;
    private List<String> capturedTexts = new ArrayList<>();
    private boolean isCapturing = false;

    @Override
    public void onCreate() {
        super.onCreate();
        instance = this;
        Log.d(TAG, "🤖 AIAccessibilityService créé");
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        instance = null;
        Log.d(TAG, "🤖 AIAccessibilityService détruit");
    }

    @Override
    protected void onServiceConnected() {
        super.onServiceConnected();
        Log.d(TAG, "✅ AIAccessibilityService connecté");

        // Configuration du service
        AccessibilityServiceInfo info = new AccessibilityServiceInfo();
        info.eventTypes = AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED
                        | AccessibilityEvent.TYPE_VIEW_TEXT_CHANGED;
        info.feedbackType = AccessibilityServiceInfo.FEEDBACK_GENERIC;
        info.notificationTimeout = 100;
        info.flags = AccessibilityServiceInfo.FLAG_RETRIEVE_INTERACTIVE_WINDOWS;

        // Surveiller les packages cibles
        info.packageNames = TARGET_PACKAGES;

        setServiceInfo(info);
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        if (!isCapturing) return;

        String packageName = event.getPackageName() != null
            ? event.getPackageName().toString()
            : "";

        // Vérifier si c'est un package cible
        boolean isTarget = false;
        for (String pkg : TARGET_PACKAGES) {
            if (packageName.equals(pkg)) {
                isTarget = true;
                break;
            }
        }

        if (!isTarget) return;

        Log.d(TAG, "📱 Event de: " + packageName);

        // Extraire le texte
        AccessibilityNodeInfo source = event.getSource();
        if (source != null) {
            extractTextFromNode(source);
            source.recycle();
        }
    }

    /**
     * Extrait récursivement le texte de tous les nœuds
     */
    private void extractTextFromNode(AccessibilityNodeInfo node) {
        if (node == null) return;

        // Récupérer le texte du nœud
        CharSequence text = node.getText();
        if (text != null && text.length() > 0) {
            String textStr = text.toString().trim();
            if (!textStr.isEmpty() && !capturedTexts.contains(textStr)) {
                capturedTexts.add(textStr);
                Log.d(TAG, "📝 Texte capturé: " + textStr);
            }
        }

        // Récursion sur les enfants
        for (int i = 0; i < node.getChildCount(); i++) {
            AccessibilityNodeInfo child = node.getChild(i);
            if (child != null) {
                extractTextFromNode(child);
                child.recycle();
            }
        }
    }

    @Override
    public void onInterrupt() {
        Log.d(TAG, "⚠️ AIAccessibilityService interrompu");
    }

    // ═══════════════════════════════════════════════════════════════════
    // API STATIQUE (accessible depuis le plugin Capacitor)
    // ═══════════════════════════════════════════════════════════════════

    /**
     * Démarre la capture de texte
     */
    public static void startCapture() {
        if (instance != null) {
            instance.isCapturing = true;
            instance.capturedTexts.clear();
            Log.d(TAG, "▶️ Capture démarrée");
        }
    }

    /**
     * Arrête la capture et retourne les textes
     */
    public static List<String> stopCapture() {
        if (instance != null) {
            instance.isCapturing = false;
            List<String> result = new ArrayList<>(instance.capturedTexts);
            instance.capturedTexts.clear();
            Log.d(TAG, "⏹️ Capture arrêtée, " + result.size() + " textes");
            return result;
        }
        return new ArrayList<>();
    }

    /**
     * Récupère les textes capturés sans arrêter
     */
    public static List<String> getCapturedTexts() {
        if (instance != null) {
            return new ArrayList<>(instance.capturedTexts);
        }
        return new ArrayList<>();
    }

    /**
     * Vérifie si le service est actif
     */
    public static boolean isServiceEnabled() {
        return instance != null;
    }
}
