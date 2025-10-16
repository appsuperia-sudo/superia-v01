# 📋 TODO - PROCHAINES ÉTAPES SUPERIA V1.1

> **📱 Device cible:** Xiaomi 15 (Android 15 / API 35)
> **✅ Compatibilité:** App déjà configurée pour Android 15 (targetSdkVersion = 35)
> **📄 Voir:** `ANDROID_15_COMPATIBILITY.md` pour détails complets

## 🎯 PRIORITÉ HAUTE

### 1. Installation Dépendances NPM

```bash
# PDF Generation
npm install jspdf

# Google Auth (mobile)
npm install @codetrix-studio/capacitor-google-auth

# Sync Capacitor
npx cap sync android
```

### 2. Configuration Google Cloud

**Étapes:**
1. Aller sur [Google Cloud Console](https://console.cloud.google.com)
2. Créer projet "SUPERIA-V1"
3. Activer APIs:
   - Google Calendar API
   - Google Drive API
4. Créer credentials OAuth2:
   - Type: Application Web
   - Origines autorisées: `http://localhost:5173`, `capacitor://localhost`
   - URI de redirection: `capacitor://localhost/callback`
5. Copier Client ID
6. Ajouter dans `.env`:
   ```env
   VITE_GOOGLE_CLIENT_ID=YOUR_CLIENT_ID.apps.googleusercontent.com
   VITE_GOOGLE_API_KEY=YOUR_API_KEY
   ```

### 3. Config Entreprise (PDF)

Ajouter dans `.env`:

```env
VITE_ENTREPRISE_NOM=SUPERIA
VITE_ENTREPRISE_TEL=06 XX XX XX XX
VITE_ENTREPRISE_EMAIL=contact@superia.fr
VITE_ENTREPRISE_ADRESSE=123 Rue Example, 75001 Paris
VITE_ENTREPRISE_SIRET=123 456 789 00012
VITE_ENTREPRISE_TVA=FR12345678901
```

---

## 🔧 PRIORITÉ MOYENNE

### 4. Intégration UI - Clients.tsx

**À ajouter:**

```tsx
// Bouton Appeler
<button onClick={() => phoneCallService.makeCall(client.telephone)}>
  📞 Appeler
</button>

// Bouton Créer Contact
<button onClick={() => contactsFormatService.createContactFromIntervention(client, intervention)}>
  📇 Sauver Contact
</button>

// Bouton Photo Garantie
<button onClick={() => cameraService.takePhoto(client.id, client.nom, 'attestation')}>
  📷 Photo Garantie
</button>

// Bouton Générer Facture
<button onClick={() => pdfExportService.generateFacture(factureData)}>
  📄 Facture PDF
</button>
```

### 5. Intégration UI - Planning.tsx

**À ajouter:**

```tsx
// Toggle Sync Calendrier
<div>
  <label>
    <input
      type="checkbox"
      checked={calendarConfig.enabled}
      onChange={(e) => calendarService.updateConfig({ enabled: e.target.checked })}
    />
    Synchroniser avec calendrier
  </label>

  <select
    value={calendarConfig.calendarType}
    onChange={(e) => calendarService.updateConfig({ calendarType: e.target.value })}
  >
    <option value="google">Google Calendar</option>
    <option value="android">Android Calendar</option>
    <option value="both">Les deux</option>
  </select>
</div>

// Auto-planifier alarme RDV
useEffect(() => {
  if (newRDV) {
    alarmService.scheduleRDVAlarms(newRDV);
  }
}, [newRDV]);
```

### 6. Intégration UI - Settings.tsx

**À ajouter:**

```tsx
// Section Audio Intelligent
<section>
  <h3>🔊 Audio Intelligent</h3>
  <label>
    <input
      type="checkbox"
      checked={audioConfig.enabled}
      onChange={(e) => audioIntelligentService.updateConfig({ enabled: e.target.checked })}
    />
    Forcer volume pendant heures ouvrables (9h-19h)
  </label>
</section>

// Section Backup Google Drive
<section>
  <h3>💾 Backup Automatique</h3>
  <p>Dernier backup: {lastBackup ? lastBackup.toLocaleString() : 'Jamais'}</p>

  <button onClick={() => backupService.backupComplete()}>
    ☁️ Backup Maintenant
  </button>

  <label>
    Heure auto-backup:
    <input
      type="time"
      value={backupConfig.autoBackupTime}
      onChange={(e) => backupService.updateConfig({ autoBackupTime: e.target.value })}
    />
  </label>

  <button onClick={() => googleDriveService.authenticate()}>
    🔐 Connecter Google Drive
  </button>
</section>

// Section Abbreviations Contacts
<section>
  <h3>📇 Abbreviations Contacts</h3>
  <textarea
    value={JSON.stringify(contactsAbbreviations, null, 2)}
    onChange={(e) => contactsFormatService.updateAbbreviations(JSON.parse(e.target.value))}
  />
</section>
```

### 7. Nouvelle Page - CallHistory.tsx

**Créer:**

```tsx
import { callHistoryService } from '@/services/callHistoryService';

export default function CallHistory() {
  const [calls, setCalls] = useState([]);

  useEffect(() => {
    async function loadCalls() {
      const history = await callHistoryService.getEnrichedHistory({ limit: 50 });
      setCalls(history);
    }
    loadCalls();
  }, []);

  return (
    <div>
      <h1>📞 Historique Appels</h1>

      {calls.map(call => (
        <div key={call.id}>
          <span>{call.summary.icon}</span>
          <span>{call.clientNom || call.phoneNumber}</span>
          <span>{call.summary.label}</span>
          <span>{formatDuration(call.duration)}</span>
          <span>{formatRelativeTime(call.timestamp)}</span>
        </div>
      ))}
    </div>
  );
}
```

### 8. Nouvelle Page - Backups.tsx

**Créer:**

```tsx
import { backupService } from '@/services/backupService';
import { googleDriveService } from '@/services/googleDriveService';

export default function Backups() {
  const [backups, setBackups] = useState([]);
  const [isBackingUp, setIsBackingUp] = useState(false);

  async function handleBackup() {
    setIsBackingUp(true);
    try {
      await backupService.backupComplete();
      loadBackups();
    } finally {
      setIsBackingUp(false);
    }
  }

  async function handleRestore(backupId) {
    if (confirm('Restaurer ce backup? (écrase données actuelles)')) {
      await backupService.restoreFromLocal(backupId);
    }
  }

  return (
    <div>
      <h1>💾 Backups</h1>

      <button onClick={handleBackup} disabled={isBackingUp}>
        {isBackingUp ? 'Backup en cours...' : '☁️ Backup Maintenant'}
      </button>

      <div>
        <h2>Historique</h2>
        {backups.map(backup => (
          <div key={backup.id}>
            <span>{new Date(backup.timestamp).toLocaleString()}</span>
            <span>{backup.fileName}</span>
            <span>{(backup.size / 1024).toFixed(2)} KB</span>
            <span>{backup.status}</span>
            <button onClick={() => handleRestore(backup.id)}>Restaurer</button>
          </div>
        ))}
      </div>
    </div>
  );
}
```

---

## 🧪 PRIORITÉ BASSE

### 9. Tests Manuels Android

**Checklist:**

- [ ] **Calendar**: Créer RDV → Ouvrir Google Calendar → Vérifier événement "SUPERIA"
- [ ] **Contacts**: Créer contact format → Ouvrir Google Contacts → Vérifier format "com XXXX"
- [ ] **Camera**: Prendre photo garantie → Vérifier stockage
- [ ] **Calls**: Consulter historique → Vérifier enrichissement avec clients
- [ ] **Alarm RDV**: Créer RDV demain → Attendre alarme 10min avant
- [ ] **Alarm SMS**: Créer RDV dans 4 jours → Attendre alarme veille à 10h
- [ ] **Audio**: Mettre téléphone en silencieux → Recevoir appel 9h-19h → Volume forcé MAX?
- [ ] **Backup Local**: Exporter → Vérifier localStorage
- [ ] **Backup Drive**: Connecter Google → Backup → Vérifier dossier "SUPERIA Backups"
- [ ] **PDF Facture**: Générer → Ouvrir → Vérifier contenu
- [ ] **PDF Attestation**: Générer → Ouvrir → Vérifier format

### 10. Build APK Debug

```bash
npx cap sync android
cd android
./gradlew assembleDebug
adb install app/build/outputs/apk/debug/app-debug.apk
```

### 11. Tests Permissions

**Vérifier dans Paramètres Android:**

- [ ] Calendrier: Accès accordé
- [ ] Contacts: Accès accordé
- [ ] Appareil photo: Accès accordé
- [ ] Téléphone: Accès accordé
- [ ] SMS: Accès accordé
- [ ] Fichiers/Photos: Accès accordé
- [ ] Alarmes exactes: Accès accordé (Android 12+)
- [ ] Notifications: Accès accordé

---

## 🚀 DÉPLOIEMENT PRODUCTION

### 12. Build APK Release

```bash
# Générer keystore (première fois seulement)
keytool -genkey -v -keystore superia-release.keystore \
  -alias superia -keyalg RSA -keysize 2048 -validity 10000

# Build release
cd android
./gradlew assembleRelease

# Signer APK
jarsigner -verbose -sigalg SHA1withRSA -digestalg SHA1 \
  -keystore ../superia-release.keystore \
  app/build/outputs/apk/release/app-release-unsigned.apk superia

# Aligner APK
zipalign -v 4 app/build/outputs/apk/release/app-release-unsigned.apk \
  superia-v1.1-release.apk
```

### 13. Upload Google Play Store

1. Créer compte développeur Google Play (25€ one-time)
2. Créer app "SUPERIA"
3. Remplir fiche store (screenshots, description, etc.)
4. Upload APK signé
5. Soumettre pour review

---

## 📚 DOCUMENTATION

### 14. Documentation Services

**À créer:**
- `docs/services/CalendarService.md`
- `docs/services/ContactsFormatService.md`
- `docs/services/CameraService.md`
- `docs/services/CallHistoryService.md`
- `docs/services/AlarmService.md`
- `docs/services/AudioIntelligentService.md`
- `docs/services/BackupService.md`
- `docs/services/PDFExportService.md`

### 15. Guide Utilisateur

**À créer:**
- `docs/USER_GUIDE.md` avec:
  - Installation
  - Permissions requises
  - Configuration Google Drive
  - Utilisation services
  - FAQ

---

## 🐛 BUGS À FIXER

### BackupService
- [ ] Implémenter vraie auth OAuth2 (remplacer mock)
- [ ] Chiffrement backups
- [ ] Upload photos vers Drive

### PDFExportService
- [ ] Installer jsPDF (remplacer mock)
- [ ] Ajouter logo SUPERIA
- [ ] Templates personnalisables

### CameraService
- [ ] Intégrer ML Kit barcode scanner
- [ ] Compression photos

### AlarmService
- [ ] Alarme récurrente quotidienne backup 19h30
- [ ] Type dédié 'backup'

---

## ✅ ÉTAT ACTUEL

**TERMINÉ:**
- ✅ 8 Services complets avec logique métier
- ✅ 8 Plugins Capacitor (TS + Web + Java natif)
- ✅ 26 Permissions Android configurées
- ✅ BroadcastReceivers (SMS, Phone, Alarm)
- ✅ Notification channels Android
- ✅ MainActivity.java mise à jour

**EN COURS:**
- ⏳ Installation dépendances npm
- ⏳ Configuration Google Cloud OAuth2
- ⏳ Intégration UI

**À FAIRE:**
- 📋 Tests Android
- 📋 Build APK
- 📋 Documentation

---

*Mis à jour: 11 Octobre 2025*
