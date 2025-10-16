# 🔥 CORRECTIONS CRITIQUES SMS/APPELS - SUPERIA V1.1

## ❌ PROBLÈME IDENTIFIÉ

**L'application ne détectait PAS les SMS ni les appels** malgré toutes les permissions activées.

### 🔍 Cause racine

**AndroidManifest.xml N'AVAIT PAS de BroadcastReceivers déclarés statiquement !**

- Les plugins enregistraient les receivers DYNAMIQUEMENT (code Java)
- Android 8+ (API 26+) **BLOQUE** certains broadcasts système si pas déclarés statiquement
- SMS_RECEIVED et PHONE_STATE sont concernés par cette restriction
- Résultat : Android n'envoyait jamais les broadcasts → App sourde et muette

---

## ✅ CORRECTIONS APPLIQUÉES

### 1. **AndroidManifest.xml** - Ajout BroadcastReceivers statiques

```xml
<!-- Receiver SMS - Déclaration statique (requis Android 8+) -->
<receiver
    android:name=".SMSStaticReceiver"
    android:enabled="true"
    android:exported="true"
    android:permission="android.permission.BROADCAST_SMS">
    <intent-filter android:priority="2147483647">
        <action android:name="android.provider.Telephony.SMS_RECEIVED" />
    </intent-filter>
</receiver>

<!-- Receiver PHONE STATE - Déclaration statique -->
<receiver
    android:name=".PhoneStaticReceiver"
    android:enabled="true"
    android:exported="true">
    <intent-filter>
        <action android:name="android.intent.action.PHONE_STATE" />
    </intent-filter>
</receiver>
```

### 2. **SMSStaticReceiver.java** - Nouveau fichier créé

Broadcast Receiver statique pour SMS avec **LOGS MASSIFS** :

```java
public class SMSStaticReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        Log.d(TAG, "🔥🔥🔥 SMS BROADCAST REÇU !!! 🔥🔥🔥");
        // Extraction + logging complet
    }
}
```

**Fonctionnement** : Android appelle DIRECTEMENT ce receiver quand un SMS arrive, **même si l'app est fermée**.

### 3. **PhoneStaticReceiver.java** - Nouveau fichier créé

Broadcast Receiver statique pour changements état téléphone :

```java
public class PhoneStaticReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        Log.d(TAG, "🔥🔥🔥 PHONE STATE BROADCAST REÇU !!! 🔥🔥🔥");
        // Log RINGING, OFFHOOK, IDLE avec numéro
    }
}
```

### 4. **Logs exhaustifs ajoutés partout**

- **SMSReceiverPlugin.java** : Logs démarrage listener dynamique
- **CallManagerPlugin.java** : Logs démarrage + traitement états
- **App.tsx** : Logs initialisation JavaScript

---

## 🎯 ARCHITECTURE FINALE - DOUBLE DÉTECTION

### 📡 Receivers STATIQUES (AndroidManifest)
✅ **Toujours actifs**, même app fermée
✅ Logs massifs pour debugging
✅ Requis pour Android 8+

**Fichiers** :
- `SMSStaticReceiver.java` → Détecte SMS
- `PhoneStaticReceiver.java` → Détecte appels

### 📱 Receivers DYNAMIQUES (Plugins Capacitor)
✅ Activés par JavaScript au lancement app
✅ Émettent événements vers JS
✅ Permettent interaction app

**Fichiers** :
- `SMSReceiverPlugin.java` → Plugin Capacitor
- `CallManagerPlugin.java` → Plugin Capacitor

### 🔄 Flux complet

```
📱 SMS/APPEL ARRIVE
     ↓
🔥 RECEIVER STATIQUE déclenché (logs visibles)
     ↓
🔥 RECEIVER DYNAMIQUE déclenché (si app active)
     ↓
📨 Événement JavaScript émis
     ↓
⚡ App.tsx reçoit l'événement
     ↓
🎉 Popup/Action utilisateur
```

---

## 🧪 COMMENT TESTER

### Méthode 1 : Script automatique (RECOMMANDÉ)

```bash
./TEST_SMS_CALLS_DEBUG.sh
```

Puis choisir option **4** (Rebuild + Install + Logs)

### Méthode 2 : Manuel

```bash
# 1. Build
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug && cd ..

# 2. Install
adb uninstall com.superia.com2000
adb install android/app/build/outputs/apk/debug/app-debug.apk

# 3. Logs temps réel
adb logcat -c
adb logcat -v time \
    SMSStaticReceiver:D \
    PhoneStaticReceiver:D \
    SMSReceiverPlugin:D \
    CallManagerPlugin:D \
    chromium:I \
    *:S
```

### 🎯 Ce que tu DOIS voir

#### Quand SMS arrive :
```
SMSStaticReceiver: 🔥🔥🔥 SMS BROADCAST REÇU !!! 🔥🔥🔥
SMSStaticReceiver: De: +33612345678
SMSStaticReceiver: Message: Test SMS
SMSReceiverPlugin: 📩📩📩 SMS DYNAMIQUE REÇU !!!
chromium: 📩 SMS REÇU: Object
```

#### Quand appel arrive :
```
PhoneStaticReceiver: 🔥🔥🔥 PHONE STATE BROADCAST REÇU !!! 🔥🔥🔥
PhoneStaticReceiver: 🔔🔔🔔 SONNERIE - Appel entrant !
PhoneStaticReceiver: Appelant: +33698765432
CallManagerPlugin: 📞 TRAITEMENT CHANGEMENT ÉTAT
CallManagerPlugin: 🔔 ÉTAT: RINGING (sonnerie)
chromium: 📞 CHANGEMENT ÉTAT APPEL: Object
```

---

## 🔧 FICHIERS MODIFIÉS/CRÉÉS

### ✅ Nouveaux fichiers
- `android/app/src/main/java/com/superia/com2000/SMSStaticReceiver.java`
- `android/app/src/main/java/com/superia/com2000/PhoneStaticReceiver.java`
- `TEST_SMS_CALLS_DEBUG.sh` (script test)
- `CORRECTIONS_SMS_CALLS.md` (ce fichier)

### ✏️ Fichiers modifiés
- `android/app/src/main/AndroidManifest.xml` (ajout receivers)
- `src/App.tsx` (logs initialisation)

---

## 🚀 REBUILD OBLIGATOIRE

⚠️ **IMPORTANT** : Les modifications Java + AndroidManifest nécessitent rebuild complet !

```bash
# Quick rebuild
npm run build && npx cap sync android && \
cd android && ./gradlew assembleDebug && cd .. && \
adb uninstall com.superia.com2000 && \
adb install android/app/build/outputs/apk/debug/app-debug.apk
```

---

## 📊 LOGS DE DEBUGGING

### Tags importants logcat :

| Tag | Description |
|-----|-------------|
| `SMSStaticReceiver` | Receiver statique SMS |
| `PhoneStaticReceiver` | Receiver statique appels |
| `SMSReceiverPlugin` | Plugin dynamique SMS |
| `CallManagerPlugin` | Plugin dynamique appels |
| `chromium` | Logs JavaScript/console.log |

### Commande logcat optimale :

```bash
adb logcat -v time \
    SMSStaticReceiver:D \
    PhoneStaticReceiver:D \
    SMSReceiverPlugin:D \
    CallManagerPlugin:D \
    chromium:I \
    *:S
```

---

## ✅ RÉSULTAT ATTENDU

**AVANT** (V1.0) :
- ❌ Aucune réaction SMS/appels
- ❌ Pas de logs
- ❌ App complètement sourde

**APRÈS** (V1.1 corrigé) :
- ✅ Détection SYSTÉMATIQUE SMS/appels
- ✅ Logs massifs visibles
- ✅ Événements transmis à JavaScript
- ✅ Fonctionne même app fermée (receivers statiques)

---

## 🆘 SI ÇA NE MARCHE TOUJOURS PAS

### 1. Vérifier build réussi
```bash
ls -lh android/app/build/outputs/apk/debug/app-debug.apk
# Doit exister et être récent
```

### 2. Vérifier installation
```bash
adb shell pm list packages | grep superia
# Doit afficher: package:com.superia.com2000
```

### 3. Vérifier permissions
```bash
adb shell dumpsys package com.superia.com2000 | grep permission
# Doit montrer READ_SMS, RECEIVE_SMS, READ_PHONE_STATE granted
```

### 4. Tester receiver manuellement
```bash
# Envoyer broadcast test SMS
adb shell am broadcast -a android.provider.Telephony.SMS_RECEIVED

# Vérifier logs
adb logcat -d | grep SMSStaticReceiver
```

---

**Version** : V1.1.1
**Date** : 2025-10-10
**Statut** : 🔥 CORRECTION CRITIQUE APPLIQUÉE
