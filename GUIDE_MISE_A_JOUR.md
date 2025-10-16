# 🔄 GUIDE DE MISE À JOUR - SUPERIA

## 📌 Système de Migrations

SUPERIA utilise un système de migrations numérotées :

```
supabase/migrations/
├── 001_auto_references_com.sql
├── 005_clients_telephone.sql
├── 006_call_recordings_sms.sql
├── 007_clients_enriched_fields.sql
├── 008_stock_commandes.sql
├── 009_annonces_multi_plateforme.sql
├── 010_telephone_detection_base.sql
├── 011_telephone_detection_international.sql
├── 012_telephone_detection_enrichie.sql
├── 013_spam_detection_signalement.sql
└── 014_nouvelle_feature.sql  ← Prochaine migration
```

---

## 🆕 Créer une Nouvelle Migration

### Étape 1 : Créer le fichier

```bash
cd /home/superia/appsia/superia-v01/supabase/migrations/
nano 014_nom_de_votre_feature.sql
```

### Étape 2 : Structure recommandée

```sql
-- =====================================
-- MIGRATION 014: Description de la feature
-- Date: 2025-XX-XX
-- =====================================

DO $$ BEGIN RAISE NOTICE '🚀 MIGRATION 014: Nom feature - DÉBUT'; END $$;

-- =====================================
-- 1. AJOUTER COLONNES (si nécessaire)
-- =====================================

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ma_table' AND column_name = 'ma_colonne'
  ) THEN
    ALTER TABLE ma_table ADD COLUMN ma_colonne VARCHAR(255);
    RAISE NOTICE '✅ Colonne ma_colonne ajoutée';
  END IF;
END $$;

-- =====================================
-- 2. CRÉER TABLES (si nécessaire)
-- =====================================

CREATE TABLE IF NOT EXISTS ma_nouvelle_table (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nom VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================
-- 3. CRÉER FONCTIONS
-- =====================================

CREATE OR REPLACE FUNCTION ma_fonction()
RETURNS VARCHAR AS $$
BEGIN
  RETURN 'Hello World';
END;
$$ LANGUAGE plpgsql;

-- =====================================
-- 4. CRÉER VUES
-- =====================================

CREATE OR REPLACE VIEW ma_vue AS
SELECT * FROM ma_table WHERE actif = true;

-- =====================================
-- 5. POLICIES RLS
-- =====================================

ALTER TABLE ma_nouvelle_table ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ma_table_select" ON ma_nouvelle_table;
CREATE POLICY "ma_table_select" ON ma_nouvelle_table
FOR SELECT USING (auth.role() = 'authenticated');

-- =====================================
-- VÉRIFICATION FINALE
-- =====================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '✅ MIGRATION 014 TERMINÉE';
  RAISE NOTICE '';
END $$;
```

### Étape 3 : Exécuter la migration

```bash
# Option A : Via Supabase SQL Editor (recommandé)
# Copiez-collez le contenu du fichier dans l'éditeur SQL

# Option B : Via psql (si disponible)
psql "$SUPABASE_DB_URL" -f supabase/migrations/014_nom_feature.sql
```

---

## 🔧 Modifier une Table Existante

### ✅ Ajouter une Colonne (SAFE)

```sql
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'nouvelle_colonne'
  ) THEN
    ALTER TABLE clients ADD COLUMN nouvelle_colonne VARCHAR(255);
    RAISE NOTICE '✅ Colonne ajoutée';
  END IF;
END $$;
```

### ✅ Modifier une Colonne (ATTENTION)

```sql
-- Rendre une colonne nullable
ALTER TABLE clients ALTER COLUMN telephone DROP NOT NULL;

-- Changer le type (risqué si données existantes)
ALTER TABLE clients ALTER COLUMN telephone TYPE TEXT;

-- Ajouter une valeur par défaut
ALTER TABLE clients ALTER COLUMN statut SET DEFAULT 'actif';
```

### ⚠️ Supprimer une Colonne (DANGEREUX)

```sql
-- NE LE FAITES QUE SI VOUS ÊTES SÛR !
ALTER TABLE clients DROP COLUMN ancienne_colonne;
```

---

## 📦 Mettre à Jour une Fonction Existante

```sql
-- Utiliser OR REPLACE pour mettre à jour
CREATE OR REPLACE FUNCTION detect_spam_in_transcription(p_transcription TEXT)
RETURNS TABLE(
  is_spam BOOLEAN,
  spam_type VARCHAR,
  confidence INTEGER,
  keywords_found TEXT[]
) AS $$
BEGIN
  -- Nouvelle logique améliorée ici
  ...
END;
$$ LANGUAGE plpgsql;
```

---

## 🔄 Rollback (Annuler une Migration)

### Créer une migration de rollback

```bash
nano supabase/migrations/014_rollback_feature.sql
```

```sql
-- ROLLBACK Migration 014

-- Supprimer fonctions
DROP FUNCTION IF EXISTS ma_fonction();

-- Supprimer vues
DROP VIEW IF EXISTS ma_vue;

-- Supprimer policies
DROP POLICY IF EXISTS "ma_table_select" ON ma_nouvelle_table;

-- Supprimer tables
DROP TABLE IF EXISTS ma_nouvelle_table;

-- Supprimer colonnes
ALTER TABLE ma_table DROP COLUMN IF EXISTS ma_colonne;
```

---

## 🎯 Bonnes Pratiques

### ✅ À FAIRE

1. **Toujours utiliser des migrations numérotées** (014, 015, etc.)
2. **Utiliser `IF NOT EXISTS`** pour éviter les erreurs
3. **Utiliser `CREATE OR REPLACE`** pour les fonctions/vues
4. **Tester sur une copie de la base** avant production
5. **Commiter les migrations dans Git**
6. **Documenter chaque migration**
7. **Utiliser des transactions** (BEGIN/COMMIT)

### ❌ À ÉVITER

1. ❌ Modifier directement les migrations existantes (001-013)
2. ❌ Supprimer des colonnes avec données importantes
3. ❌ Exécuter plusieurs fois la même migration
4. ❌ Oublier les policies RLS sur nouvelles tables
5. ❌ Changer les types de colonnes sans vérifier données

---

## 🧪 Tester une Migration

Avant d'exécuter en production :

```sql
-- 1. Démarrer une transaction test
BEGIN;

-- 2. Exécuter votre migration
-- ... votre code SQL ici ...

-- 3. Vérifier les résultats
SELECT * FROM ma_nouvelle_table LIMIT 5;

-- 4. Annuler si problème
ROLLBACK;

-- OU valider si OK
COMMIT;
```

---

## 📊 Vérifier l'État de la Base

```sql
-- Lister toutes les tables
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public'
ORDER BY table_name;

-- Lister colonnes d'une table
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'clients'
ORDER BY ordinal_position;

-- Lister toutes les fonctions
SELECT routine_name, routine_type
FROM information_schema.routines
WHERE routine_schema = 'public'
ORDER BY routine_name;

-- Lister toutes les vues
SELECT table_name
FROM information_schema.views
WHERE table_schema = 'public'
ORDER BY table_name;
```

---

## 🚀 Déployer une Mise à Jour Complète

### Workflow recommandé :

```bash
# 1. Créer la migration
nano supabase/migrations/014_ma_feature.sql

# 2. Tester localement (optionnel)
psql "postgresql://localhost:5432/superia_dev" -f supabase/migrations/014_ma_feature.sql

# 3. Commiter
git add supabase/migrations/014_ma_feature.sql
git commit -m "feat: Ajout feature XYZ (migration 014)"

# 4. Exécuter sur Supabase
# Via SQL Editor : Copier-coller le contenu

# 5. Vérifier
# Exécuter les tests SQL pour valider
```

---

## 📝 Exemple Complet : Ajouter une Feature "Notes Clients"

```sql
-- =====================================
-- MIGRATION 014: Système de notes clients
-- Date: 2025-10-09
-- =====================================

DO $$ BEGIN RAISE NOTICE '🚀 MIGRATION 014: Notes clients - DÉBUT'; END $$;

-- 1. Ajouter colonne notes
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'notes'
  ) THEN
    ALTER TABLE clients ADD COLUMN notes TEXT;
    RAISE NOTICE '✅ Colonne notes ajoutée';
  END IF;
END $$;

-- 2. Créer table notes_history
CREATE TABLE IF NOT EXISTS notes_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  note TEXT NOT NULL,
  auteur VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Index performance
CREATE INDEX IF NOT EXISTS idx_notes_client ON notes_history(client_id);
CREATE INDEX IF NOT EXISTS idx_notes_date ON notes_history(created_at DESC);

-- 4. RLS
ALTER TABLE notes_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "notes_select" ON notes_history;
CREATE POLICY "notes_select" ON notes_history
FOR SELECT USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "notes_insert" ON notes_history;
CREATE POLICY "notes_insert" ON notes_history
FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- 5. Fonction ajouter note
CREATE OR REPLACE FUNCTION ajouter_note_client(
  p_client_id UUID,
  p_note TEXT,
  p_auteur VARCHAR
)
RETURNS UUID AS $$
DECLARE
  note_id UUID;
BEGIN
  INSERT INTO notes_history (client_id, note, auteur)
  VALUES (p_client_id, p_note, p_auteur)
  RETURNING id INTO note_id;
  
  RETURN note_id;
END;
$$ LANGUAGE plpgsql;

-- 6. Vue notes récentes
CREATE OR REPLACE VIEW notes_recentes AS
SELECT 
  n.id,
  n.note,
  n.auteur,
  n.created_at,
  c.nom as client_nom,
  c.telephone
FROM notes_history n
LEFT JOIN clients c ON c.id = n.client_id
ORDER BY n.created_at DESC
LIMIT 100;

DO $$ BEGIN RAISE NOTICE '✅ MIGRATION 014 TERMINÉE'; END $$;
```

---

## 🆘 En Cas de Problème

1. **Erreur SQL :** Vérifiez la syntaxe avec les migrations existantes
2. **Données perdues :** Utilisez ROLLBACK si en transaction
3. **RLS bloque :** Vérifiez les policies avec `SELECT * FROM pg_policies;`
4. **Performance :** Ajoutez des index sur colonnes fréquemment requêtées

---

**📚 Pour plus d'infos, consultez :**
- PostgreSQL Docs : https://www.postgresql.org/docs/
- Supabase Docs : https://supabase.com/docs
