# 📚 Documentation API Services - SUPERIA

## 🎯 Architecture Services

L'application SUPERIA utilise une architecture services pour centraliser la logique métier et les appels API Supabase.

```
src/
├── services/           # Services métier
│   ├── clientService.ts
│   ├── interventionService.ts
│   ├── stockService.ts
│   └── factureService.ts
├── hooks/             # React Query hooks
│   ├── useClients.ts
│   ├── useInterventions.ts
│   ├── useStock.ts
│   └── useFactures.ts
└── integrations/
    └── supabase/
        └── client.ts  # Client Supabase
```

---

## 1️⃣ ClientService

### Import
```typescript
import { clientService } from '@/services/clientService';
import { useClients, useClient, useCreateClient } from '@/hooks/useClients';
```

### Méthodes

#### `getAll(): Promise<Client[]>`
Récupère tous les clients avec leurs stats
```typescript
const clients = await clientService.getAll();
// Retourne: Client[] avec ca_total, nombre_interventions
```

#### `getById(id: string): Promise<Client>`
Récupère un client par ID
```typescript
const client = await clientService.getById('uuid');
```

#### `create(data: CreateClientData): Promise<Client>`
Crée un nouveau client
```typescript
const newClient = await clientService.create({
  nom: 'Dupont',
  prenom: 'Jean',
  telephone: '0612345678',
  statut: 'commun'
});
```

#### `update(id: string, data: UpdateClientData): Promise<Client>`
Met à jour un client
```typescript
const updated = await clientService.update('uuid', {
  statut: 'vip',
  notes: 'Client fidèle'
});
```

#### `delete(id: string): Promise<void>`
Supprime un client
```typescript
await clientService.delete('uuid');
```

#### `search(term: string): Promise<Client[]>`
Recherche full-text
```typescript
const results = await clientService.search('dupont');
```

#### `getPaginated(page, pageSize, search?, statut?): Promise<PaginatedResult>`
Pagination optimisée
```typescript
const { data, count } = await clientService.getPaginated(1, 50, 'dupont', 'vip');
```

#### `getStats(): Promise<ClientStats>`
Statistiques globales
```typescript
const stats = await clientService.getStats();
// { total, vip, interessant, commun, negatif, ca_total }
```

### Hooks React Query

```typescript
// Tous les clients
const { data: clients, isLoading } = useClients();

// Un client
const { data: client } = useClient(id);

// Clients paginés
const { data: paginatedClients } = useClientsPaginated(page, 50, search, statut);

// Créer client
const createClient = useCreateClient();
createClient.mutate(data);

// Mettre à jour
const updateClient = useUpdateClient();
updateClient.mutate({ id, updates });

// Supprimer
const deleteClient = useDeleteClient();
deleteClient.mutate(id);
```

---

## 2️⃣ InterventionService

### Import
```typescript
import { interventionService } from '@/services/interventionService';
import { useInterventions, useCreateIntervention } from '@/hooks/useInterventions';
```

### Méthodes

#### `getAll(): Promise<Intervention[]>`
```typescript
const interventions = await interventionService.getAll();
// Inclut client, vehicule, pieces
```

#### `create(data: CreateInterventionData): Promise<Intervention>`
Crée intervention avec numéro auto
```typescript
const intervention = await interventionService.create({
  client_id: 'uuid',
  probleme_reporte: 'Clignotants HS',
  type_intervention: 'reparation',
  priorite: 'urgente'
});
// Génère: INT-2025-0001
```

#### `start(id: string, technicien: string): Promise<Intervention>`
Démarre intervention
```typescript
await interventionService.start(id, 'Johann');
// Statut: diagnostic → en_cours
// date_debut_travail: NOW()
```

#### `complete(id, diagnostic, solution, prixFinal): Promise<Intervention>`
Termine intervention
```typescript
await interventionService.complete(
  id,
  'Relais défectueux',
  'Remplacement relais',
  125
);
// Statut: en_cours → termine
// date_fin_travail: NOW()
```

#### `addPiece(interventionId, pieceId, quantite, prix): Promise<void>`
Ajoute pièce à intervention
```typescript
await interventionService.addPiece(
  'intervention-uuid',
  'piece-uuid',
  2,
  35.00
);
// Met à jour cout_pieces automatiquement
```

#### `getStats(): Promise<InterventionStats>`
```typescript
const stats = await interventionService.getStats();
// { total, en_cours, terminees, urgentes, ca_total, ca_mois }
```

### Hooks

```typescript
const { data: interventions } = useInterventions();
const { data: intervention } = useIntervention(id);
const { data: stats } = useInterventionStats();

const startIntervention = useStartIntervention();
startIntervention.mutate({ id, technicien: 'Johann' });

const completeIntervention = useCompleteIntervention();
completeIntervention.mutate({ id, diagnostic, solution, prixFinal });
```

---

## 3️⃣ StockService

### Import
```typescript
import { stockService } from '@/services/stockService';
import { useStock, useStockIn, useStockOut } from '@/hooks/useStock';
```

### Méthodes

#### `getAll(): Promise<Piece[]>`
```typescript
const pieces = await stockService.getAll();
```

#### `create(data: CreatePieceData): Promise<Piece>`
```typescript
const piece = await stockService.create({
  reference: 'COM2000-NEUF-001',
  nom: 'Commodo COM2000 Neuf',
  prix_vente: 89.90,
  stock_actuel: 5,
  stock_minimum: 3
});
```

#### `stockIn(id: string, quantite: number): Promise<Piece>`
Entrée stock
```typescript
await stockService.stockIn('uuid', 10);
// stock_actuel += 10
```

#### `stockOut(id: string, quantite: number): Promise<Piece>`
Sortie stock
```typescript
await stockService.stockOut('uuid', 2);
// stock_actuel -= 2
// Alerte si < stock_minimum
```

#### `getLowStock(): Promise<Piece[]>`
Pièces en alerte
```typescript
const alertes = await stockService.getLowStock();
// stock_actuel <= stock_minimum OU stock_actuel = 0
```

#### `getStats(): Promise<StockStats>`
```typescript
const stats = await stockService.getStats();
// { total_pieces, total_quantite, valeur_stock_achat, valeur_stock_vente, pieces_alerte, pieces_rupture }
```

### Hooks

```typescript
const { data: stock } = useStock();
const { data: lowStock } = useLowStock();
const { data: stats } = useStockStats();

const stockIn = useStockIn();
stockIn.mutate({ id: 'uuid', quantite: 10 });

const stockOut = useStockOut();
stockOut.mutate({ id: 'uuid', quantite: 2 });
```

---

## 4️⃣ FactureService

### Import
```typescript
import { factureService } from '@/services/factureService';
import { useFactures, useMarkFactureAsPaid } from '@/hooks/useFactures';
```

### Méthodes

#### `create(data: CreateFactureData): Promise<Facture>`
Crée facture avec numéro auto + calcul TTC
```typescript
const facture = await factureService.create({
  client_id: 'uuid',
  intervention_id: 'uuid',
  montant_ht: 200,
  taux_tva: 20 // Optionnel, défaut 20
});
// Génère: FAC-2025-00001
// Calcule: montant_ttc = 240€
// date_echeance = +30 jours
```

#### `markAsSent(id: string): Promise<Facture>`
```typescript
await factureService.markAsSent('uuid');
// Statut: brouillon → envoyee
```

#### `markAsPaid(id: string, modePaiement): Promise<Facture>`
```typescript
await factureService.markAsPaid('uuid', 'virement');
// Statut: envoyee → payee
// date_paiement: NOW()
// mode_paiement: 'virement'
```

#### `markOverdueFactures(): Promise<Facture[]>`
Auto-détection retards
```typescript
const enRetard = await factureService.markOverdueFactures();
// Factures envoyees avec date_echeance < TODAY
// → statut: en_retard
```

#### `getUnpaid(): Promise<Facture[]>`
Factures impayées
```typescript
const impayees = await factureService.getUnpaid();
// statut IN ('envoyee', 'en_retard')
```

#### `getStats(): Promise<FactureStats>`
```typescript
const stats = await factureService.getStats();
// { total, brouillon, envoyees, payees, en_retard, ca_total, ca_mois, montant_impaye }
```

### Hooks

```typescript
const { data: factures } = useFactures();
const { data: stats } = useFacturesStats();
const { data: impayees } = useFacturesUnpaid();

const markAsSent = useMarkFactureAsSent();
markAsSent.mutate(id);

const markAsPaid = useMarkFactureAsPaid();
markAsPaid.mutate({ id, modePaiement: 'cheque' });
```

---

## 🔧 Utilitaires

### Calcul Tarifs

```typescript
import { calculerTarifIntervention } from '@/utils/tarifCalculator';

const tarif = calculerTarifIntervention({
  anneeVehicule: 2015,
  typeProbleme: 'airbag défaillant', // Détection auto COMPLEXE
  avecIntervention: true,
  avecEnvoi: false
});

// Résultat:
// {
//   tarifBase: 260,
//   coutIntervention: 50,
//   coutEnvoi: 0,
//   total: 310,
//   garantieMois: 12,
//   dureeReparation: 120,
//   typeReparation: 'COMPLEXE',
//   estComplexe: true
// }
```

### Export Données

```typescript
import { exportClients, exportInterventions, exportFactures, exportStock } from '@/utils/exportData';

// Export CSV
exportClients(clients, 'csv');
// → clients_superia_2025-10-03T14-30-00.csv

// Export JSON
exportInterventions(interventions, 'json');
// → interventions_superia_2025-10-03T14-30-00.json
```

---

## 🎨 Composants UI Réutilisables

### Skeleton Loading

```typescript
import {
  SkeletonCard,
  SkeletonList,
  SkeletonTable,
  SkeletonStats,
  SkeletonForm,
  SkeletonDashboard
} from '@/components/ui/skeleton-components';

// Utilisation
{isLoading ? <SkeletonList count={5} /> : <DataList />}
{isLoading ? <SkeletonStats count={4} /> : <StatsCards />}
```

### Timeline Intervention

```typescript
import InterventionTimeline from '@/components/InterventionTimeline';

<InterventionTimeline intervention={intervention} />
// Affiche: Workflow complet 7 statuts avec dates
```

### ErrorBoundary

```typescript
import { ErrorBoundary } from '@/components/ErrorBoundary';

<ErrorBoundary>
  <App />
</ErrorBoundary>

// OU avec fallback custom
<ErrorBoundary fallback={<CustomError />}>
  <Component />
</ErrorBoundary>
```

---

## 📊 Types TypeScript

Tous les types sont exportés depuis les services:

```typescript
import type { Client, CreateClientData } from '@/services/clientService';
import type { Intervention, CreateInterventionData } from '@/services/interventionService';
import type { Piece, CreatePieceData } from '@/services/stockService';
import type { Facture, CreateFactureData } from '@/services/factureService';
```

---

## 🔄 Invalidation Cache React Query

Toutes les mutations invalidatent automatiquement le cache:

```typescript
// Exemple interne dans useCreateClient
const createClient = useMutation({
  mutationFn: (data) => clientService.create(data),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['clients'] });
    // → Re-fetch automatique de useClients()
  }
});
```

---

## 🐛 Console Logs

Tous les services loggent leurs actions:

```
🔄 ClientService.getAll - Récupération clients...
✅ 42 clients récupérés

🔄 InterventionService.create - Création intervention...
✅ Intervention créée: INT-2025-0023

📦 StockService.stockOut - Sortie 2 pièce uuid...
⚠️ ALERTE: Stock pièce Commodo COM2000 sous le minimum (3/5)
✅ Pièce mise à jour

💰 Calcul tarif: { anneeVehicule: 2015, typeProbleme: 'airbag', ... }
✅ Tarif calculé: { total: 310, ... }
```

---

## 📝 Notes Importantes

1. **Tous les services utilisent TanStack Query (React Query)** pour le cache et la synchronisation
2. **Les dates sont au format ISO** (`2025-10-03T14:30:00Z`)
3. **Les prix sont en centimes** (100 = 1€) sauf mention contraire
4. **Les statuts sont en snake_case** (`en_cours`, `termine`, etc.)
5. **Tous les IDs sont des UUIDs** Supabase

---

*Documentation générée automatiquement - SUPERIA V0.1*
*Dernière mise à jour: Octobre 2025*
