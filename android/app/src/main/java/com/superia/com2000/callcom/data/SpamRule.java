package com.superia.com2000.callcom.data;

import androidx.annotation.NonNull;
import androidx.room.ColumnInfo;
import androidx.room.Entity;
import androidx.room.Index;
import androidx.room.PrimaryKey;

/**
 * CALLCOM - Entité Room pour les règles de détection spam
 *
 * Permet de définir des règles pour identifier les numéros spam :
 * - Numéros exacts
 * - Préfixes (ex: tous les numéros commençant par 0162)
 * - Patterns regex
 */
@Entity(
    tableName = "spam_rules",
    indices = {
        @Index(value = "pattern", unique = true),
        @Index(value = "is_active")
    }
)
public class SpamRule {

    @PrimaryKey
    @NonNull
    @ColumnInfo(name = "id")
    public String id;

    @NonNull
    @ColumnInfo(name = "pattern")
    public String pattern; // Numéro exact, préfixe, ou regex

    @NonNull
    @ColumnInfo(name = "rule_type")
    public String ruleType; // "exact", "prefix", "regex"

    @ColumnInfo(name = "risk_score")
    public int riskScore; // 0 à 100 (plus haut = plus spam)

    @ColumnInfo(name = "reason")
    public String reason; // Raison du blocage

    @ColumnInfo(name = "source")
    public String source; // "user", "auto", "import"

    @ColumnInfo(name = "is_active")
    public boolean isActive;

    @ColumnInfo(name = "block_calls")
    public boolean blockCalls; // Bloquer automatiquement les appels

    @ColumnInfo(name = "block_sms")
    public boolean blockSms; // Bloquer aussi les SMS

    @ColumnInfo(name = "hit_count")
    public int hitCount; // Nombre de fois que cette règle a matché

    @ColumnInfo(name = "last_hit_at")
    public long lastHitAt; // Dernière correspondance

    @ColumnInfo(name = "created_at")
    public long createdAt;

    @ColumnInfo(name = "updated_at")
    public long updatedAt;

    // Constructeur vide requis par Room
    public SpamRule() {
        this.id = "";
        this.pattern = "";
        this.ruleType = "exact";
    }

    // Constructeur pour numéro exact
    public static SpamRule forExactNumber(String phoneNumber, String reason) {
        SpamRule rule = new SpamRule();
        rule.id = "spam_" + System.currentTimeMillis() + "_" + (int)(Math.random() * 10000);
        rule.pattern = normalizePhone(phoneNumber);
        rule.ruleType = "exact";
        rule.riskScore = 100;
        rule.reason = reason;
        rule.source = "user";
        rule.isActive = true;
        rule.blockCalls = true;
        rule.blockSms = false;
        rule.hitCount = 0;
        rule.createdAt = System.currentTimeMillis();
        rule.updatedAt = System.currentTimeMillis();
        return rule;
    }

    // Constructeur pour préfixe
    public static SpamRule forPrefix(String prefix, String reason, int riskScore) {
        SpamRule rule = new SpamRule();
        rule.id = "spam_prefix_" + System.currentTimeMillis();
        rule.pattern = prefix;
        rule.ruleType = "prefix";
        rule.riskScore = riskScore;
        rule.reason = reason;
        rule.source = "auto";
        rule.isActive = true;
        rule.blockCalls = false; // Pas de blocage auto pour préfixes
        rule.blockSms = false;
        rule.hitCount = 0;
        rule.createdAt = System.currentTimeMillis();
        rule.updatedAt = System.currentTimeMillis();
        return rule;
    }

    /**
     * Vérifier si un numéro correspond à cette règle
     */
    public boolean matches(String phoneNumber) {
        if (!isActive || phoneNumber == null) return false;

        String normalized = normalizePhone(phoneNumber);

        switch (ruleType) {
            case "exact":
                return normalized.equals(pattern) ||
                       phoneNumber.equals(pattern);

            case "prefix":
                return normalized.startsWith(pattern) ||
                       phoneNumber.startsWith(pattern);

            case "regex":
                try {
                    return phoneNumber.matches(pattern) ||
                           normalized.matches(pattern);
                } catch (Exception e) {
                    return false;
                }

            default:
                return false;
        }
    }

    /**
     * Incrémenter le compteur de correspondances
     */
    public void recordHit() {
        this.hitCount++;
        this.lastHitAt = System.currentTimeMillis();
        this.updatedAt = System.currentTimeMillis();
    }

    /**
     * Normaliser le numéro de téléphone
     */
    private static String normalizePhone(String phone) {
        if (phone == null) return "";
        String normalized = phone.replaceAll("[\\s\\-\\(\\)\\.]", "");
        if (normalized.startsWith("0") && normalized.length() == 10) {
            normalized = "+33" + normalized.substring(1);
        }
        return normalized;
    }

    @Override
    public String toString() {
        return "SpamRule{" +
            "id='" + id + '\'' +
            ", pattern='" + pattern + '\'' +
            ", ruleType='" + ruleType + '\'' +
            ", riskScore=" + riskScore +
            ", reason='" + reason + '\'' +
            ", blockCalls=" + blockCalls +
            '}';
    }
}
