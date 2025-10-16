package com.superia.com2000;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.util.Log;

/**
 * 🔔 ALARM ACTION RECEIVER
 *
 * Gère actions des notifications d'alarme
 * - Snooze: Reporter alarme de 10 minutes
 * - Dismiss: Fermer notification
 */
public class AlarmActionReceiver extends BroadcastReceiver {
    private static final String TAG = "AlarmActionReceiver";

    private static final String ACTION_SNOOZE = "com.superia.com2000.SNOOZE_ALARM";
    private static final String ACTION_DISMISS = "com.superia.com2000.DISMISS_ALARM";

    private static final long SNOOZE_DURATION = 10 * 60 * 1000; // 10 minutes

    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent.getAction();

        if (action == null) return;

        String alarmId = intent.getStringExtra("alarmId");

        if (alarmId == null) return;

        Log.d(TAG, "🔔 Action: " + action + " pour alarme " + alarmId);

        switch (action) {
            case ACTION_SNOOZE:
                handleSnooze(context, intent);
                break;

            case ACTION_DISMISS:
                handleDismiss(context, alarmId);
                break;
        }
    }

    /**
     * Reporter alarme de 10 minutes
     */
    private void handleSnooze(Context context, Intent intent) {
        String alarmId = intent.getStringExtra("alarmId");
        String title = intent.getStringExtra("title");
        String message = intent.getStringExtra("message");
        String data = intent.getStringExtra("data");

        Log.d(TAG, "⏰ Snooze alarme: " + alarmId);

        try {
            // Fermer notification actuelle
            NotificationManager notificationManager =
                (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);

            if (notificationManager != null) {
                notificationManager.cancel(alarmId.hashCode());
            }

            // Replanifier alarme dans 10 minutes
            long newTimestamp = System.currentTimeMillis() + SNOOZE_DURATION;

            Intent alarmIntent = new Intent(context, AlarmReceiver.class);
            alarmIntent.putExtra("id", alarmId + "_snooze");
            alarmIntent.putExtra("title", title);
            alarmIntent.putExtra("message", message + " (Rappel)");
            alarmIntent.putExtra("data", data);

            PendingIntent pendingIntent = PendingIntent.getBroadcast(
                context,
                (alarmId + "_snooze").hashCode(),
                alarmIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);

            if (alarmManager != null) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    alarmManager.setExactAndAllowWhileIdle(
                        AlarmManager.RTC_WAKEUP,
                        newTimestamp,
                        pendingIntent
                    );
                } else {
                    alarmManager.setExact(
                        AlarmManager.RTC_WAKEUP,
                        newTimestamp,
                        pendingIntent
                    );
                }

                Log.d(TAG, "✅ Alarme reportée de 10 minutes");
            }

        } catch (Exception e) {
            Log.e(TAG, "❌ Erreur snooze", e);
        }
    }

    /**
     * Fermer notification
     */
    private void handleDismiss(Context context, String alarmId) {
        Log.d(TAG, "❌ Dismiss alarme: " + alarmId);

        NotificationManager notificationManager =
            (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);

        if (notificationManager != null) {
            notificationManager.cancel(alarmId.hashCode());
            Log.d(TAG, "✅ Notification fermée");
        }
    }
}
