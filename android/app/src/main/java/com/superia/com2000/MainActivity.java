package com.superia.com2000;

import android.content.Intent;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

  @Override
  public void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);

    // Enregistrer plugins (APRÈS super.onCreate pour Capacitor 7)
    registerPlugin(CallManagerPlugin.class);
    registerPlugin(SMSReceiverPlugin.class);
    registerPlugin(SMSSenderPlugin.class);
    registerPlugin(SMSHistoryPlugin.class);
    registerPlugin(CalendarPlugin.class);
    registerPlugin(PhoneCallPlugin.class);
    registerPlugin(CallLogPlugin.class);
    registerPlugin(AlarmPlugin.class);
    registerPlugin(AudioPlugin.class);

    // Plugins IA (Android 15)
    registerPlugin(VoiceRecorderPlugin.class);
    registerPlugin(SpeechRecognitionPlugin.class);
    registerPlugin(SpeechRecognizerPlugin.class);

    // Démarrer service foreground pour app toujours active
    // DÉSACTIVÉ : Causait crash au démarrage sur Android 13+
    // L'utilisateur peut l'activer manuellement depuis les Paramètres
    // startForegroundService();
  }

  private void startForegroundService() {
    try {
      Intent serviceIntent = new Intent(this, ForegroundService.class);
      if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
        startForegroundService(serviceIntent);
      } else {
        startService(serviceIntent);
      }
      android.util.Log.d("MainActivity", "✅ ForegroundService démarré");
    } catch (Exception e) {
      android.util.Log.e("MainActivity", "❌ Erreur démarrage ForegroundService", e);
    }
  }
}
