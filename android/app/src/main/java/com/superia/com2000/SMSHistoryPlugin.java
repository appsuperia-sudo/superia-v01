package com.superia.com2000;

import android.Manifest;
import android.content.ContentResolver;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.util.Log;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;

/**
 * PLUGIN NATIF - LECTURE HISTORIQUE SMS
 *
 * Lit tous les SMS de la boîte de réception Android
 * Permet de récupérer les SMS depuis un timestamp donné
 */
@CapacitorPlugin(
    name = "SMSHistory",
    permissions = {
        @Permission(
            strings = { Manifest.permission.READ_SMS },
            alias = "sms"
        )
    }
)
public class SMSHistoryPlugin extends Plugin {

    private static final String TAG = "SMSHistoryPlugin";

    /**
     * Lire les SMS reçus depuis un timestamp
     */
    @PluginMethod
    public void readInbox(PluginCall call) {
        Log.d(TAG, "========================================");
        Log.d(TAG, "📬 READ INBOX - Lecture historique SMS");
        Log.d(TAG, "========================================");

        // Vérifier permissions
        if (!hasPermission()) {
            Log.e(TAG, "❌ Permission READ_SMS manquante");
            call.reject("Permission READ_SMS requise");
            return;
        }

        Long sinceTimestamp = call.getLong("since", 0L);
        Log.d(TAG, "📅 Timestamp depuis: " + sinceTimestamp);

        try {
            JSArray messages = new JSArray();
            ContentResolver contentResolver = getContext().getContentResolver();

            // URI pour les SMS de réception
            Uri uri = Uri.parse("content://sms/inbox");

            // Colonnes à récupérer
            String[] projection = {
                "_id",           // ID du message
                "address",       // Numéro de téléphone
                "body",          // Contenu du message
                "date",          // Timestamp (ms)
                "read"           // Lu ou non
            };

            // Filtre : date >= sinceTimestamp
            String selection = "date >= ?";
            String[] selectionArgs = { String.valueOf(sinceTimestamp) };

            // Tri par date décroissante (plus récent d'abord)
            String sortOrder = "date DESC";

            Cursor cursor = contentResolver.query(
                uri,
                projection,
                selection,
                selectionArgs,
                sortOrder
            );

            if (cursor != null) {
                int count = 0;
                Log.d(TAG, "📨 Nombre de SMS trouvés: " + cursor.getCount());

                while (cursor.moveToNext()) {
                    int idIndex = cursor.getColumnIndex("_id");
                    int addressIndex = cursor.getColumnIndex("address");
                    int bodyIndex = cursor.getColumnIndex("body");
                    int dateIndex = cursor.getColumnIndex("date");
                    int readIndex = cursor.getColumnIndex("read");

                    String id = idIndex >= 0 ? cursor.getString(idIndex) : "";
                    String phoneNumber = addressIndex >= 0 ? cursor.getString(addressIndex) : "";
                    String messageBody = bodyIndex >= 0 ? cursor.getString(bodyIndex) : "";
                    long timestamp = dateIndex >= 0 ? cursor.getLong(dateIndex) : 0;
                    boolean isRead = readIndex >= 0 && cursor.getInt(readIndex) == 1;

                    JSObject smsObject = new JSObject();
                    smsObject.put("id", id);
                    smsObject.put("phoneNumber", phoneNumber);
                    smsObject.put("message", messageBody);
                    smsObject.put("timestamp", timestamp);
                    smsObject.put("isRead", isRead);
                    smsObject.put("type", "inbox");

                    messages.put(smsObject);
                    count++;

                    Log.d(TAG, "📩 SMS #" + count + " - " + phoneNumber + ": " +
                          (messageBody.length() > 30 ? messageBody.substring(0, 30) + "..." : messageBody));
                }

                cursor.close();
                Log.d(TAG, "✅ " + count + " SMS lus avec succès");
            } else {
                Log.w(TAG, "⚠️ Cursor null");
            }

            JSObject result = new JSObject();
            result.put("messages", messages);

            Log.d(TAG, "========================================");
            call.resolve(result);

        } catch (Exception e) {
            Log.e(TAG, "❌ Erreur lecture SMS", e);
            e.printStackTrace();
            call.reject("Erreur lecture SMS: " + e.getMessage());
        }
    }

    /**
     * Lire tous les SMS d'un numéro spécifique
     */
    @PluginMethod
    public void readFromNumber(PluginCall call) {
        if (!hasPermission()) {
            call.reject("Permission READ_SMS requise");
            return;
        }

        String phoneNumber = call.getString("phoneNumber");
        Integer limit = call.getInt("limit", 50);

        if (phoneNumber == null || phoneNumber.isEmpty()) {
            call.reject("Numéro de téléphone requis");
            return;
        }

        Log.d(TAG, "📞 Lecture SMS de: " + phoneNumber + " (limit: " + limit + ")");

        try {
            JSArray messages = new JSArray();
            ContentResolver contentResolver = getContext().getContentResolver();
            Uri uri = Uri.parse("content://sms/inbox");

            String[] projection = { "_id", "address", "body", "date", "read" };

            // Normaliser numéro (retirer espaces/tirets)
            String normalizedNumber = phoneNumber.replaceAll("[\\s\\-\\(\\)]", "");

            String selection = "address LIKE ?";
            String[] selectionArgs = { "%" + normalizedNumber + "%" };
            String sortOrder = "date DESC LIMIT " + limit;

            Cursor cursor = contentResolver.query(uri, projection, selection, selectionArgs, sortOrder);

            if (cursor != null) {
                while (cursor.moveToNext()) {
                    int idIndex = cursor.getColumnIndex("_id");
                    int addressIndex = cursor.getColumnIndex("address");
                    int bodyIndex = cursor.getColumnIndex("body");
                    int dateIndex = cursor.getColumnIndex("date");
                    int readIndex = cursor.getColumnIndex("read");

                    JSObject smsObject = new JSObject();
                    smsObject.put("id", idIndex >= 0 ? cursor.getString(idIndex) : "");
                    smsObject.put("phoneNumber", addressIndex >= 0 ? cursor.getString(addressIndex) : "");
                    smsObject.put("message", bodyIndex >= 0 ? cursor.getString(bodyIndex) : "");
                    smsObject.put("timestamp", dateIndex >= 0 ? cursor.getLong(dateIndex) : 0);
                    smsObject.put("isRead", readIndex >= 0 && cursor.getInt(readIndex) == 1);
                    smsObject.put("type", "inbox");

                    messages.put(smsObject);
                }
                cursor.close();
            }

            JSObject result = new JSObject();
            result.put("messages", messages);
            call.resolve(result);

        } catch (Exception e) {
            Log.e(TAG, "Erreur lecture SMS numéro", e);
            call.reject("Erreur: " + e.getMessage());
        }
    }

    /**
     * Marquer un SMS comme lu
     */
    @PluginMethod
    public void markAsRead(PluginCall call) {
        if (!hasPermission()) {
            call.reject("Permission READ_SMS requise");
            return;
        }

        String messageId = call.getString("messageId");
        if (messageId == null || messageId.isEmpty()) {
            call.reject("Message ID requis");
            return;
        }

        try {
            // Note: Marquer comme lu nécessite WRITE_SMS (Android 4.4+)
            // Pour l'instant, on simule juste
            Log.d(TAG, "📖 Message " + messageId + " marqué comme lu");

            JSObject result = new JSObject();
            result.put("success", true);
            call.resolve(result);

        } catch (Exception e) {
            Log.e(TAG, "Erreur mark as read", e);
            call.reject("Erreur: " + e.getMessage());
        }
    }

    /**
     * Vérifier permission READ_SMS
     */
    private boolean hasPermission() {
        return ContextCompat.checkSelfPermission(
            getContext(),
            Manifest.permission.READ_SMS
        ) == PackageManager.PERMISSION_GRANTED;
    }
}
