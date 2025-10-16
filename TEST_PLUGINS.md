# 🧪 TEST PLUGINS SMS/APPELS - SUPERIA V1.1

## 📋 CHECKLIST DE TEST

### ✅ 1. INSTALLATION & PERMISSIONS

```bash
# Installer APK
adb install android/app/build/outputs/apk/debug/app-debug.apk

# Accorder TOUTES les permissions manuellement
# Settings > Apps > SUPERIA > Permissions > Activer TOUT
```

### ✅ 2. VÉRIFIER LOGS AU DÉMARRAGE

```bash
# Terminal 1 : Logcat complet
adb logcat -c && adb logcat | grep -i "superia\|CallManager\|SMSReceiver"

# Terminal 2 : Logs JavaScript
adb logcat | grep -i "chromium\|console"
```

**Logs attendus au démarrage :**
```
📞 Initialisation service enregistrement appels...
✅ Service enregistrement appels initialisé
📱 DÉMARRAGE listeners SMS et Appels...
📩 SMS Listener: {success: true, ...}
📞 Call Listener: {success: true, ...}
✅ SMS & Call listeners ACTIVÉS et FONCTIONNELS
```

### ✅ 3. TEST APPEL ENTRANT

**Action :** Appelle le téléphone depuis un autre numéro

**Logs attendus :**
```
// Phase 1: Sonnerie
CallManagerPlugin: Phone state changed: RINGING
📞 CHANGEMENT ÉTAT APPEL: {
  state: "ringing",
  phoneNumber: "+33612345678",
  direction: "incoming",
  timestamp: 1234567890,
  callerName: "Contact Name" ou null
}

// Phase 2: Décroché
CallManagerPlugin: Phone state changed: OFFHOOK
📞 CHANGEMENT ÉTAT APPEL: {
  state: "offhook",
  ...
}

// Phase 3: Raccroché
CallManagerPlugin: Phone state changed: IDLE
📞 CHANGEMENT ÉTAT APPEL: {
  state: "idle",
  ...
}
```

### ✅ 4. TEST SMS ENTRANT

**Action :** Envoie un SMS au téléphone

**Logs attendus :**
```
SMSReceiverPlugin: SMS reçu: +33612345678
📩 SMS REÇU: {
  phoneNumber: "+33612345678",
  message: "Contenu du SMS",
  timestamp: 1234567890
}
```

---

## 🐛 DEBUGGING SI ÇA NE MARCHE PAS

### Problème : Aucun log au démarrage

**Cause probable :** JavaScript n'appelle pas les plugins

**Solution :**
```bash
# Vérifier que App.tsx démarre bien
adb logcat | grep "Initialisation service"
```

Si rien → L'app plante avant `useEffect`

### Problème : "Permission denied"

**Cause :** Permissions pas accordées

**Solution :**
```bash
# Forcer accord permissions (Android 13+)
adb shell pm grant com.superia.com2000 android.permission.READ_PHONE_STATE
adb shell pm grant com.superia.com2000 android.permission.READ_CALL_LOG
adb shell pm grant com.superia.com2000 android.permission.RECEIVE_SMS
adb shell pm grant com.superia.com2000 android.permission.READ_SMS
```

### Problème : Plugin pas trouvé

**Logs :**
```
Plugin CallManager does not have web implementation
```

**Cause :** Le plugin natif n'est pas enregistré

**Vérification :**
```bash
# Dans MainActivity.java, doit contenir:
registerPlugin(CallManagerPlugin.class);
registerPlugin(SMSReceiverPlugin.class);
```

### Problème : BroadcastReceiver pas déclenché

**Cause :** Android 13+ bloque receivers si pas RECEIVER_NOT_EXPORTED

**Vérification :** Plugins Java utilisent bien :
```java
if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
    getContext().registerReceiver(receiver, filter, Context.RECEIVER_NOT_EXPORTED);
}
```

---

## 🎯 TEST RAPIDE - 30 SECONDES

```bash
# 1. Lancer logcat
adb logcat -c && adb logcat | grep "📞\|📩"

# 2. Ouvrir SUPERIA sur téléphone

# 3. Appeler le téléphone
# → Tu DOIS voir: 📞 CHANGEMENT ÉTAT APPEL: ringing

# 4. Envoyer SMS
# → Tu DOIS voir: 📩 SMS REÇU: ...
```

**Si tu vois les emojis 📞 et 📩, c'est que ça marche ! ✅**

---

## 📊 LOGS COMPLETS ATTENDUS - SESSION EXEMPLE

```
[App Launch]
I/chromium: [INFO:CONSOLE(47)] "📞 Initialisation service enregistrement appels...", source: capacitor://localhost/ (47)
I/chromium: [INFO:CONSOLE(69)] "✅ Service enregistrement appels initialisé", source: capacitor://localhost/ (69)
I/chromium: [INFO:CONSOLE(85)] "📱 DÉMARRAGE listeners SMS et Appels...", source: capacitor://localhost/ (85)
I/CallManagerPlugin: ✅ Call Listener activé
I/chromium: [INFO:CONSOLE(89)] "📩 SMS Listener: {success: true}", source: capacitor://localhost/ (89)
I/SMSReceiverPlugin: ✅ SMS Listener activé
I/chromium: [INFO:CONSOLE(103)] "📞 Call Listener: {success: true}", source: capacitor://localhost/ (103)
I/chromium: [INFO:CONSOLE(116)] "✅ SMS & Call listeners ACTIVÉS et FONCTIONNELS", source: capacitor://localhost/ (116)

[Incoming Call - Ringing]
D/CallManagerPlugin: Phone state: RINGING, Number: +33612345678
I/chromium: [INFO:CONSOLE(107)] "📞 CHANGEMENT ÉTAT APPEL: Object", source: capacitor://localhost/ (107)
I/chromium: [INFO:CONSOLE(108)] "  - État: ringing", source: capacitor://localhost/ (108)
I/chromium: [INFO:CONSOLE(109)] "  - Numéro: +33612345678", source: capacitor://localhost/ (109)
I/chromium: [INFO:CONSOLE(110)] "  - Direction: incoming", source: capacitor://localhost/ (110)

[Call Answered]
D/CallManagerPlugin: Phone state: OFFHOOK
I/chromium: [INFO:CONSOLE(107)] "📞 CHANGEMENT ÉTAT APPEL: Object", source: capacitor://localhost/ (107)
I/chromium: [INFO:CONSOLE(108)] "  - État: offhook", source: capacitor://localhost/ (108)

[Call Ended]
D/CallManagerPlugin: Phone state: IDLE
I/chromium: [INFO:CONSOLE(107)] "📞 CHANGEMENT ÉTAT APPEL: Object", source: capacitor://localhost/ (107)
I/chromium: [INFO:CONSOLE(108)] "  - État: idle", source: capacitor://localhost/ (108)

[SMS Received]
D/SMSReceiverPlugin: 📩 SMS reçu: +33698765432
I/chromium: [INFO:CONSOLE(93)] "📩 SMS REÇU: Object", source: capacitor://localhost/ (93)
I/chromium: [INFO:CONSOLE(94)] "  - Numéro: +33698765432", source: capacitor://localhost/ (94)
I/chromium: [INFO:CONSOLE(95)] "  - Message: Bonjour, test SMS", source: capacitor://localhost/ (95)
```

---

## 🚀 PROCHAINES ÉTAPES (si ça marche)

1. ✅ Afficher popup enregistrement appel
2. ✅ Afficher popup réponse SMS intelligente (IA)
3. ✅ Sauvegarder appels dans Supabase
4. ✅ Associer SMS/appels aux clients automatiquement

**Maintenant, teste et envoie-moi les logs ! 📱**
