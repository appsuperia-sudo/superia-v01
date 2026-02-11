package com.superia.com2000.callcom.data;

import androidx.annotation.NonNull;
import androidx.room.ColumnInfo;
import androidx.room.Entity;
import androidx.room.Index;
import androidx.room.PrimaryKey;

/**
 * CALLCOM - Entité Room pour l'historique d'appels
 *
 * Stocke tous les appels avec infos enrichies :
 * - Numéro de téléphone
 * - Type (entrant/sortant/manqué)
 * - Durée
 * - Lien vers client Superia (si existant)
 * - Score spam
 * - Notes
 */
@Entity(
    tableName = "call_logs",
    indices = {
        @Index(value = "phone_number"),
        @Index(value = "timestamp"),
        @Index(value = "client_id")
    }
)
public class CallLogEntry {

    @PrimaryKey
    @NonNull
    @ColumnInfo(name = "id")
    public String id;

    @NonNull
    @ColumnInfo(name = "phone_number")
    public String phoneNumber;

    @ColumnInfo(name = "phone_number_normalized")
    public String phoneNumberNormalized;

    @ColumnInfo(name = "timestamp")
    public long timestamp;

    @ColumnInfo(name = "duration")
    public int duration; // en secondes

    @NonNull
    @ColumnInfo(name = "call_type")
    public String callType; // "incoming", "outgoing", "missed", "rejected"

    @ColumnInfo(name = "is_client")
    public boolean isClient;

    @ColumnInfo(name = "client_id")
    public String clientId;

    @ColumnInfo(name = "client_name")
    public String clientName;

    @ColumnInfo(name = "client_reference")
    public String clientReference;

    @ColumnInfo(name = "spam_score")
    public float spamScore; // 0.0 à 1.0

    @ColumnInfo(name = "is_spam")
    public boolean isSpam;

    @ColumnInfo(name = "spam_reason")
    public String spamReason;

    @ColumnInfo(name = "country_code")
    public String countryCode;

    @ColumnInfo(name = "country_name")
    public String countryName;

    @ColumnInfo(name = "note")
    public String note;

    @ColumnInfo(name = "created_at")
    public long createdAt;

    @ColumnInfo(name = "updated_at")
    public long updatedAt;

    // Constructeur vide requis par Room
    public CallLogEntry() {
        this.id = "";
        this.phoneNumber = "";
        this.callType = "incoming";
    }

    // Constructeur pratique
    public CallLogEntry(String phoneNumber, String callType) {
        this.id = "call_" + System.currentTimeMillis() + "_" + (int)(Math.random() * 10000);
        this.phoneNumber = phoneNumber;
        this.phoneNumberNormalized = normalizePhone(phoneNumber);
        this.callType = callType;
        this.timestamp = System.currentTimeMillis();
        this.createdAt = System.currentTimeMillis();
        this.updatedAt = System.currentTimeMillis();
        this.duration = 0;
        this.isClient = false;
        this.isSpam = false;
        this.spamScore = 0f;
    }

    /**
     * Normaliser le numéro de téléphone (supprimer espaces, tirets, etc.)
     */
    private String normalizePhone(String phone) {
        if (phone == null) return "";
        String normalized = phone.replaceAll("[\\s\\-\\(\\)\\.]", "");
        if (normalized.startsWith("0") && normalized.length() == 10) {
            normalized = "+33" + normalized.substring(1);
        }
        return normalized;
    }

    @Override
    public String toString() {
        return "CallLogEntry{" +
            "id='" + id + '\'' +
            ", phoneNumber='" + phoneNumber + '\'' +
            ", callType='" + callType + '\'' +
            ", duration=" + duration +
            ", isClient=" + isClient +
            ", clientName='" + clientName + '\'' +
            '}';
    }
}
