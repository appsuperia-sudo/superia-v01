package com.superia.com2000.callcom.data;

import androidx.room.Dao;
import androidx.room.Delete;
import androidx.room.Insert;
import androidx.room.OnConflictStrategy;
import androidx.room.Query;
import androidx.room.Update;

import java.util.List;

/**
 * CALLCOM - DAO pour accès aux données CallLog et SpamRules
 *
 * Fournit toutes les opérations CRUD pour :
 * - Historique d'appels
 * - Règles spam
 * - Statistiques et analytics
 */
@Dao
public interface CallLogDao {

    // =========================================================
    // CALL LOGS - CRUD
    // =========================================================

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    void insertCallLog(CallLogEntry entry);

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    void insertCallLogs(List<CallLogEntry> entries);

    @Update
    void updateCallLog(CallLogEntry entry);

    @Delete
    void deleteCallLog(CallLogEntry entry);

    @Query("DELETE FROM call_logs WHERE id = :id")
    void deleteCallLogById(String id);

    @Query("DELETE FROM call_logs")
    void deleteAllCallLogs();

    // =========================================================
    // CALL LOGS - QUERIES
    // =========================================================

    @Query("SELECT * FROM call_logs ORDER BY timestamp DESC")
    List<CallLogEntry> getAllCallLogs();

    @Query("SELECT * FROM call_logs ORDER BY timestamp DESC LIMIT :limit")
    List<CallLogEntry> getRecentCallLogs(int limit);

    @Query("SELECT * FROM call_logs WHERE id = :id LIMIT 1")
    CallLogEntry getCallLogById(String id);

    @Query("SELECT * FROM call_logs WHERE phone_number_normalized = :normalizedPhone ORDER BY timestamp DESC")
    List<CallLogEntry> getCallLogsForNumber(String normalizedPhone);

    @Query("SELECT * FROM call_logs WHERE phone_number_normalized = :normalizedPhone ORDER BY timestamp DESC LIMIT 1")
    CallLogEntry getLastCallForNumber(String normalizedPhone);

    @Query("SELECT * FROM call_logs WHERE client_id = :clientId ORDER BY timestamp DESC")
    List<CallLogEntry> getCallLogsForClient(String clientId);

    @Query("SELECT * FROM call_logs WHERE is_client = 1 ORDER BY timestamp DESC")
    List<CallLogEntry> getClientCalls();

    @Query("SELECT * FROM call_logs WHERE is_spam = 1 ORDER BY timestamp DESC")
    List<CallLogEntry> getSpamCalls();

    @Query("SELECT * FROM call_logs WHERE call_type = :callType ORDER BY timestamp DESC")
    List<CallLogEntry> getCallsByType(String callType);

    @Query("SELECT * FROM call_logs WHERE timestamp >= :since ORDER BY timestamp DESC")
    List<CallLogEntry> getCallsSince(long since);

    // =========================================================
    // CALL LOGS - STATISTICS
    // =========================================================

    @Query("SELECT COUNT(*) FROM call_logs")
    int getTotalCallCount();

    @Query("SELECT COUNT(*) FROM call_logs WHERE phone_number_normalized = :normalizedPhone")
    int getCallCountForNumber(String normalizedPhone);

    @Query("SELECT COUNT(*) FROM call_logs WHERE timestamp >= :since")
    int getCallCountSince(long since);

    @Query("SELECT COUNT(*) FROM call_logs WHERE call_type = :callType")
    int getCallCountByType(String callType);

    @Query("SELECT COUNT(*) FROM call_logs WHERE call_type = :callType AND timestamp >= :since")
    int getCallCountByTypeSince(String callType, long since);

    @Query("SELECT COUNT(*) FROM call_logs WHERE is_client = 1")
    int getClientCallCount();

    @Query("SELECT COUNT(*) FROM call_logs WHERE is_spam = 1")
    int getSpamCallCount();

    @Query("SELECT SUM(duration) FROM call_logs WHERE duration > 0")
    long getTotalCallDuration();

    @Query("SELECT AVG(duration) FROM call_logs WHERE duration > 0")
    float getAverageCallDuration();

    @Query("SELECT COUNT(DISTINCT phone_number_normalized) FROM call_logs")
    int getUniqueCallersCount();

    // =========================================================
    // SPAM RULES - CRUD
    // =========================================================

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    void insertSpamRule(SpamRule rule);

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    void insertSpamRules(List<SpamRule> rules);

    @Update
    void updateSpamRule(SpamRule rule);

    @Delete
    void deleteSpamRule(SpamRule rule);

    @Query("DELETE FROM spam_rules WHERE id = :id")
    void deleteSpamRuleById(String id);

    @Query("DELETE FROM spam_rules WHERE pattern = :pattern")
    void deleteSpamRuleByPattern(String pattern);

    @Query("DELETE FROM spam_rules")
    void deleteAllSpamRules();

    // =========================================================
    // SPAM RULES - QUERIES
    // =========================================================

    @Query("SELECT * FROM spam_rules WHERE is_active = 1 ORDER BY risk_score DESC")
    List<SpamRule> getActiveSpamRules();

    @Query("SELECT * FROM spam_rules ORDER BY created_at DESC")
    List<SpamRule> getAllSpamRules();

    @Query("SELECT * FROM spam_rules WHERE id = :id LIMIT 1")
    SpamRule getSpamRuleById(String id);

    @Query("SELECT * FROM spam_rules WHERE pattern = :pattern LIMIT 1")
    SpamRule getSpamRuleByPattern(String pattern);

    @Query("SELECT * FROM spam_rules WHERE rule_type = :ruleType AND is_active = 1")
    List<SpamRule> getSpamRulesByType(String ruleType);

    @Query("SELECT * FROM spam_rules WHERE block_calls = 1 AND is_active = 1")
    List<SpamRule> getBlockingRules();

    @Query("SELECT COUNT(*) FROM spam_rules WHERE is_active = 1")
    int getActiveSpamRulesCount();

    @Query("SELECT SUM(hit_count) FROM spam_rules")
    int getTotalSpamHits();

    // =========================================================
    // SPAM RULES - CHECK
    // =========================================================

    @Query("SELECT EXISTS(SELECT 1 FROM spam_rules WHERE pattern = :pattern AND is_active = 1)")
    boolean isNumberInSpamList(String pattern);

    @Query("SELECT * FROM spam_rules WHERE is_active = 1 AND rule_type = 'exact' AND pattern = :normalizedPhone LIMIT 1")
    SpamRule findExactSpamRule(String normalizedPhone);

    // =========================================================
    // COMBINED QUERIES - ANALYTICS
    // =========================================================

    // Top appelants (plus d'appels)
    @Query("SELECT phone_number_normalized, COUNT(*) as call_count FROM call_logs " +
           "GROUP BY phone_number_normalized ORDER BY call_count DESC LIMIT :limit")
    List<TopCaller> getTopCallers(int limit);

    // Appels par jour (derniers 30 jours)
    @Query("SELECT date(timestamp/1000, 'unixepoch', 'localtime') as day, COUNT(*) as count " +
           "FROM call_logs WHERE timestamp >= :since " +
           "GROUP BY day ORDER BY day DESC")
    List<DailyCallCount> getDailyCallCounts(long since);

    // Classes pour résultats agrégés
    class TopCaller {
        public String phone_number_normalized;
        public int call_count;
    }

    class DailyCallCount {
        public String day;
        public int count;
    }
}
