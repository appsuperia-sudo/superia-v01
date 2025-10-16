# 📚 SUPERIA - Documentation API Complète

**Version:** 1.0.0
**Date:** Octobre 2025
**Backend:** Supabase PostgreSQL + Edge Functions
**AI:** Perplexity Pro API

---

## 🎯 Table des Matières

1. [Vue d'ensemble](#vue-densemble)
2. [Authentication](#authentication)
3. [Services Backend](#services-backend)
4. [API Perplexity](#api-perplexity)
5. [Base de Données Supabase](#base-de-données)
6. [Exemples d'utilisation](#exemples-dutilisation)
7. [Gestion d'erreurs](#gestion-derreurs)

---

## Vue d'ensemble

SUPERIA expose plusieurs services backend TypeScript pour gérer:
- 👥 **Clients** - Gestion clients (commun, intéressant, VIP, négatif)
- 🔧 **Interventions** - Réparations COM2000
- 💰 **Factures** - Facturation et paiements
- 📦 **Stock** - Inventaire pièces détachées
- 📅 **Planning** - Calendrier RDV
- 💬 **SMS** - Communications clients
- 🤖 **IA Perplexity** - Intelligence artificielle

### Architecture

```
┌─────────────────────────────────────┐
│     React Frontend (Vite + TS)      │
├─────────────────────────────────────┤
│     Services Layer (7 services)     │
├─────────────────────────────────────┤
│   Supabase Client (PostgreSQL)      │
└─────────────────────────────────────┘
         ↓                    ↓
    PostgreSQL         Perplexity Pro API
```

---

## Authentication

### Authentification Supabase

```typescript
import { supabase } from '@/integrations/supabase/client';

// Login
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'user@example.com',
  password: 'password123',
});

// Logout
await supabase.auth.signOut();

// Get current user
const { data: { user } } = await supabase.auth.getUser();

// Session persistante (localStorage)
// Auto-refresh tokens activé
```

### Protected Routes

```typescript
import { ProtectedRoute } from '@/components/ProtectedRoute';

<Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
  <Route index element={<Dashboard />} />
  // ...
</Route>
```

---

## Services Backend

### 1. 👥 Client Service

**Fichier:** `src/services/clientService.ts`

#### `getClients()`

Récupère tous les clients avec stats.

```typescript
import { clientService } from '@/services';

const clients = await clientService.getClients();
// Retourne: Client[]
```

**Réponse:**
```json
[
  {
    "id": "uuid",
    "nom": "Dupont",
    "prenom": "Jean",
    "telephone": "0612345678",
    "email": "jean@example.com",
    "statut": "vip",
    "vehicule_marque": "Peugeot",
    "vehicule_modele": "308",
    "ca_total": 1250.50,
    "nombre_interventions": 5,
    "derniere_intervention": "2025-10-01T10:00:00Z"
  }
]
```

#### `getClientById(id: string)`

Récupère un client par ID avec interventions et factures.

```typescript
const client = await clientService.getClientById('uuid-here');
```

#### `createClient(data: CreateClientData)`

Crée un nouveau client.

```typescript
const newClient = await clientService.createClient({
  nom: 'Martin',
  prenom: 'Sophie',
  telephone: '0623456789',
  email: 'sophie@example.com',
  statut: 'commun',
  vehicule_marque: 'Citroën',
  vehicule_modele: 'C3',
});
```

#### `updateClient(id: string, data: UpdateClientData)`

Met à jour un client existant.

```typescript
await clientService.updateClient('uuid', {
  statut: 'vip',
  notes: 'Client fidèle - Bon payeur',
});
```

#### `deleteClient(id: string)`

Supprime un client (soft delete recommandé).

```typescript
await clientService.deleteClient('uuid');
```

#### Statistiques Clients

```typescript
// Nombre total clients
const { count } = await supabase.from('clients').select('*', { count: 'exact', head: true });

// Clients VIP
const vipClients = await supabase
  .from('clients')
  .select('*')
  .eq('statut', 'vip');

// Clients à risque (>90j sans intervention)
const atRisk = await supabase
  .from('clients')
  .select('*')
  .lt('derniere_intervention', new Date(Date.now() - 90 * 24 * 60 * 60 * 1000));
```

---

### 2. 🔧 Intervention Service

**Fichier:** `src/services/interventionService.ts`

#### `getInterventions()`

Récupère toutes les interventions.

```typescript
const interventions = await interventionService.getInterventions();
```

**Réponse:**
```json
[
  {
    "id": "uuid",
    "numero_intervention": "INT-2025-0001",
    "client_id": "uuid-client",
    "reference_commodo": "COM2000-PSA-001",
    "type_intervention": "Réparation électronique",
    "statut": "en_cours",
    "priorite": "normale",
    "probleme_reporte": "Problème airbag - voyant allumé",
    "diagnostic": "Circuit airbag défaillant",
    "prix_estime": 180.00,
    "prix_final": 175.00,
    "date_reception": "2025-10-01T09:00:00Z"
  }
]
```

#### Statuts Intervention

```typescript
type StatutIntervention =
  | 'recu'              // Reçu
  | 'diagnostic'        // En diagnostic
  | 'commande_pieces'   // Pièces commandées
  | 'en_cours'          // Réparation en cours
  | 'termine'           // Terminé
  | 'livre'             // Livré au client
  | 'facture';          // Facturé

type PrioriteIntervention = 'normale' | 'urgente' | 'express';
```

#### `createIntervention(data)`

Crée une nouvelle intervention.

```typescript
const intervention = await interventionService.createIntervention({
  client_id: 'uuid',
  reference_commodo: 'COM2000-XXX',
  type_intervention: 'Réparation électronique',
  probleme_reporte: 'Voyant ESP allumé',
  priorite: 'normale',
  statut: 'recu',
  prix_estime: 150,
});
```

#### `updateInterventionStatus(id, statut)`

Met à jour le statut d'une intervention.

```typescript
await interventionService.updateInterventionStatus('uuid', 'termine');
```

---

### 3. 💰 Facture Service

**Fichier:** `src/services/factureService.ts`

#### `getFactures()`

Récupère toutes les factures.

```typescript
const factures = await factureService.getFactures();
```

**Réponse:**
```json
[
  {
    "id": "uuid",
    "numero": "FAC-2025-0001",
    "client_id": "uuid",
    "intervention_id": "uuid",
    "montant_ht": 150.00,
    "taux_tva": 20,
    "montant_ttc": 180.00,
    "statut": "payee",
    "date_emission": "2025-10-01T00:00:00Z",
    "date_echeance": "2025-10-31T00:00:00Z",
    "date_paiement": "2025-10-15T00:00:00Z",
    "mode_paiement": "carte"
  }
]
```

#### Statuts Facture

```typescript
type StatutFacture =
  | 'brouillon'   // Brouillon (non envoyée)
  | 'envoyee'     // Envoyée au client
  | 'payee'       // Payée
  | 'en_retard'   // En retard
  | 'annulee';    // Annulée
```

#### `createFacture(data)`

Crée une nouvelle facture.

```typescript
const facture = await factureService.createFacture({
  client_id: 'uuid',
  intervention_id: 'uuid',
  montant_ht: 150,
  taux_tva: 20,
  montant_ttc: 180,
  date_emission: new Date(),
  date_echeance: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // +30j
  statut: 'brouillon',
});
```

#### `generateFactureNumber()`

Génère un numéro de facture unique.

```typescript
const numero = await factureService.generateFactureNumber();
// Retourne: "FAC-2025-0042"
```

#### Génération PDF

```typescript
import { generateFacturePDF } from '@/utils/pdfGenerator';

const pdfBlob = await generateFacturePDF(facture, client);
// Retourne: Blob (PDF)
```

---

### 4. 📦 Stock Service

**Fichier:** `src/services/stockService.ts`

#### `getStock()`

Récupère l'inventaire complet.

```typescript
const stock = await stockService.getStock();
```

**Réponse:**
```json
[
  {
    "id": "uuid",
    "reference": "COM2K-AIRBAG-001",
    "nom": "Circuit airbag COM2000",
    "description": "Circuit complet airbag compatible Peugeot/Citroën",
    "categorie": "Circuits électroniques",
    "marques_compatibles": ["Peugeot", "Citroën", "DS"],
    "modeles_compatibles": ["308", "C4", "DS3"],
    "prix_achat": 45.00,
    "prix_vente": 89.00,
    "stock_actuel": 12,
    "stock_minimum": 5,
    "fournisseur": "PSA Parts",
    "emplacement": "Étagère A3"
  }
]
```

#### `getPiecesAlerte()`

Récupère pièces en rupture ou stock faible.

```typescript
const alertes = await stockService.getPiecesAlerte();
// Retourne pièces où stock_actuel <= stock_minimum
```

#### `updateStock(id, quantite)`

Met à jour le stock d'une pièce.

```typescript
await stockService.updateStock('uuid', 15);
```

#### `addPiece(data)`

Ajoute une nouvelle pièce à l'inventaire.

```typescript
const piece = await stockService.addPiece({
  reference: 'COM2K-ESP-001',
  nom: 'Module ESP',
  categorie: 'Électronique',
  prix_achat: 80,
  prix_vente: 150,
  stock_actuel: 10,
  stock_minimum: 3,
});
```

---

## API Perplexity

### Service Perplexity

**Fichier:** `src/services/perplexityService.ts`
**Budget:** 5€/mois
**Monitoring:** Automatique avec alertes

#### Configuration

```typescript
// .env
VITE_PERPLEXITY_API_KEY=pplx-xxxxxxxxxxxxx
```

#### Modèles Disponibles

```typescript
const PERPLEXITY_MODELS = {
  SONAR_LARGE: 'llama-3.1-sonar-large-128k-online',   // 0.001€/1M tokens
  SONAR_SMALL: 'llama-3.1-sonar-small-128k-online',   // 0.0002€/1M tokens
  SONAR_HUGE: 'llama-3.1-sonar-huge-128k-online',     // 0.005€/1M tokens
  LLAMA_70B: 'llama-3.1-70b-instruct',                // 0.001€/1M tokens (offline)
  LLAMA_8B: 'llama-3.1-8b-instruct',                  // 0.0001€/1M tokens (offline)
};
```

#### `chat(messages, model, options)`

Chat IA avec cache 24h.

```typescript
import { perplexityService, PERPLEXITY_MODELS } from '@/services/perplexityService';

const response = await perplexityService.chat([
  { role: 'system', content: 'Tu es un expert en électronique automobile.' },
  { role: 'user', content: 'Comment tester un airbag COM2000?' },
], PERPLEXITY_MODELS.SONAR_LARGE, {
  useCache: true,      // Cache 24h (défaut)
  cacheTTL: 86400000,  // 24h en ms
  temperature: 0.7,
  maxTokens: 2000,
});

console.log(response); // Réponse texte
```

#### `analyzeProbleme(probleme, vehicule)`

Diagnostic automatique problème COM2000.

```typescript
const diagnostic = await perplexityService.analyzeProbleme(
  'Voyant airbag allumé en permanence',
  { marque: 'Peugeot', modele: '308', annee: 2015 }
);

// Retourne:
{
  diagnostic: "Circuit airbag défaillant - Problème capteur volant",
  gravite: "simple",
  piecesProbables: ["Circuit airbag", "Nappe volant"],
  dureeEstimee: 2.5,  // heures
  conseils: ["Vérifier continuité circuit", "Tester nappe volant"]
}
```

#### `suggestPricing(intervention)`

Tarification intelligente automatique.

```typescript
const pricing = await perplexityService.suggestPricing({
  type: 'Réparation COM2000',
  dureeEstimee: 2.5,
  piecesCout: 150,
  difficulte: 'moyen',
});

// Retourne:
{
  prixRecommande: 325,
  fourchetteBasse: 280,
  fourchetteHaute: 370,
  justification: "Prix basé sur 2.5h MO (150€) + pièces (150€) + marge 8%",
  margeEstimee: 25,
}
```

#### `optimizeInventory(stockData)`

Optimisation stock intelligente.

```typescript
const optimization = await perplexityService.optimizeInventory(stockData);

// Retourne:
{
  recommandations: [
    {
      piece: "Circuit airbag",
      action: "commander",  // ou "surveiller", "ok"
      quantite: 10,
      urgence: "high",
      justification: "Stock actuel: 2, demande moyenne: 5/mois"
    }
  ],
  coutTotal: 450,
  economiesPotentielles: 120,
}
```

#### `predictClientChurn(clientData)`

Prédiction risque perte client.

```typescript
const prediction = await perplexityService.predictClientChurn({
  id: 'uuid',
  derniereIntervention: '2024-06-01',
  caTotal: 850,
  nombreInterventions: 3,
});

// Retourne:
{
  risqueChurn: 75,  // % (0-100)
  raisons: [
    "Aucune intervention depuis 120 jours",
    "Fréquence en baisse (1 intervention/an vs 2 avant)"
  ],
  actionsRecommandees: [
    "Envoyer SMS offre entretien",
    "Appel commercial personnalisé"
  ]
}
```

#### Monitoring Budget

```typescript
import { apiMonitoring } from '@/services/apiMonitoringService';

// Vérifier budget avant appel
if (!apiMonitoring.canMakeApiCall()) {
  throw new Error('Budget API épuisé');
}

// Stats consommation
const stats = apiMonitoring.getStats();
console.log(`Budget utilisé: ${stats.budgetUsagePercent.toFixed(1)}%`);
console.log(`Coût mois: ${stats.monthlyCost.toFixed(2)}€ / 5.00€`);
console.log(`Cache hit rate: ${stats.cacheHitRate.toFixed(1)}%`);

// Alertes actives
const alerts = apiMonitoring.getAlerts();
alerts.forEach(alert => console.warn(alert.message));
```

---

## Base de Données

### Tables Supabase

#### Clients

```sql
TABLE clients (
  id UUID PRIMARY KEY,
  nom VARCHAR(255) NOT NULL,
  prenom VARCHAR(255),
  telephone VARCHAR(20) NOT NULL UNIQUE,
  email VARCHAR(255),
  statut VARCHAR(20) CHECK (statut IN ('commun', 'interessant', 'vip', 'negatif')),
  vehicule_marque VARCHAR(50),
  vehicule_modele VARCHAR(100),
  ca_total DECIMAL(10,2) DEFAULT 0,
  nombre_interventions INTEGER DEFAULT 0,
  derniere_intervention TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### Interventions

```sql
TABLE interventions (
  id UUID PRIMARY KEY,
  numero_intervention VARCHAR(20) UNIQUE NOT NULL,
  client_id UUID REFERENCES clients(id),
  reference_commodo VARCHAR(50),
  type_intervention VARCHAR(50) NOT NULL,
  statut VARCHAR(20),
  priorite VARCHAR(10),
  probleme_reporte TEXT NOT NULL,
  diagnostic TEXT,
  prix_estime DECIMAL(8,2),
  prix_final DECIMAL(8,2),
  date_reception TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### Factures

```sql
TABLE factures (
  id UUID PRIMARY KEY,
  numero VARCHAR(20) UNIQUE NOT NULL,
  client_id UUID REFERENCES clients(id),
  intervention_id UUID REFERENCES interventions(id),
  montant_ht DECIMAL(10,2) NOT NULL,
  taux_tva DECIMAL(5,2) DEFAULT 20,
  montant_ttc DECIMAL(10,2) NOT NULL,
  statut VARCHAR(20),
  date_emission DATE NOT NULL,
  date_echeance DATE NOT NULL,
  date_paiement DATE,
  mode_paiement VARCHAR(20),
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### Pièces (Stock)

```sql
TABLE pieces (
  id UUID PRIMARY KEY,
  reference VARCHAR(100) UNIQUE NOT NULL,
  nom VARCHAR(255) NOT NULL,
  categorie VARCHAR(100),
  marques_compatibles TEXT[],
  prix_achat DECIMAL(8,2),
  prix_vente DECIMAL(8,2) NOT NULL,
  stock_actuel INTEGER DEFAULT 0,
  stock_minimum INTEGER DEFAULT 5,
  fournisseur VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW()
);
```

### Hooks React Query

#### useClients()

```typescript
import { useClients } from '@/hooks/useClients';

const { data: clients, isLoading, error } = useClients();
```

#### useInterventions()

```typescript
import { useInterventions } from '@/hooks/useInterventions';

const { data: interventions, isLoading } = useInterventions();
```

#### useStock()

```typescript
import { useStock } from '@/hooks/useStock';

const { data: stock, isLoading } = useStock();
```

---

## Exemples d'utilisation

### Créer un client avec intervention

```typescript
// 1. Créer client
const client = await clientService.createClient({
  nom: 'Dupont',
  prenom: 'Marie',
  telephone: '0612345678',
  email: 'marie@example.com',
  vehicule_marque: 'Peugeot',
  vehicule_modele: '308',
  statut: 'commun',
});

// 2. Utiliser IA pour analyser problème
const diagnostic = await perplexityService.analyzeProbleme(
  'Problème ESP voyant allumé',
  { marque: 'Peugeot', modele: '308', annee: 2015 }
);

// 3. Créer intervention avec diagnostic IA
const intervention = await interventionService.createIntervention({
  client_id: client.id,
  reference_commodo: 'COM2K-ESP-001',
  type_intervention: 'Réparation électronique',
  probleme_reporte: 'Problème ESP voyant allumé',
  diagnostic: diagnostic.diagnostic,
  prix_estime: diagnostic.dureeEstimee * 60 + 100, // MO + pièces
  statut: 'recu',
  priorite: diagnostic.gravite === 'complexe' ? 'urgente' : 'normale',
});

// 4. Générer facture avec tarif IA
const pricing = await perplexityService.suggestPricing({
  type: 'Réparation COM2000',
  dureeEstimee: diagnostic.dureeEstimee,
  piecesCout: 100,
  difficulte: 'moyen',
});

const facture = await factureService.createFacture({
  client_id: client.id,
  intervention_id: intervention.id,
  montant_ht: pricing.prixRecommande / 1.2,
  taux_tva: 20,
  montant_ttc: pricing.prixRecommande,
  date_emission: new Date(),
  date_echeance: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  statut: 'brouillon',
});
```

### Optimiser stock automatiquement

```typescript
// 1. Récupérer stock
const stock = await stockService.getStock();

// 2. Analyser avec IA
const optimization = await perplexityService.optimizeInventory(stock);

// 3. Appliquer recommandations
for (const reco of optimization.recommandations) {
  if (reco.action === 'commander') {
    console.log(`Commander ${reco.quantite}x ${reco.piece}`);
    // Créer bon de commande...
  }
}
```

### Détecter clients à risque

```typescript
// 1. Récupérer tous clients
const clients = await clientService.getClients();

// 2. Analyser churn avec IA
const atRiskClients = [];

for (const client of clients) {
  if (client.derniere_intervention) {
    const daysSince = Math.floor(
      (Date.now() - new Date(client.derniere_intervention).getTime()) / (24 * 60 * 60 * 1000)
    );

    if (daysSince > 90) {
      const prediction = await perplexityService.predictClientChurn(client);

      if (prediction.risqueChurn > 50) {
        atRiskClients.push({
          client,
          risque: prediction.risqueChurn,
          actions: prediction.actionsRecommandees,
        });
      }
    }
  }
}

console.log(`${atRiskClients.length} clients à risque détectés`);
```

---

## Gestion d'erreurs

### Supabase Errors

```typescript
try {
  const { data, error } = await supabase.from('clients').select('*');

  if (error) throw error;

  return data;
} catch (error) {
  console.error('Erreur Supabase:', error);

  if (error.code === '23505') {
    // Duplicate key
    throw new Error('Client déjà existant');
  }

  if (error.code === 'PGRST116') {
    // Unauthorized
    throw new Error('Non autorisé');
  }

  throw error;
}
```

### Perplexity API Errors

```typescript
try {
  const response = await perplexityService.chat(messages);
  return response;
} catch (error) {
  if (error.message.includes('Budget API dépassé')) {
    // Budget épuisé - utiliser cache ou attendre
    console.warn('⚠️ Budget API Perplexity épuisé ce mois');
    return 'Service IA temporairement indisponible. Réessayez demain.';
  }

  if (error.message.includes('429')) {
    // Rate limit
    await new Promise(r => setTimeout(r, 2000));
    return perplexityService.chat(messages); // Retry
  }

  throw error;
}
```

### Network Errors

```typescript
try {
  const data = await fetchData();
  return data;
} catch (error) {
  if (!navigator.onLine) {
    throw new Error('Pas de connexion internet');
  }

  if (error.name === 'AbortError') {
    throw new Error('Requête annulée (timeout)');
  }

  throw error;
}
```

---

## 🔐 Sécurité

### Row Level Security (RLS)

Toutes les tables Supabase ont RLS activé:

```sql
-- Exemple: Clients accessibles uniquement par utilisateur authentifié
CREATE POLICY "Users can view their own clients"
  ON clients FOR SELECT
  USING (auth.uid() IS NOT NULL);
```

### API Keys

**⚠️ IMPORTANT:** Ne jamais commiter les clés dans Git!

```bash
# .env (ignoré par git)
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJxxx...
VITE_PERPLEXITY_API_KEY=pplx-xxx...
```

### Rate Limiting

- Perplexity: 10 requêtes/seconde (service)
- Budget: 5€/mois strict avec blocage à 95%
- Cache: 24h pour minimiser appels API

---

## 📊 Monitoring

### Dashboard API Budget

Accessible dans **Settings → 💸 API Budget**

Affiche:
- Utilisation budget (% et €)
- Nombre d'appels ce mois
- Cache hit rate
- Coûts par modèle
- Projection fin de mois
- Alertes budget automatiques

### Logs

```typescript
// Activer logs détaillés
localStorage.setItem('DEBUG', 'true');

// Tous les services loguent automatiquement
console.log('🤖 Perplexity - Requête:', ...);
console.log('✅ Perplexity réponse:', ...);
console.log('📊 Tokens utilisés:', ...);
```

---

## 🚀 Performance

### Caching Strategy

1. **React Query** - Cache données Supabase (5min)
2. **Perplexity Cache** - Cache réponses IA (24h)
3. **Browser Cache** - Assets statiques
4. **Service Worker** - PWA offline (bientôt)

### Optimisations

- Lazy loading pages
- Code splitting automatique (Vite)
- Suspense boundaries
- Virtualization listes longues
- Debouncing recherches

---

## 📞 Support

### Ressources

- 📁 Code source: `/src/services/`
- 📄 Types: `/src/types/superia.ts`
- 🗄️ Base: `/supabase/schema.sql`
- 🤖 Perplexity: https://docs.perplexity.ai

### Debugging

```bash
# Mode développement
npm run dev

# Tests unitaires
npm test

# Build production
npm run build

# Preview build
npm run preview
```

---

**Fin de la documentation API** ✅
*Version 1.0.0 - Octobre 2025*
