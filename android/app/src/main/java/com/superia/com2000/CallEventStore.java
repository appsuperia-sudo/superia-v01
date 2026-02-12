package com.superia.com2000;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * CallEventStore - Persistance des événements d'appel via SharedPreferences
 *
 * Résout le problème d'instance null du plugin quand l'app est en arrière-plan.
 * Le CallReceiver écrit les événements ici, et le CallManagerPlugin les lit au démarrage.
 *
 * SUPERIA V1.1.151
 */
public class CallEventStore {

    private static final String TAG = "CallEventStore";
    private static final String PREFS_NAME = "superia_call_events";
    private static final String KEY_PENDING_EVENTS = "pending_events";
    private static final String KEY_LAST_STATE = "last_state";
    private static final String KEY_CURRENT_PHONE = "current_phone";
    private static final String KEY_CURRENT_DIRECTION = "current_direction";
    private static final String KEY_OVERLAY_CHOICE = "overlay_choice";
    private static final String KEY_OVERLAY_CHOICE_PHONE = "overlay_choice_phone";
    private static final int MAX_PENDING_EVENTS = 10;

    private final SharedPreferences prefs;

    public CallEventStore(Context context) {
        this.prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    /**
     * Ajoute un événement d'appel en attente
     */
    public void addPendingEvent(String state, String phoneNumber, String direction) {
        try {
            JSONArray events = getPendingEventsArray();

            JSONObject event = new JSONObject();
            event.put("state", state);
            event.put("phoneNumber", phoneNumber != null ? phoneNumber : "");
            event.put("direction", direction);
            event.put("timestamp", System.currentTimeMillis());

            events.put(event);

            // Limiter le nombre d'événements stockés
            while (events.length() > MAX_PENDING_EVENTS) {
                events.remove(0);
            }

            prefs.edit()
                .putString(KEY_PENDING_EVENTS, events.toString())
                .apply();

            Log.d(TAG, "📝 Événement persisté: " + state + " | " + phoneNumber);

        } catch (JSONException e) {
            Log.e(TAG, "❌ Erreur persistance événement: " + e.getMessage());
        }
    }

    /**
     * Récupère et efface les événements en attente
     */
    public List<CallEvent> consumePendingEvents() {
        List<CallEvent> events = new ArrayList<>();

        try {
            JSONArray array = getPendingEventsArray();

            for (int i = 0; i < array.length(); i++) {
                JSONObject obj = array.getJSONObject(i);
                events.add(new CallEvent(
                    obj.getString("state"),
                    obj.optString("phoneNumber", ""),
                    obj.optString("direction", "incoming"),
                    obj.optLong("timestamp", System.currentTimeMillis())
                ));
            }

            // Effacer après lecture
            if (events.size() > 0) {
                prefs.edit()
                    .putString(KEY_PENDING_EVENTS, "[]")
                    .apply();
                Log.d(TAG, "📤 " + events.size() + " événements consommés");
            }

        } catch (JSONException e) {
            Log.e(TAG, "❌ Erreur lecture événements: " + e.getMessage());
        }

        return events;
    }

    /**
     * Sauvegarde l'état actuel de l'appel (pour reprise)
     */
    public void saveCallState(String state, String phoneNumber, String direction) {
        prefs.edit()
            .putString(KEY_LAST_STATE, state)
            .putString(KEY_CURRENT_PHONE, phoneNumber != null ? phoneNumber : "")
            .putString(KEY_CURRENT_DIRECTION, direction)
            .apply();
    }

    /**
     * Récupère le dernier état connu
     */
    public String getLastState() {
        return prefs.getString(KEY_LAST_STATE, "idle");
    }

    /**
     * Récupère le numéro de l'appel en cours
     */
    public String getCurrentPhoneNumber() {
        return prefs.getString(KEY_CURRENT_PHONE, "");
    }

    /**
     * Récupère la direction de l'appel en cours
     */
    public String getCurrentDirection() {
        return prefs.getString(KEY_CURRENT_DIRECTION, "incoming");
    }

    /**
     * Vérifie s'il y a des événements en attente
     */
    public boolean hasPendingEvents() {
        try {
            JSONArray array = getPendingEventsArray();
            return array.length() > 0;
        } catch (JSONException e) {
            return false;
        }
    }

    /**
     * Sauvegarde le choix utilisateur fait sur l'overlay natif pendant l'appel
     * (nouveau, spam, ignorer)
     */
    public void saveOverlayChoice(String phoneNumber, String choice) {
        prefs.edit()
            .putString(KEY_OVERLAY_CHOICE, choice)
            .putString(KEY_OVERLAY_CHOICE_PHONE, phoneNumber != null ? phoneNumber : "")
            .apply();
        Log.d(TAG, "💾 Choix overlay sauvegardé: " + choice + " pour " + phoneNumber);
    }

    /**
     * Récupère le choix overlay (nouveau, spam, ignorer) ou null
     */
    public String getOverlayChoice() {
        return prefs.getString(KEY_OVERLAY_CHOICE, null);
    }

    /**
     * Récupère le numéro associé au choix overlay
     */
    public String getOverlayChoicePhone() {
        return prefs.getString(KEY_OVERLAY_CHOICE_PHONE, "");
    }

    /**
     * Efface le choix overlay après lecture
     */
    public void clearOverlayChoice() {
        prefs.edit()
            .remove(KEY_OVERLAY_CHOICE)
            .remove(KEY_OVERLAY_CHOICE_PHONE)
            .apply();
        Log.d(TAG, "🧹 Choix overlay effacé");
    }

    // ===========================
    // NOTES RAPIDES (overlay pendant l'appel)
    // ===========================

    private static final String KEY_QUICK_NOM = "quick_nom";
    private static final String KEY_QUICK_NOTES = "quick_notes";
    private static final String KEY_QUICK_PHONE = "quick_phone";

    // V1.3 DATA BRIDGE - Données formulaire overlay post-appel
    private static final String KEY_FORM_DATA = "pending_form_data";

    /**
     * Sauvegarde les notes rapides saisies pendant l'appel via l'overlay natif
     */
    public void saveQuickNotes(String phoneNumber, String nom, String notes) {
        prefs.edit()
            .putString(KEY_QUICK_PHONE, phoneNumber != null ? phoneNumber : "")
            .putString(KEY_QUICK_NOM, nom != null ? nom : "")
            .putString(KEY_QUICK_NOTES, notes != null ? notes : "")
            .apply();
        Log.d(TAG, "📝 Notes rapides sauvegardées: nom=" + nom);
    }

    /**
     * Récupère les notes rapides (nom, notes, phone)
     * @return tableau [nom, notes, phone] ou null si vide
     */
    public String[] getQuickNotes() {
        String nom = prefs.getString(KEY_QUICK_NOM, "");
        String notes = prefs.getString(KEY_QUICK_NOTES, "");
        String phone = prefs.getString(KEY_QUICK_PHONE, "");

        if (nom.isEmpty() && notes.isEmpty()) {
            return null;
        }
        return new String[]{nom, notes, phone};
    }

    /**
     * Efface les notes rapides après lecture
     */
    public void clearQuickNotes() {
        prefs.edit()
            .remove(KEY_QUICK_NOM)
            .remove(KEY_QUICK_NOTES)
            .remove(KEY_QUICK_PHONE)
            .apply();
        Log.d(TAG, "🧹 Notes rapides effacées");
    }

    // ===========================
    // V1.3 DATA BRIDGE - Formulaire overlay post-appel
    // ===========================

    /**
     * Sauvegarde les données du formulaire overlay post-appel.
     * Appelé par CallService quand l'utilisateur clique ENREGISTRER.
     */
    public void saveFormData(String comId, String phoneNumber, String marque,
                             String modele, String annee, String phase, String referenceSerie,
                             String cp, String defautsJson, int ratingComm, int ratingInterest) {
        try {
            JSONObject form = new JSONObject();
            form.put("comId", comId);
            form.put("phoneNumber", phoneNumber != null ? phoneNumber : "");
            form.put("marque", marque != null ? marque : "");
            form.put("modele", modele != null ? modele : "");
            form.put("annee", annee != null ? annee : "");
            form.put("phase", phase != null ? phase : "");
            form.put("referenceSerie", referenceSerie != null ? referenceSerie : "");
            form.put("cp", cp != null ? cp : "");
            form.put("defauts", defautsJson != null ? defautsJson : "[]");
            form.put("ratingComm", ratingComm);
            form.put("ratingInterest", ratingInterest);
            form.put("timestamp", System.currentTimeMillis());

            prefs.edit()
                .putString(KEY_FORM_DATA, form.toString())
                .apply();

            Log.d(TAG, "📋 Données formulaire sauvegardées: " + comId + " " + marque + " " + modele);
        } catch (JSONException e) {
            Log.e(TAG, "❌ Erreur sauvegarde formulaire: " + e.getMessage());
        }
    }

    /**
     * Récupère les données du formulaire en attente (ou null si rien).
     */
    public String getPendingFormData() {
        return prefs.getString(KEY_FORM_DATA, null);
    }

    /**
     * Efface les données du formulaire après traitement.
     */
    public void clearFormData() {
        prefs.edit()
            .remove(KEY_FORM_DATA)
            .apply();
        Log.d(TAG, "🧹 Données formulaire effacées");
    }

    private JSONArray getPendingEventsArray() throws JSONException {
        String json = prefs.getString(KEY_PENDING_EVENTS, "[]");
        return new JSONArray(json);
    }

    /**
     * Classe interne pour représenter un événement d'appel
     */
    public static class CallEvent {
        public final String state;
        public final String phoneNumber;
        public final String direction;
        public final long timestamp;

        public CallEvent(String state, String phoneNumber, String direction, long timestamp) {
            this.state = state;
            this.phoneNumber = phoneNumber;
            this.direction = direction;
            this.timestamp = timestamp;
        }
    }
}
