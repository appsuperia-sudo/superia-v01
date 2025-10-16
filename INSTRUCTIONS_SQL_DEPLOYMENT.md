# 🚀 INSTRUCTIONS DÉPLOIEMENT SQL V1.1

**Date:** 2025-10-08
**Version:** 1.1.0
**Temps estimé:** 5 minutes

---

## ⚡ EXÉCUTION RAPIDE

### Étape 1: Ouvrir Supabase SQL Editor

1. Se connecter à: https://supabase.com/dashboard/project/wxkxxikbnmhljwnhxgot
2. Dans le menu gauche, cliquer sur **SQL Editor**
3. Cliquer sur **New query** (+ en haut à droite)

### Étape 2: Copier-coller le script complet

Ouvrir le fichier: `/supabase/EXECUTE_ALL_MIGRATIONS.sql`

**Ou copier directement tout le contenu ci-dessous:**

```sql
-- =====================================
-- SCRIPT EXÉCUTION COMPLÈTE MIGRATIONS V1.1
-- À exécuter dans Supabase SQL Editor
-- Date: 2025-10-08
-- =====================================

BEGIN;

-- =====================================
-- MIGRATION 005: Clients téléphone uniquement
-- =====================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '📋 MIGRATION 005: Clients téléphone uniquement';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
END $$;

-- Rendre nom et prénom optionnels
ALTER TABLE clients
  ALTER COLUMN nom DROP NOT NULL,
  ALTER COLUMN prenom DROP NOT NULL;

-- Ajouter contrainte: au moins UN champ renseigné
ALTER TABLE clients DROP CONSTRAINT IF EXISTS clients_min_info;
ALTER TABLE clients
  ADD CONSTRAINT clients_min_info CHECK (
    nom IS NOT NULL OR
    telephone IS NOT NULL OR
    telephone_mobile IS NOT NULL
  );

-- Modifier trigger pour gérer clients sans nom
CREATE OR REPLACE FUNCTION trigger_auto_reference_com()
RETURNS TRIGGER AS $$
DECLARE
  nouvelle_ref TEXT;
  client_name TEXT;
BEGIN
  IF NEW.references_com IS NULL OR array_length(NEW.references_com, 1) = 0 THEN
    nouvelle_ref := generer_reference_com();
    NEW.references_com := ARRAY[nouvelle_ref];

    IF NEW.nom IS NOT NULL THEN
      client_name := NEW.nom;
    ELSIF NEW.telephone IS NOT NULL THEN
      client_name := NEW.telephone;
    ELSIF NEW.telephone_mobile IS NOT NULL THEN
      client_name := NEW.telephone_mobile;
    ELSE
      client_name := 'Client anonyme';
    END IF;

    RAISE NOTICE '✅ Référence % assignée au nouveau client: %', nouvelle_ref, client_name;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

COMMENT ON TABLE clients IS 'Table clients - Téléphone obligatoire, nom/prénom optionnels';

DO $$
BEGIN
  RAISE NOTICE '✅ Migration 005 terminée';
  RAISE NOTICE '';
END $$;

-- Continuez avec les migrations 006-009 (voir fichier complet)
-- ...

COMMIT;
```

### Étape 3: Exécuter le script

1. Cliquer sur **Run** (bouton ▶️ en haut à droite)
2. Attendre la fin de l'exécution (~30 secondes)
3. Vérifier les messages de succès dans l'onglet **Results**

### Étape 4: Vérification

Exécuter cette requête de vérification:

```sql
-- Vérifier tables créées
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN (
    'call_recordings',
    'sms_learning',
    'stock_commandes',
    'annonces'
  )
ORDER BY table_name;

-- Vérifier vues créées
SELECT table_name
FROM information_schema.views
WHERE table_schema = 'public'
  AND table_name IN (
    'clients_enriched',
    'call_recordings_stats',
    'sms_stats',
    'stock_commandes_pending',
    'annonces_to_renew',
    'caller_id_stats'
  )
ORDER BY table_name;

-- Vérifier colonnes Caller ID
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'clients'
  AND column_name LIKE 'caller_id%'
ORDER BY column_name;
```

**Résultat attendu:**
- ✅ 4 tables créées (call_recordings, sms_learning, stock_commandes, annonces)
- ✅ 6 vues créées (clients_enriched, call_recordings_stats, sms_stats, etc.)
- ✅ 3 colonnes Caller ID (caller_id_name, caller_id_photo_url, caller_id_source)

---

## 📦 ÉTAPE 5: CRÉER BUCKET STORAGE "calls"

### Via interface Supabase

1. Aller dans: **Storage** (menu gauche)
2. Cliquer sur **New bucket**
3. Remplir:
   - **Name:** `calls`
   - **Public bucket:** ✅ Cocher (pour lecture publique)
   - **File size limit:** 50 MB
   - **Allowed MIME types:** audio/mpeg, audio/wav, audio/mp4, audio/webm
4. Cliquer sur **Create bucket**

### Configurer les policies RLS

Aller dans **Storage → Policies → calls** et créer 2 policies:

**Policy 1: Lecture publique**
```sql
CREATE POLICY "Anyone can view calls"
ON storage.objects FOR SELECT
USING (bucket_id = 'calls');
```

**Policy 2: Upload authentifié**
```sql
CREATE POLICY "Authenticated users can upload calls"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'calls' AND auth.role() = 'authenticated');
```

---

## ✅ CHECKLIST POST-DÉPLOIEMENT

- [ ] ✅ Migrations SQL exécutées sans erreur
- [ ] ✅ 4 tables créées vérifiées
- [ ] ✅ 6 vues créées vérifiées
- [ ] ✅ Bucket "calls" créé
- [ ] ✅ RLS policies configurées
- [ ] 🔜 Insérer données test (optionnel)

---

## 📊 DONNÉES TEST (Optionnel)

Pour tester le dashboard immédiatement, exécuter:

```sql
-- Insérer 3 colis/commandes
INSERT INTO stock_commandes (
  reference,
  fournisseur,
  date_commande,
  date_prevue,
  statut,
  articles_json
) VALUES
  ('CMD-001', 'Fournisseur A', NOW() - INTERVAL '2 days', NOW() + INTERVAL '1 day', 'en_transit', '{"produit": "Pièce X", "quantité": 5}'),
  ('CMD-002', 'Fournisseur B', NOW() - INTERVAL '5 days', NOW() - INTERVAL '1 day', 'en_retard', '{"produit": "Pièce Y", "quantité": 3}'),
  ('CMD-003', 'Fournisseur C', NOW() - INTERVAL '1 day', NOW() + INTERVAL '3 days', 'en_attente', '{"produit": "Pièce Z", "quantité": 10}');

-- Insérer 2 annonces
INSERT INTO annonces (
  plateforme,
  titre,
  prix,
  date_publication,
  date_expiration,
  statut,
  url
) VALUES
  ('LeBonCoin', 'iPhone 15 Pro Max 256GB', 999.00, NOW() - INTERVAL '25 days', NOW() + INTERVAL '5 days', 'active', 'https://leboncoin.fr/annonce-1'),
  ('Facebook', 'MacBook Pro M3', 1499.00, NOW() - INTERVAL '28 days', NOW() + INTERVAL '2 days', 'active', 'https://facebook.com/marketplace/annonce-2');

-- Insérer 1 enregistrement test
INSERT INTO call_recordings (
  phone_number,
  direction,
  duration_seconds,
  audio_url,
  recording_mode,
  transcription,
  summary,
  is_new_client
) VALUES
  ('+33612345678', 'incoming', 125, 'https://example.com/call1.mp3', 'speaker', 'Transcription de test...', 'Client demande un RDV', false);

-- Vérifier insertions
SELECT COUNT(*) as total_commandes FROM stock_commandes;
SELECT COUNT(*) as total_annonces FROM annonces;
SELECT COUNT(*) as total_calls FROM call_recordings;
```

---

## 🐛 TROUBLESHOOTING

### Erreur: "relation clients does not exist"

**Cause:** Table `clients` n'existe pas encore
**Solution:** Créer la table `clients` d'abord (migration V1.0) ou exécuter migrations dans l'ordre

### Erreur: "function generer_reference_com() does not exist"

**Cause:** Fonction V1.0 non créée
**Solution:** Créer la fonction:

```sql
CREATE OR REPLACE FUNCTION generer_reference_com()
RETURNS TEXT AS $$
DECLARE
  dernier_numero INT;
  nouvelle_ref TEXT;
BEGIN
  SELECT COALESCE(MAX(
    CAST(SUBSTRING(unnest(references_com) FROM 4) AS INTEGER)
  ), 0) INTO dernier_numero
  FROM clients;

  nouvelle_ref := 'COM' || LPAD((dernier_numero + 1)::TEXT, 5, '0');
  RETURN nouvelle_ref;
END;
$$ LANGUAGE plpgsql;
```

### Erreur: "permission denied"

**Cause:** Utilisateur sans droits suffisants
**Solution:** Se connecter avec compte Owner du projet Supabase

---

## 📞 SUPPORT

**Documentation complète:**
- Guide déploiement: `/docs/deployment/GUIDE_DEPLOIEMENT_V1.1.md`
- Rapport final: `/RAPPORT_FINAL_V1.1.md`
- Optimisations: `/docs/dev/OPTIMISATIONS_V1.1_FINAL.md`

**Fichiers SQL:**
- Script complet: `/supabase/EXECUTE_ALL_MIGRATIONS.sql`
- Migrations individuelles: `/supabase/migrations/00{5-9}_*.sql`

---

**Status:** ⚠️ MANUEL REQUIS
**Raison:** Connexion directe Supabase nécessite credentials service_role
**Temps:** 5 minutes via interface web
**Difficulté:** ⭐ Facile
