package com.superia.com2000;

import android.Manifest;
import android.content.ContentResolver;
import android.database.Cursor;
import android.provider.CallLog;
import android.util.Log;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

@CapacitorPlugin(
    name = "CallLogPlugin",
    permissions = {
        @Permission(strings = { Manifest.permission.READ_CALL_LOG }, alias = "read")
    }
)
public class CallLogPlugin extends Plugin {
    private static final String TAG = "CallLogPlugin";

    @PluginMethod
    public void checkPermissions(PluginCall call) {
        Log.d(TAG, "📋 checkPermissions");

        boolean granted = getPermissionState("read") == com.getcapacitor.PermissionState.GRANTED;

        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestPermissions(PluginCall call) {
        Log.d(TAG, "📋 requestPermissions");

        if (getPermissionState("read") != com.getcapacitor.PermissionState.GRANTED) {
            requestAllPermissions(call, "permissionCallback");
        } else {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
        }
    }

    @PluginMethod
    public void permissionCallback(PluginCall call) {
        boolean granted = getPermissionState("read") == com.getcapacitor.PermissionState.GRANTED;

        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void getCallLogs(PluginCall call) {
        Log.d(TAG, "📋 getCallLogs");

        Integer limit = call.getInt("limit", 100);
        Long startDate = call.getLong("startDate");
        Long endDate = call.getLong("endDate");

        try {
            ContentResolver cr = getContext().getContentResolver();

            String[] projection = new String[] {
                CallLog.Calls._ID,
                CallLog.Calls.NUMBER,
                CallLog.Calls.CACHED_NAME,
                CallLog.Calls.TYPE,
                CallLog.Calls.DURATION,
                CallLog.Calls.DATE
            };

            // Construire sélection avec dates si fournies
            String selection = null;
            String[] selectionArgs = null;

            if (startDate != null && endDate != null) {
                selection = CallLog.Calls.DATE + " >= ? AND " + CallLog.Calls.DATE + " <= ?";
                selectionArgs = new String[] { startDate.toString(), endDate.toString() };
            } else if (startDate != null) {
                selection = CallLog.Calls.DATE + " >= ?";
                selectionArgs = new String[] { startDate.toString() };
            }

            Cursor cursor = cr.query(
                CallLog.Calls.CONTENT_URI,
                projection,
                selection,
                selectionArgs,
                CallLog.Calls.DATE + " DESC LIMIT " + limit
            );

            JSArray calls = new JSArray();

            if (cursor != null) {
                while (cursor.moveToNext()) {
                    JSObject callObj = new JSObject();

                    callObj.put("id", cursor.getString(0));
                    callObj.put("phoneNumber", cursor.getString(1));
                    callObj.put("contactName", cursor.getString(2));
                    callObj.put("type", mapCallType(cursor.getInt(3)));
                    callObj.put("duration", cursor.getInt(4));
                    callObj.put("timestamp", cursor.getLong(5));
                    callObj.put("date", formatDate(cursor.getLong(5)));

                    calls.put(callObj);
                }
                cursor.close();
            }

            Log.d(TAG, "✅ " + calls.length() + " appels récupérés");

            JSObject ret = new JSObject();
            ret.put("calls", calls);
            call.resolve(ret);

        } catch (Exception e) {
            Log.e(TAG, "❌ Error getCallLogs", e);
            call.reject("Failed to get call logs", e);
        }
    }

    @PluginMethod
    public void getCallsFromNumber(PluginCall call) {
        Log.d(TAG, "📋 getCallsFromNumber");

        String phoneNumber = call.getString("phoneNumber");
        Integer limit = call.getInt("limit", 50);

        if (phoneNumber == null || phoneNumber.isEmpty()) {
            call.reject("Phone number required");
            return;
        }

        try {
            ContentResolver cr = getContext().getContentResolver();

            String[] projection = new String[] {
                CallLog.Calls._ID,
                CallLog.Calls.NUMBER,
                CallLog.Calls.CACHED_NAME,
                CallLog.Calls.TYPE,
                CallLog.Calls.DURATION,
                CallLog.Calls.DATE
            };

            // Normaliser numéro (retirer espaces)
            String normalizedNumber = phoneNumber.replaceAll("\\s+", "");

            String selection = CallLog.Calls.NUMBER + " = ?";
            String[] selectionArgs = new String[] { normalizedNumber };

            Cursor cursor = cr.query(
                CallLog.Calls.CONTENT_URI,
                projection,
                selection,
                selectionArgs,
                CallLog.Calls.DATE + " DESC LIMIT " + limit
            );

            JSArray calls = new JSArray();

            if (cursor != null) {
                while (cursor.moveToNext()) {
                    JSObject callObj = new JSObject();

                    callObj.put("id", cursor.getString(0));
                    callObj.put("phoneNumber", cursor.getString(1));
                    callObj.put("contactName", cursor.getString(2));
                    callObj.put("type", mapCallType(cursor.getInt(3)));
                    callObj.put("duration", cursor.getInt(4));
                    callObj.put("timestamp", cursor.getLong(5));
                    callObj.put("date", formatDate(cursor.getLong(5)));

                    calls.put(callObj);
                }
                cursor.close();
            }

            Log.d(TAG, "✅ " + calls.length() + " appels pour " + phoneNumber);

            JSObject ret = new JSObject();
            ret.put("calls", calls);
            call.resolve(ret);

        } catch (Exception e) {
            Log.e(TAG, "❌ Error getCallsFromNumber", e);
            call.reject("Failed to get calls from number", e);
        }
    }

    @PluginMethod
    public void getMissedCalls(PluginCall call) {
        Log.d(TAG, "📋 getMissedCalls");

        Integer limit = call.getInt("limit", 50);

        try {
            ContentResolver cr = getContext().getContentResolver();

            String[] projection = new String[] {
                CallLog.Calls._ID,
                CallLog.Calls.NUMBER,
                CallLog.Calls.CACHED_NAME,
                CallLog.Calls.TYPE,
                CallLog.Calls.DURATION,
                CallLog.Calls.DATE
            };

            String selection = CallLog.Calls.TYPE + " = ?";
            String[] selectionArgs = new String[] {
                String.valueOf(CallLog.Calls.MISSED_TYPE)
            };

            Cursor cursor = cr.query(
                CallLog.Calls.CONTENT_URI,
                projection,
                selection,
                selectionArgs,
                CallLog.Calls.DATE + " DESC LIMIT " + limit
            );

            JSArray calls = new JSArray();

            if (cursor != null) {
                while (cursor.moveToNext()) {
                    JSObject callObj = new JSObject();

                    callObj.put("id", cursor.getString(0));
                    callObj.put("phoneNumber", cursor.getString(1));
                    callObj.put("contactName", cursor.getString(2));
                    callObj.put("type", "missed");
                    callObj.put("duration", cursor.getInt(4));
                    callObj.put("timestamp", cursor.getLong(5));
                    callObj.put("date", formatDate(cursor.getLong(5)));

                    calls.put(callObj);
                }
                cursor.close();
            }

            Log.d(TAG, "✅ " + calls.length() + " appels manqués");

            JSObject ret = new JSObject();
            ret.put("calls", calls);
            call.resolve(ret);

        } catch (Exception e) {
            Log.e(TAG, "❌ Error getMissedCalls", e);
            call.reject("Failed to get missed calls", e);
        }
    }

    /**
     * Convertir type d'appel Android en string
     */
    private String mapCallType(int type) {
        switch (type) {
            case CallLog.Calls.INCOMING_TYPE:
                return "incoming";
            case CallLog.Calls.OUTGOING_TYPE:
                return "outgoing";
            case CallLog.Calls.MISSED_TYPE:
                return "missed";
            default:
                return "unknown";
        }
    }

    /**
     * Formater timestamp en ISO string
     */
    private String formatDate(long timestamp) {
        SimpleDateFormat sdf = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US);
        return sdf.format(new Date(timestamp));
    }
}
