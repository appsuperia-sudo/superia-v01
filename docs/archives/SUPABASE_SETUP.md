# 🚀 SUPERIA COM2000 - Configuration Supabase

## ✅ ÉTAPES CONNEXION (FAITES AUTOMATIQUEMENT)

### 1. **Schéma SQL Créé** ✅
Fichier : `supabase/schema.sql` (470 lignes)

**Tables créées :**
- ✅ `clients` - Gestion clients avec statuts VIP/Intéressant/Commun/Négatif
- ✅ `vehicules` - Parc automobile clients
- ✅ `interventions` - Réparations COM2000 complètes
- ✅ `pieces` - Stock pièces détachées
- ✅ `intervention_pieces` - Liaison pièces utilisées
- ✅ `factures` - Facturation avec suivi paiements
- ✅ `rendez_vous` - Planning interventions
- ✅ `communications` - Historique SMS/Email
- ✅ `templates_messages` - Templates SMS basés analyse 8836 SMS réels

**Features SQL :**
- ✅ RLS (Row Level Security) activé toutes tables
- ✅ Triggers auto-update `updated_at`
- ✅ Indexes performance (téléphone, statut, dates)
- ✅ Vues enrichies (clients_stats, interventions_enrichies)
- ✅ Données test (3 clients démo, 7 templates SMS)

---

### 2. **Services CRUD TypeScript** ✅
Fichiers créés dans `src/services/` :

#### **ClientService** (`clientService.ts`)
```typescript
✅ getAll() - Tous les clients
✅ getById(id) - Client par ID
✅ create(data) - Nouveau client
✅ update(id, data) - MAJ client
✅ delete(id) - Supprimer client
✅ search(term) - Recherche nom/tel/email
✅ getByStatut(statut) - Filtrer par statut
✅ getVIPClients(limit) - Top clients CA
✅ getStats() - Statistiques clients
```

#### **InterventionService** (`interventionService.ts`)
```typescript
✅ getAll() - Toutes interventions avec jointures
✅ getById(id) - Intervention complète (client + véhicule + pièces)
✅ create(data) - Nouvelle intervention (génère numéro auto)
✅ update(id, data) - MAJ intervention
✅ start(id, technicien) - Démarrer intervention
✅ complete(id, diagnostic, solution, prix) - Terminer
✅ getByClient(clientId) - Par client
✅ getByStatut(statut) - Filtrer statut
✅ delete(id) - Supprimer
✅ getStats() - Stats (en cours, terminées, CA)
```

#### **StockService** (`stockService.ts`)
```typescript
✅ getAll() - Toutes pièces
✅ getById(id) - Pièce par ID
✅ create(data) - Nouvelle pièce
✅ update(id, data) - MAJ pièce
✅ delete(id) - Supprimer
✅ stockIn(id, qte) - Entrée stock
✅ stockOut(id, qte) - Sortie stock (alerte si sous minimum)
✅ getLowStock() - Pièces en rupture/alerte
✅ search(term) - Recherche pièces
✅ getByCategorie(cat) - Filtrer catégorie
✅ getStats() - Stats stock (valeur, alertes, ruptures)
```

#### **FactureService** (`factureService.ts`)
```typescript
✅ getAll() - Toutes factures avec jointures
✅ getById(id) - Facture complète
✅ create(data) - Nouvelle facture (génère numéro auto)
✅ update(id, data) - MAJ facture (recalcul TTC auto)
✅ markAsSent(id) - Marquer envoyée
✅ markAsPaid(id, mode) - Marquer payée
✅ cancel(id) - Annuler facture
✅ delete(id) - Supprimer
✅ getByClient(clientId) - Par client
✅ getByStatut(statut) - Filtrer statut
✅ getUnpaid() - Factures impayées
✅ markOverdueFactures() - Auto-marquage retards
✅ getStats() - Stats (CA, impayés, retards)
```

---

### 3. **Hooks React Query** ✅
Fichiers créés dans `src/hooks/` :

#### **useClients.ts**
```typescript
✅ useClients() - Liste complète
✅ useClient(id) - Un client
✅ useClientSearch(term) - Recherche
✅ useClientsByStatut(statut) - Filtrer
✅ useVIPClients(limit) - Top VIP
✅ useClientStats() - Statistiques
✅ useCreateClient() - Mutation création
✅ useUpdateClient() - Mutation MAJ
✅ useDeleteClient() - Mutation suppression
```

#### **useInterventions.ts**
```typescript
✅ useInterventions() - Liste complète
✅ useIntervention(id) - Une intervention
✅ useInterventionsByClient(clientId) - Par client
✅ useInterventionsByStatut(statut) - Filtrer
✅ useInterventionStats() - Statistiques
✅ useCreateIntervention() - Mutation création
✅ useUpdateIntervention() - Mutation MAJ
✅ useStartIntervention() - Mutation démarrage
✅ useCompleteIntervention() - Mutation fin
✅ useDeleteIntervention() - Mutation suppression
```

**Features hooks :**
- ✅ Cache intelligent React Query (30s clients, 1min stats)
- ✅ Invalidation auto après mutations
- ✅ Loading/Error states gérés
- ✅ TypeScript strict avec types Supabase

---

### 4. **Pages React Connectées** ✅

#### **Page Clients** (`src/pages/Clients.tsx`) ✅
```typescript
✅ Hook useClients() intégré
✅ Loading spinner pendant fetch
✅ Gestion erreurs avec message explicite
✅ Adaptation format Supabase → UI existante
✅ Mutations create/update/delete disponibles
✅ Recherche et filtres conservés
```

#### **Page Dashboard** (`src/pages/Dashboard.tsx`) ✅
```typescript
✅ Hook useClientStats() intégré
✅ Hook useInterventionStats() intégré
✅ Stats temps réel Supabase :
  - Clients actifs (total + VIP)
  - Interventions en cours/terminées/total
  - CA total + CA mois
  - Alertes interventions en attente
✅ Loading state global
```

---

## 🎯 CE QU'IL RESTE À FAIRE

### **ÉTAPE FINALE : Appliquer le schéma SQL dans Supabase**

#### **Option A : Via Dashboard Supabase (Recommandé)**
1. Va sur https://app.supabase.com
2. Ouvre ton projet `wxkxxikbnmhljwnhxgot`
3. Menu **SQL Editor** (icône 📝)
4. **New Query**
5. Copie le contenu de `supabase/schema.sql`
6. **Run** (ou Ctrl+Enter)
7. Attends 5-10 secondes
8. Vérifie dans **Table Editor** que les tables apparaissent

#### **Option B : Via CLI Supabase**
```bash
# Installer Supabase CLI
npm install -g supabase

# Login
supabase login

# Lier projet
supabase link --project-ref wxkxxikbnmhljwnhxgot

# Appliquer schéma
supabase db push
```

---

## 🔥 APRÈS APPLICATION SCHÉMA

### **Test Connexion**
```bash
# Démarrer app
npm run dev

# Ouvrir http://localhost:5173
# Page Clients devrait afficher les 3 clients démo
# Dashboard devrait afficher les stats réelles
```

### **Vérifications Console**
Tu verras dans console navigateur :
```
🔄 ClientService.getAll - Récupération clients...
✅ 3 clients récupérés
📊 ClientService.getStats - Calcul statistiques...
✅ Stats clients calculées: {total: 3, vip: 1, ...}
```

### **Si Erreur "relation does not exist"**
➜ Le schéma SQL n'a pas été appliqué
➜ Retour à l'Option A ci-dessus

---

## 📊 DONNÉES TEST INCLUSES

### **3 Clients Démo**
```sql
1. Dupont Jean - VIP - 0612345678 - Rennes - CA: 1250€ - 5 interventions
2. Martin Sophie - Intéressant - 0698765432 - Nantes - CA: 450€ - 2 interventions
3. Durand Pierre - Commun - 0623456789 - Brest - CA: 180€ - 1 intervention
```

### **7 Templates Messages**
Basés sur analyse 8,836 SMS réels :
```
✅ COORDONNEES_ENVOI - Demande coordonnées + IBAN
✅ REPARATION_TERMINEE - Confirmation fin réparation
✅ MESSAGE_FERMETURE - Message auto fermeture
✅ COLIS_EXPEDIE - Notification envoi + tracking
✅ DEMANDE_DIAGNOSTIC - Validation devis
✅ IBAN_PAIEMENT - Demande paiement
✅ MESSAGE_PERSONNALISE - Template libre
```

---

## 🛠️ PROCHAINES ÉTAPES DÉVELOPPEMENT

### **Connexions Restantes**
- [ ] Page Réparations → `useInterventions()`
- [ ] Page Stock → Créer hooks useStock
- [ ] Page Factures → Créer hooks useFactures
- [ ] Page SMS → Intégrer templates_messages

### **Fonctionnalités Avancées**
- [ ] Upload photos interventions
- [ ] Export PDF factures
- [ ] Envoi SMS via API (Twilio/etc)
- [ ] Notifications Realtime Supabase
- [ ] Import/Export Excel

---

## 📝 LOGS & DEBUG

### **Console Services**
Tous les services loggent automatiquement :
```typescript
console.log('🔄 Action en cours...')
console.log('✅ Succès')
console.error('❌ Erreur détaillée')
console.warn('⚠️  Alerte')
```

### **Activer Debug React Query**
```typescript
// src/App.tsx
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});
```

---

## ✅ RÉSUMÉ

**✅ Schéma SQL complet** - 9 tables, RLS, triggers, vues, indexes
**✅ 4 Services CRUD** - clientService, interventionService, stockService, factureService
**✅ Hooks React Query** - useClients, useInterventions avec cache intelligent
**✅ Pages connectées** - Clients et Dashboard affichent données réelles
**✅ TypeScript strict** - Types Supabase → UI
**✅ Logs console** - Traçabilité complète

**⚠️ ACTION REQUISE : Appliquer `supabase/schema.sql` dans Dashboard Supabase**

Après ça, l'app affichera les vraies données de la base ! 🚀
