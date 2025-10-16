# 🔍 ANALYSE PERMISSIONS - CODE À CRÉER

**SUPERIA V1.1 - État des lieux**
**Total permissions : 26**

---

## ✅ PERMISSIONS AVEC CODE FONCTIONNEL (9)

| Permission | Code existant | Statut |
|------------|---------------|--------|
| INTERNET | API calls partout (Supabase, Perplexity) | ✅ Actif |
| ACCESS_NETWORK_STATE | Vérifications réseau | ✅ Actif |
| READ_SMS | SMSHistoryPlugin.java | ✅ Actif |
| RECEIVE_SMS | SMSStaticReceiver.java | ✅ Actif |
| READ_CONTACTS | @capacitor-community/contacts | ✅ Actif |
| READ_PHONE_STATE | PhoneStaticReceiver.java | ✅ Actif |
| RECORD_AUDIO | VoiceAssistant page + capacitor-voice-recorder | ✅ Actif |
| POST_NOTIFICATIONS | Système notifications | ✅ Actif |
| VIBRATE | Notifications | ✅ Actif |
| WAKE_LOCK | ForegroundService | ✅ Actif |
| FOREGROUND_SERVICE | ForegroundService.java | ✅ Actif |
| USE_BIOMETRIC | biometricAuthService.ts + capacitor-native-biometric | ✅ Actif |

**Total : 12 permissions fonctionnelles**

---

## ❌ PERMISSIONS SANS CODE (14)

### 1. 📷 CAMERA
**Statut actuel :** photoGalleryService.ts existe mais jamais importé/utilisé

**À créer :**
- Service prise de photo attestations garantie
- Scanner QR codes colis
- UI dans fiche client pour ajouter photos
- Upload Supabase

**Questions :**
- **Q1:** Où stocker les photos ? (Supabase Storage, Google Drive, local ?)
- **Q2:** QR codes colis : quel format ? (tracking transporteur, numéro commodo interne, autre ?)
- **Q3:** Une photo par client ou plusieurs (avant/après réparation) ?

---

### 2. 💾 READ_EXTERNAL_STORAGE + WRITE_EXTERNAL_STORAGE
**Statut actuel :** Aucun code de lecture/écriture fichiers

**À créer :**
- Service export factures PDF
- Service backup local
- Service import données externes
- Service restauration backup

**Questions :**
- **Q4:** Export factures : format PDF uniquement ou aussi Excel/CSV ?
- **Q5:** Backup automatique ou manuel ?
- **Q6:** Quelles données sauvegarder exactement ? (clients, factures, stock, SMS history, tout ?)

---

### 3. 🖼️ READ_MEDIA_IMAGES / VIDEO / AUDIO
**Statut actuel :** Aucun code d'accès galerie

**À créer :**
- Sélecteur photo galerie pour attestations
- Lecteur vidéos diagnostic
- Lecteur audio notes vocales

**Questions :**
- **Q7:** Les vidéos diagnostic : vous filmez quoi exactement ? (défaut clignotant, problème essuie-glace ?)
- **Q8:** Notes audio : enregistrées comment actuellement ? Via assistant vocal ou autre ?

---

### 4. ✍️ WRITE_CONTACTS
**Statut actuel :** nativeIntegrationService.ts a READ mais pas WRITE

**À créer :**
- Fonction création contact Google format "com XXXX..."
- Sync automatique lors ajout client
- Mise à jour contact si données changent

**Questions IMPORTANTES :**
- **Q9:** Format exact contact : "com 3876 206/2004 fx cl @ paris"
  - `3876` = numéro commodo ?
  - `206/2004` = modèle voiture ?
  - `fx` = type réparation (fixe) ?
  - `cl` = initiales client ?
  - `paris` = ville ?
- **Q10:** Créer contact automatiquement lors création client Supabase ou bouton manuel ?

---

### 5. 📞 CALL_PHONE
**Statul actuel :** Aucun code initiation appels

**À créer :**
- Bouton "Appeler" dans fiche client
- Bouton "Rappeler" dans liste appels manqués
- Click-to-call depuis SMS

**Questions :**
- **Q11:** Juste un bouton simple ou aussi appels programmés (ex: rappeler client à 14h) ?

---

### 6. 📋 READ_CALL_LOG
**Statut actuel :** callLogService.ts existe mais jamais utilisé

**À créer :**
- UI affichage historique appels par client
- Détection appels manqués avec alertes
- Statistiques appels (nombre, durée)
- Comparaison historique Android vs base Supabase

**Questions :**
- **Q12:** Afficher historique appels où ? (dans fiche client, page dédiée, ou les deux ?)
- **Q13:** Détection appels manqués : notification immédiate ou liste consultable ?

---

### 7. 🔔 MODIFY_AUDIO_SETTINGS
**Statut actuel :** Aucun code

**À créer :**
- Service détection mode silencieux
- Détection heures ouverture atelier
- Forcer sonnerie si appel client pendant heures ouverture
- Restaurer silencieux après appel

**Questions CRITIQUES :**
- **Q14:** Heures ouverture atelier : 9h-18h du lundi au vendredi ? Samedi ? Jours fériés ?
- **Q15:** Forcer sonnerie pour TOUS les appels ou seulement clients connus (dans base) ?
- **Q16:** Volume sonnerie forcée : maximum ou volume moyen ?

---

### 8. ⏰ SCHEDULE_EXACT_ALARM
**Statut actuel :** Aucun code alarmes

**À créer :**
- Alarmes rappel RDV (X minutes avant)
- Alarmes colis attendus
- Alarmes fin garantie
- Alarmes factures impayées
- UI configuration alarmes

**Questions :**
- **Q17:** Rappel RDV combien de temps avant ? (30min, 1h, personnalisable ?)
- **Q18:** Alarmes colis : rappel si pas livré après combien de jours ?
- **Q19:** Factures impayées : relances à J+7, J+30 ? Autres délais ?

---

### 9. 📅 READ_CALENDAR + WRITE_CALENDAR
**Statut actuel :** Planning.tsx utilise données locales uniquement

**À créer :**
- Service sync Google Calendar
- Import RDV existants
- Export RDV vers calendrier
- Sync bidirectionnelle

**Questions ESSENTIELLES :**
- **Q20:** Synchronisation avec Google Calendar ou calendrier Android natif ?
- **Q21:** Calendrier personnel ou calendrier professionnel dédié "SUPERIA" ?
- **Q22:** Import RDV existants : une seule fois ou sync continue (modifications calendrier → app) ?
- **Q23:** Créer événement calendrier pour chaque RDV client automatiquement ?

---

### 10. 🔄 FOREGROUND_SERVICE_DATA_SYNC
**Statut actuel :** ForegroundService existe mais type phoneCall|microphone, pas DATA_SYNC

**À créer :**
- Service backup automatique Google Drive
- Service sync multi-appareils
- Service upload différé Supabase
- Planification backups (quotidien, hebdomadaire)

**Questions :**
- **Q24:** Google Drive : dossier dédié "SUPERIA Backups" ?
- **Q25:** Backup quotidien automatique à quelle heure ? (nuit = 3h, soir = 20h ?)
- **Q26:** Sync multi-appareils : vous utilisez téléphone + tablette ? Ou juste téléphone ?
- **Q27:** Format backup : JSON, SQLite, ZIP ? (pour import/export facile)

---

## 📊 RÉSUMÉ

| Catégorie | Permissions | Code existant | À créer |
|-----------|-------------|---------------|---------|
| Réseau | 2 | ✅ 2 | - |
| Stockage | 7 | ❌ 0 | 7 services |
| Caméra | 2 | ❌ 0 | 1 service |
| SMS | 2 | ✅ 2 | - |
| Contacts | 2 | ⚠️ 1/2 | WRITE manquant |
| Téléphone | 3 | ⚠️ 1/3 | CALL + LOG manquants |
| Calendrier | 2 | ❌ 0 | 1 service |
| Audio | 2 | ⚠️ 1/2 | MODIFY manquant |
| Notifications | 4 | ✅ 3 | SCHEDULE manquant |
| Services | 2 | ⚠️ 1/2 | DATA_SYNC manquant |
| Biométrie | 1 | ✅ 1 | - |
| **TOTAL** | **29** | **12** | **~10 services** |

---

## 🎯 PRIORITÉS SUGGÉRÉES

### Priorité 1 - CRITIQUE MÉTIER
1. **Service Calendrier** (Q20-Q23) → Sync RDV essentiel
2. **Service Contacts WRITE** (Q9-Q10) → Format "com XXXX" unique
3. **Service Caméra** (Q1-Q3) → Photos garanties quotidien
4. **Bouton CALL_PHONE** (Q11) → Appeler clients directement

### Priorité 2 - IMPORTANT
5. **Service Alarmes RDV** (Q17) → Rappels rendez-vous
6. **Service Call Log** (Q12-Q13) → Suivi appels manqués
7. **Service Audio intelligent** (Q14-Q16) → Ne pas manquer appels

### Priorité 3 - CONFORT
8. **Service Backup** (Q24-Q27) → Sécurité données
9. **Export Factures** (Q4) → PDF pour clients
10. **Galerie médias** (Q7-Q8) → Vidéos/audios

---

## 📝 PROCHAINES ÉTAPES

1. **Répondre aux 27 questions ci-dessus**
2. Valider ordre priorités
3. Je créerai les services un par un selon vos réponses
4. Test de chaque service
5. Rebuild APK final

---

**⏳ EN ATTENTE DE VOS RÉPONSES POUR COMMENCER LE DÉVELOPPEMENT**
