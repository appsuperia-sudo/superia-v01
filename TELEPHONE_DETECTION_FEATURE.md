# 📞 DÉTECTION AUTOMATIQUE TYPE TÉLÉPHONE + PAYS

**Date:** 2025-10-08
**Migration:** 010_telephone_type_detection.sql
**Status:** ✅ Ajouté au script EXECUTE_ALL_MIGRATIONS_FIXED.sql

---

## 🎯 FONCTIONNALITÉ

Détection **automatique** du type de téléphone (portable/fixe/international) et du pays d'origine selon le préfixe.

### Règles de détection

#### 📱 Portables France
- **06** XX XX XX XX → Portable
- **07** XX XX XX XX → Portable
- **+336** X XX XX XX XX → Portable
- **+337** X XX XX XX XX → Portable

#### 📞 Fixes France
- **01** XX XX XX XX → Fixe (Île-de-France)
- **02** XX XX XX XX → Fixe (Nord-Ouest)
- **03** XX XX XX XX → Fixe (Nord-Est)
- **04** XX XX XX XX → Fixe (Sud-Est)
- **05** XX XX XX XX → Fixe (Sud-Ouest)
- **08** XX XX XX XX → Fixe (Numéros spéciaux)
- **09** XX XX XX XX → Fixe (VoIP)

#### 🌍 Internationaux
- **+32** → Belgique
- **+41** → Suisse
- **+352** → Luxembourg
- **+1** → USA/Canada
- **+44** → Royaume-Uni
- **+49** → Allemagne
- **+34** → Espagne
- **+39** → Italie
- **+351** → Portugal
- **+31** → Pays-Bas
- **+212** → Maroc
- **+213** → Algérie
- **+216** → Tunisie
- **+XXX** → Autre pays

---

## 📊 COLONNES AJOUTÉES

### Table `clients`

| Colonne | Type | Description | Exemple |
|---------|------|-------------|---------|
| `telephone_type` | VARCHAR(20) | Type: portable/fixe/international/inconnu | 'portable' |
| `telephone_pays` | VARCHAR(50) | Nom du pays | 'France' |
| `telephone_pays_code` | VARCHAR(5) | Code ISO pays | 'FR' |

### Valeurs possibles

**telephone_type:**
- `portable` - Numéro portable (06/07 en France)
- `fixe` - Numéro fixe (01-05, 08-09 en France)
- `international` - Numéro étranger (+XX)
- `inconnu` - Format non reconnu

**telephone_pays_code:**
- `FR` - France
- `BE` - Belgique
- `CH` - Suisse
- `MA` - Maroc
- `DZ` - Algérie
- etc. (15+ pays supportés)

---

## ⚙️ FONCTIONS CRÉÉES

### 1. `detect_telephone_type(telephone)`

Détecte le type de téléphone.

```sql
SELECT detect_telephone_type('06 12 34 56 78');
-- Retourne: 'portable'

SELECT detect_telephone_type('01 23 45 67 89');
-- Retourne: 'fixe'

SELECT detect_telephone_type('+32 2 123 45 67');
-- Retourne: 'international'
```

---

### 2. `detect_telephone_pays(telephone)`

Détecte le pays d'origine.

```sql
SELECT * FROM detect_telephone_pays('06 12 34 56 78');
-- Retourne: pays='France', code_pays='FR'

SELECT * FROM detect_telephone_pays('+212 6 12 34 56 78');
-- Retourne: pays='Maroc', code_pays='MA'

SELECT * FROM detect_telephone_pays('+41 22 123 45 67');
-- Retourne: pays='Suisse', code_pays='CH'
```

---

### 3. `format_telephone(telephone, format)`

Formate un numéro de téléphone.

**Formats disponibles:**
- `display` - Affichage lisible (06 12 34 56 78)
- `international` - Format international (+33612345678)
- `compact` - Format compact sans espaces (0612345678)

```sql
-- Format affichage
SELECT format_telephone('0612345678', 'display');
-- Retourne: '06 12 34 56 78'

-- Format international
SELECT format_telephone('0612345678', 'international');
-- Retourne: '+33612345678'

-- Format compact
SELECT format_telephone('06 12 34 56 78', 'compact');
-- Retourne: '0612345678'
```

---

## 🔄 TRIGGER AUTOMATIQUE

### Fonctionnement

**À chaque INSERT ou UPDATE d'un client avec téléphone:**

1. ✅ Détecte automatiquement le type (portable/fixe/international)
2. ✅ Détecte automatiquement le pays d'origine
3. ✅ Remplit les colonnes `telephone_type`, `telephone_pays`, `telephone_pays_code`
4. ✅ Log dans console Supabase

**Exemple:**
```sql
INSERT INTO clients (nom, prenom, telephone)
VALUES ('Dupont', 'Jean', '06 12 34 56 78');

-- Trigger exécuté automatiquement:
-- telephone_type = 'portable'
-- telephone_pays = 'France'
-- telephone_pays_code = 'FR'

-- Log affiché:
-- 📞 Téléphone détecté: 06 12 34 56 78 - Type: portable - Pays: France (FR)
```

---

## 📈 VUES CRÉÉES

### 1. `clients_by_phone_type`

Statistiques clients par type de téléphone et pays.

```sql
SELECT * FROM clients_by_phone_type;

-- Exemple résultat:
-- telephone_type | telephone_pays | total_clients | portables | fixes | internationaux
-- portable       | France         | 250           | 250       | 0     | 0
-- fixe           | France         | 120           | 0         | 120   | 0
-- international  | Belgique       | 15            | 0         | 0     | 15
-- international  | Maroc          | 8             | 0         | 0     | 8
```

---

### 2. `clients_internationaux`

Liste des clients avec numéro international (hors France).

```sql
SELECT * FROM clients_internationaux;

-- Colonnes retournées:
-- id, nom, prenom, telephone, telephone_type, telephone_pays, telephone_pays_code, display_name

-- Exemple:
-- id | nom    | prenom | telephone        | type          | pays     | code | display_name
-- 1  | Martin | Paul   | +32 2 123 45 67  | international | Belgique | BE   | Martin Paul
-- 2  | Ahmed  | Hassan | +212 6 12 34 56  | international | Maroc    | MA   | Ahmed Hassan
```

---

## 💡 EXEMPLES UTILISATION

### Requêtes courantes

```sql
-- 1. Récupérer tous les portables
SELECT id, nom, prenom, telephone
FROM clients
WHERE telephone_type = 'portable'
ORDER BY nom;

-- 2. Récupérer tous les fixes
SELECT id, nom, prenom, telephone
FROM clients
WHERE telephone_type = 'fixe'
ORDER BY nom;

-- 3. Récupérer clients internationaux
SELECT * FROM clients_internationaux
ORDER BY telephone_pays, nom;

-- 4. Compter clients par pays
SELECT telephone_pays, COUNT(*) as total
FROM clients
WHERE telephone IS NOT NULL
GROUP BY telephone_pays
ORDER BY total DESC;

-- 5. Récupérer clients Maroc
SELECT id, nom, prenom, telephone, format_telephone(telephone, 'display') as tel_formatted
FROM clients
WHERE telephone_pays_code = 'MA'
ORDER BY nom;

-- 6. Statistiques par type
SELECT
  telephone_type,
  COUNT(*) as total,
  ROUND(COUNT(*)::NUMERIC / (SELECT COUNT(*) FROM clients WHERE telephone IS NOT NULL)::NUMERIC * 100, 2) as pourcentage
FROM clients
WHERE telephone IS NOT NULL
GROUP BY telephone_type
ORDER BY total DESC;
```

---

### Mise à jour manuelle

```sql
-- Mettre à jour tous les clients existants (déjà fait automatiquement par migration)
UPDATE clients
SET
  telephone_type = detect_telephone_type(telephone),
  telephone_pays = (SELECT pays FROM detect_telephone_pays(telephone)),
  telephone_pays_code = (SELECT code_pays FROM detect_telephone_pays(telephone))
WHERE telephone IS NOT NULL;
```

---

## 🎨 AFFICHAGE UI

### Suggestions d'utilisation dans l'interface

**1. Badge type téléphone:**
```tsx
{client.telephone_type === 'portable' && <Badge>📱 Portable</Badge>}
{client.telephone_type === 'fixe' && <Badge>📞 Fixe</Badge>}
{client.telephone_type === 'international' && <Badge>🌍 International</Badge>}
```

**2. Drapeau pays:**
```tsx
{client.telephone_pays_code && (
  <span className="fi fi-{client.telephone_pays_code.toLowerCase()}"></span>
)}
{client.telephone_pays}
```

**3. Formatage téléphone:**
```tsx
// Dans composant Client
const telFormatted = format_telephone(client.telephone, 'display');

// Affichage
<p>{telFormatted}</p>  // 06 12 34 56 78
```

**4. Filtres dashboard:**
```tsx
// Filtrer clients par type
<Select>
  <option value="all">Tous</option>
  <option value="portable">📱 Portables uniquement</option>
  <option value="fixe">📞 Fixes uniquement</option>
  <option value="international">🌍 Internationaux</option>
</Select>

// Filtrer clients par pays
<Select>
  <option value="FR">🇫🇷 France</option>
  <option value="BE">🇧🇪 Belgique</option>
  <option value="CH">🇨🇭 Suisse</option>
  <option value="MA">🇲🇦 Maroc</option>
  ...
</Select>
```

---

## 🧪 TESTS INCLUS

Le script contient des tests automatiques qui s'exécutent et affichent:

```
🧪 TESTS DÉTECTION

Test: 06 12 34 56 78 → Type: portable, Pays: France
Test: +33 7 98 76 54 32 → Type: portable, Pays: France
Test: 01 23 45 67 89 → Type: fixe, Pays: France
Test: 05 56 78 90 12 → Type: fixe, Pays: France
Test: +32 2 123 45 67 → Type: international, Pays: Belgique
Test: +212 6 12 34 56 78 → Type: international, Pays: Maroc
```

---

## 📊 STATISTIQUES AFFICHÉES

Après migration, affichage automatique:

```
📞 Statistiques téléphones:
  - Portables: 250
  - Fixes: 120
  - Internationaux: 23
  - France: 370
  - Autres pays: 23
```

---

## ✅ AVANTAGES

### Pour l'utilisateur

1. **🔍 Filtrage rapide** - Trouver portables/fixes/internationaux en 1 clic
2. **🌍 Vue internationale** - Identifier clients étrangers rapidement
3. **📊 Statistiques** - Analyser répartition type téléphone/pays
4. **📱 Meilleur ciblage** - SMS portables vs appels fixes

### Pour l'application

1. **⚡ Performance** - Index sur telephone_type et pays
2. **🎯 Précision** - 15+ pays détectés automatiquement
3. **🔄 Automatique** - Trigger sur INSERT/UPDATE
4. **📈 Évolutif** - Facile d'ajouter nouveaux pays

---

## 🚀 DÉPLOIEMENT

### Inclus dans script principal

✅ La migration 010 est **déjà incluse** dans:
- `supabase/EXECUTE_ALL_MIGRATIONS_FIXED.sql`

### Exécution

```bash
# Se connecter à Supabase
https://supabase.com/dashboard/project/wxkxxikbnmhljwnhxgot

# SQL Editor → New query
# Copier-coller: EXECUTE_ALL_MIGRATIONS_FIXED.sql
# Run ▶️

# Vérifier messages:
✅ Migration 010 TERMINÉE !
📊 Colonnes ajoutées: 3 / 3
📊 Fonctions créées: 4 / 4
📞 Statistiques téléphones affichées
```

---

## 📝 NOTES TECHNIQUES

### Performance

- ✅ Index créés sur `telephone_type` et `telephone_pays_code`
- ✅ Fonctions `IMMUTABLE` (cache PostgreSQL)
- ✅ Trigger optimisé (exécution seulement si telephone change)

### Extensibilité

Ajouter un nouveau pays:

```sql
-- Dans fonction detect_telephone_pays
WHEN cleaned_phone ~ '^\\+XXX' THEN
  pays := 'Nouveau Pays';
  code_pays := 'XX';
```

### Compatibilité

- ✅ Fonctionne avec numéros français formatés (espaces, tirets, points)
- ✅ Fonctionne avec format international (+33, +32, etc.)
- ✅ Nettoie automatiquement avant détection
- ✅ Gère clients existants (mise à jour automatique)

---

## 🎯 PROCHAINES ÉTAPES

### Court terme (V1.1.1)

- [ ] Utiliser dans UI - Afficher badges type/pays
- [ ] Filtres dashboard par type téléphone
- [ ] Vue "Clients internationaux" dans menu
- [ ] Export Excel avec colonne type/pays

### Moyen terme (V1.2)

- [ ] SMS intelligents - Cibler uniquement portables
- [ ] Tarification différente fixe vs portable
- [ ] Rappel auto selon type (portable = SMS, fixe = appel)
- [ ] Statistiques avancées par pays

---

**Version:** 1.1.0
**Migration:** 010 (incluse dans EXECUTE_ALL_MIGRATIONS_FIXED.sql)
**Status:** ✅ Prêt pour déploiement
**Pays supportés:** 15+
**Tests:** ✅ Inclus dans migration
