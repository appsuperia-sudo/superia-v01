# 📞 SYSTÈME COMPLET DÉTECTION TÉLÉPHONE

**Date:** 2025-10-08
**Migrations:** 010 + 011
**Status:** ✅ Inclus dans EXECUTE_ALL_MIGRATIONS_FIXED.sql

---

## 🎯 VUE D'ENSEMBLE

Système ultra-complet de détection et classification automatique des numéros de téléphone avec:
- ✅ Détection type (portable/fixe/international/VoIP/spécial)
- ✅ Détection pays (15+ pays supportés)
- ✅ Détection région France (5 zones géographiques)
- ✅ Détection numéros spéciaux 08 (gratuit/payant/surtaxé)
- ✅ Formatage intelligent
- ✅ Trigger automatique
- ✅ Vues statistiques enrichies

---

## 📊 COLONNES AJOUTÉES À `clients`

| Colonne | Type | Description | Exemple |
|---------|------|-------------|---------|
| `telephone_type` | VARCHAR(20) | Type téléphone | 'portable', 'fixe géographique', 'numéro spécial', 'internet (VoIP)', 'international' |
| `telephone_pays` | VARCHAR(50) | Nom du pays | 'France', 'Belgique', 'Maroc' |
| `telephone_pays_code` | VARCHAR(5) | Code ISO pays | 'FR', 'BE', 'MA' |
| `telephone_region` | VARCHAR(50) | Région France | 'Île-de-France', 'Sud-Est', 'Mobile' |
| `telephone_region_code` | VARCHAR(10) | Code région | 'IDF', 'SE', 'MOBILE' |
| `telephone_type_special` | VARCHAR(30) | Type spécial 08 | 'Gratuit (Numéro vert)', 'Surtaxé (0,15€/min)' |

---

## 🗺️ RÉGIONS GÉOGRAPHIQUES FRANCE

### Fixes géographiques (01-05)

| Indicatif | Région | Code | Zone couverte |
|-----------|--------|------|---------------|
| **01** | Île-de-France | IDF | Paris + région parisienne |
| **02** | Nord-Ouest | NO | Bretagne, Normandie, Pays de la Loire |
| **03** | Nord-Est | NE | Hauts-de-France, Grand Est |
| **04** | Sud-Est | SE | Auvergne-Rhône-Alpes, PACA, Corse |
| **05** | Sud-Ouest | SO | Nouvelle-Aquitaine, Occitanie |

### Mobiles (06-07)

| Indicatif | Type | Code | Description |
|-----------|------|------|-------------|
| **06** | Mobile | MOBILE | Portables (non géolocalisés) |
| **07** | Mobile | MOBILE | Portables (non géolocalisés) |

### Spéciaux (08-09)

| Indicatif | Type | Code | Description |
|-----------|------|------|-------------|
| **08** | Numéro spécial | SPECIAL | À valeur ajoutée (voir détails ci-dessous) |
| **09** | Internet/VoIP | VOIP | Non géographique, utilisé par FAI + entreprises nationales |

---

## ⚠️ NUMÉROS SPÉCIAUX 08 - TARIFICATION

### Classification complète 08XX

| Plage | Type | Tarification | Description |
|-------|------|--------------|-------------|
| **0800-0805** | Gratuit (Numéro vert) | Gratuit | Appel gratuit depuis fixe et mobile |
| **0806-0809** | Banalisé | Prix appel normal | Tarif appel normal |
| **0810-0819** | Numéro azur | Prix appel normal | Tarif appel normal |
| **0820-0829** | Numéro indigo | 0,06€/min | Tarif modéré |
| **0830-0849** | Surtaxé modéré | 0,06-0,15€/min | Légèrement surtaxé |
| **0850-0859** | Surtaxé | 0,15€/min | Surtaxé |
| **0860-0869** | Surtaxé élevé | 0,15-0,30€/min | Fortement surtaxé |
| **0870-0879** | Surtaxé très élevé | 0,30€/min | Très fortement surtaxé |
| **0880-0889** | Tarification spéciale | Variable | Tarification spéciale |
| **0890-0899** | Audiotel | Très surtaxé | Audiotel (services vocaux premium) |

**💡 Utilité:** Permet d'alerter l'utilisateur avant d'appeler un numéro surtaxé.

---

## 🌍 PAYS SUPPORTÉS (15+)

| Pays | Code | Indicatif | Exemple |
|------|------|-----------|---------|
| France | FR | +33 ou 0 | +33 6 12 34 56 78 |
| Belgique | BE | +32 | +32 2 123 45 67 |
| Suisse | CH | +41 | +41 22 123 45 67 |
| Luxembourg | LU | +352 | +352 12 34 56 |
| USA/Canada | US/CA | +1 | +1 212 123 4567 |
| Royaume-Uni | GB | +44 | +44 20 1234 5678 |
| Allemagne | DE | +49 | +49 30 12345678 |
| Espagne | ES | +34 | +34 91 123 45 67 |
| Italie | IT | +39 | +39 06 1234 5678 |
| Portugal | PT | +351 | +351 21 123 4567 |
| Pays-Bas | NL | +31 | +31 20 123 4567 |
| Maroc | MA | +212 | +212 5 12 34 56 78 |
| Algérie | DZ | +213 | +213 21 12 34 56 |
| Tunisie | TN | +216 | +216 71 123 456 |
| Autre | XX | +XXX | Tout autre indicatif |

---

## 📈 VUES STATISTIQUES CRÉÉES

### 1. `clients_by_region` - Clients par région France

```sql
SELECT * FROM clients_by_region;

-- Colonnes retournées:
-- telephone_region, telephone_region_code, total_clients, portables, fixes, pct_enrichis

-- Exemple résultat:
-- Île-de-France | IDF    | 450 | 200 | 250 | 75.5
-- Sud-Est       | SE     | 320 | 150 | 170 | 68.2
-- Nord-Ouest    | NO     | 180 | 90  | 90  | 55.0
```

### 2. `clients_numeros_speciaux` - Numéros spéciaux 08

```sql
SELECT * FROM clients_numeros_speciaux;

-- Colonnes:
-- id, nom, prenom, telephone, telephone_type_special, display_name, created_at

-- Exemple:
-- 123 | Support | Service | 0800 12 34 56 | Gratuit (Numéro vert) | Support Service | 2025-10-08
```

### 3. `france_telephone_stats` - Répartition types France

```sql
SELECT * FROM france_telephone_stats;

-- Colonnes:
-- telephone_type, total, pourcentage

-- Exemple:
-- portable              | 650 | 54.17
-- fixe géographique     | 420 | 35.00
-- internet (VoIP)       | 80  | 6.67
-- numéro spécial        | 50  | 4.17
```

### 4. `france_regions_stats` - Répartition régions

```sql
SELECT * FROM france_regions_stats;

-- Colonnes:
-- telephone_region, telephone_region_code, total_clients, pourcentage, fixes, portables

-- Exemple:
-- Île-de-France  | IDF | 450 | 37.50 | 250 | 200
-- Sud-Est        | SE  | 320 | 26.67 | 170 | 150
```

### 5. `clients_internationaux` - Clients hors France

```sql
SELECT * FROM clients_internationaux;

-- Clients avec numéro international (telephone_pays_code != 'FR')
-- Colonnes: id, nom, prenom, telephone, telephone_type, telephone_pays, telephone_pays_code, display_name
```

### 6. `clients_by_phone_type` - Stats par type + pays

```sql
SELECT * FROM clients_by_phone_type;

-- Statistiques globales par type de téléphone et pays
```

---

## 🔄 TRIGGER AUTOMATIQUE

### Fonctionnement

**À chaque INSERT ou UPDATE de `telephone` sur table `clients` :**

1. ✅ Détecte type (portable/fixe/spécial/VoIP/international)
2. ✅ Détecte pays d'origine (15+ pays)
3. ✅ Si France: détecte région géographique (01-05)
4. ✅ Si numéro 08: détecte type spécial (gratuit/payant/surtaxé)
5. ✅ Remplit automatiquement toutes les colonnes
6. ✅ Logs détaillés dans console Supabase

**Exemple log:**
```
📞 Détection complète: 01 23 45 67 89 - Type: fixe géographique - Région: Île-de-France - Pays: France (FR)
```

```
📞 Détection complète: 0800 12 34 56 - Type: numéro spécial - Région: Numéro spécial - Pays: France (FR)
   ⚠️  Type spécial: Gratuit (Numéro vert)
```

---

## 💻 EXEMPLES REQUÊTES SQL

### Recherches par région

```sql
-- Clients Île-de-France uniquement
SELECT * FROM clients WHERE telephone_region_code = 'IDF' ORDER BY nom;

-- Clients Sud-Est
SELECT * FROM clients WHERE telephone_region_code = 'SE' ORDER BY nom;

-- Tous clients avec fixe géographique
SELECT * FROM clients WHERE telephone_type = 'fixe géographique' ORDER BY telephone_region, nom;
```

### Recherches par type

```sql
-- Tous les portables
SELECT * FROM clients WHERE telephone_type = 'portable' ORDER BY nom;

-- Tous les numéros VoIP (09)
SELECT * FROM clients WHERE telephone_type = 'internet (VoIP)' ORDER BY nom;

-- Numéros spéciaux gratuits
SELECT * FROM clients WHERE telephone_type_special LIKE '%Gratuit%' ORDER BY nom;

-- Numéros surtaxés (alerte avant appel!)
SELECT * FROM clients WHERE telephone_type_special LIKE '%Surtaxé%' ORDER BY nom;
```

### Statistiques

```sql
-- Répartition par région
SELECT telephone_region, COUNT(*) as total
FROM clients
WHERE telephone_region IS NOT NULL
GROUP BY telephone_region
ORDER BY total DESC;

-- Top 3 régions
SELECT * FROM france_regions_stats LIMIT 3;

-- Nombre clients internationaux
SELECT telephone_pays, COUNT(*) as total
FROM clients
WHERE telephone_pays_code != 'FR'
GROUP BY telephone_pays
ORDER BY total DESC;
```

---

## 🎨 UTILISATION UI

### Affichage badges

```tsx
// Badge région
{client.telephone_region_code && (
  <Badge variant="outline">
    {client.telephone_region_code} - {client.telephone_region}
  </Badge>
)}

// Badge type
{client.telephone_type === 'portable' && <Badge>📱 Portable</Badge>}
{client.telephone_type === 'fixe géographique' && <Badge>📞 Fixe</Badge>}
{client.telephone_type === 'internet (VoIP)' && <Badge>🌐 VoIP</Badge>}

// Badge numéro spécial (avec alerte)
{client.telephone_type_special && (
  <Badge variant={client.telephone_type_special.includes('Gratuit') ? 'success' : 'warning'}>
    ⚠️ {client.telephone_type_special}
  </Badge>
)}
```

### Filtres dashboard

```tsx
// Filtre par région
<Select>
  <option value="all">Toutes régions</option>
  <option value="IDF">🏛️ Île-de-France</option>
  <option value="NO">🌊 Nord-Ouest</option>
  <option value="NE">🏭 Nord-Est</option>
  <option value="SE">☀️ Sud-Est</option>
  <option value="SO">🌴 Sud-Ouest</option>
</Select>

// Filtre par type
<Select>
  <option value="all">Tous types</option>
  <option value="portable">📱 Portables</option>
  <option value="fixe">📞 Fixes géographiques</option>
  <option value="voip">🌐 Internet/VoIP</option>
  <option value="special">⚠️ Numéros spéciaux</option>
</Select>
```

### Carte géographique

```tsx
// Carte interactive France avec répartition clients
<FranceMap>
  {regions.map(region => (
    <Region
      key={region.code}
      code={region.code}
      clientCount={region.total_clients}
      color={getHeatMapColor(region.total_clients)}
      onClick={() => filterByRegion(region.code)}
    />
  ))}
</FranceMap>
```

---

## 🧪 TESTS AUTOMATIQUES

Le script exécute des tests automatiques et affiche:

```
🧪 TESTS DÉTECTION ENRICHIE

📍 FIXES GÉOGRAPHIQUES:
  01 23 45 67 89 → Type: fixe géographique, Région: Île-de-France (IDF)
  02 98 12 34 56 → Type: fixe géographique, Région: Nord-Ouest (NO)
  03 80 12 34 56 → Type: fixe géographique, Région: Nord-Est (NE)
  04 91 12 34 56 → Type: fixe géographique, Région: Sud-Est (SE)
  05 56 12 34 56 → Type: fixe géographique, Région: Sud-Ouest (SO)

📱 PORTABLES:
  06 12 34 56 78 → Type: portable, Région: Mobile
  07 98 76 54 32 → Type: portable, Région: Mobile

⚠️  NUMÉROS SPÉCIAUX 08:
  0800 12 34 56 → Type: numéro spécial, Spécial: Gratuit (Numéro vert)
  0820 12 34 56 → Type: numéro spécial, Spécial: Numéro indigo (0,06€/min)
  0890 12 34 56 → Type: numéro spécial, Spécial: Audiotel (très surtaxé)

🌐 INTERNET/VoIP:
  09 75 12 34 56 → Type: internet (VoIP), Région: National (Internet/VoIP)
```

---

## 📊 STATISTIQUES AFFICHÉES

Après migration, affichage automatique:

```
📞 Statistiques France:
  🗺️  Par région:
    - Île-de-France: 450
    - Nord-Ouest: 180
    - Nord-Est: 220
    - Sud-Est: 320
    - Sud-Ouest: 250

  📱 Par type:
    - Portables: 650
    - Fixes géographiques: 420
    - Numéros spéciaux 08: 50
    - Internet/VoIP 09: 80

  ⚠️  Numéros spéciaux détectés:
    - Gratuits: 30
    - Surtaxés: 20
```

---

## 🎯 CAS D'USAGE

### 1. Campagne marketing ciblée

```sql
-- Clients Île-de-France avec portable pour SMS
SELECT nom, prenom, telephone
FROM clients
WHERE telephone_region_code = 'IDF'
  AND telephone_type = 'portable'
ORDER BY nom;
```

### 2. Alertes numéros surtaxés

```sql
-- Détecter contacts avec numéros surtaxés (éviter appels coûteux)
SELECT nom, prenom, telephone, telephone_type_special
FROM clients
WHERE telephone_type_special LIKE '%Surtaxé%'
  OR telephone_type_special LIKE '%Audiotel%'
ORDER BY nom;
```

### 3. Analyse géographique clientèle

```sql
-- Répartition géographique pour ouvrir agence
SELECT
  telephone_region,
  COUNT(*) as nb_clients,
  ROUND(AVG(CASE WHEN telephone_type = 'fixe géographique' THEN 1 ELSE 0 END) * 100, 2) as pct_fixes
FROM clients
WHERE telephone_region_code IN ('IDF', 'SE', 'SO', 'NO', 'NE')
GROUP BY telephone_region
ORDER BY nb_clients DESC;
```

### 4. Clients internationaux

```sql
-- Export clients internationaux pour facturation internationale
SELECT
  nom,
  prenom,
  telephone,
  telephone_pays,
  telephone_pays_code,
  format_telephone(telephone, 'international') as tel_intl
FROM clients_internationaux
ORDER BY telephone_pays, nom;
```

---

## ⚙️ FONCTIONS DISPONIBLES

### 1. `detect_telephone_type_enriched(telephone)`

```sql
SELECT detect_telephone_type_enriched('01 23 45 67 89');
-- Retourne: 'fixe géographique'

SELECT detect_telephone_type_enriched('06 12 34 56 78');
-- Retourne: 'portable'
```

### 2. `detect_telephone_region(telephone)`

```sql
SELECT * FROM detect_telephone_region('01 23 45 67 89');
-- Retourne: region='Île-de-France', region_code='IDF'
```

### 3. `detect_telephone_type_special(telephone)`

```sql
SELECT detect_telephone_type_special('0800 12 34 56');
-- Retourne: 'Gratuit (Numéro vert)'

SELECT detect_telephone_type_special('0890 12 34 56');
-- Retourne: 'Audiotel (très surtaxé)'
```

### 4. `detect_telephone_pays(telephone)`

```sql
SELECT * FROM detect_telephone_pays('+32 2 123 45 67');
-- Retourne: pays='Belgique', code_pays='BE'
```

### 5. `format_telephone(telephone, format)`

```sql
SELECT format_telephone('0612345678', 'display');
-- Retourne: '06 12 34 56 78'

SELECT format_telephone('0612345678', 'international');
-- Retourne: '+33612345678'
```

---

## ✅ AVANTAGES

### Pour l'utilisateur

1. **🔍 Filtrage géographique** - Cibler clients par région
2. **⚠️ Alerte coûts** - Éviter numéros surtaxés
3. **📊 Analyse territoire** - Comprendre répartition clientèle
4. **🌍 Vue internationale** - Identifier clients étrangers
5. **📱 Ciblage type** - SMS portables vs appels fixes

### Pour l'application

1. **⚡ Performance** - Index sur région, type, pays
2. **🎯 Précision** - 5 régions + 15+ pays + types 08
3. **🔄 Automatique** - Trigger sur INSERT/UPDATE
4. **📈 Évolutif** - Facile ajout nouveaux pays
5. **🛡️ Robuste** - Fonctions IMMUTABLE (cache PostgreSQL)

---

## 🚀 DÉPLOIEMENT

### Inclus dans script principal

✅ Migrations 010 + 011 **déjà incluses** dans:
- `supabase/EXECUTE_ALL_MIGRATIONS_FIXED.sql`

### Exécution

```
1. Connexion: https://supabase.com/dashboard/project/wxkxxikbnmhljwnhxgot
2. SQL Editor → New query
3. Copier-coller: EXECUTE_ALL_MIGRATIONS_FIXED.sql
4. Run ▶️
5. Vérifier messages:
   ✅ MIGRATION 010 TERMINÉE !
   ✅ MIGRATION 011 TERMINÉE !
```

---

## 📝 RÉSUMÉ

### Ce qui est détecté AUTOMATIQUEMENT

✅ **Type téléphone:** portable, fixe géographique, numéro spécial, internet (VoIP), international
✅ **Pays:** France + 15+ pays internationaux
✅ **Région France:** 5 zones géographiques (01-05)
✅ **Type spécial 08:** gratuit, banalisé, surtaxé (10 catégories)
✅ **Formatage:** display, international, compact

### Colonnes remplies automatiquement (6)

- `telephone_type`
- `telephone_pays`
- `telephone_pays_code`
- `telephone_region`
- `telephone_region_code`
- `telephone_type_special`

### Vues statistiques créées (6)

- `clients_by_region`
- `clients_numeros_speciaux`
- `france_telephone_stats`
- `france_regions_stats`
- `clients_internationaux`
- `clients_by_phone_type`

### Fonctions utilitaires (5)

- `detect_telephone_type_enriched()`
- `detect_telephone_region()`
- `detect_telephone_type_special()`
- `detect_telephone_pays()`
- `format_telephone()`

---

**Version:** 1.1.0
**Migrations:** 010 + 011
**Status:** ✅ Production-Ready
**Pays:** 15+
**Régions France:** 5
**Types spéciaux:** 10 catégories
**Tests:** ✅ Automatiques inclus

