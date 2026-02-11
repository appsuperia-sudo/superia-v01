package com.superia.com2000;

import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;
import com.getcapacitor.BridgeActivity;

/**
 * MainActivity - Point d'entrée Android pour SUPERIA
 *
 * Enregistre les plugins natifs Capacitor personnalisés.
 * Gère les intent extras depuis CallService (action CallCom).
 *
 * SUPERIA V1.1.161
 */
public class MainActivity extends BridgeActivity {

    private static MainActivity instance;
    private android.os.Handler mainHandler;

    // Timeout sécurité: retirer FLAG_KEEP_SCREEN_ON après 5 minutes max
    private Runnable clearScreenFlagsRunnable;
    private static final long SCREEN_ON_TIMEOUT_MS = 5 * 60 * 1000;

    // Debounce: éviter les intents dupliqués
    private long lastCallComIntentTime = 0;
    private static final long CALLCOM_DEBOUNCE_MS = 30000; // 30 secondes

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // IMPORTANT: super.onCreate() AVANT registerPlugin() (Capacitor 7)
        super.onCreate(savedInstanceState);

        instance = this;
        mainHandler = new android.os.Handler(android.os.Looper.getMainLooper());

        // Configuration pour Xiaomi : Permettre le réveil mais PAS de forçage permanent
        // On retire FLAG_KEEP_SCREEN_ON d'ici pour économiser la batterie
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD |
                           WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED |
                           WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        }

        // Enregistrer les plugins APRÈS super.onCreate()
        registerPlugin(CallManagerPlugin.class);
        registerPlugin(AIAccessibilityPlugin.class);
        registerPlugin(SMSReceiverPlugin.class);
        
        // Vielle version experte CALLCOM
        registerPlugin(com.superia.com2000.callcom.CallComPlugin.class);
        registerPlugin(com.superia.com2000.callcom.CallHistoryPlugin.class);
        registerPlugin(com.superia.com2000.callcom.GoogleContactsPlugin.class);

        // Vérifier si lancé avec action CallCom
        handleCallComIntent(getIntent());
    }

    /**
     * Instance statique pour les plugins natifs
     */
    public static MainActivity getInstance() {
        return instance;
    }

    /**
     * Retire les flags écran (appelé par CallManagerPlugin quand CallCom se ferme)
     */
    public void clearKeepScreenOn() {
        runOnUiThread(() -> {
            try {
                getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
                    setTurnScreenOn(false);
                    setShowWhenLocked(false);
                } else {
                    getWindow().clearFlags(
                        WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON |
                        WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED |
                        WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
                    );
                }
                android.util.Log.d("MainActivity", "💤 FLAG_KEEP_SCREEN_ON retiré - écran peut se mettre en veille");
            } catch (Exception e) {
                android.util.Log.e("MainActivity", "❌ Erreur clearKeepScreenOn: " + e.getMessage());
            }
        });

        // Annuler le timeout de sécurité
        if (clearScreenFlagsRunnable != null) {
            if (mainHandler == null) {
                mainHandler = new android.os.Handler(android.os.Looper.getMainLooper());
            }
            mainHandler.removeCallbacks(clearScreenFlagsRunnable);
            clearScreenFlagsRunnable = null;
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent); // Mettre à jour getIntent() pour Capacitor

        android.util.Log.d("MainActivity", "📥 onNewIntent appelé! action=" +
            (intent != null ? intent.getStringExtra("action") : "null"));

        // Gérer l'action CallCom
        handleCallComIntent(intent);
    }

    /**
     * Si l'app est ouverte par CallService avec action "create_client",
     * forcer l'écran à rester allumé et injecter JS directement dans le WebView.
     *
     * Utilise un mécanisme de retry agressif (5 tentatives sur 5 secondes)
     * pour s'assurer que le WebView reçoit l'événement.
     */
    private void handleCallComIntent(Intent intent) {
        if (intent == null) return;

        String action = intent.getStringExtra("action");
        String phone = intent.getStringExtra("phone");

        android.util.Log.d("MainActivity", "🔍 handleCallComIntent: action=" + action + " phone=" + phone);

        if ("create_client".equals(action) || "incoming_call".equals(action)) {
            // Debounce: ignorer les intents dupliqués dans les 30 secondes
            long now = System.currentTimeMillis();
            if (now - lastCallComIntentTime < CALLCOM_DEBOUNCE_MS) {
                android.util.Log.d("MainActivity", "⏭️ Intent d'appel ignoré (debounce 30s)");
                return;
            }
            lastCallComIntentTime = now;

            // Garder écran allumé pendant l'appel
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

            // Afficher par-dessus l'écran de verrouillage
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
                setTurnScreenOn(true);
                setShowWhenLocked(true);
            } else {
                getWindow().addFlags(
                    WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON |
                    WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED |
                    WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
                );
            }

            // Sécurité: retirer automatiquement après 10 minutes max
            // Initialiser mainHandler si null (peut arriver si onNewIntent avant onCreate)
            if (mainHandler == null) {
                mainHandler = new android.os.Handler(android.os.Looper.getMainLooper());
            }
            if (clearScreenFlagsRunnable != null) {
                mainHandler.removeCallbacks(clearScreenFlagsRunnable);
            }
            clearScreenFlagsRunnable = this::clearKeepScreenOn;
            mainHandler.postDelayed(clearScreenFlagsRunnable, 10 * 60 * 1000);
            android.util.Log.d("MainActivity", "⏰ Auto-clear écran dans 10 min");

            // Consommer l'extra pour ne pas le relire
            intent.removeExtra("action");

            // Navigation automatique si nouvel appel
            if ("incoming_call".equals(action)) {
                final String phoneNumber = phone != null ? phone : "";
                android.util.Log.d("MainActivity", "🚀 Navigation forcée pour appel: " + phoneNumber);
                
                // On utilise injectCallComEvent pour s'assurer que le WebView est prêt
                int[] delays = {50, 200, 500};
                for (int i = 0; i < delays.length; i++) {
                    final int attempt = i + 1;
                    new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(() -> {
                        injectNavigationToCall(phoneNumber, attempt);
                    }, delays[i]);
                }
            }
        }
    }

    /**
     * Force la navigation vers la page d'appel dans le WebView.
     * V1.1.206: Corrigé pour BrowserRouter (history.pushState au lieu de hash).
     * Utilise aussi un dispatchEvent pour que React Router capte le changement.
     */
    private void injectNavigationToCall(String phoneNumber, int attempt) {
        try {
            if (getBridge() != null && getBridge().getWebView() != null) {
                String escapedPhone = phoneNumber.replace("'", "\\'").replace("\"", "\\\"");
                String targetPath = "/incoming-call?phone=" + escapedPhone + "&mode=ringing";
                // Utiliser history.pushState + popstate event pour que React Router détecte le changement
                String js = "(function() {" +
                    "if (window.location.pathname === '/incoming-call') return 'ALREADY_THERE';" +
                    "window.history.pushState({}, '', '" + targetPath + "');" +
                    "window.dispatchEvent(new PopStateEvent('popstate'));" +
                    "console.log('[MainActivity] Navigation forcée vers " + targetPath + " (tentative " + attempt + ")');" +
                    "return 'OK';" +
                    "})()";
                getBridge().getWebView().evaluateJavascript(js, (result) -> {
                    android.util.Log.d("MainActivity", "✅ Navigation tentative " + attempt + " result: " + result);
                });
            }
        } catch (Exception e) {
            android.util.Log.e("MainActivity", "❌ Erreur navigation: " + e.getMessage());
        }
    }

    /**
     * Injecte l'événement callcom-create-client dans le WebView.
     * Vérifie d'abord si le workflow n'est pas déjà démarré pour éviter les doublons.
     */
    private void injectCallComEvent(String phoneNumber, int attempt) {
        try {
            if (getBridge() != null && getBridge().getWebView() != null) {
                // Le JS vérifie d'abord si window.__callcomStarted est set pour éviter les doublons
                String js = "(function() {" +
                    "if (window.__callcomStarted) { return 'SKIP'; }" +
                    "window.__callcomStarted = true;" +
                    "window.dispatchEvent(new CustomEvent('callcom-create-client', " +
                    "{ detail: { phone: '" + phoneNumber.replace("'", "\\'") + "' } }));" +
                    "console.log('🎯 [MainActivity] JS injection OK (tentative " + attempt + ")');" +
                    "setTimeout(function() { window.__callcomStarted = false; }, 10000);" +
                    "return 'OK';" +
                    "})()";
                getBridge().getWebView().evaluateJavascript(js, (result) -> {
                    android.util.Log.d("MainActivity",
                        "✅ JS injection tentative " + attempt + " résultat: " + result);
                });
            } else {
                android.util.Log.w("MainActivity",
                    "⚠️ WebView pas prêt (tentative " + attempt + ")");
            }
        } catch (Exception e) {
            android.util.Log.e("MainActivity",
                "❌ Erreur injection JS tentative " + attempt + ": " + e.getMessage());
        }
    }
}
