# 📞 TEST DES APPELS ENREGISTRÉS

Ce document décrit les étapes pour tester manuellement la fonctionnalité d'enregistrement des appels dans l'application Superia.

**Objectif :** Vérifier que les appels sont correctement détectés, enregistrés, sauvegardés et associés aux clients.

---

## 📱 Prérequis

1.  **Application Superia installée** sur un appareil Android physique ou un émulateur.
2.  **Permissions nécessaires accordées** à l'application (Microphone, Téléphone, Contacts, Stockage). L'onboarding des permissions devrait les demander au démarrage.
3.  **Accès à la console Supabase** pour vérifier les données.
4.  **Un numéro de téléphone de test** (pour simuler un appel entrant/sortant).

---

## 🧪 Étapes de Test Manuel

### Scénario 1 : Enregistrement d'un appel sortant

1.  **Ouvrir l'application Superia.**
2.  **Naviguer vers la page "Clients"** et sélectionner un client existant, ou créer un nouveau client avec un numéro de téléphone valide (le numéro de test).
3.  **Depuis la fiche client, initier un appel** vers le numéro de test (via le bouton d'appel).
4.  **Pendant l'appel :**
    *   Une `popup` (fenêtre contextuelle) devrait apparaître, demandant si vous souhaitez enregistrer l'appel.
    *   **Cliquer sur "Enregistrer"** dans la `popup`.
    *   Vérifier que l'icône d'enregistrement est visible et que le haut-parleur est activé (si le mode haut-parleur est utilisé).
5.  **Terminer l'appel** (raccrocher).
6.  **Après l'appel :**
    *   Une `popup` de post-appel devrait apparaître, indiquant que l'enregistrement a été sauvegardé.
    *   Vérifier que l'enregistrement est listé dans l'historique des appels du client (si cette fonctionnalité est visible dans l'UI).

### Scénario 2 : Enregistrement d'un appel entrant

1.  **Ouvrir l'application Superia.**
2.  **Recevoir un appel** depuis le numéro de test.
3.  **Décrocher l'appel.**
4.  **Pendant l'appel :**
    *   Une `popup` devrait apparaître, demandant si vous souhaitez enregistrer l'appel.
    *   **Cliquer sur "Enregistrer"** dans la `popup`.
    *   Vérifier que l'icône d'enregistrement est visible et que le haut-parleur est activé.
5.  **Terminer l'appel.**
6.  **Après l'appel :**
    *   Une `popup` de post-appel devrait apparaître, indiquant que l'enregistrement a été sauvegardé.
    *   Vérifier que l'enregistrement est listé dans l'historique des appels du client.

### Scénario 3 : Annulation de l'enregistrement

1.  **Initier ou recevoir un appel** (comme dans les scénarios précédents).
2.  **Lorsque la `popup` d'enregistrement apparaît, cliquer sur "Annuler"** ou ignorer la `popup`.
3.  **Terminer l'appel.**
4.  **Vérifier :** Aucun enregistrement ne devrait être sauvegardé pour cet appel.

---

## 📊 Vérification des Données Supabase

Après avoir effectué les scénarios d'enregistrement réussis (Scénario 1 et 2), vérifier les points suivants dans votre console Supabase :

1.  **Table `call_recordings` :**
    *   Vérifier qu'une nouvelle entrée a été ajoutée pour chaque appel enregistré.
    *   `phone_number` doit correspondre au numéro de test.
    *   `direction` doit être `outgoing` ou `incoming` selon le scénario.
    *   `duration_seconds` doit être > 0.
    *   `audio_url` doit contenir une URL valide vers le fichier audio dans Supabase Storage.
    *   `client_id` doit être renseigné et correspondre à l'ID du client associé.
    *   `is_new_client` doit être `true` si un nouveau client a été créé, `false` sinon.
    *   `transcription` et `summary` devraient être mis à jour après quelques secondes (simulées par le service).

2.  **Bucket Supabase Storage `calls` :**
    *   Vérifier que les fichiers audio (`.aac`) sont bien uploadés dans le bucket `calls` sous le chemin `call-recordings/`.
    *   Le nom du fichier devrait inclure le numéro de téléphone et un timestamp.

3.  **Table `clients` :**
    *   Si un nouveau client a été créé automatiquement, vérifier qu'une nouvelle entrée existe avec le numéro de téléphone.
    *   Vérifier que les champs `caller_id_name` et `caller_id_photo_url` du client ont été mis à jour si des informations d'identification de l'appelant étaient disponibles.

---

## ✅ Critères de Succès

*   Les appels sont détectés et la `popup` d'enregistrement apparaît.
*   L'enregistrement démarre et s'arrête correctement.
*   Les fichiers audio sont uploadés sur Supabase Storage.
*   Les entrées correspondantes sont créées dans la table `call_recordings` avec les bonnes informations.
*   Les clients sont correctement identifiés ou créés.
*   La transcription et le résumé sont (simulés et) mis à jour dans la base de données.
*   L'annulation de l'enregistrement ne crée pas d'entrée.

---

**Si tous ces points sont validés, la fonctionnalité d'enregistrement des appels est considérée comme fonctionnelle.**
