# 📱 COMPATIBILITÉ ANDROID 15 (API 35) - SUPERIA V1.1

## ✅ CONFIGURATION ACTUELLE

**Device cible:** Xiaomi 15 (Android 15)

**Versions SDK:**
```gradle
minSdkVersion = 23      # Android 6.0 (minimum)
compileSdkVersion = 35  # Android 15 ✅
targetSdkVersion = 35   # Android 15 ✅
```

---

## 🆕 NOUVEAUTÉS ANDROID 15

### 1. Permissions & Sécurité

#### SCHEDULE_EXACT_ALARM (Changement majeur)
**Android 15:** Permission SCHEDULE_EXACT_ALARM devient **plus restrictive**.

**Notre implémentation (AlarmPlugin.java):**
```java
// ✅ CORRECT - Check déjà implémenté
if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
    AlarmManager alarmManager = (AlarmManager) getContext().getSystemService(Context.ALARM_SERVICE);
    if (!alarmManager.canScheduleExactAlarms()) {
        // Ouvre Settings pour autorisation utilisateur
        Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM);
        getContext().startActivity(intent);
    }
}
```

**Action requise:** ✅ Déjà compatible

---

#### Notifications (Android 15)
**Changement:** Contrôles de notification plus granulaires.

**Notre implémentation:**
```xml
<!-- ✅ Déjà déclaré -->
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
```

**NotificationChannels (AlarmReceiver.java):**
```java
// ✅ CORRECT - 4 channels avec importance appropriée
CHANNEL_RDV       → IMPORTANCE_HIGH    (urgent)
CHANNEL_SMS       → IMPORTANCE_DEFAULT
CHANNEL_COLIS     → IMPORTANCE_DEFAULT
CHANNEL_FACTURE   → IMPORTANCE_DEFAULT
```

**Action requise:** ✅ Déjà compatible

---

#### Storage (Android 15)
**Changement:** Scoped Storage obligatoire, même pour apps ciblant API <30.

**Notre implémentation:**
```xml
<!-- ✅ CORRECT - Hybrid approach -->
<!-- Android ≤12 -->
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE"
    android:maxSdkVersion="32" />
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE"
    android:maxSdkVersion="32" />

<!-- Android ≥13 (dont Android 15) -->
<uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />
<uses-permission android:name="android.permission.READ_MEDIA_VIDEO" />
<uses-permission android:name="android.permission.READ_MEDIA_AUDIO" />
```

**CameraService & PDFExportService:**
```typescript
// ✅ Utilise Capacitor Filesystem API (Scoped Storage compliant)
await Filesystem.writeFile({
  path: `SUPERIA/Factures/${fileName}`,
  directory: Directory.Documents, // Scoped
  recursive: true,
});
```

**Action requise:** ✅ Déjà compatible

---

### 2. Foreground Services (Android 15)

**Changement:** Types de foreground service plus stricts.

**Notre AndroidManifest.xml:**
```xml
<!-- ✅ CORRECT - Types spécifiés -->
<service
    android:name=".ForegroundService"
    android:enabled="true"
    android:exported="false"
    android:foregroundServiceType="phoneCall|microphone" />
```

**Permissions associées:**
```xml
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE_DATA_SYNC" />
```

**Note:** Service actuellement désactivé dans MainActivity (causait crash). À réactiver après tests.

**Action requise:** ⚠️ Tester réactivation ForegroundService sur Android 15

---

### 3. Audio Settings (Android 15)

**Changement:** MODIFY_AUDIO_SETTINGS plus restrictif pour Do Not Disturb.

**Notre implémentation (AudioIntelligentManager.java):**
```java
// ✅ Seulement mode RINGER_MODE (autorisé)
audioManager.setRingerMode(AudioManager.RINGER_MODE_NORMAL);
audioManager.setStreamVolume(AudioManager.STREAM_RING, maxVolume, 0);

// ❌ PAS de modification Do Not Disturb (correct)
// Pas de NotificationManager.setInterruptionFilter()
```

**Action requise:** ✅ Déjà compatible

---

### 4. Call Log Access (Android 15)

**Changement:** READ_CALL_LOG nécessite justification Play Store.

**Notre justification business:**
- Tracking appels clients pour conformité
- Détection appels manqués
- Enrichissement historique avec données clients
- Statistiques qualité service

**CallLogPlugin.java:**
```java
// ✅ Lecture seulement (pas d'écriture)
Cursor cursor = cr.query(
    CallLog.Calls.CONTENT_URI,
    projection,
    selection,
    selectionArgs,
    CallLog.Calls.DATE + " DESC"
);
```

**Action requise:** 📝 Préparer justification pour Play Store review

---

### 5. Calendar Access (Android 15)

**Changement:** READ/WRITE_CALENDAR nécessite justification.

**Notre justification business:**
- Sync automatique RDV avec Google Calendar
- Calendrier dédié "SUPERIA" pour traçabilité
- Éviter oublis rendez-vous clients

**CalendarPlugin.java:**
```java
// ✅ CalendarContract API standard
ContentResolver cr = getContext().getContentResolver();
cr.query(CalendarContract.Calendars.CONTENT_URI, ...);
cr.insert(CalendarContract.Events.CONTENT_URI, ...);
```

**Action requise:** 📝 Préparer justification pour Play Store review

---

### 6. Private Space (Android 15 - Nouvelle fonctionnalité)

**Description:** Espace privé séparé pour apps et données sensibles.

**Impact sur SUPERIA:**
- Si app installée dans Private Space → Données isolées
- Backups Google Drive fonctionnent normalement
- Sync calendrier peut être limité selon config utilisateur

**Action requise:** ℹ️ Informer utilisateurs dans documentation

---

### 7. Predictive Back Gesture (Android 15)

**Changement:** Nouveau comportement back gesture avec preview.

**Notre app:** Capacitor gère automatiquement.

**Test requis:**
- Vérifier navigation retour fluide
- Vérifier fermeture modale/dialogs

**Action requise:** 🧪 Tester navigation sur Xiaomi 15

---

## 🔧 AJUSTEMENTS NÉCESSAIRES

### 1. AlarmPlugin - Permission Runtime Check (CRITIQUE)

**Android 15 renforce checks SCHEDULE_EXACT_ALARM.**

Vérifier si notre implémentation gère correctement:

```java
// AlarmPlugin.java - Vérifier cette méthode
@PluginMethod
public void checkExactAlarmPermission(PluginCall call) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        AlarmManager alarmManager = (AlarmManager) getContext().getSystemService(Context.ALARM_SERVICE);

        boolean granted = alarmManager != null && alarmManager.canScheduleExactAlarms();

        JSObject ret = new JSObject();
        ret.put("granted", granted);

        call.resolve(ret);
    } else {
        // < Android 12: Toujours autorisé
        JSObject ret = new JSObject();
        ret.put("granted", true);
        call.resolve(ret);
    }
}
```

**Action:** ✅ Déjà correct

---

### 2. Notification Permission Runtime (Android 15)

**Android 15:** POST_NOTIFICATIONS doit être demandé runtime (depuis Android 13).

**Notre implémentation:** Capacitor gère automatiquement.

**Test requis:**
- Première install → Popup permission notifications
- Refus → Alarmes silencieuses (pas de crash)

**Action requise:** 🧪 Tester flow permissions

---

### 3. Camera Permission (Android 15)

**Android 15:** CAMERA permission standard, pas de changement majeur.

**CameraService.ts utilise @capacitor/camera:**
```typescript
// ✅ Gestion automatique permission par Capacitor
const photo = await Camera.getPhoto({
  quality: 90,
  source: CameraSource.Camera,
  resultType: CameraResultType.Base64,
});
```

**Action requise:** ✅ Déjà compatible

---

### 4. Contacts Permission (Android 15)

**Android 15:** READ/WRITE_CONTACTS nécessite justification Play Store.

**Notre justification:**
- Format spécifique "com XXXX" pour référencement clients
- Intégration Google Contacts pour traçabilité
- Sync multi-device automatique

**ContactsFormatService utilise @capacitor-community/contacts:**
```typescript
// ✅ Plugin standard, compatible Android 15
import { Contacts } from '@capacitor-community/contacts';
```

**Action requise:** 📝 Préparer justification Play Store

---

## 🧪 CHECKLIST TESTS ANDROID 15 (Xiaomi 15)

### Permissions Runtime

- [ ] **Notifications:** Première install → Accepter POST_NOTIFICATIONS
- [ ] **Alarmes exactes:** Settings → Alarmes et rappels → SUPERIA → Autoriser
- [ ] **Calendrier:** Première utilisation sync → Accepter READ/WRITE_CALENDAR
- [ ] **Contacts:** Création contact "com XXXX" → Accepter READ/WRITE_CONTACTS
- [ ] **Caméra:** Prise photo → Accepter CAMERA
- [ ] **Téléphone:** Appel/Historique → Accepter CALL_PHONE + READ_CALL_LOG
- [ ] **Fichiers:** PDF/Backup → Accepter READ_MEDIA_IMAGES (pas de popup si Scoped)
- [ ] **Audio:** Vérifier MODIFY_AUDIO_SETTINGS (pas de popup, permission automatique)

### Services

- [ ] **AlarmService:** Créer RDV demain → Notification 10min avant
- [ ] **CalendarService:** RDV apparaît dans Google Calendar
- [ ] **AudioIntelligent:** Silencieux + Appel 9h-19h → Volume forcé MAX
- [ ] **BackupService:** Backup Google Drive → Dossier "SUPERIA Backups" visible
- [ ] **CallHistory:** Historique enrichi avec noms clients
- [ ] **CameraService:** Photo sauvegardée dans Documents/SUPERIA/
- [ ] **ContactsService:** Contact "com 3876 206/2004 fx cl @ paris" créé
- [ ] **PDFService:** Facture PDF générée et partageable

### Comportement Android 15

- [ ] **Predictive back:** Navigation retour fluide avec animation preview
- [ ] **Private Space:** Si installé dans Private Space, fonctionnement normal
- [ ] **Battery optimization:** App exclue pour alarmes exactes fiables
- [ ] **Do Not Disturb:** Audio intelligent respecte DND (pas de bypass)
- [ ] **Adaptive notifications:** Channels RDV/SMS/Colis/Facture distincts

### Performance

- [ ] **Démarrage app:** < 2 secondes
- [ ] **Backup JSON:** < 5 secondes pour export complet
- [ ] **Sync calendrier:** < 3 secondes
- [ ] **Génération PDF:** < 2 secondes
- [ ] **Pas de crash:** Aucun crash pendant 1h utilisation intensive

---

## 📝 DOCUMENTATION PLAY STORE

### Permissions Sensibles - Justifications Requises

**READ_CALL_LOG / CALL_PHONE:**
> "SUPERIA est une application de gestion d'atelier de réparation automobile. L'accès à l'historique d'appels permet de tracker automatiquement les communications avec les clients pour la conformité qualité et détecter les appels manqués nécessitant un rappel. La fonction d'appel direct permet de contacter rapidement les clients depuis leur fiche."

**READ_CALENDAR / WRITE_CALENDAR:**
> "La synchronisation avec Google Calendar permet aux techniciens de ne jamais oublier un rendez-vous client. L'application crée un calendrier dédié 'SUPERIA' pour éviter toute confusion avec les événements personnels. Les rendez-vous sont automatiquement synchronisés bidirectionnellement."

**READ_CONTACTS / WRITE_CONTACTS:**
> "L'application utilise un format de contact spécifique (ex: 'com 3876 206/2004 fx cl @ paris 280') qui encode la référence, le véhicule, les pannes et la localisation du client. Cela permet une traçabilité optimale et une synchronisation multi-device via Google Contacts."

**SCHEDULE_EXACT_ALARM:**
> "Les alarmes exactes sont essentielles pour notifier le technicien 10 minutes avant un rendez-vous client, envoyer des rappels SMS la veille si le RDV est dans plus de 3 jours, et suivre les délais de livraison de colis (J+4) et de paiement de factures (J+14)."

**FOREGROUND_SERVICE_DATA_SYNC:**
> "Le service de synchronisation en arrière-plan assure que les backups Google Drive sont effectués quotidiennement à 19h30, même si l'application est fermée. Cela garantit qu'aucune donnée client ne soit perdue."

---

## 🚀 OPTIMISATIONS ANDROID 15

### 1. Health Connect Integration (Optionnel)

Android 15 améliore Health Connect. Pas applicable à SUPERIA.

### 2. Large Screen Optimization

Xiaomi 15 a un grand écran. Vérifier responsive design.

**Action:** 🎨 Tester UI sur grand écran

### 3. Satellite Connectivity

Android 15 supporte connexion satellite. Pas prioritaire pour SUPERIA (WiFi/4G requis).

### 4. Enhanced PDF Rendering

Android 15 améliore rendu PDF. Bénéfice direct pour PDFExportService.

**Action:** ✅ Automatique

---

## ✅ RÉSUMÉ COMPATIBILITÉ

| Fonctionnalité | Statut | Action Requise |
|----------------|--------|----------------|
| Target API 35 | ✅ OK | Aucune |
| Permissions Runtime | ✅ OK | Tests |
| SCHEDULE_EXACT_ALARM | ✅ OK | Tests |
| Notifications | ✅ OK | Tests |
| Storage (Scoped) | ✅ OK | Aucune |
| Foreground Service | ⚠️ Désactivé | Réactiver + Test |
| Calendar Sync | ✅ OK | Justification Play Store |
| Call Log Access | ✅ OK | Justification Play Store |
| Contacts Format | ✅ OK | Justification Play Store |
| Audio Intelligent | ✅ OK | Tests |
| Backup Google Drive | ✅ OK | Config OAuth2 |
| PDF Export | ✅ OK | Install jsPDF |
| Predictive Back | ℹ️ Auto | Tests navigation |

---

## 🎯 PROCHAINES ÉTAPES ANDROID 15

1. ✅ **Config déjà à jour** (targetSdkVersion = 35)
2. 🧪 **Tests intensifs sur Xiaomi 15**
3. 📝 **Préparer justifications Play Store**
4. ⚠️ **Réactiver ForegroundService si nécessaire**
5. 🎨 **Vérifier UI responsive grand écran**

---

**Conclusion:** SUPERIA V1.1 est **COMPATIBLE Android 15** avec config actuelle. Tests sur device requis pour validation finale.

*Document créé: 11 Octobre 2025*
