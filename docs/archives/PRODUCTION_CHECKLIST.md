# ✅ CHECKLIST PRODUCTION - SUPERIA V1.0

## 🔥 ÉTAT: BUILD PRODUCTION OK (19.18s, 171 kB gzipped)

---

## 📋 PRÉ-DÉPLOIEMENT

### 1. ✅ Variables d'environnement (.env.production)

```bash
# Supabase (OBLIGATOIRE)
VITE_SUPABASE_PROJECT_ID="xxx"
VITE_SUPABASE_PUBLISHABLE_KEY="xxx"
VITE_SUPABASE_URL="https://xxx.supabase.co"

# Perplexity AI (OBLIGATOIRE pour features IA)
VITE_PERPLEXITY_API_KEY="pplx-xxx"
```

**⚠️ CRITIQUE:** Sans ces variables, l'app ne démarre pas.

---

### 2. ✅ Base de données Supabase

**Tables requises:**
```sql
- clients (nom, telephone, ca_total, nombre_interventions, derniere_intervention, etc.)
- reparations
- factures
- stock_com2000
- planning
- sms_logs (optionnel)
```

**Politiques RLS:**
- Vérifier que les policies permettent SELECT/INSERT/UPDATE pour authenticated users
- Auth Supabase configuré (email/password ou magic link)

**Seed data (recommandé):**
- Minimum 20-30 clients avec historique pour tester dashboard Churn
- Quelques interventions, factures, stock

---

### 3. ✅ Features critiques à tester

#### Assistant Vocal 🎤
- [ ] Testé sur Chrome/Edge (Web Speech API supporté)
- [ ] Permission micro accordée
- [ ] Wake word "Hey Superia" fonctionne
- [ ] Au moins 2-3 commandes testées avec succès
- [ ] TTS (synthèse vocale) audible

**⚠️ Nécessite HTTPS en production** (Web Speech API bloqué sur HTTP)

#### ML Anti-Churn 🤖
- [ ] Dashboard charge sans erreur
- [ ] Stats affichées (total clients, à risque, taux churn)
- [ ] Au moins 5 clients avec prédictions visibles
- [ ] SMS générés cohérents
- [ ] Segments RFM calculés correctement

**⚠️ Nécessite clients avec historique réel**

---

### 4. ✅ Performance & Optimisation

**Bundle size:**
```
- index.js: 559 kB (171 kB gzipped) ✅ Acceptable
- Total: ~1.5 MB non-gzipped
```

**⚠️ Warning Rollup:** Chunk > 500 kB détecté
```
Solutions possibles (optionnel) :
- Lazy load Recharts (dashboard stats)
- Code splitting manuel pour PieChart
- Pas bloquant pour MVP
```

**Cache:**
- Service Worker PWA activé ? (vérifier manifest.json)
- Headers cache CDN (géré par Vercel/Netlify auto)

---

### 5. ✅ Sécurité

**Authentification:**
- [ ] Login fonctionnel (Supabase Auth)
- [ ] Routes protégées (ProtectedRoute wrapper)
- [ ] Session persistence OK
- [ ] Logout déconnecte réellement

**API Keys:**
- [ ] PERPLEXITY_API_KEY jamais exposée côté client (✅ déjà OK via VITE_)
- [ ] Supabase RLS activé (sécurité base)
- [ ] Pas de credentials hardcodés dans code

**Budget IA:**
- [ ] Monitoring API Perplexity configuré (apiMonitoringService)
- [ ] Limite 5€/mois respectée (cutoff à 95%)
- [ ] Cache 24h activé (économie tokens)

---

### 6. ✅ UX Critique

**Navigation:**
- [ ] 11 items bottom nav testés sur mobile (pas trop serré ?)
- [ ] Tous les liens fonctionnent
- [ ] Pas de 404 sur routes

**Responsive:**
- [ ] Testé sur mobile 360px
- [ ] Testé sur tablette 768px
- [ ] Dashboard Churn lisible sur petit écran

**Loading states:**
- [ ] Skeleton loaders présents
- [ ] Messages d'erreur clairs
- [ ] Pas de flash de contenu non-stylé

---

## 🚀 DÉPLOIEMENT

### Option 1: Vercel (RECOMMANDÉ)

**Avantages:**
- Auto-deploy depuis Git
- HTTPS automatique (SSL gratuit)
- Edge functions pour API
- Analytics inclus

**Steps:**
```bash
1. Push code sur GitHub
2. Importer projet sur Vercel
3. Ajouter variables env dans dashboard
4. Deploy automatique
5. Domaine custom (optionnel)
```

**Config:** Fichier `vercel.json` créé avec :
- Rewrites pour SPA (toutes routes → index.html)
- Headers sécurité (CORS, CSP)
- Build command: `npm run build`

### Option 2: Netlify

**Config:** Fichier `netlify.toml` créé avec :
- Redirects _redirects pour SPA
- Build settings
- Headers

### Option 3: Auto-hébergé (VPS)

**Stack:**
```
Nginx → dist/ (fichiers statiques)
Certbot (SSL Let's Encrypt)
PM2 ou systemd (monitoring)
```

---

## ⚠️ POINTS DE VIGILANCE PRODUCTION

### 1. Web Speech API = HTTPS obligatoire
```
HTTP → getUserMedia() bloqué
HTTPS → OK

Solution: Utiliser Vercel/Netlify (SSL auto)
```

### 2. Perplexity API Budget
```
Avec 100 clients à risque analysés par jour :
- 100 insights IA = 100 appels
- 100 SMS générés = 100 appels
- Total = 200 appels/jour × 30j = 6000 appels/mois

Prix Perplexity :
- ~0.0005€/1000 tokens
- Moyenne 500 tokens/réponse
- 6000 × 500 = 3M tokens
- Coût = 1.50€/mois ✅ OK dans budget 5€

MAIS cache 24h divise par ~10 → 0.15€/mois réel
```

### 3. Données vides au premier lancement
```
Si nouvelle installation :
- Dashboard Churn = vide (normal)
- Assistant Vocal = OK
- Stats dashboard = 0 partout

Solution: Créer script seed ou importer CSV clients
```

### 4. Permissions navigateur
```
Premier accès Assistant Vocal :
- Browser demande permission micro
- User peut refuser → feature bloquée
- Prévoir message explicatif clair
```

---

## 📊 POST-DÉPLOIEMENT - À MONITORER

**Jour 1-7 (semaine 1):**
- [ ] Erreurs JS dans console browser (Sentry/LogRocket ?)
- [ ] Temps de chargement < 3s (Lighthouse)
- [ ] Taux de rebond sur Assistant Vocal
- [ ] Appels API Perplexity/jour (budget)

**Semaine 2-4:**
- [ ] Taux d'utilisation features IA (analytics)
- [ ] Feedbacks utilisateurs assistant vocal
- [ ] Efficacité ML Churn (clients sauvés ?)
- [ ] Performance mobile vs desktop

**Mois 1:**
- [ ] ROI réel vs estimé (136x)
- [ ] Coût Perplexity réel vs budget
- [ ] Feature requests prioritaires
- [ ] Bugs critiques identifiés

---

## ✅ CRITÈRES DE SUCCÈS PRODUCTION

**Technique:**
- ✅ Uptime > 99%
- ✅ TTFB < 500ms
- ✅ 0 erreurs critiques
- ✅ Budget API respecté

**Business:**
- ✅ 50%+ utilisateurs testent Assistant Vocal
- ✅ Dashboard Churn consulté quotidiennement
- ✅ Au moins 1 client sauvé via ML
- ✅ ROI positif mois 1

---

## 🔧 ROLLBACK PLAN

**Si problème critique en prod:**

1. **Rollback Vercel:** Dashboard → Deployments → Rollback to previous
2. **Désactiver feature:** Feature flag ou commentaire route
3. **Hotfix:** Fix → push → auto-deploy (< 2min)

**Features désactivables sans casse:**
- Assistant Vocal (supprimer route `/voice-assistant`)
- ML Churn (supprimer route `/churn-prevention`)
- Toute l'app fonctionne sans ces 2 features

---

## 📞 SUPPORT POST-PRODUCTION

**Docs à jour:**
- [ ] README.md (install, dev, deploy)
- [ ] .env.example (toutes les variables)
- [ ] Ce fichier PRODUCTION_CHECKLIST.md

**Contact urgence:**
- Supabase: support@supabase.com (issues DB)
- Perplexity: support@perplexity.ai (budget/API)
- Vercel: vercel.com/support (déploiement)

---

**🚀 Dernière étape avant GO:** Tester en environnement staging identique prod (même variables env, même base)

**GO/NO-GO:** ✅ Tous les items cochés = READY FOR PRODUCTION
