# 📊 DASHBOARD INTELLIGENT - PRÉVISIONS AUJOURD'HUI / SEMAINE / MOIS

**Date:** 2025-10-08
**Fonctionnalité:** Dashboard avec prévisions intelligentes et insights automatiques

---

## 🎯 OBJECTIF

Afficher dans le dashboard SUPERIA les informations essentielles pour la journée, la semaine et le mois :

### **AUJOURD'HUI**
- ✅ Nombre de RDV + liste détaillée avec heures
- ✅ Commodos en attente de réparation
- ✅ Commodos réparés (à récupérer)
- ✅ Colis attendus aujourd'hui
- ✅ Interventions urgentes
- ✅ Factures impayées

### **CETTE SEMAINE**
- ✅ RDV planifiés (répartition par jour)
- ✅ Annonces à renouveler (LeBonCoin, etc.)
- ✅ Livraisons attendues
- ✅ Interventions programmées
- ✅ Alertes stock

### **CE MOIS**
- ✅ Performance financière (revenus, dépenses, profit)
- ✅ Objectifs avec progress bars
- ✅ Nouveaux vs clients fidèles
- ✅ Top 3 services (revenu + nombre)
- ✅ Stock à réapprovisionner
- ✅ Statistiques activité

---

## 📂 FICHIERS CRÉÉS

### **1. Services**

#### `/src/services/dashboardInsights.ts` (310 lignes)
**Rôle:** Service intelligent récupération données dashboard

**Fonctions principales:**
```typescript
getTodayInsights(): Promise<TodayInsights>
getWeekInsights(): Promise<WeekInsights>
getMonthInsights(): Promise<MonthInsights>
```

**Données récupérées:**

**Aujourd'hui:**
- RDV du jour (avec détails: heure, client, type)
- Commodos en attente (`statut = 'en_attente'`)
- Commodos prêts (`statut = 'termine' AND date_recuperation IS NULL`)
- Colis attendus (`date_livraison_prevue = TODAY`)
- Interventions urgentes (`priorite = 'urgent'`)
- Factures impayées (`statut = 'en_attente'`)

**Cette semaine:**
- RDV groupés par jour (Lun, Mar, Mer...)
- Annonces expirant dans 7 jours
- Livraisons prévues semaine
- Alertes stock (stock < minimum)

**Ce mois:**
- Revenus (factures payées du mois)
- Dépenses (commandes stock du mois)
- Profit (revenus - dépenses)
- Nouveaux clients (créés ce mois)
- Top services avec CA
- Objectifs personnalisables

---

### **2. Composants UI**

#### `/src/components/TodayOverview.tsx` (170 lignes)
**Interface:**
```
┌─────────────────────────────────────┐
│ 📅 Aujourd'hui - 8 octobre 2025     │
├─────────────────────────────────────┤
│ ⏰ Rendez-vous                    3 │
│   14:00 • Jean Dupont - Chaudière   │
│   15:30 • Marie Martin - Clim       │
│   17:00 • Client COM-0042           │
│                                     │
│ 🔧 Commodos en attente           12 │
│ ✅ Commodos prêts                 5 │
│                                     │
│ 📦 Colis attendus                 2 │
│   CMD-2025-0042 - Fournisseur X     │
│   CMD-2025-0043 - Fournisseur Y     │
│                                     │
│ 🚨 Urgences                       1 │
│   Client Urgent - Panne totale      │
│                                     │
│ 💰 Factures impayées          850 € │
│   3 factures                        │
└─────────────────────────────────────┘
```

**Caractéristiques:**
- Badges colorés selon urgence
- Liste RDV avec heures
- Mise en évidence urgences (fond rouge)
- Affichage conditionnel (masque si vide)

---

#### `/src/components/WeekOverview.tsx` (150 lignes)
**Interface:**
```
┌─────────────────────────────────────┐
│ 📆 Cette semaine                    │
├─────────────────────────────────────┤
│ 📅 Rendez-vous planifiés         15 │
│   Lun Mar Mer Jeu Ven Sam Dim       │
│    3   2   4   3   2   1   0        │
│                                     │
│ 📢 Annonces à renouveler          3 │
│   Commodo COM2000 - LeBonCoin (2j)  │
│   Pièces auto - Facebook (5j)       │
│   Service rapide - Instagram (7j)   │
│                                     │
│ 📦 Livraisons attendues           8 │
│ 🔧 Interventions planifiées      15 │
│ ⚠️ Articles à commander           5 │
└─────────────────────────────────────┘
```

**Caractéristiques:**
- Calendrier visuel 7 jours
- Compte à rebours annonces (jours restants)
- Badges jaunes pour alertes
- Répartition jour par jour

---

#### `/src/components/MonthOverview.tsx` (200 lignes)
**Interface:**
```
┌─────────────────────────────────────┐
│ 📊 Ce mois - Octobre 2025           │
├─────────────────────────────────────┤
│ 💰 Performance financière           │
│   Revenus     12,500 €              │
│   Dépenses     3,200 €              │
│   Profit       9,300 €              │
│                                     │
│ 🏆 Objectifs du mois                │
│   CA: 12,500 € / 15,000 €           │
│   [████████░░] 83%                  │
│                                     │
│   Clients: 28 / 50                  │
│   [█████░░░░░] 56%                  │
│                                     │
│ 👥 Clients                          │
│   Nouveaux: 28    Fidèles: 67       │
│                                     │
│ 🥇 Top services                     │
│   1. Chaudière    4,500 € (12×)     │
│   2. Climatisation 3,200 € (8×)     │
│   3. Plomberie    2,800 € (15×)     │
│                                     │
│ 📦 Stock à réapprovisionner      5  │
│                                     │
│ 95 RDV • 95 Interventions           │
└─────────────────────────────────────┘
```

**Caractéristiques:**
- Grille financière (vert/rouge/bleu)
- Progress bars objectifs
- Podium top services (or/argent/bronze)
- Statistiques activité

---

### **3. Base de données**

#### `/supabase/migrations/009_dashboard_features.sql` (300+ lignes)

**Tables créées:**

**`stock_commandes`** - Gestion colis/livraisons
```sql
CREATE TABLE stock_commandes (
  id UUID PRIMARY KEY,
  reference VARCHAR(50) UNIQUE,        -- Auto: CMD-2025-0001
  fournisseur VARCHAR(255),
  statut VARCHAR(50),                  -- en_cours, livree, annulee
  date_commande DATE,
  date_livraison_prevue DATE,
  date_livraison_reelle DATE,
  montant_total DECIMAL(10, 2),
  articles JSONB,                      -- Liste articles commandés
  notes TEXT
);
```

**`annonces`** - LeBonCoin, Facebook, etc.
```sql
CREATE TABLE annonces (
  id UUID PRIMARY KEY,
  titre VARCHAR(255) NOT NULL,
  description TEXT,
  plateforme VARCHAR(50),              -- leboncoin, facebook, instagram
  statut VARCHAR(50),                  -- active, expiree, vendue, supprimee
  date_publication DATE,
  date_expiration DATE,
  duree_jours INTEGER DEFAULT 30,
  prix DECIMAL(10, 2),
  nb_vues INTEGER DEFAULT 0,
  nb_contacts INTEGER DEFAULT 0,
  url TEXT,
  photos JSONB
);
```

**Triggers:**
- Auto-génération référence commande (`CMD-YYYY-NNNN`)
- Auto-calcul date expiration annonce (publication + durée)
- Auto-expiration annonces périmées

**Vues:**
- `stock_commandes_pending` - Commandes en attente avec retard
- `annonces_to_renew` - Annonces expirant <7 jours

**Fonctions:**
- `get_today_stats()` - Stats JSON pour aujourd'hui
- `get_week_stats()` - Stats JSON pour semaine

---

### **4. Intégration Dashboard**

#### `/src/pages/Dashboard.tsx` (modifié)

**Ajouts:**
```typescript
import { TodayOverview } from '@/components/TodayOverview';
import { WeekOverview } from '@/components/WeekOverview';
import { MonthOverview } from '@/components/MonthOverview';

// Dans le JSX après les stats
<div className="space-y-4">
  <h2 className="text-lg font-semibold text-white flex items-center gap-2">
    <Clock className="w-5 h-5 text-blue-400" />
    Prévisions intelligentes
  </h2>

  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
    <TodayOverview />
    <WeekOverview />
    <MonthOverview />
  </div>
</div>
```

**Disposition responsive:**
- Mobile: 1 colonne (3 cards empilées)
- Desktop: 3 colonnes (côte à côte)

---

## 🚀 DÉPLOIEMENT

### 1. Exécuter migration SQL
```sql
-- Dans Supabase Dashboard → SQL Editor
-- Copier/coller contenu de:
supabase/migrations/009_dashboard_features.sql
```

### 2. Test données exemple

**Créer commande test:**
```sql
INSERT INTO stock_commandes (fournisseur, date_livraison_prevue, montant_total)
VALUES ('Fournisseur Test', CURRENT_DATE, 250.50);
```

**Créer annonce test:**
```sql
INSERT INTO annonces (titre, plateforme, prix, date_expiration)
VALUES ('Commodo COM2000', 'leboncoin', 150.00, CURRENT_DATE + INTERVAL '3 days');
```

### 3. Vérification visuelle

Ouvrir Dashboard → Section "Prévisions intelligentes" doit afficher :
- **Aujourd'hui** : RDV, commodos, colis du jour
- **Cette semaine** : Calendrier hebdomadaire, annonces
- **Ce mois** : Performance financière, objectifs

---

## 📊 MÉTRIQUES SUIVIES

### **Aujourd'hui**
| Métrique | Source | Condition |
|----------|--------|-----------|
| RDV | `interventions` | `date_intervention = TODAY` |
| Commodos en attente | `interventions` | `statut = 'en_attente'` |
| Commodos prêts | `interventions` | `statut = 'termine' AND date_recuperation IS NULL` |
| Colis attendus | `stock_commandes` | `statut = 'en_cours' AND date_livraison_prevue = TODAY` |
| Urgences | `interventions` | `priorite = 'urgent' AND statut != 'termine'` |
| Factures impayées | `factures` | `statut = 'en_attente'` |

### **Cette semaine**
| Métrique | Source | Condition |
|----------|--------|-----------|
| RDV semaine | `interventions` | `date_intervention BETWEEN monday AND sunday` |
| Annonces à renouveler | `annonces` | `statut = 'active' AND date_expiration <= TODAY+7` |
| Livraisons | `stock_commandes` | `statut = 'en_cours' AND date_livraison_prevue THIS_WEEK` |
| Stock alertes | `stock` | `stock_actuel < stock_minimum` |

### **Ce mois**
| Métrique | Source | Condition |
|----------|--------|-----------|
| Revenus | `factures` | `statut = 'payee' AND created_at THIS_MONTH` |
| Dépenses | `stock_commandes` | `created_at THIS_MONTH` |
| Nouveaux clients | `clients` | `created_at THIS_MONTH` |
| RDV mois | `interventions` | `date_intervention THIS_MONTH` |

---

## 🎨 DESIGN

**Palette couleurs:**
- **Aujourd'hui:** Bleu (`blue-500`)
- **Cette semaine:** Violet (`purple-500`)
- **Ce mois:** Vert (`green-500`)

**Badges urgence:**
- 🔴 Critical/Urgent: `bg-red-500/20 text-red-400`
- 🟠 High: `bg-orange-500/20 text-orange-400`
- 🟡 Medium: `bg-yellow-500/20 text-yellow-400`
- 🟢 Low: `bg-green-500/20 text-green-400`

**Progress bars:**
- < 50%: Rouge
- 50-80%: Jaune
- > 80%: Vert
- 100%: Vert brillant

---

## 🔄 MISES À JOUR TEMPS RÉEL

**Rechargement automatique:**
```typescript
useEffect(() => {
  loadInsights();

  // Refresh toutes les 5 minutes
  const interval = setInterval(loadInsights, 5 * 60 * 1000);
  return () => clearInterval(interval);
}, []);
```

**Données en cache:**
- Service côté client (pas de cache serveur)
- Refresh manuel via pull-to-refresh
- Loader pendant chargement

---

## 📱 RESPONSIVE

**Mobile (< 768px):**
- 1 colonne
- Cards empilées verticalement
- Padding réduit

**Tablette (768-1024px):**
- 2 colonnes
- Aujourd'hui + Semaine sur 1ère ligne
- Mois sur 2ème ligne

**Desktop (> 1024px):**
- 3 colonnes côte à côte
- Largeur égale (33% chacune)

---

## 🐛 TROUBLESHOOTING

### Problème: Cards vides
**Solution:**
1. Vérifier migration SQL exécutée
2. Vérifier données test insérées
3. Console logs pour debug
4. Vérifier RLS policies Supabase

### Problème: Dates incorrectes
**Solution:**
1. Vérifier timezone PostgreSQL
2. Utiliser `date-fns` pour manipulation dates
3. Toujours utiliser `toISOString()` pour Supabase

### Problème: Performance lente
**Solution:**
1. Ajouter index sur colonnes filtrées
2. Limiter résultats avec `.limit()`
3. Utiliser vues pour calculs complexes

---

## 🎯 PROCHAINES ÉVOLUTIONS

**V1.2:**
- [ ] Notifications push quand colis arrive
- [ ] Auto-renewal annonces LeBonCoin
- [ ] IA prédiction besoins stock
- [ ] Export PDF rapport mensuel
- [ ] Graphiques tendances
- [ ] Comparaison mois précédent

**V2.0:**
- [ ] Dashboard personnalisable (drag & drop)
- [ ] Widgets configurables
- [ ] Alertes intelligentes
- [ ] Intégration calendrier Google
- [ ] Synchronisation LeBonCoin API

---

**Version:** 1.1.0
**Date:** 2025-10-08
**Statut:** ✅ Prêt pour production
