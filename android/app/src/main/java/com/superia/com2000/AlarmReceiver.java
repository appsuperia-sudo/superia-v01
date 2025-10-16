package com.superia.com2000;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.util.Log;

import androidx.core.app.NotificationCompat;

/**
 * 🔔 ALARM RECEIVER
 *
 * BroadcastReceiver pour gérer les alarmes exactes planifiées
 * - Réception alarmes AlarmManager
 * - Création notifications Android
 * - Actions: Ouvrir app, Snooze, Dismiss
 * - Channels par type (RDV, SMS, Colis, Factures)
 */
public class AlarmReceiver extends BroadcastReceiver {
    private static final String TAG = "AlarmReceiver";

    // Notification channels
    private static final String CHANNEL_RDV = "superia_rdv";
    private static final String CHANNEL_SMS = "superia_sms";
    private static final String CHANNEL_COLIS = "superia_colis";
    private static final String CHANNEL_FACTURE = "superia_facture";

    // Actions
    private static final String ACTION_OPEN = "com.superia.com2000.OPEN_APP";
    private static final String ACTION_SNOOZE = "com.superia.com2000.SNOOZE_ALARM";
    private static final String ACTION_DISMISS = "com.superia.com2000.DISMISS_ALARM";

    @Override
    public void onReceive(Context context, Intent intent) {
        Log.d(TAG, "⏰ Alarme reçue");

        try {
            // Extraire données alarme
            String id = intent.getStringExtra("id");
            String title = intent.getStringExtra("title");
            String message = intent.getStringExtra("message");
            String data = intent.getStringExtra("data");

            if (id == null || title == null || message == null) {
                Log.e(TAG, "❌ Données alarme manquantes");
                return;
            }

            Log.d(TAG, "📋 Alarme: " + id + " - " + title);

            // Déterminer type alarme (pour channel approprié)
            String channelId = determineChannelId(title, data);

            // Créer channel si nécessaire (Android 8+)
            createNotificationChannels(context);

            // Créer notification
            showNotification(context, id, title, message, data, channelId);

        } catch (Exception e) {
            Log.e(TAG, "❌ Erreur AlarmReceiver", e);
        }
    }

    /**
     * Déterminer channel de notification selon type alarme
     */
    private String determineChannelId(String title, String data) {
        if (title.contains("RDV") || title.contains("Rendez-vous")) {
            return CHANNEL_RDV;
        } else if (title.contains("SMS") || title.contains("Rappel SMS")) {
            return CHANNEL_SMS;
        } else if (title.contains("Colis") || title.contains("Colissimo")) {
            return CHANNEL_COLIS;
        } else if (title.contains("Facture") || title.contains("Paiement")) {
            return CHANNEL_FACTURE;
        }
        return CHANNEL_RDV; // Par défaut
    }

    /**
     * Créer notification channels (Android 8+)
     */
    private void createNotificationChannels(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager notificationManager =
                (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);

            if (notificationManager == null) return;

            // Channel RDV (haute priorité, son)
            NotificationChannel channelRdv = new NotificationChannel(
                CHANNEL_RDV,
                "Rendez-vous",
                NotificationManager.IMPORTANCE_HIGH
            );
            channelRdv.setDescription("Rappels de rendez-vous clients");
            channelRdv.enableVibration(true);
            channelRdv.setVibrationPattern(new long[]{0, 300, 200, 300});
            channelRdv.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            notificationManager.createNotificationChannel(channelRdv);

            // Channel SMS (moyenne priorité)
            NotificationChannel channelSms = new NotificationChannel(
                CHANNEL_SMS,
                "Rappels SMS",
                NotificationManager.IMPORTANCE_DEFAULT
            );
            channelSms.setDescription("Rappels pour envoyer SMS aux clients");
            channelSms.enableVibration(true);
            notificationManager.createNotificationChannel(channelSms);

            // Channel Colis (moyenne priorité)
            NotificationChannel channelColis = new NotificationChannel(
                CHANNEL_COLIS,
                "Suivi colis",
                NotificationManager.IMPORTANCE_DEFAULT
            );
            channelColis.setDescription("Alertes retard colis");
            channelColis.enableVibration(true);
            notificationManager.createNotificationChannel(channelColis);

            // Channel Factures (basse priorité)
            NotificationChannel channelFacture = new NotificationChannel(
                CHANNEL_FACTURE,
                "Factures impayées",
                NotificationManager.IMPORTANCE_DEFAULT
            );
            channelFacture.setDescription("Rappels factures en attente paiement");
            notificationManager.createNotificationChannel(channelFacture);

            Log.d(TAG, "✅ Notification channels créés");
        }
    }

    /**
     * Afficher notification
     */
    private void showNotification(Context context, String id, String title,
                                  String message, String data, String channelId) {

        NotificationManager notificationManager =
            (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);

        if (notificationManager == null) return;

        // Intent pour ouvrir app au tap
        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setAction(ACTION_OPEN);
        openIntent.putExtra("alarmId", id);
        openIntent.putExtra("alarmData", data);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);

        PendingIntent openPendingIntent = PendingIntent.getActivity(
            context,
            id.hashCode(),
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        // Intent Snooze (reporter 10min)
        Intent snoozeIntent = new Intent(context, AlarmActionReceiver.class);
        snoozeIntent.setAction(ACTION_SNOOZE);
        snoozeIntent.putExtra("alarmId", id);
        snoozeIntent.putExtra("title", title);
        snoozeIntent.putExtra("message", message);
        snoozeIntent.putExtra("data", data);

        PendingIntent snoozePendingIntent = PendingIntent.getBroadcast(
            context,
            id.hashCode() + 1,
            snoozeIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        // Intent Dismiss
        Intent dismissIntent = new Intent(context, AlarmActionReceiver.class);
        dismissIntent.setAction(ACTION_DISMISS);
        dismissIntent.putExtra("alarmId", id);

        PendingIntent dismissPendingIntent = PendingIntent.getBroadcast(
            context,
            id.hashCode() + 2,
            dismissIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        // Son notification
        Uri soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);

        // Builder notification
        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, channelId)
            .setSmallIcon(R.drawable.ic_notification) // Icône à créer
            .setContentTitle(title)
            .setContentText(message)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(message))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setAutoCancel(true)
            .setSound(soundUri)
            .setVibrate(new long[]{0, 300, 200, 300})
            .setContentIntent(openPendingIntent)
            .addAction(R.drawable.ic_snooze, "Reporter 10min", snoozePendingIntent)
            .addAction(R.drawable.ic_dismiss, "OK", dismissPendingIntent);

        // Couleur selon channel
        if (channelId.equals(CHANNEL_RDV)) {
            builder.setColor(0xFF8B5CF6); // Violet
        } else if (channelId.equals(CHANNEL_SMS)) {
            builder.setColor(0xFF3B82F6); // Bleu
        } else if (channelId.equals(CHANNEL_COLIS)) {
            builder.setColor(0xFFF59E0B); // Orange
        } else if (channelId.equals(CHANNEL_FACTURE)) {
            builder.setColor(0xFFEF4444); // Rouge
        }

        // Afficher notification
        int notificationId = id.hashCode();
        notificationManager.notify(notificationId, builder.build());

        Log.d(TAG, "✅ Notification affichée: " + id);
    }
}
