# 📱 ACCÈS SMS + CONTACTS - Solutions SUPERIA

## 🎯 BESOIN

- Lire SMS reçus/envoyés
- Accéder Google Contacts (répertoire téléphone)

## ❌ PWA STANDARD = IMPOSSIBLE

**Raison:** Permissions natives bloquées pour sécurité

```
Web APIs disponibles PWA:
❌ SMS Read/Write
❌ Contacts System Access
❌ Phone Calls
❌ Background Tasks (limité)
```

---

## ✅ SOLUTION: CAPACITOR (App Hybride)

### Capacitor = React Web → App Native

**Stack:**
- Code React existant: 100% réutilisé ✅
- Wrapper natif: Android (Java/Kotlin) + iOS (Swift)
- Plugins: Accès fonctions natives

### Installation (30 min)

```bash
# 1. Installer Capacitor
npm install @capacitor/core @capacitor/cli
npm install @capacitor/android @capacitor/ios

# 2. Initialiser projet
npx cap init
# → App name: SUPERIA
# → Package ID: com.superia.app

# 3. Ajouter plateformes
npx cap add android
npx cap add ios

# 4. Build web
npm run build

# 5. Sync code
npx cap sync

# 6. Ouvrir IDE natif
npx cap open android  # Android Studio
npx cap open ios      # Xcode (Mac uniquement)
```

---

## 📱 PLUGIN SMS

### Installation

```bash
npm install @capacitor-community/sms
npx cap sync
```

### Permissions Android

**Ajouter dans `android/app/src/main/AndroidManifest.xml`:**

```xml
<uses-permission android:name="android.permission.READ_SMS" />
<uses-permission android:name="android.permission.SEND_SMS" />
<uses-permission android:name="android.permission.RECEIVE_SMS" />
```

### Code React (même code que PWA!)

```typescript
import { SMS } from '@capacitor-community/sms';

// Lire tous les SMS
async function readAllSMS() {
  try {
    const { messages } = await SMS.getMessages({
      filter: 'inbox', // inbox, sent, draft
      limit: 100
    });

    console.log('SMS reçus:', messages);
    // → [{
    //   address: "0612345678",
    //   body: "Votre commodo est prêt",
    //   date: 1696524000000,
    //   type: "inbox"
    // }]

    return messages;
  } catch (error) {
    console.error('Erreur lecture SMS:', error);
  }
}

// Envoyer SMS
async function sendSMS(number: string, text: string) {
  try {
    await SMS.send({
      numbers: [number],
      text: text
    });

    console.log('SMS envoyé à', number);
  } catch (error) {
    console.error('Erreur envoi SMS:', error);
  }
}

// Dans composant React
function SMSManager() {
  const [smsHistory, setSmsHistory] = useState([]);

  useEffect(() => {
    loadSMS();
  }, []);

  const loadSMS = async () => {
    const messages = await readAllSMS();
    setSmsHistory(messages);
  };

  return (
    <div>
      <h2>Historique SMS</h2>
      {smsHistory.map(sms => (
        <div key={sms.date}>
          <strong>{sms.address}</strong>: {sms.body}
        </div>
      ))}
    </div>
  );
}
```

### Intégration SUPERIA

```typescript
// Analyser SMS clients automatiquement
async function analyzeSMSForClients() {
  const messages = await readAllSMS();

  // Filtrer SMS clients (ex: contenant "commodo", "réparation")
  const clientSMS = messages.filter(sms =>
    sms.body.toLowerCase().includes('commodo') ||
    sms.body.toLowerCase().includes('réparation')
  );

  // Extraire infos client via Perplexity IA
  for (const sms of clientSMS) {
    const clientInfo = await perplexityService.extractClientInfo(sms.body);

    // Créer client auto si nouveau
    if (clientInfo.isNewClient) {
      await createClientFromSMS(clientInfo);
    }
  }
}
```

---

## 👥 PLUGIN CONTACTS

### Installation

```bash
npm install @capacitor-community/contacts
npx cap sync
```

### Permissions Android

**AndroidManifest.xml:**

```xml
<uses-permission android:name="android.permission.READ_CONTACTS" />
<uses-permission android:name="android.permission.WRITE_CONTACTS" />
```

### Code React

```typescript
import { Contacts } from '@capacitor-community/contacts';

// Lire tous les contacts
async function getAllContacts() {
  try {
    const permission = await Contacts.requestPermissions();

    if (permission.contacts === 'granted') {
      const result = await Contacts.getContacts({
        projection: {
          name: true,
          phones: true,
          emails: true,
          organization: true
        }
      });

      console.log('Contacts:', result.contacts);
      // → [{
      //   contactId: "123",
      //   displayName: "Dupont Martin",
      //   phoneNumbers: [{number: "0612345678"}],
      //   emails: [{address: "dupont@gmail.com"}]
      // }]

      return result.contacts;
    }
  } catch (error) {
    console.error('Erreur contacts:', error);
  }
}

// Rechercher contact par nom
async function searchContact(name: string) {
  const contacts = await getAllContacts();
  return contacts.filter(c =>
    c.displayName.toLowerCase().includes(name.toLowerCase())
  );
}

// Créer nouveau contact
async function createContact(data: {
  name: string;
  phone: string;
  email?: string;
}) {
  try {
    await Contacts.createContact({
      contact: {
        displayName: data.name,
        phoneNumbers: [{ number: data.phone }],
        emails: data.email ? [{ address: data.email }] : []
      }
    });

    console.log('Contact créé:', data.name);
  } catch (error) {
    console.error('Erreur création contact:', error);
  }
}
```

### Intégration SUPERIA

```typescript
// Sync clients SUPERIA ↔ Contacts téléphone
async function syncContactsWithClients() {
  const phoneContacts = await getAllContacts();
  const { data: clients } = await supabase.from('clients').select('*');

  // Créer contact téléphone pour chaque client SUPERIA
  for (const client of clients) {
    const exists = phoneContacts.find(c =>
      c.phoneNumbers?.some(p => p.number === client.telephone)
    );

    if (!exists) {
      await createContact({
        name: client.nom,
        phone: client.telephone,
        email: client.email
      });
      console.log('Contact créé:', client.nom);
    }
  }

  console.log('Sync terminée!');
}

// Importer contact téléphone → Client SUPERIA
async function importContactAsClient(contactId: string) {
  const contacts = await getAllContacts();
  const contact = contacts.find(c => c.contactId === contactId);

  if (contact) {
    await supabase.from('clients').insert({
      nom: contact.displayName,
      telephone: contact.phoneNumbers[0]?.number,
      email: contact.emails?.[0]?.address,
      statut: 'commun'
    });

    console.log('Client créé depuis contact:', contact.displayName);
  }
}
```

---

## 🔧 WORKFLOW COMPLET

### 1. Setup Capacitor (1h première fois)

```bash
# Install
npm install @capacitor/core @capacitor/cli
npm install @capacitor/android @capacitor/ios
npm install @capacitor-community/sms
npm install @capacitor-community/contacts

# Init
npx cap init
npx cap add android
npx cap add ios

# Permissions AndroidManifest.xml
# (voir sections ci-dessus)

# Build
npm run build
npx cap sync
```

### 2. Dev comme PWA (workflow identique!)

```bash
# Dev mode (browser)
npm run dev
# → Fonctionne comme PWA

# Test natif (émulateur Android)
npx cap run android

# Build production
npm run build
npx cap sync
npx cap open android
# → Build APK dans Android Studio
```

### 3. Distribution

**Android:**
- Build APK/AAB dans Android Studio
- Upload Play Store (25€ one-time)
- Review ~3 jours

**iOS (nécessite Mac):**
- Build IPA dans Xcode
- Upload App Store (99€/an)
- Review ~7 jours

---

## 📊 COMPARAISON FINALE

| Feature | PWA | Capacitor |
|---------|-----|-----------|
| Code React | ✅ | ✅ Identique |
| SMS Read | ❌ | ✅ |
| SMS Send | ❌ | ✅ |
| Contacts | ⚠️ Limité | ✅ Complet |
| Installation | 5 min | 1h setup |
| Store requis | ❌ | ✅ |
| Dev time | 0h | +8h première app |
| Offline | ⚠️ Limité | ✅ Total |
| Performance | Très bon | Excellent |
| Updates | Auto | Store review |

---

## 💰 COÛTS CAPACITOR

### Setup (one-time)

- Dev time: ~8h (première app, réutilisable)
- Play Store: 25€ one-time
- App Store: 99€/an (optionnel si Android seul)

### Maintenance

- Updates: via Store (1-3 jours review)
- Bugs: hotfix nécessite re-submission
- Monitoring: Crashlytics (gratuit)

---

## 🎯 RECOMMANDATION POUR SUPERIA

### Si SMS + Contacts = CRITIQUES

**→ Utiliser Capacitor** ✅

**Raison:**
- SMS crucial pour artisan (historique clients)
- Contacts = gain temps énorme (import auto)
- Effort: +8h dev one-time
- ROI: Fort si utilisation quotidienne

### Si SMS + Contacts = Nice-to-have

**→ Rester PWA** ✅

**Alternative:**
- Import manuel SMS (copier/coller)
- Contact Picker API (Chrome Android)
- Gain: 0h dev, instant deploy

---

## 🚀 NEXT STEPS SI CAPACITOR

### Plan A - Android seul (3h)

```bash
1. Setup Capacitor (1h)
   → npx cap add android

2. Plugin SMS + Contacts (1h)
   → npm install plugins
   → Config permissions

3. Build APK (1h)
   → Android Studio
   → Test émulateur
   → Export APK

→ Distribuer APK direct (pas Play Store requis)
```

### Plan B - Android + iOS (8h)

```bash
1-3. Même que Plan A (3h)

4. iOS setup (3h)
   → npx cap add ios
   → Xcode (Mac requis)
   → Certificats Apple

5. Build IPA (2h)
   → Xcode
   → Test simulator
   → Export IPA

→ Upload stores (Android 25€ + iOS 99€)
```

---

## 📝 TEMPLATE CODE READY

### Service SMS/Contacts SUPERIA

```typescript
// src/services/nativeIntegration.ts

import { SMS } from '@capacitor-community/sms';
import { Contacts } from '@capacitor-community/contacts';
import { Capacitor } from '@capacitor/core';

class NativeIntegrationService {

  isNative(): boolean {
    return Capacitor.isNativePlatform();
  }

  async syncSMSHistory() {
    if (!this.isNative()) return [];

    const messages = await SMS.getMessages({
      filter: 'inbox',
      limit: 500
    });

    // Filtrer SMS clients
    return messages.filter(sms =>
      this.isClientSMS(sms.body)
    );
  }

  async importContact(contactId: string) {
    if (!this.isNative()) return null;

    const { contacts } = await Contacts.getContacts();
    const contact = contacts.find(c => c.contactId === contactId);

    if (contact) {
      // Créer client SUPERIA
      return await this.createClientFromContact(contact);
    }
  }

  private isClientSMS(body: string): boolean {
    const keywords = ['commodo', 'réparation', 'com2000', 'airbag'];
    return keywords.some(k => body.toLowerCase().includes(k));
  }

  private async createClientFromContact(contact: any) {
    // Implémentation création client
  }
}

export const nativeIntegration = new NativeIntegrationService();
```

---

**🎯 CONCLUSION:** PWA = OK, mais Capacitor = NÉCESSAIRE si SMS/Contacts critiques

**Effort Capacitor:** +8h dev → Gain permanent accès natif

**Next:** Confirmer si SMS/Contacts = bloquants → Je setup Capacitor si oui
