package com.superia.com2000;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.Build;
import android.provider.Telephony;
import android.telephony.SmsMessage;
import android.util.Log;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * PLUGIN NATIF ANDROID - RÉCEPTION SMS
 * Détecte automatiquement SMS entrants
 * Émet événements vers JavaScript
 */
@CapacitorPlugin(name = "SMSReceiver")
public class SMSReceiverPlugin extends Plugin {

  private static final String TAG = "SMSReceiverPlugin";
  private SMSBroadcastReceiver smsReceiver;

  /**
   * Démarrer écoute SMS
   */
  @PluginMethod
  public void startSMSListener(PluginCall call) {
    try {
      // Créer receiver
      smsReceiver = new SMSBroadcastReceiver();

      // Enregistrer receiver pour SMS
      IntentFilter filter = new IntentFilter();
      filter.addAction(Telephony.Sms.Intents.SMS_RECEIVED_ACTION);
      filter.setPriority(IntentFilter.SYSTEM_HIGH_PRIORITY);

      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        getContext().registerReceiver(smsReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
      } else {
        getContext().registerReceiver(smsReceiver, filter);
      }

      Log.d(TAG, "==============================================");
      Log.d(TAG, "✅✅✅ SMS LISTENER DYNAMIQUE ACTIVÉ !");
      Log.d(TAG, "==============================================");

      call.resolve(new JSObject()
        .put("success", true)
        .put("message", "SMS listener started")
      );

    } catch (Exception e) {
      Log.e(TAG, "❌ Erreur activation SMS listener", e);
      call.reject("Erreur activation SMS listener", e);
    }
  }

  /**
   * Arrêter écoute SMS
   */
  @PluginMethod
  public void stopSMSListener(PluginCall call) {
    try {
      if (smsReceiver != null) {
        getContext().unregisterReceiver(smsReceiver);
        smsReceiver = null;
        Log.d(TAG, "🛑 SMS Listener arrêté");
      }

      call.resolve(new JSObject()
        .put("success", true)
        .put("message", "SMS listener stopped")
      );

    } catch (Exception e) {
      Log.e(TAG, "Erreur arrêt SMS listener", e);
      call.reject("Erreur arrêt SMS listener", e);
    }
  }

  /**
   * BroadcastReceiver pour SMS
   */
  private class SMSBroadcastReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
      if (intent.getAction() == null ||
          !intent.getAction().equals(Telephony.Sms.Intents.SMS_RECEIVED_ACTION)) {
        return;
      }

      try {
        // Extraire messages SMS
        SmsMessage[] messages = Telephony.Sms.Intents.getMessagesFromIntent(intent);

        for (SmsMessage message : messages) {
          if (message == null) continue;

          String phoneNumber = message.getDisplayOriginatingAddress();
          String messageBody = message.getMessageBody();
          long timestamp = message.getTimestampMillis();

          Log.d(TAG, "========================================");
          Log.d(TAG, "📩📩📩 SMS DYNAMIQUE REÇU !!!");
          Log.d(TAG, "De: " + phoneNumber);
          Log.d(TAG, "Message: " + messageBody);
          Log.d(TAG, "========================================");

          // Émettre événement vers JavaScript
          JSObject data = new JSObject();
          data.put("phoneNumber", phoneNumber);
          data.put("message", messageBody);
          data.put("timestamp", timestamp);

          notifyListeners("smsReceived", data);
        }

      } catch (Exception e) {
        Log.e(TAG, "Erreur traitement SMS", e);
      }
    }
  }

  /**
   * Cleanup à la destruction
   */
  @Override
  protected void handleOnDestroy() {
    if (smsReceiver != null) {
      try {
        getContext().unregisterReceiver(smsReceiver);
        smsReceiver = null;
      } catch (Exception e) {
        Log.e(TAG, "Erreur cleanup receiver", e);
      }
    }
    super.handleOnDestroy();
  }
}
