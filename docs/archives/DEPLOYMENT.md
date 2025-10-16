# 🚀 GUIDE DÉPLOIEMENT PRODUCTION - SUPERIA V1.0

## ⚡ DÉPLOIEMENT RAPIDE (5 minutes)

### Option 1: Vercel (RECOMMANDÉ) ⭐

**Pourquoi Vercel ?**
- ✅ HTTPS automatique (nécessaire pour Web Speech API)
- ✅ Déploiement instantané depuis Git
- ✅ Preview deployments sur chaque commit
- ✅ Analytics gratuits
- ✅ Edge Network (CDN global)

**Steps:**

1. **Push sur GitHub**
```bash
cd /home/superia/appsia/superia-v01
git init
git add .
git commit -m "feat: SUPERIA V1.0 avec Assistant Vocal + ML Anti-Churn"
git remote add origin https://github.com/YOUR_USERNAME/superia-v01.git
git push -u origin main
```

2. **Importer sur Vercel**
- Aller sur [vercel.com](https://vercel.com)
- "Import Project" → Sélectionner repo GitHub
- Framework preset: **Vite** (détecté automatiquement)
- Build command: `npm run build`
- Output directory: `dist`

3. **Configurer variables d'environnement**
Dans dashboard Vercel → Settings → Environment Variables :
```
VITE_SUPABASE_PROJECT_ID = "votre_project_id"
VITE_SUPABASE_PUBLISHABLE_KEY = "votre_key"
VITE_SUPABASE_URL = "https://xxx.supabase.co"
VITE_PERPLEXITY_API_KEY = "pplx-xxx"
```

4. **Deploy**
- Click "Deploy"
- Attendre 1-2 minutes
- URL fournie : `https://superia-v01.vercel.app`

**✅ DONE !** App accessible en HTTPS avec SSL automatique.

---

### Option 2: Netlify

**Steps:**

1. **Déployer via Netlify CLI**
```bash
npm install -g netlify-cli
netlify login
netlify init
# Suivre wizard
netlify deploy --prod
```

2. **Ou via UI**
- [app.netlify.com](https://app.netlify.com)
- "Add new site" → Import from Git
- Configure build:
  - Build command: `npm run build`
  - Publish directory: `dist`

3. **Variables d'environnement**
Site settings → Environment variables → Ajouter les 4 variables VITE_*

---

### Option 3: Auto-hébergé (VPS)

**Prérequis:**
- VPS (OVH, DigitalOcean, AWS EC2...)
- Ubuntu 22.04+
- Domaine avec DNS configuré

**Setup complet:**

```bash
# 1. Installer Node.js 20+
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# 2. Installer Nginx
sudo apt install nginx -y

# 3. Build l'app
cd /var/www
git clone https://github.com/YOUR_USERNAME/superia-v01.git
cd superia-v01
npm install
npm run build

# 4. Configurer Nginx
sudo nano /etc/nginx/sites-available/superia
```

**Config Nginx:**
```nginx
server {
    listen 80;
    server_name superia.votredomaine.fr;

    root /var/www/superia-v01/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /assets {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

```bash
# Activer site
sudo ln -s /etc/nginx/sites-available/superia /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx

# 5. SSL avec Let's Encrypt (OBLIGATOIRE pour Web Speech API)
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d superia.votredomaine.fr

# Auto-renouvellement
sudo certbot renew --dry-run
```

**✅ App accessible sur https://superia.votredomaine.fr**

---

## 🔧 CONFIGURATION POST-DÉPLOIEMENT

### 1. Tester Web Speech API

**Vérifier que HTTPS fonctionne:**
```
❌ http://votreapp.com → getUserMedia() bloqué
✅ https://votreapp.com → OK
```

**Test assistant vocal:**
1. Aller sur `/voice-assistant`
2. Clic "Activer l'écoute"
3. Autoriser micro dans popup browser
4. Dire "Hey Superia"
5. Attendre bip sonore
6. Dire "Affiche planning"
7. Vérifier que commande est exécutée

**Si ça marche pas:**
- Vérifier que HTTPS est actif (cadenas dans URL)
- Tester sur Chrome/Edge (Firefox non supporté)
- Vérifier console browser pour erreurs

---

### 2. Peupler base de données (IMPORTANT)

**Sans données, ML Churn sera vide !**

**Option A - Importer clients existants:**
```sql
-- Via Supabase SQL Editor
INSERT INTO clients (nom, telephone, ca_total, nombre_interventions, derniere_intervention, statut)
VALUES
  ('Dupont Martin', '0612345678', 850, 4, '2025-08-15', 'interessant'),
  ('Durand Sophie', '0698765432', 1200, 6, '2025-09-20', 'vip'),
  ('Bernard Luc', '0656781234', 340, 2, '2024-12-10', 'commun');
-- etc...
```

**Option B - Script de seed (à créer):**
```bash
# Générer 100 clients fictifs avec historique réaliste
npm run seed:clients
```

**⚠️ Champs critiques pour ML:**
- `derniere_intervention` (Date) → Calcul Recency
- `nombre_interventions` (int) → Calcul Frequency
- `ca_total` (decimal) → Calcul Monetary

---

### 3. Monitorer budget Perplexity

**Dashboard monitoring:**
```
/settings → Section "Budget API Perplexity"
- Appels/jour
- Coût estimé/mois
- Pourcentage budget (alerte à 95%)
```

**Optimisation si dépassement:**
```typescript
// Dans churnPredictionService.ts
setConfig({
  enable_ai_insights: false // Désactive insights IA (garde RFM)
});
```

---

## 📊 VALIDATION POST-DÉPLOIEMENT

### Checklist technique (30 min)

- [ ] **Homepage** (`/`) charge en < 3s
- [ ] **Login** fonctionnel (email + password)
- [ ] **Toutes les routes** accessibles (11 pages)
- [ ] **Assistant Vocal** wake word OK
- [ ] **ML Churn** affiche stats (si clients en base)
- [ ] **Mobile** responsive (test 360px)
- [ ] **Console** 0 erreurs critiques
- [ ] **Lighthouse** score > 80

### Checklist métier (1h)

**Test scénario complet:**
1. Login artisan
2. Créer nouveau client via `/clients`
3. Ajouter intervention
4. Vérifier dashboard churn se met à jour
5. Tester commande vocale "Cherche client [nom]"
6. Générer SMS anti-churn pour client à risque
7. Envoyer facture
8. Vérifier stats dashboard

**Si tout OK → ✅ PRODUCTION VALIDATED**

---

## 🚨 TROUBLESHOOTING

### Problème 1: Build échoue
```
Error: Cannot find module '@supabase/supabase-js'
→ Solution: npm install
```

### Problème 2: Variables env non détectées
```
Error: VITE_SUPABASE_URL is not defined
→ Solution Vercel: Vérifier que variables commencent par VITE_
→ Solution Local: Créer .env.production avec les variables
```

### Problème 3: 404 sur toutes les routes
```
→ Solution Vercel: vercel.json avec rewrite configuré ✅
→ Solution Nginx: try_files $uri /index.html
→ Solution Netlify: netlify.toml avec redirects ✅
```

### Problème 4: Web Speech API bloqué
```
getUserMedia() not allowed on insecure context
→ Solution: Forcer HTTPS (Let's Encrypt ou Vercel auto)
```

### Problème 5: Dashboard Churn vide
```
→ Cause: Pas de clients en base
→ Solution: Importer CSV ou créer manuellement 10-20 clients
```

---

## 📈 MONITORING PRODUCTION

### Outils recommandés (optionnel)

**Analytics:**
- Vercel Analytics (inclus gratuit)
- Google Analytics 4
- Plausible (privacy-first)

**Erreurs:**
- Sentry.io (error tracking)
- LogRocket (session replay)

**Performance:**
- Lighthouse CI (automatique)
- WebPageTest
- Vercel Speed Insights

**Uptime:**
- UptimeRobot (ping toutes les 5min)
- Better Uptime

---

## 🔄 WORKFLOW CI/CD

**Avec Vercel/Netlify (automatique):**

```bash
# Développement
git checkout -b feat/nouvelle-feature
# ... coder ...
git commit -m "feat: nouvelle feature"
git push origin feat/nouvelle-feature

→ Vercel crée preview deployment automatiquement
→ URL preview: https://superia-v01-git-feat-xxx.vercel.app

# Merge vers main
git checkout main
git merge feat/nouvelle-feature
git push origin main

→ Déploiement production automatique
→ Live en < 2 minutes
```

**Rollback si bug:**
- Vercel Dashboard → Deployments → Previous → "Promote to Production"

---

## 🎯 NEXT STEPS APRÈS PRODUCTION

**Semaine 1:**
- Monitorer erreurs quotidiennement
- Recueillir feedback utilisateurs assistant vocal
- Ajuster seuils ML si besoin

**Semaine 2-4:**
- Créer campagne anti-churn automatique
- Optimiser bundle size (lazy load charts)
- A/B test messages SMS

**Mois 2+:**
- Analytics détaillées (features utilisées)
- ROI réel calculé
- Roadmap features V2

---

**🚀 READY TO DEPLOY!**

Temps estimé premier déploiement: **5-10 minutes** (Vercel)

Besoin d'aide ? Vérifier PRODUCTION_CHECKLIST.md
