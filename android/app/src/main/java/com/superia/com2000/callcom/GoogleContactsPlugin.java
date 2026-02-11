package com.superia.com2000.callcom;

import android.Manifest;
import android.content.ContentProviderOperation;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.provider.ContactsContract;
import android.util.Log;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.util.ArrayList;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * CALLCOM - Plugin pour synchronisation bidirectionnelle Google Contacts
 *
 * Permet de :
 * - Lire les contacts Google du téléphone
 * - Créer de nouveaux contacts (clients Superia → Google)
 * - Mettre à jour des contacts existants
 * - Synchroniser les clients Superia avec Google Contacts
 *
 * Groupe "Superia" créé automatiquement pour identifier les contacts liés
 */
@CapacitorPlugin(
    name = "GoogleContacts",
    permissions = {
        @Permission(
            alias = "contacts",
            strings = {
                Manifest.permission.READ_CONTACTS,
                Manifest.permission.WRITE_CONTACTS
            }
        )
    }
)
public class GoogleContactsPlugin extends Plugin {
    private static final String TAG = "GoogleContactsPlugin";
    private static final String SUPERIA_GROUP_NAME = "Superia";

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private Long superiaGroupId = null;

    @Override
    public void load() {
        super.load();
        Log.i(TAG, "GoogleContactsPlugin loaded");

        // Chercher ou créer le groupe Superia au chargement
        executor.execute(this::findOrCreateSuperiaGroup);
    }

    // =========================================================
    // PERMISSIONS
    // =========================================================

    @PluginMethod
    public void checkPermissions(PluginCall call) {
        boolean readGranted = ContextCompat.checkSelfPermission(
            getContext(), Manifest.permission.READ_CONTACTS
        ) == PackageManager.PERMISSION_GRANTED;

        boolean writeGranted = ContextCompat.checkSelfPermission(
            getContext(), Manifest.permission.WRITE_CONTACTS
        ) == PackageManager.PERMISSION_GRANTED;

        JSObject ret = new JSObject();
        ret.put("read", readGranted ? "granted" : "denied");
        ret.put("write", writeGranted ? "granted" : "denied");
        ret.put("allGranted", readGranted && writeGranted);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestPermissions(PluginCall call) {
        if (!hasContactPermissions()) {
            requestPermissionForAlias("contacts", call, "permissionCallback");
        } else {
            JSObject ret = new JSObject();
            ret.put("read", "granted");
            ret.put("write", "granted");
            ret.put("allGranted", true);
            call.resolve(ret);
        }
    }

    @PermissionCallback
    private void permissionCallback(PluginCall call) {
        boolean readGranted = ContextCompat.checkSelfPermission(
            getContext(), Manifest.permission.READ_CONTACTS
        ) == PackageManager.PERMISSION_GRANTED;

        boolean writeGranted = ContextCompat.checkSelfPermission(
            getContext(), Manifest.permission.WRITE_CONTACTS
        ) == PackageManager.PERMISSION_GRANTED;

        JSObject ret = new JSObject();
        ret.put("read", readGranted ? "granted" : "denied");
        ret.put("write", writeGranted ? "granted" : "denied");
        ret.put("allGranted", readGranted && writeGranted);
        call.resolve(ret);
    }

    private boolean hasContactPermissions() {
        return ContextCompat.checkSelfPermission(getContext(), Manifest.permission.READ_CONTACTS)
            == PackageManager.PERMISSION_GRANTED
            && ContextCompat.checkSelfPermission(getContext(), Manifest.permission.WRITE_CONTACTS)
            == PackageManager.PERMISSION_GRANTED;
    }

    // =========================================================
    // READ CONTACTS
    // =========================================================

    /**
     * Obtenir tous les contacts
     */
    @PluginMethod
    public void getContacts(PluginCall call) {
        if (!hasContactPermissions()) {
            call.reject("Permission contacts non accordée");
            return;
        }

        int limit = call.getInt("limit", 500);
        String search = call.getString("search");
        boolean superiaOnly = call.getBoolean("superiaOnly", false);

        executor.execute(() -> {
            try {
                JSArray contacts = queryContacts(limit, search, superiaOnly);

                JSObject ret = new JSObject();
                ret.put("contacts", contacts);
                ret.put("count", contacts.length());
                call.resolve(ret);
            } catch (Exception e) {
                Log.e(TAG, "Error getting contacts: " + e.getMessage());
                call.reject("Error: " + e.getMessage());
            }
        });
    }

    /**
     * Rechercher un contact par numéro de téléphone
     */
    @PluginMethod
    public void findContactByPhone(PluginCall call) {
        if (!hasContactPermissions()) {
            call.reject("Permission contacts non accordée");
            return;
        }

        String phoneNumber = call.getString("phoneNumber");
        if (phoneNumber == null || phoneNumber.isEmpty()) {
            call.reject("phoneNumber is required");
            return;
        }

        executor.execute(() -> {
            try {
                JSObject contact = findContactByPhoneNumber(phoneNumber);

                JSObject ret = new JSObject();
                if (contact != null) {
                    ret.put("contact", contact);
                    ret.put("found", true);
                } else {
                    ret.put("found", false);
                }
                call.resolve(ret);
            } catch (Exception e) {
                Log.e(TAG, "Error finding contact: " + e.getMessage());
                call.reject("Error: " + e.getMessage());
            }
        });
    }

    // =========================================================
    // CREATE/UPDATE CONTACTS
    // =========================================================

    /**
     * Créer un nouveau contact (et l'ajouter au groupe Superia)
     */
    @PluginMethod
    public void createContact(PluginCall call) {
        if (!hasContactPermissions()) {
            call.reject("Permission contacts non accordée");
            return;
        }

        String displayName = call.getString("displayName");
        String phoneNumber = call.getString("phoneNumber");
        String email = call.getString("email");
        String company = call.getString("company");
        String notes = call.getString("notes");
        String address = call.getString("address");
        boolean addToSuperiaGroup = call.getBoolean("addToSuperiaGroup", true);

        if ((displayName == null || displayName.isEmpty()) && (phoneNumber == null || phoneNumber.isEmpty())) {
            call.reject("displayName or phoneNumber is required");
            return;
        }

        executor.execute(() -> {
            try {
                long contactId = insertContact(displayName, phoneNumber, email, company, notes, address);

                if (contactId > 0) {
                    // Ajouter au groupe Superia si demandé
                    if (addToSuperiaGroup && superiaGroupId != null) {
                        addContactToGroup(contactId, superiaGroupId);
                    }

                    JSObject ret = new JSObject();
                    ret.put("success", true);
                    ret.put("contactId", contactId);
                    Log.i(TAG, "Contact created: " + contactId + " - " + displayName);
                    call.resolve(ret);
                } else {
                    call.reject("Failed to create contact");
                }
            } catch (Exception e) {
                Log.e(TAG, "Error creating contact: " + e.getMessage());
                call.reject("Error: " + e.getMessage());
            }
        });
    }

    /**
     * Mettre à jour un contact existant
     */
    @PluginMethod
    public void updateContact(PluginCall call) {
        if (!hasContactPermissions()) {
            call.reject("Permission contacts non accordée");
            return;
        }

        long contactId = call.getLong("contactId", -1L);
        if (contactId < 0) {
            call.reject("contactId is required");
            return;
        }

        String displayName = call.getString("displayName");
        String phoneNumber = call.getString("phoneNumber");
        String email = call.getString("email");
        String company = call.getString("company");
        String notes = call.getString("notes");
        String address = call.getString("address");

        executor.execute(() -> {
            try {
                boolean success = updateContactData(contactId, displayName, phoneNumber, email, company, notes, address);

                JSObject ret = new JSObject();
                ret.put("success", success);
                call.resolve(ret);
            } catch (Exception e) {
                Log.e(TAG, "Error updating contact: " + e.getMessage());
                call.reject("Error: " + e.getMessage());
            }
        });
    }

    /**
     * Supprimer un contact
     */
    @PluginMethod
    public void deleteContact(PluginCall call) {
        if (!hasContactPermissions()) {
            call.reject("Permission contacts non accordée");
            return;
        }

        long contactId = call.getLong("contactId", -1L);
        if (contactId < 0) {
            call.reject("contactId is required");
            return;
        }

        executor.execute(() -> {
            try {
                ContentResolver resolver = getContext().getContentResolver();
                Uri contactUri = ContentUris.withAppendedId(ContactsContract.Contacts.CONTENT_URI, contactId);
                int deleted = resolver.delete(contactUri, null, null);

                JSObject ret = new JSObject();
                ret.put("success", deleted > 0);
                call.resolve(ret);
            } catch (Exception e) {
                Log.e(TAG, "Error deleting contact: " + e.getMessage());
                call.reject("Error: " + e.getMessage());
            }
        });
    }

    // =========================================================
    // SYNC SUPERIA CLIENTS
    // =========================================================

    /**
     * Synchroniser un client Superia vers Google Contacts
     * Crée ou met à jour le contact selon s'il existe déjà
     */
    @PluginMethod
    public void syncClient(PluginCall call) {
        if (!hasContactPermissions()) {
            call.reject("Permission contacts non accordée");
            return;
        }

        String clientId = call.getString("clientId");
        String displayName = call.getString("displayName");
        String phoneNumber = call.getString("phoneNumber");
        String email = call.getString("email");
        String company = call.getString("company");
        String notes = call.getString("notes");
        String address = call.getString("address");

        if (phoneNumber == null || phoneNumber.isEmpty()) {
            call.reject("phoneNumber is required");
            return;
        }

        executor.execute(() -> {
            try {
                // Chercher si le contact existe déjà
                JSObject existingContact = findContactByPhoneNumber(phoneNumber);

                long contactId;
                boolean isNew = false;

                if (existingContact != null) {
                    // Mettre à jour le contact existant
                    contactId = existingContact.getLong("id");

                    // Ajouter note avec ID client Superia
                    String fullNotes = notes != null ? notes : "";
                    if (clientId != null && !fullNotes.contains("Superia:")) {
                        fullNotes = "Superia:" + clientId + "\n" + fullNotes;
                    }

                    updateContactData(contactId, displayName, null, email, company, fullNotes, address);
                    Log.i(TAG, "Contact updated: " + contactId);
                } else {
                    // Créer un nouveau contact
                    String fullNotes = notes != null ? notes : "";
                    if (clientId != null) {
                        fullNotes = "Superia:" + clientId + "\n" + fullNotes;
                    }

                    contactId = insertContact(displayName, phoneNumber, email, company, fullNotes, address);
                    isNew = true;

                    // Ajouter au groupe Superia
                    if (contactId > 0 && superiaGroupId != null) {
                        addContactToGroup(contactId, superiaGroupId);
                    }
                    Log.i(TAG, "Contact created: " + contactId);
                }

                JSObject ret = new JSObject();
                ret.put("success", contactId > 0);
                ret.put("contactId", contactId);
                ret.put("isNew", isNew);
                call.resolve(ret);
            } catch (Exception e) {
                Log.e(TAG, "Error syncing client: " + e.getMessage());
                call.reject("Error: " + e.getMessage());
            }
        });
    }

    /**
     * Obtenir les contacts du groupe Superia (clients synchronisés)
     */
    @PluginMethod
    public void getSuperiaContacts(PluginCall call) {
        if (!hasContactPermissions()) {
            call.reject("Permission contacts non accordée");
            return;
        }

        executor.execute(() -> {
            try {
                JSArray contacts = queryContacts(500, null, true);

                JSObject ret = new JSObject();
                ret.put("contacts", contacts);
                ret.put("count", contacts.length());
                call.resolve(ret);
            } catch (Exception e) {
                Log.e(TAG, "Error getting Superia contacts: " + e.getMessage());
                call.reject("Error: " + e.getMessage());
            }
        });
    }

    // =========================================================
    // PRIVATE HELPERS
    // =========================================================

    /**
     * Requêter les contacts
     */
    private JSArray queryContacts(int limit, String search, boolean superiaOnly) {
        JSArray contacts = new JSArray();
        ContentResolver resolver = getContext().getContentResolver();

        String selection = null;
        String[] selectionArgs = null;

        if (search != null && !search.isEmpty()) {
            selection = ContactsContract.Contacts.DISPLAY_NAME_PRIMARY + " LIKE ?";
            selectionArgs = new String[]{"%" + search + "%"};
        }

        try (Cursor cursor = resolver.query(
            ContactsContract.Contacts.CONTENT_URI,
            new String[]{
                ContactsContract.Contacts._ID,
                ContactsContract.Contacts.DISPLAY_NAME_PRIMARY,
                ContactsContract.Contacts.HAS_PHONE_NUMBER
            },
            selection,
            selectionArgs,
            ContactsContract.Contacts.DISPLAY_NAME_PRIMARY + " ASC LIMIT " + limit
        )) {
            if (cursor != null) {
                while (cursor.moveToNext()) {
                    long id = cursor.getLong(0);
                    String name = cursor.getString(1);
                    int hasPhone = cursor.getInt(2);

                    // Si superiaOnly, vérifier l'appartenance au groupe
                    if (superiaOnly && superiaGroupId != null) {
                        if (!isContactInGroup(id, superiaGroupId)) {
                            continue;
                        }
                    }

                    JSObject contact = new JSObject();
                    contact.put("id", id);
                    contact.put("displayName", name);

                    // Récupérer le numéro de téléphone
                    if (hasPhone > 0) {
                        String phone = getContactPhone(id);
                        contact.put("phoneNumber", phone);
                    }

                    // Récupérer l'email
                    String email = getContactEmail(id);
                    contact.put("email", email);

                    // Récupérer les notes (pour ID client Superia)
                    String notes = getContactNotes(id);
                    contact.put("notes", notes);

                    // Extraire l'ID client Superia des notes si présent
                    if (notes != null && notes.contains("Superia:")) {
                        String clientId = extractSuperiaClientId(notes);
                        contact.put("superiaClientId", clientId);
                    }

                    contacts.put(contact);
                }
            }
        }

        return contacts;
    }

    /**
     * Chercher un contact par numéro de téléphone
     */
    private JSObject findContactByPhoneNumber(String phoneNumber) {
        ContentResolver resolver = getContext().getContentResolver();

        // Normaliser le numéro
        String normalized = normalizePhone(phoneNumber);

        Uri uri = Uri.withAppendedPath(
            ContactsContract.PhoneLookup.CONTENT_FILTER_URI,
            Uri.encode(normalized)
        );

        try (Cursor cursor = resolver.query(
            uri,
            new String[]{
                ContactsContract.PhoneLookup._ID,
                ContactsContract.PhoneLookup.DISPLAY_NAME
            },
            null, null, null
        )) {
            if (cursor != null && cursor.moveToFirst()) {
                long id = cursor.getLong(0);
                String name = cursor.getString(1);

                JSObject contact = new JSObject();
                contact.put("id", id);
                contact.put("displayName", name);
                contact.put("phoneNumber", phoneNumber);

                // Récupérer email et notes
                contact.put("email", getContactEmail(id));
                contact.put("notes", getContactNotes(id));

                return contact;
            }
        }

        return null;
    }

    /**
     * Insérer un nouveau contact
     */
    private long insertContact(String displayName, String phoneNumber, String email,
                               String company, String notes, String address) {
        ContentResolver resolver = getContext().getContentResolver();
        ArrayList<ContentProviderOperation> ops = new ArrayList<>();

        // 1. Créer le raw contact
        ops.add(ContentProviderOperation.newInsert(ContactsContract.RawContacts.CONTENT_URI)
            .withValue(ContactsContract.RawContacts.ACCOUNT_TYPE, null)
            .withValue(ContactsContract.RawContacts.ACCOUNT_NAME, null)
            .build());

        // 2. Nom
        if (displayName != null && !displayName.isEmpty()) {
            ops.add(ContentProviderOperation.newInsert(ContactsContract.Data.CONTENT_URI)
                .withValueBackReference(ContactsContract.Data.RAW_CONTACT_ID, 0)
                .withValue(ContactsContract.Data.MIMETYPE,
                    ContactsContract.CommonDataKinds.StructuredName.CONTENT_ITEM_TYPE)
                .withValue(ContactsContract.CommonDataKinds.StructuredName.DISPLAY_NAME, displayName)
                .build());
        }

        // 3. Téléphone
        if (phoneNumber != null && !phoneNumber.isEmpty()) {
            ops.add(ContentProviderOperation.newInsert(ContactsContract.Data.CONTENT_URI)
                .withValueBackReference(ContactsContract.Data.RAW_CONTACT_ID, 0)
                .withValue(ContactsContract.Data.MIMETYPE,
                    ContactsContract.CommonDataKinds.Phone.CONTENT_ITEM_TYPE)
                .withValue(ContactsContract.CommonDataKinds.Phone.NUMBER, phoneNumber)
                .withValue(ContactsContract.CommonDataKinds.Phone.TYPE,
                    ContactsContract.CommonDataKinds.Phone.TYPE_MOBILE)
                .build());
        }

        // 4. Email
        if (email != null && !email.isEmpty()) {
            ops.add(ContentProviderOperation.newInsert(ContactsContract.Data.CONTENT_URI)
                .withValueBackReference(ContactsContract.Data.RAW_CONTACT_ID, 0)
                .withValue(ContactsContract.Data.MIMETYPE,
                    ContactsContract.CommonDataKinds.Email.CONTENT_ITEM_TYPE)
                .withValue(ContactsContract.CommonDataKinds.Email.DATA, email)
                .withValue(ContactsContract.CommonDataKinds.Email.TYPE,
                    ContactsContract.CommonDataKinds.Email.TYPE_WORK)
                .build());
        }

        // 5. Entreprise
        if (company != null && !company.isEmpty()) {
            ops.add(ContentProviderOperation.newInsert(ContactsContract.Data.CONTENT_URI)
                .withValueBackReference(ContactsContract.Data.RAW_CONTACT_ID, 0)
                .withValue(ContactsContract.Data.MIMETYPE,
                    ContactsContract.CommonDataKinds.Organization.CONTENT_ITEM_TYPE)
                .withValue(ContactsContract.CommonDataKinds.Organization.COMPANY, company)
                .build());
        }

        // 6. Notes
        if (notes != null && !notes.isEmpty()) {
            ops.add(ContentProviderOperation.newInsert(ContactsContract.Data.CONTENT_URI)
                .withValueBackReference(ContactsContract.Data.RAW_CONTACT_ID, 0)
                .withValue(ContactsContract.Data.MIMETYPE,
                    ContactsContract.CommonDataKinds.Note.CONTENT_ITEM_TYPE)
                .withValue(ContactsContract.CommonDataKinds.Note.NOTE, notes)
                .build());
        }

        // 7. Adresse
        if (address != null && !address.isEmpty()) {
            ops.add(ContentProviderOperation.newInsert(ContactsContract.Data.CONTENT_URI)
                .withValueBackReference(ContactsContract.Data.RAW_CONTACT_ID, 0)
                .withValue(ContactsContract.Data.MIMETYPE,
                    ContactsContract.CommonDataKinds.StructuredPostal.CONTENT_ITEM_TYPE)
                .withValue(ContactsContract.CommonDataKinds.StructuredPostal.FORMATTED_ADDRESS, address)
                .build());
        }

        try {
            var results = resolver.applyBatch(ContactsContract.AUTHORITY, ops);
            if (results.length > 0 && results[0].uri != null) {
                return ContentUris.parseId(results[0].uri);
            }
        } catch (Exception e) {
            Log.e(TAG, "Error inserting contact: " + e.getMessage());
        }

        return -1;
    }

    /**
     * Mettre à jour les données d'un contact
     */
    private boolean updateContactData(long contactId, String displayName, String phoneNumber,
                                      String email, String company, String notes, String address) {
        ContentResolver resolver = getContext().getContentResolver();

        // Trouver le raw contact ID
        long rawContactId = getRawContactId(contactId);
        if (rawContactId < 0) return false;

        ArrayList<ContentProviderOperation> ops = new ArrayList<>();

        // Mise à jour du nom
        if (displayName != null) {
            ops.add(ContentProviderOperation.newUpdate(ContactsContract.Data.CONTENT_URI)
                .withSelection(
                    ContactsContract.Data.RAW_CONTACT_ID + "=? AND " +
                    ContactsContract.Data.MIMETYPE + "=?",
                    new String[]{String.valueOf(rawContactId),
                        ContactsContract.CommonDataKinds.StructuredName.CONTENT_ITEM_TYPE})
                .withValue(ContactsContract.CommonDataKinds.StructuredName.DISPLAY_NAME, displayName)
                .build());
        }

        // Mise à jour des notes
        if (notes != null) {
            // D'abord supprimer l'ancienne note
            ops.add(ContentProviderOperation.newDelete(ContactsContract.Data.CONTENT_URI)
                .withSelection(
                    ContactsContract.Data.RAW_CONTACT_ID + "=? AND " +
                    ContactsContract.Data.MIMETYPE + "=?",
                    new String[]{String.valueOf(rawContactId),
                        ContactsContract.CommonDataKinds.Note.CONTENT_ITEM_TYPE})
                .build());

            // Puis insérer la nouvelle
            ops.add(ContentProviderOperation.newInsert(ContactsContract.Data.CONTENT_URI)
                .withValue(ContactsContract.Data.RAW_CONTACT_ID, rawContactId)
                .withValue(ContactsContract.Data.MIMETYPE,
                    ContactsContract.CommonDataKinds.Note.CONTENT_ITEM_TYPE)
                .withValue(ContactsContract.CommonDataKinds.Note.NOTE, notes)
                .build());
        }

        try {
            resolver.applyBatch(ContactsContract.AUTHORITY, ops);
            return true;
        } catch (Exception e) {
            Log.e(TAG, "Error updating contact: " + e.getMessage());
            return false;
        }
    }

    /**
     * Obtenir le raw contact ID
     */
    private long getRawContactId(long contactId) {
        ContentResolver resolver = getContext().getContentResolver();

        try (Cursor cursor = resolver.query(
            ContactsContract.RawContacts.CONTENT_URI,
            new String[]{ContactsContract.RawContacts._ID},
            ContactsContract.RawContacts.CONTACT_ID + "=?",
            new String[]{String.valueOf(contactId)},
            null
        )) {
            if (cursor != null && cursor.moveToFirst()) {
                return cursor.getLong(0);
            }
        }

        return -1;
    }

    /**
     * Obtenir le téléphone d'un contact
     */
    private String getContactPhone(long contactId) {
        ContentResolver resolver = getContext().getContentResolver();

        try (Cursor cursor = resolver.query(
            ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
            new String[]{ContactsContract.CommonDataKinds.Phone.NUMBER},
            ContactsContract.CommonDataKinds.Phone.CONTACT_ID + "=?",
            new String[]{String.valueOf(contactId)},
            null
        )) {
            if (cursor != null && cursor.moveToFirst()) {
                return cursor.getString(0);
            }
        }

        return null;
    }

    /**
     * Obtenir l'email d'un contact
     */
    private String getContactEmail(long contactId) {
        ContentResolver resolver = getContext().getContentResolver();

        try (Cursor cursor = resolver.query(
            ContactsContract.CommonDataKinds.Email.CONTENT_URI,
            new String[]{ContactsContract.CommonDataKinds.Email.DATA},
            ContactsContract.CommonDataKinds.Email.CONTACT_ID + "=?",
            new String[]{String.valueOf(contactId)},
            null
        )) {
            if (cursor != null && cursor.moveToFirst()) {
                return cursor.getString(0);
            }
        }

        return null;
    }

    /**
     * Obtenir les notes d'un contact
     */
    private String getContactNotes(long contactId) {
        ContentResolver resolver = getContext().getContentResolver();

        try (Cursor cursor = resolver.query(
            ContactsContract.Data.CONTENT_URI,
            new String[]{ContactsContract.CommonDataKinds.Note.NOTE},
            ContactsContract.Data.CONTACT_ID + "=? AND " +
            ContactsContract.Data.MIMETYPE + "=?",
            new String[]{String.valueOf(contactId),
                ContactsContract.CommonDataKinds.Note.CONTENT_ITEM_TYPE},
            null
        )) {
            if (cursor != null && cursor.moveToFirst()) {
                return cursor.getString(0);
            }
        }

        return null;
    }

    /**
     * Chercher ou créer le groupe "Superia"
     */
    private void findOrCreateSuperiaGroup() {
        ContentResolver resolver = getContext().getContentResolver();

        // Chercher le groupe existant
        try (Cursor cursor = resolver.query(
            ContactsContract.Groups.CONTENT_URI,
            new String[]{ContactsContract.Groups._ID},
            ContactsContract.Groups.TITLE + "=?",
            new String[]{SUPERIA_GROUP_NAME},
            null
        )) {
            if (cursor != null && cursor.moveToFirst()) {
                superiaGroupId = cursor.getLong(0);
                Log.i(TAG, "Groupe Superia trouvé: " + superiaGroupId);
                return;
            }
        }

        // Créer le groupe
        ContentValues values = new ContentValues();
        values.put(ContactsContract.Groups.TITLE, SUPERIA_GROUP_NAME);
        values.put(ContactsContract.Groups.GROUP_VISIBLE, 1);

        try {
            Uri uri = resolver.insert(ContactsContract.Groups.CONTENT_URI, values);
            if (uri != null) {
                superiaGroupId = ContentUris.parseId(uri);
                Log.i(TAG, "Groupe Superia créé: " + superiaGroupId);
            }
        } catch (Exception e) {
            Log.e(TAG, "Erreur création groupe Superia: " + e.getMessage());
        }
    }

    /**
     * Ajouter un contact au groupe Superia
     */
    private void addContactToGroup(long contactId, long groupId) {
        ContentResolver resolver = getContext().getContentResolver();
        long rawContactId = getRawContactId(contactId);

        if (rawContactId < 0) return;

        ContentValues values = new ContentValues();
        values.put(ContactsContract.CommonDataKinds.GroupMembership.RAW_CONTACT_ID, rawContactId);
        values.put(ContactsContract.CommonDataKinds.GroupMembership.GROUP_ROW_ID, groupId);
        values.put(ContactsContract.CommonDataKinds.GroupMembership.MIMETYPE,
            ContactsContract.CommonDataKinds.GroupMembership.CONTENT_ITEM_TYPE);

        try {
            resolver.insert(ContactsContract.Data.CONTENT_URI, values);
            Log.i(TAG, "Contact " + contactId + " ajouté au groupe Superia");
        } catch (Exception e) {
            Log.e(TAG, "Erreur ajout au groupe: " + e.getMessage());
        }
    }

    /**
     * Vérifier si un contact est dans un groupe
     */
    private boolean isContactInGroup(long contactId, long groupId) {
        ContentResolver resolver = getContext().getContentResolver();
        long rawContactId = getRawContactId(contactId);

        if (rawContactId < 0) return false;

        try (Cursor cursor = resolver.query(
            ContactsContract.Data.CONTENT_URI,
            new String[]{ContactsContract.CommonDataKinds.GroupMembership.GROUP_ROW_ID},
            ContactsContract.Data.RAW_CONTACT_ID + "=? AND " +
            ContactsContract.Data.MIMETYPE + "=? AND " +
            ContactsContract.CommonDataKinds.GroupMembership.GROUP_ROW_ID + "=?",
            new String[]{
                String.valueOf(rawContactId),
                ContactsContract.CommonDataKinds.GroupMembership.CONTENT_ITEM_TYPE,
                String.valueOf(groupId)
            },
            null
        )) {
            return cursor != null && cursor.getCount() > 0;
        }
    }

    /**
     * Extraire l'ID client Superia des notes
     */
    private String extractSuperiaClientId(String notes) {
        if (notes == null) return null;

        String[] lines = notes.split("\n");
        for (String line : lines) {
            if (line.startsWith("Superia:")) {
                return line.substring(8).trim();
            }
        }
        return null;
    }

    /**
     * Normaliser un numéro de téléphone
     */
    private String normalizePhone(String phone) {
        if (phone == null) return "";
        return phone.replaceAll("[\\s\\-\\(\\)\\.]", "");
    }
}
