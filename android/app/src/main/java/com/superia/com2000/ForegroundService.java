package com.superia.com2000;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.os.Build;
import android.os.IBinder;
import androidx.core.app.NotificationCompat;

/**
 * SERVICE FOREGROUND PERMANENT
 * Garde l'app active en arrière-plan
 * Permet détection appels 24/7
 */
public class ForegroundService extends Service {

    private static final String CHANNEL_ID = "SuperiaCRMChannel";
    private static final int NOTIFICATION_ID = 1;

    @Override
    public void onCreate() {
        super.onCreate();
        createNotificationChannel();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        // Créer notification foreground
        Notification notification = createNotification();

        // Démarrer en foreground
        startForeground(NOTIFICATION_ID, notification);

        // Redémarrer si tué par système
        return START_STICKY;
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    /**
     * Créer notification persistante
     */
    private Notification createNotification() {
        Intent notificationIntent = new Intent(this, MainActivity.class);
        PendingIntent pendingIntent = PendingIntent.getActivity(
            this,
            0,
            notificationIntent,
            PendingIntent.FLAG_IMMUTABLE
        );

        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("SUPERIA CRM")
            .setContentText("Enregistrement appels actif")
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentIntent(pendingIntent)
            .setOngoing(true) // Non supprimable par utilisateur
            .setPriority(NotificationCompat.PRIORITY_LOW) // Discret
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .build();
    }

    /**
     * Créer canal notification (Android 8+)
     */
    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "SUPERIA CRM Service",
                NotificationManager.IMPORTANCE_LOW // Pas de son/vibration
            );
            channel.setDescription("Service enregistrement appels");
            channel.setShowBadge(false);

            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        stopForeground(true);
    }
}
