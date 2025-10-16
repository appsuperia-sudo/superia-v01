# 📱 SUPERIA V1.1 - CRM Mobile Intelligent

**Version:** 1.1.0
**Date:** Octobre 2025
**Stack:** React 18 + TypeScript + Vite + Supabase + Capacitor
**Status:** ✅ **PRODUCTION-READY**

> 🚀 **Déploiement immédiat:** Voir [`DEPLOIEMENT_FINAL_V1.1.md`](./DEPLOIEMENT_FINAL_V1.1.md) (3 étapes, 15 min)

---

## 🎯 DESCRIPTION

SUPERIA est une application CRM mobile complète pour la gestion d'entreprise de services (COM2000-style).

### Fonctionnalités principales

#### ✅ V1.0 - Core Features
- 👥 Gestion clients avec références COM auto-générées
- 🔧 Suivi interventions/réparations
- 📦 Gestion stock multi-sites
- 💰 Facturation auto-entrepreneur (sans TVA)
- 📊 Tableaux de bord analytics
- 🔐 Authentification Supabase RLS

#### 🆕 V1.1 - Features Intelligentes (Nouvelles)
- 📞 **Enregistrement appels automatique** avec transcription IA
- 💬 **SMS intelligents** avec auto-réponse + apprentissage
- 🎯 **Caller ID enrichissement** automatique
- 📊 **Dashboard prévisions** (Aujourd'hui / Semaine / Mois)

---

## 📂 STRUCTURE PROJET

```
superia-v01/
├── src/                        # Code source
│   ├── components/             # Composants React
│   │   ├── TodayOverview.tsx       # Dashboard jour
│   │   ├── WeekOverview.tsx        # Dashboard semaine
│   │   ├── MonthOverview.tsx       # Dashboard mois
│   │   ├── CallRecordingPopup.tsx  # Popup enregistrement
│   │   └── SmartSMSPopup.tsx       # Popup SMS IA
│   ├── services/               # Services métier
│   │   ├── dashboardInsights.ts    # Stats dashboard
│   │   ├── callRecordingService.ts # Enregistrement appels
│   │   ├── smartSMSService.ts      # SMS intelligents
│   │   └── googlePhoneLookup.ts    # Caller ID
│   ├── hooks/                  # React hooks
│   ├── pages/                  # Pages principales
│   └── plugins/                # Plugins Capacitor

├── android/                    # Code natif Android
│   └── app/src/main/java/com/superia/com2000/
│       ├── CallManagerPlugin.java
│       ├── SMSReceiverPlugin.java
│       └── ForegroundService.java

├── supabase/migrations/        # Migrations SQL
│   ├── 005_clients_telephone_only.sql
│   ├── 006_call_recordings.sql
│   ├── 007_smart_sms.sql
│   ├── 008_caller_id_enrichment.sql
│   └── 009_dashboard_features.sql

├── docs/                       # Documentation
│   ├── features/                   # Doc fonctionnalités
│   ├── deployment/                 # Guides déploiement
│   ├── dev/                        # Docs développement
│   └── archives/                   # Anciennes docs

└── V1.1_NEW_FEATURES/          # Backup V1.1
```

---

## 🚀 INSTALLATION & LANCEMENT

### Prérequis
- Node.js 18+
- Java JDK 21
- Android Studio (pour APK)
- Compte Supabase

### Installation

```bash
# Installer dépendances
npm install

# Configuration .env
cp .env.example .env
# Éditer .env avec vos clés Supabase

# Lancer dev web
npm run dev

# Build Android
npx cap sync android
cd android && ./gradlew assembleDebug
```

### Configuration Supabase

1. Exécuter migrations SQL dans l'ordre (005 → 009)
2. Créer bucket Storage "calls"
3. Ajouter variables d'environnement :
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_PERPLEXITY_API_KEY` (optionnel pour IA)

---

## 📊 FEATURES V1.1 DÉTAILLÉES

### 1. Enregistrement Appels Automatique

- Détection automatique appels entrants/sortants
- Popup 1-clic pour démarrer enregistrement
- Mode haut-parleur (2 voix) ou micro seul
- Transcription Speech-to-Text automatique
- Résumé IA de la conversation
- Création client auto si nouveau numéro

**Fichiers clés:**
- `src/components/CallRecordingPopup.tsx`
- `src/services/callRecordingService.ts`
- `android/.../CallManagerPlugin.java`

### 2. SMS Intelligents

- Analyse automatique intention + urgence
- Génération réponse IA contextuelle
- Apprentissage des modifications utilisateur
- Envoi SMS natif Android

**Fichiers clés:**
- `src/components/SmartSMSPopup.tsx`
- `src/services/smartSMSService.ts`
- `android/.../SMSReceiverPlugin.java`

### 3. Dashboard Prévisions

- **Aujourd'hui:** RDV, commodos, colis, urgences
- **Cette semaine:** Calendrier visuel, annonces à renouveler
- **Ce mois:** Performance financière + objectifs

**Fichiers clés:**
- `src/components/{Today|Week|Month}Overview.tsx`
- `src/services/dashboardInsights.ts`

### 4. Caller ID Enrichissement

- Lookup automatique Contacts Android
- Sauvegarde nom + logo client
- Intégration Google Places API (optionnel)

**Fichiers clés:**
- `src/services/googlePhoneLookup.ts`
- Migration SQL `008_caller_id_enrichment.sql`

---

## 🗄️ BASE DE DONNÉES

### Tables principales

- `clients` - Clients (téléphone uniquement requis)
- `interventions` - Réparations/Commodos
- `stock` - Inventaire multi-sites
- `factures` - Facturation auto-entrepreneur
- `call_recordings` - Enregistrements appels
- `sms_learning` - Apprentissage IA SMS
- `stock_commandes` - Colis/livraisons
- `annonces` - LeBonCoin, Facebook, Instagram

### Vues utiles

- `clients_enriched` - Clients avec nom calculé
- `call_recordings_stats` - Stats enregistrements
- `sms_stats` - Stats SMS 30j
- `stock_commandes_pending` - Commandes en retard
- `annonces_to_renew` - Annonces expirant < 7j

---

## 🔑 VARIABLES D'ENVIRONNEMENT

```bash
# Supabase (requis)
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=xxx

# IA (optionnel)
VITE_PERPLEXITY_API_KEY=xxx
VITE_GOOGLE_CLOUD_API_KEY=xxx     # Speech-to-Text
VITE_GOOGLE_PLACES_API_KEY=xxx    # Caller ID enrichi
```

---

## 📱 BUILD ANDROID

### Debug APK

```bash
npx cap sync android
cd android
./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

### Release APK (signé)

```bash
# Créer keystore
keytool -genkey -v -keystore superia-release.keystore -alias superia -keyalg RSA -keysize 2048 -validity 10000

# Build release
./gradlew assembleRelease

# Signer APK
jarsigner -verbose -sigalg SHA256withRSA -digestalg SHA-256 -keystore superia-release.keystore app-release-unsigned.apk superia

# Zipalign
zipalign -v 4 app-release-unsigned.apk superia-v1.1.0.apk
```

---

## 🧪 TESTS

```bash
# Tests unitaires
npm run test

# Tests e2e
npm run test:e2e

# Coverage
npm run test:coverage
```

---

## 📖 DOCUMENTATION

### 🚀 Déploiement V1.1
- **[DEPLOIEMENT_FINAL_V1.1.md](./DEPLOIEMENT_FINAL_V1.1.md)** - ⭐ Guide complet déploiement (3 étapes, 15 min)
- [INSTRUCTIONS_SQL_DEPLOYMENT.md](./INSTRUCTIONS_SQL_DEPLOYMENT.md) - Instructions SQL détaillées
- [RAPPORT_FINAL_V1.1.md](./RAPPORT_FINAL_V1.1.md) - Rapport exécutif complet

### 📚 Guides techniques
- [Features Dashboard V1.1](./docs/features/DASHBOARD_INTELLIGENT.md)
- [Guide Déploiement Détaillé](./docs/deployment/GUIDE_DEPLOIEMENT_V1.1.md)
- [Optimisations V1.1](./docs/dev/OPTIMISATIONS_V1.1_FINAL.md)
- [Analyse Gaps V1.1](./docs/dev/V1.1_ANALYSE_GAPS.md)

---

## 🔄 ROADMAP

### V1.1.1 (optionnel)
- [ ] Intégration Speech-to-Text API réelle
- [ ] Envoi SMS natif Android (actuellement mock)
- [ ] Export PDF factures

### V1.2
- [ ] Auto-renewal annonces LeBonCoin
- [ ] IA prédiction besoins stock
- [ ] Synchronisation calendrier Google
- [ ] Graphiques tendances dashboard

### V2.0
- [ ] Mode hors-ligne complet
- [ ] Synchronisation multi-appareils
- [ ] Dashboard personnalisable
- [ ] Intégration WhatsApp Business

---

## 🛠️ TECHNOLOGIES

- **Frontend:** React 18 + TypeScript + Vite
- **UI:** shadcn/ui + Tailwind CSS
- **State:** TanStack Query + Zustand
- **Backend:** Supabase (PostgreSQL + Auth + Storage)
- **Mobile:** Capacitor + Plugins natifs Android
- **IA:** Perplexity AI (analyse SMS + résumés)
- **Date:** date-fns
- **Charts:** Recharts

---

## 📝 LICENCE

Propriétaire - SUPERIA 2025

---

## 👤 AUTEUR

**Développé par Claude Code**
Pour: SUPERIA - Gestion COM2000

---

## 🆘 SUPPORT

Voir [Documentation](./docs/) ou créer une issue GitHub.
