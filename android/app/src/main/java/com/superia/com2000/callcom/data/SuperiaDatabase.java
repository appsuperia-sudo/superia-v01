package com.superia.com2000.callcom.data;

import android.content.Context;
import android.util.Log;

import androidx.annotation.NonNull;
import androidx.room.Database;
import androidx.room.Room;
import androidx.room.RoomDatabase;
import androidx.room.migration.Migration;
import androidx.sqlite.db.SupportSQLiteDatabase;

/**
 * CALLCOM - Base de données Room pour Superia
 *
 * Stocke :
 * - Historique d'appels (call_logs)
 * - Règles spam (spam_rules)
 *
 * Singleton thread-safe pour accès global
 */
@Database(
    entities = {
        CallLogEntry.class,
        SpamRule.class
    },
    version = 1,
    exportSchema = true
)
public abstract class SuperiaDatabase extends RoomDatabase {
    private static final String TAG = "SuperiaDatabase";
    private static final String DATABASE_NAME = "superia_callcom.db";

    // Singleton instance
    private static volatile SuperiaDatabase INSTANCE;

    // DAO accessors
    public abstract CallLogDao callLogDao();

    /**
     * Obtenir l'instance singleton de la base de données
     */
    public static SuperiaDatabase getInstance(Context context) {
        if (INSTANCE == null) {
            synchronized (SuperiaDatabase.class) {
                if (INSTANCE == null) {
                    Log.i(TAG, "Creating SuperiaDatabase instance...");
                    INSTANCE = Room.databaseBuilder(
                        context.getApplicationContext(),
                        SuperiaDatabase.class,
                        DATABASE_NAME
                    )
                    .addCallback(new DatabaseCallback())
                    .fallbackToDestructiveMigration() // Pour dev - à supprimer en prod
                    .build();
                    Log.i(TAG, "SuperiaDatabase instance created");
                }
            }
        }
        return INSTANCE;
    }

    /**
     * Callback pour initialisation de la base de données
     */
    private static class DatabaseCallback extends RoomDatabase.Callback {
        @Override
        public void onCreate(@NonNull SupportSQLiteDatabase db) {
            super.onCreate(db);
            Log.i(TAG, "Database created - Initializing default spam rules...");

            // Insérer les règles spam par défaut (préfixes français suspects)
            insertDefaultSpamRules(db);
        }

        @Override
        public void onOpen(@NonNull SupportSQLiteDatabase db) {
            super.onOpen(db);
            Log.i(TAG, "Database opened");
        }

        /**
         * Insérer les règles spam par défaut
         */
        private void insertDefaultSpamRules(SupportSQLiteDatabase db) {
            String[] defaultPrefixes = {
                "0162", "0163", "0270", "0271", "0377", "0378",
                "0424", "0425", "0568", "0569", "0948", "0949"
            };

            long now = System.currentTimeMillis();

            for (String prefix : defaultPrefixes) {
                String id = "spam_default_" + prefix;
                db.execSQL(
                    "INSERT OR IGNORE INTO spam_rules " +
                    "(id, pattern, rule_type, risk_score, reason, source, is_active, block_calls, block_sms, hit_count, created_at, updated_at) " +
                    "VALUES (?, ?, 'prefix', 70, 'Préfixe télémarketing français', 'auto', 1, 0, 0, 0, ?, ?)",
                    new Object[]{id, prefix, now, now}
                );
            }

            // Préfixes VoIP (09) - risque moyen
            db.execSQL(
                "INSERT OR IGNORE INTO spam_rules " +
                "(id, pattern, rule_type, risk_score, reason, source, is_active, block_calls, block_sms, hit_count, created_at, updated_at) " +
                "VALUES ('spam_default_09', '09', 'prefix', 40, 'Numéro VoIP (souvent télémarketing)', 'auto', 1, 0, 0, 0, ?, ?)",
                new Object[]{now, now}
            );

            Log.i(TAG, "Default spam rules inserted: " + (defaultPrefixes.length + 1) + " rules");
        }
    }

    /**
     * Fermer la base de données (pour tests)
     */
    public static void closeDatabase() {
        if (INSTANCE != null) {
            if (INSTANCE.isOpen()) {
                INSTANCE.close();
            }
            INSTANCE = null;
            Log.i(TAG, "Database closed");
        }
    }

    // =========================================================
    // MIGRATIONS (pour versions futures)
    // =========================================================

    // Migration V1 -> V2 (exemple pour référence future)
    static final Migration MIGRATION_1_2 = new Migration(1, 2) {
        @Override
        public void migrate(@NonNull SupportSQLiteDatabase database) {
            // Exemple: Ajouter une nouvelle colonne
            // database.execSQL("ALTER TABLE call_logs ADD COLUMN new_column TEXT");
        }
    };
}
