package com.superia.com2000.callcom;

import android.util.Log;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.superia.com2000.callcom.data.CallLogDao;
import com.superia.com2000.callcom.data.CallLogEntry;
import com.superia.com2000.callcom.data.SpamRule;
import com.superia.com2000.callcom.data.SuperiaDatabase;

import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * CALLCOM - Plugin Capacitor pour accès à Room Database
 *
 * Expose l'historique d'appels et les règles spam à TypeScript
 * Toutes les opérations DB sont exécutées sur un thread background
 */
@CapacitorPlugin(name = "CallHistory")
public class CallHistoryPlugin extends Plugin {
    private static final String TAG = "CallHistoryPlugin";

    private SuperiaDatabase database;
    private CallLogDao dao;
    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    @Override
    public void load() {
        super.load();
        Log.i(TAG, "CallHistoryPlugin loaded - Initializing database...");

        // Initialiser la base de données
        database = SuperiaDatabase.getInstance(getContext());
        dao = database.callLogDao();

        Log.i(TAG, "Database initialized");
    }

    // =========================================================
    // CALL LOGS - CRUD
    // =========================================================

    /**
     * Ajouter un appel à l'historique
     */
    @PluginMethod
    public void addCallLog(PluginCall call) {
        String phoneNumber = call.getString("phoneNumber");
        String callType = call.getString("callType", "incoming");
        int duration = call.getInt("duration", 0);
        boolean isClient = call.getBoolean("isClient", false);
        String clientId = call.getString("clientId");
        String clientName = call.getString("clientName");
        String clientReference = call.getString("clientReference");
        float spamScore = call.getDouble("spamScore", 0.0).floatValue();
        boolean isSpam = call.getBoolean("isSpam", false);
        String spamReason = call.getString("spamReason");
        String note = call.getString("note");

        if (phoneNumber == null || phoneNumber.isEmpty()) {
            call.reject("phoneNumber is required");
            return;
        }

        executor.execute(() -> {
            try {
                CallLogEntry entry = new CallLogEntry(phoneNumber, callType);
                entry.duration = duration;
                entry.isClient = isClient;
                entry.clientId = clientId;
                entry.clientName = clientName;
                entry.clientReference = clientReference;
                entry.spamScore = spamScore;
                entry.isSpam = isSpam;
                entry.spamReason = spamReason;
                entry.note = note;

                dao.insertCallLog(entry);

                Log.i(TAG, "Call log added: " + entry);

                JSObject ret = new JSObject();
                ret.put("success", true);
                ret.put("id", entry.id);
                call.resolve(ret);
            } catch (Exception e) {
                Log.e(TAG, "Error adding call log: " + e.getMessage());
                call.reject("Error: " + e.getMessage());
            }
        });
    }

    /**
     * Mettre à jour la durée d'un appel
     */
    @PluginMethod
    public void updateCallDuration(PluginCall call) {
        String id = call.getString("id");
        int duration = call.getInt("duration", 0);

        if (id == null) {
            call.reject("id is required");
            return;
        }

        executor.execute(() -> {
            try {
                CallLogEntry entry = dao.getCallLogById(id);
                if (entry != null) {
                    entry.duration = duration;
                    entry.updatedAt = System.currentTimeMillis();
                    dao.updateCallLog(entry);

                    JSObject ret = new JSObject();
                    ret.put("success", true);
                    call.resolve(ret);
                } else {
                    call.reject("Call log not found");
                }
            } catch (Exception e) {
                call.reject("Error: " + e.getMessage());
            }
        });
    }

    /**
     * Mettre à jour un appel (client trouvé, note, etc.)
     */
    @PluginMethod
    public void updateCallLog(PluginCall call) {
        String id = call.getString("id");

        if (id == null) {
            call.reject("id is required");
            return;
        }

        executor.execute(() -> {
            try {
                CallLogEntry entry = dao.getCallLogById(id);
                if (entry != null) {
                    // Mettre à jour les champs fournis
                    if (call.hasOption("isClient")) entry.isClient = call.getBoolean("isClient", false);
                    if (call.hasOption("clientId")) entry.clientId = call.getString("clientId");
                    if (call.hasOption("clientName")) entry.clientName = call.getString("clientName");
                    if (call.hasOption("clientReference")) entry.clientReference = call.getString("clientReference");
                    if (call.hasOption("spamScore")) entry.spamScore = call.getDouble("spamScore", 0.0).floatValue();
                    if (call.hasOption("isSpam")) entry.isSpam = call.getBoolean("isSpam", false);
                    if (call.hasOption("spamReason")) entry.spamReason = call.getString("spamReason");
                    if (call.hasOption("note")) entry.note = call.getString("note");
                    if (call.hasOption("duration")) entry.duration = call.getInt("duration", 0);

                    entry.updatedAt = System.currentTimeMillis();
                    dao.updateCallLog(entry);

                    JSObject ret = new JSObject();
                    ret.put("success", true);
                    call.resolve(ret);
                } else {
                    call.reject("Call log not found");
                }
            } catch (Exception e) {
                call.reject("Error: " + e.getMessage());
            }
        });
    }

    /**
     * Supprimer un appel
     */
    @PluginMethod
    public void deleteCallLog(PluginCall call) {
        String id = call.getString("id");

        if (id == null) {
            call.reject("id is required");
            return;
        }

        executor.execute(() -> {
            try {
                dao.deleteCallLogById(id);

                JSObject ret = new JSObject();
                ret.put("success", true);
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("Error: " + e.getMessage());
            }
        });
    }

    // =========================================================
    // CALL LOGS - QUERIES
    // =========================================================

    /**
     * Obtenir tous les appels (avec limite)
     */
    @PluginMethod
    public void getCallLogs(PluginCall call) {
        int limit = call.getInt("limit", 100);

        executor.execute(() -> {
            try {
                List<CallLogEntry> logs = dao.getRecentCallLogs(limit);

                JSArray array = new JSArray();
                for (CallLogEntry entry : logs) {
                    array.put(entryToJson(entry));
                }

                JSObject ret = new JSObject();
                ret.put("calls", array);
                ret.put("count", logs.size());
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("Error: " + e.getMessage());
            }
        });
    }

    /**
     * Obtenir les appels d'un numéro
     */
    @PluginMethod
    public void getCallLogsForNumber(PluginCall call) {
        String phoneNumber = call.getString("phoneNumber");

        if (phoneNumber == null) {
            call.reject("phoneNumber is required");
            return;
        }

        String normalized = normalizePhone(phoneNumber);

        executor.execute(() -> {
            try {
                List<CallLogEntry> logs = dao.getCallLogsForNumber(normalized);

                JSArray array = new JSArray();
                for (CallLogEntry entry : logs) {
                    array.put(entryToJson(entry));
                }

                JSObject ret = new JSObject();
                ret.put("calls", array);
                ret.put("count", logs.size());
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("Error: " + e.getMessage());
            }
        });
    }

    /**
     * Obtenir le dernier appel d'un numéro
     */
    @PluginMethod
    public void getLastCallForNumber(PluginCall call) {
        String phoneNumber = call.getString("phoneNumber");

        if (phoneNumber == null) {
            call.reject("phoneNumber is required");
            return;
        }

        String normalized = normalizePhone(phoneNumber);

        executor.execute(() -> {
            try {
                CallLogEntry entry = dao.getLastCallForNumber(normalized);

                JSObject ret = new JSObject();
                if (entry != null) {
                    ret.put("call", entryToJson(entry));
                    ret.put("found", true);
                } else {
                    ret.put("found", false);
                }
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("Error: " + e.getMessage());
            }
        });
    }

    /**
     * Obtenir les appels d'un client
     */
    @PluginMethod
    public void getCallLogsForClient(PluginCall call) {
        String clientId = call.getString("clientId");

        if (clientId == null) {
            call.reject("clientId is required");
            return;
        }

        executor.execute(() -> {
            try {
                List<CallLogEntry> logs = dao.getCallLogsForClient(clientId);

                JSArray array = new JSArray();
                for (CallLogEntry entry : logs) {
                    array.put(entryToJson(entry));
                }

                JSObject ret = new JSObject();
                ret.put("calls", array);
                ret.put("count", logs.size());
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("Error: " + e.getMessage());
            }
        });
    }

    // =========================================================
    // STATISTICS
    // =========================================================

    /**
     * Obtenir les statistiques d'appels
     */
    @PluginMethod
    public void getCallStats(PluginCall call) {
        long since = call.getLong("since", 0L);

        executor.execute(() -> {
            try {
                int totalCalls = since > 0 ? dao.getCallCountSince(since) : dao.getTotalCallCount();
                int incomingCalls = since > 0 ? dao.getCallCountByTypeSince("incoming", since) : dao.getCallCountByType("incoming");
                int outgoingCalls = since > 0 ? dao.getCallCountByTypeSince("outgoing", since) : dao.getCallCountByType("outgoing");
                int missedCalls = since > 0 ? dao.getCallCountByTypeSince("missed", since) : dao.getCallCountByType("missed");
                int clientCalls = dao.getClientCallCount();
                int spamCalls = dao.getSpamCallCount();
                long totalDuration = dao.getTotalCallDuration();
                float avgDuration = dao.getAverageCallDuration();
                int uniqueCallers = dao.getUniqueCallersCount();

                JSObject ret = new JSObject();
                ret.put("totalCalls", totalCalls);
                ret.put("incomingCalls", incomingCalls);
                ret.put("outgoingCalls", outgoingCalls);
                ret.put("missedCalls", missedCalls);
                ret.put("clientCalls", clientCalls);
                ret.put("spamCalls", spamCalls);
                ret.put("totalDuration", totalDuration);
                ret.put("avgDuration", avgDuration);
                ret.put("uniqueCallers", uniqueCallers);
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("Error: " + e.getMessage());
            }
        });
    }

    // =========================================================
    // SPAM RULES
    // =========================================================

    /**
     * Ajouter un numéro à la liste spam
     */
    @PluginMethod
    public void addSpamNumber(PluginCall call) {
        String phoneNumber = call.getString("phoneNumber");
        String reason = call.getString("reason", "Signalé manuellement");
        boolean blockCalls = call.getBoolean("blockCalls", true);

        if (phoneNumber == null) {
            call.reject("phoneNumber is required");
            return;
        }

        String normalized = normalizePhone(phoneNumber);

        executor.execute(() -> {
            try {
                SpamRule rule = SpamRule.forExactNumber(normalized, reason);
                rule.blockCalls = blockCalls;

                dao.insertSpamRule(rule);

                Log.i(TAG, "Spam rule added: " + rule);

                JSObject ret = new JSObject();
                ret.put("success", true);
                ret.put("id", rule.id);
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("Error: " + e.getMessage());
            }
        });
    }

    /**
     * Retirer un numéro de la liste spam
     */
    @PluginMethod
    public void removeSpamNumber(PluginCall call) {
        String phoneNumber = call.getString("phoneNumber");

        if (phoneNumber == null) {
            call.reject("phoneNumber is required");
            return;
        }

        String normalized = normalizePhone(phoneNumber);

        executor.execute(() -> {
            try {
                dao.deleteSpamRuleByPattern(normalized);

                JSObject ret = new JSObject();
                ret.put("success", true);
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("Error: " + e.getMessage());
            }
        });
    }

    /**
     * Vérifier si un numéro est spam
     */
    @PluginMethod
    public void isSpam(PluginCall call) {
        String phoneNumber = call.getString("phoneNumber");

        if (phoneNumber == null) {
            call.reject("phoneNumber is required");
            return;
        }

        String normalized = normalizePhone(phoneNumber);

        executor.execute(() -> {
            try {
                // Vérifier règles exactes
                SpamRule exactRule = dao.findExactSpamRule(normalized);
                if (exactRule != null) {
                    JSObject ret = new JSObject();
                    ret.put("isSpam", true);
                    ret.put("riskScore", exactRule.riskScore);
                    ret.put("reason", exactRule.reason);
                    ret.put("blockCalls", exactRule.blockCalls);
                    call.resolve(ret);
                    return;
                }

                // Vérifier règles préfixes
                List<SpamRule> prefixRules = dao.getSpamRulesByType("prefix");
                for (SpamRule rule : prefixRules) {
                    if (rule.matches(normalized)) {
                        // Enregistrer le hit
                        rule.recordHit();
                        dao.updateSpamRule(rule);

                        JSObject ret = new JSObject();
                        ret.put("isSpam", true);
                        ret.put("riskScore", rule.riskScore);
                        ret.put("reason", rule.reason);
                        ret.put("blockCalls", rule.blockCalls);
                        call.resolve(ret);
                        return;
                    }
                }

                // Pas spam
                JSObject ret = new JSObject();
                ret.put("isSpam", false);
                ret.put("riskScore", 0);
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("Error: " + e.getMessage());
            }
        });
    }

    /**
     * Obtenir toutes les règles spam
     */
    @PluginMethod
    public void getSpamRules(PluginCall call) {
        boolean activeOnly = call.getBoolean("activeOnly", true);

        executor.execute(() -> {
            try {
                List<SpamRule> rules = activeOnly ? dao.getActiveSpamRules() : dao.getAllSpamRules();

                JSArray array = new JSArray();
                for (SpamRule rule : rules) {
                    JSObject obj = new JSObject();
                    obj.put("id", rule.id);
                    obj.put("pattern", rule.pattern);
                    obj.put("ruleType", rule.ruleType);
                    obj.put("riskScore", rule.riskScore);
                    obj.put("reason", rule.reason);
                    obj.put("source", rule.source);
                    obj.put("isActive", rule.isActive);
                    obj.put("blockCalls", rule.blockCalls);
                    obj.put("hitCount", rule.hitCount);
                    array.put(obj);
                }

                JSObject ret = new JSObject();
                ret.put("rules", array);
                ret.put("count", rules.size());
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("Error: " + e.getMessage());
            }
        });
    }

    // =========================================================
    // HELPERS
    // =========================================================

    /**
     * Convertir CallLogEntry en JSObject
     */
    private JSObject entryToJson(CallLogEntry entry) {
        JSObject obj = new JSObject();
        obj.put("id", entry.id);
        obj.put("phoneNumber", entry.phoneNumber);
        obj.put("phoneNumberNormalized", entry.phoneNumberNormalized);
        obj.put("timestamp", entry.timestamp);
        obj.put("duration", entry.duration);
        obj.put("callType", entry.callType);
        obj.put("isClient", entry.isClient);
        obj.put("clientId", entry.clientId);
        obj.put("clientName", entry.clientName);
        obj.put("clientReference", entry.clientReference);
        obj.put("spamScore", entry.spamScore);
        obj.put("isSpam", entry.isSpam);
        obj.put("spamReason", entry.spamReason);
        obj.put("countryCode", entry.countryCode);
        obj.put("countryName", entry.countryName);
        obj.put("note", entry.note);
        return obj;
    }

    /**
     * Normaliser un numéro de téléphone
     */
    private String normalizePhone(String phone) {
        if (phone == null) return "";
        String normalized = phone.replaceAll("[\\s\\-\\(\\)\\.]", "");
        if (normalized.startsWith("0") && normalized.length() == 10) {
            normalized = "+33" + normalized.substring(1);
        }
        return normalized;
    }
}
