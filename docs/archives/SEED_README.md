# 🌱 Seed Data - Clients Intelligents SUPERIA V1.0

## 🎯 Pourquoi ce script ?

**Problème:** Dashboard ML Anti-Churn est VIDE sur nouvelle installation (0 clients)

**Solution:** Générer 100+ clients fictifs avec **distribution RFM réaliste** pour démo immédiate

---

## ✨ Features du Seed

### Distribution Intelligente (Basée sur données réelles marketing)

```
📊 100 clients générés avec:

✅ 18% Champions (RFM 555, 554, 545)
   → 10-15 interventions, 2000-3500€ CA, actif < 30j

✅ 20% Fidèles (RFM 543, 444, 435)
   → 5-9 interventions, 700-2000€ CA, actif < 60j

✅ 18% Nouveaux (RFM 512, 511, 421)
   → 0-3 interventions, 170-700€ CA, actif < 30j

✅ 10% Besoin Attention (RFM 343, 334)
   → 3-5 interventions, 700-1200€ CA, inactif 60-90j

✅ 15% À Risque (RFM 255, 244, 243) 🟠
   → 5-9 interventions, 1200-2000€ CA, inactif 90-180j

✅ 10% VIP Critiques (RFM 155, 154) 🔴
   → 10+ interventions, 2000-3500€ CA, inactif 180-365j

✅ 10% Hibernation (RFM 232, 231)
   → 2-3 interventions, 400-700€ CA, inactif 90-180j

✅ 5% Perdus (RFM 111, 121)
   → 0-2 interventions, 170-400€ CA, inactif 180-365j
```

### Données Réalistes

**Noms:** 48 prénoms + 48 noms français authentiques
**Téléphones:** Format 06XXXXXXXX valide
**Véhicules:** Peugeot, Citroën, DS, Opel (marques COM2000)
**Modèles:** 208, 308, C3, C4, Corsa, etc.
**Villes:** 24 grandes villes françaises
**CA:** Cohérent avec tarifs COM2000 (170-260€/intervention)

---

## 🚀 Utilisation

### Prérequis

```bash
# Variables env requises dans .env
VITE_SUPABASE_URL="https://xxx.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="xxx"
```

### Exécution

```bash
# Installer dépendances si besoin
npm install tsx --save-dev

# Exécuter seed
npm run seed:clients
```

### Output Attendu

```
🌱 Seed Clients Intelligents - SUPERIA V1.0

📊 Distribution RFM:
   Champions: 18
   Fidèles: 20
   Nouveaux: 18
   Besoin attention: 10
   À risque: 15
   VIP critiques: 10
   Hibernation: 10
   Perdus: 5
   TOTAL: 106 clients

💾 Insertion dans Supabase...
   ✅ Batch 1/3 (50 clients)
   ✅ Batch 2/3 (50 clients)
   ✅ Batch 3/3 (6 clients)

✅ Seed complété avec succès!
🎉 106 clients créés avec distribution RFM réaliste

💡 Prochaine étape: Aller sur /churn-prevention pour voir le dashboard ML

✨ Done!
```

---

## 📊 Résultat Dashboard ML

**Après exécution du seed, le dashboard /churn-prevention affichera:**

### Stats Globales
```
👥 Clients totaux: ~100
🟠 Clients à risque: ~25 (à risque + VIP critiques)
📉 Taux churn: ~10%
💰 LTV moyen: ~1200€
```

### Clients Critiques Détectés
```
🔴 10 VIP critiques (risque 80-95%)
   → "Ne pas perdre" - Clients VIP inactifs depuis 6+ mois

🟠 15 À risque (risque 70-80%)
   → Clients réguliers inactifs depuis 3-6 mois

🟡 10 Besoin attention (risque 50-60%)
   → Clients en déclin, nécessitent relance
```

### Insights IA Générés
```
Pour chaque client à risque (si Perplexity activé):
- 3 insights personnalisés
- SMS auto-généré
- Actions recommandées
```

---

## ⚙️ Configuration Avancée

### Modifier Distribution

Éditer `scripts/seedClients.ts` ligne 135-155 :

```typescript
const distribution = [
  ...Array(20).fill('champion_1'),  // Augmenter champions
  ...Array(5).fill('critical_1'),   // Réduire critiques
  // etc...
];
```

### Changer Paramètres RFM

Éditer mapping dans `rfmToRealValues()` :

```typescript
// Augmenter CA pour segment Monetary 5
const monetaryMap: Record<number, [number, number]> = {
  5: [3000, 5000], // Au lieu de [2000, 3500]
};
```

### Ajouter Noms/Villes

```typescript
const PRENOMS = [
  // Ajouter vos prénoms
  'Alexandre', 'Camille', ...
];

const VILLES = [
  // Ajouter vos villes
  'Toulouse', 'Bordeaux', ...
];
```

---

## 🔄 Ré-exécution

### Nettoyer Base Avant Re-seed

```sql
-- Via Supabase SQL Editor
DELETE FROM clients WHERE notes = 'Client généré automatiquement (seed data)';
```

Puis ré-exécuter:
```bash
npm run seed:clients
```

### Seed Incrémental

Le script peut être exécuté plusieurs fois, il **ajoute** des clients (pas de suppression auto).

---

## 🐛 Troubleshooting

### Erreur: Cannot find module 'tsx'

```bash
npm install --save-dev tsx
```

### Erreur: VITE_SUPABASE_URL is not defined

```bash
# Vérifier .env existe avec les 2 variables:
VITE_SUPABASE_URL="..."
VITE_SUPABASE_PUBLISHABLE_KEY="..."
```

### Erreur: Insert permission denied

```bash
# Vérifier RLS Supabase:
# Table clients → Policies → Activer INSERT pour authenticated users
```

### Dashboard Churn toujours vide après seed

```bash
# Vérifier données insérées:
# Supabase Dashboard → Table Editor → clients
# Doit afficher 100+ clients

# Vérifier colonnes critiques non-null:
# - derniere_intervention
# - nombre_interventions
# - ca_total
```

---

## 📈 Utilisation en Production

### ⚠️ NE PAS exécuter sur base production!

Ce script est pour **DÉMO et DÉVELOPPEMENT uniquement**.

En production:
- Importer vrais clients depuis CSV
- Ou utiliser migration Supabase
- Ou créer manuellement via UI

### Adapter pour Import Production

```typescript
// Lire depuis CSV
import fs from 'fs';
import csv from 'csv-parser';

const clients = [];
fs.createReadStream('clients.csv')
  .pipe(csv())
  .on('data', (row) => clients.push(row))
  .on('end', async () => {
    // Insert clients
  });
```

---

## 🎯 Impact Business

**Avec seed data réaliste:**

✅ Démo dashboard ML immédiate (0 config manuelle)
✅ Tous les segments RFM représentés
✅ Notifications churn déclenchées automatiquement
✅ SMS personnalisés générés pour 25+ clients à risque
✅ ROI dashboard visible instantanément

**Gain temps:** 2h configuration manuelle → 30 secondes seed auto

---

## 📚 Ressources

- **Dashboard ML:** `/churn-prevention`
- **Code source:** `scripts/seedClients.ts`
- **Service RFM:** `src/services/rfmAnalyzer.ts`
- **Types:** `src/types/churn.ts`

---

**🌱 Ready to Seed! Temps d'exécution: ~10 secondes**
