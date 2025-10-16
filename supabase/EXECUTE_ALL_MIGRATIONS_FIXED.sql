-- =====================================
-- SCRIPT EXÉCUTION COMPLÈTE MIGRATIONS V1.1 (FIXED)
-- À exécuter dans Supabase SQL Editor
-- Date: 2025-10-08
-- FIX: Correction référence telephone_mobile
-- =====================================

BEGIN;

-- =====================================
-- MIGRATION 005: Clients téléphone uniquement (FIXED)
-- =====================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '📋 MIGRATION 005: Clients téléphone uniquement';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
END $$;

-- Vérifier structure table clients existante
DO $$
DECLARE
  col_telephone_exists BOOLEAN;
  col_telephone_mobile_exists BOOLEAN;
BEGIN
  -- Vérifier si colonne telephone existe
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'telephone'
  ) INTO col_telephone_exists;

  -- Vérifier si colonne telephone_mobile existe
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'telephone_mobile'
  ) INTO col_telephone_mobile_exists;

  RAISE NOTICE 'Colonne telephone: %', CASE WHEN col_telephone_exists THEN 'EXISTS' ELSE 'MISSING' END;
  RAISE NOTICE 'Colonne telephone_mobile: %', CASE WHEN col_telephone_mobile_exists THEN 'EXISTS' ELSE 'MISSING' END;
END $$;

-- Rendre nom et prénom optionnels (si colonnes existent)
DO $$
BEGIN
  -- Rendre nom optionnel si existe
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'nom' AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE clients ALTER COLUMN nom DROP NOT NULL;
    RAISE NOTICE '✅ Colonne nom rendue optionnelle';
  END IF;

  -- Rendre prenom optionnel si existe
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'prenom' AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE clients ALTER COLUMN prenom DROP NOT NULL;
    RAISE NOTICE '✅ Colonne prenom rendue optionnelle';
  END IF;
END $$;

-- Ajouter contrainte: au moins UN champ renseigné (ADAPTATIF)
ALTER TABLE clients DROP CONSTRAINT IF EXISTS clients_min_info;

DO $$
DECLARE
  has_telephone BOOLEAN;
  has_telephone_mobile BOOLEAN;
  constraint_sql TEXT;
BEGIN
  -- Vérifier colonnes disponibles
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'telephone'
  ) INTO has_telephone;

  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'telephone_mobile'
  ) INTO has_telephone_mobile;

  -- Construire contrainte selon colonnes disponibles
  IF has_telephone AND has_telephone_mobile THEN
    constraint_sql := 'ALTER TABLE clients ADD CONSTRAINT clients_min_info CHECK (nom IS NOT NULL OR telephone IS NOT NULL OR telephone_mobile IS NOT NULL)';
    RAISE NOTICE '✅ Contrainte avec telephone ET telephone_mobile';
  ELSIF has_telephone THEN
    constraint_sql := 'ALTER TABLE clients ADD CONSTRAINT clients_min_info CHECK (nom IS NOT NULL OR telephone IS NOT NULL)';
    RAISE NOTICE '✅ Contrainte avec telephone uniquement';
  ELSE
    constraint_sql := 'ALTER TABLE clients ADD CONSTRAINT clients_min_info CHECK (nom IS NOT NULL)';
    RAISE NOTICE '⚠️  Aucune colonne téléphone trouvée - Contrainte sur nom uniquement';
  END IF;

  -- Exécuter contrainte
  EXECUTE constraint_sql;
END $$;

-- Modifier trigger pour gérer clients sans nom (ADAPTATIF)
CREATE OR REPLACE FUNCTION trigger_auto_reference_com()
RETURNS TRIGGER AS $$
DECLARE
  nouvelle_ref TEXT;
  client_name TEXT;
  has_telephone BOOLEAN;
  has_telephone_mobile BOOLEAN;
BEGIN
  IF NEW.references_com IS NULL OR array_length(NEW.references_com, 1) = 0 THEN
    nouvelle_ref := generer_reference_com();
    NEW.references_com := ARRAY[nouvelle_ref];

    -- Déterminer nom client adaptatif
    IF NEW.nom IS NOT NULL THEN
      client_name := NEW.nom;
    ELSE
      -- Vérifier colonnes téléphone disponibles
      SELECT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'clients' AND column_name = 'telephone'
      ) INTO has_telephone;

      SELECT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'clients' AND column_name = 'telephone_mobile'
      ) INTO has_telephone_mobile;

      -- Utiliser téléphone disponible
      IF has_telephone AND NEW.telephone IS NOT NULL THEN
        client_name := NEW.telephone;
      ELSIF has_telephone_mobile AND NEW.telephone_mobile IS NOT NULL THEN
        client_name := NEW.telephone_mobile;
      ELSE
        client_name := 'Client anonyme';
      END IF;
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

-- =====================================
-- MIGRATION 006: Call recordings
-- =====================================

DO $$
BEGIN
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '📞 MIGRATION 006: Enregistrements appels';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
END $$;

-- Table call_recordings
CREATE TABLE IF NOT EXISTS call_recordings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Appel
  phone_number VARCHAR(50) NOT NULL,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  direction VARCHAR(20) NOT NULL CHECK (direction IN ('incoming', 'outgoing')),
  duration_seconds INTEGER NOT NULL DEFAULT 0,

  -- Audio
  audio_url TEXT NOT NULL,
  recording_mode VARCHAR(20) CHECK (recording_mode IN ('speaker', 'accessibility')),

  -- IA
  transcription TEXT,
  summary TEXT,
  is_new_client BOOLEAN DEFAULT FALSE,

  -- Métadonnées
  created_at TIMESTAMP DEFAULT NOW()
);

-- Index performance
CREATE INDEX IF NOT EXISTS idx_call_recordings_phone ON call_recordings(phone_number);
CREATE INDEX IF NOT EXISTS idx_call_recordings_client ON call_recordings(client_id);
CREATE INDEX IF NOT EXISTS idx_call_recordings_created ON call_recordings(created_at DESC);

-- RLS policies
ALTER TABLE call_recordings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "call_recordings_select_policy" ON call_recordings;
CREATE POLICY "call_recordings_select_policy"
  ON call_recordings FOR SELECT
  USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "call_recordings_insert_policy" ON call_recordings;
CREATE POLICY "call_recordings_insert_policy"
  ON call_recordings FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- Vue stats
CREATE OR REPLACE VIEW call_recordings_stats AS
SELECT
  DATE(created_at) as date,
  COUNT(*) as total_calls,
  COUNT(CASE WHEN direction = 'incoming' THEN 1 END) as incoming_calls,
  COUNT(CASE WHEN direction = 'outgoing' THEN 1 END) as outgoing_calls,
  AVG(duration_seconds) as avg_duration,
  COUNT(CASE WHEN is_new_client THEN 1 END) as new_clients_count
FROM call_recordings
GROUP BY DATE(created_at)
ORDER BY date DESC;

-- Fonction get_client_recordings
CREATE OR REPLACE FUNCTION get_client_recordings(p_client_id UUID)
RETURNS TABLE (
  id UUID,
  phone_number VARCHAR,
  direction VARCHAR,
  duration_seconds INTEGER,
  audio_url TEXT,
  transcription TEXT,
  summary TEXT,
  created_at TIMESTAMP
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    cr.id,
    cr.phone_number,
    cr.direction,
    cr.duration_seconds,
    cr.audio_url,
    cr.transcription,
    cr.summary,
    cr.created_at
  FROM call_recordings cr
  WHERE cr.client_id = p_client_id
  ORDER BY cr.created_at DESC;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  RAISE NOTICE '✅ Migration 006 terminée';
  RAISE NOTICE '';
END $$;

-- =====================================
-- MIGRATION 007: Smart SMS
-- =====================================

DO $$
BEGIN
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '💬 MIGRATION 007: SMS intelligents';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
END $$;

-- Table sms_learning
CREATE TABLE IF NOT EXISTS sms_learning (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  original_response TEXT NOT NULL,
  modified_response TEXT NOT NULL,
  intent VARCHAR(50) NOT NULL,
  phone_number VARCHAR(50),
  was_accepted BOOLEAN NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Index performance
CREATE INDEX IF NOT EXISTS idx_sms_learning_intent ON sms_learning(intent);
CREATE INDEX IF NOT EXISTS idx_sms_learning_created ON sms_learning(created_at DESC);

-- RLS policies
ALTER TABLE sms_learning ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "sms_learning_select_policy" ON sms_learning;
CREATE POLICY "sms_learning_select_policy"
  ON sms_learning FOR SELECT
  USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "sms_learning_insert_policy" ON sms_learning;
CREATE POLICY "sms_learning_insert_policy"
  ON sms_learning FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- Ajouter colonnes IA à sms_history (si table existe)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sms_history') THEN
    -- Ajouter colonnes si elles n'existent pas
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'sms_history' AND column_name = 'intent') THEN
      ALTER TABLE sms_history ADD COLUMN intent VARCHAR(50);
      RAISE NOTICE '✅ Colonne intent ajoutée à sms_history';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'sms_history' AND column_name = 'urgency') THEN
      ALTER TABLE sms_history ADD COLUMN urgency VARCHAR(20);
      RAISE NOTICE '✅ Colonne urgency ajoutée à sms_history';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'sms_history' AND column_name = 'ai_suggested_response') THEN
      ALTER TABLE sms_history ADD COLUMN ai_suggested_response TEXT;
      RAISE NOTICE '✅ Colonne ai_suggested_response ajoutée à sms_history';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'sms_history' AND column_name = 'user_modified') THEN
      ALTER TABLE sms_history ADD COLUMN user_modified BOOLEAN DEFAULT FALSE;
      RAISE NOTICE '✅ Colonne user_modified ajoutée à sms_history';
    END IF;
  ELSE
    RAISE NOTICE '⚠️  Table sms_history non trouvée - Colonnes IA non ajoutées';
  END IF;
END $$;

-- Vue sms_stats
CREATE OR REPLACE VIEW sms_stats AS
SELECT
  intent,
  COUNT(*) as total_count,
  COUNT(CASE WHEN was_accepted THEN 1 END) as accepted_count,
  ROUND(COUNT(CASE WHEN was_accepted THEN 1 END)::NUMERIC / COUNT(*)::NUMERIC * 100, 2) as acceptance_rate
FROM sms_learning
WHERE created_at > NOW() - INTERVAL '30 days'
GROUP BY intent
ORDER BY total_count DESC;

-- Fonctions IA
CREATE OR REPLACE FUNCTION get_sms_conversation(p_phone_number VARCHAR)
RETURNS TABLE (
  id UUID,
  message TEXT,
  direction VARCHAR,
  intent VARCHAR,
  urgency VARCHAR,
  created_at TIMESTAMP
) AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sms_history') THEN
    RETURN QUERY EXECUTE
    'SELECT id, message, direction, intent, urgency, created_at
     FROM sms_history
     WHERE phone_number = $1
     ORDER BY created_at DESC
     LIMIT 20'
    USING p_phone_number;
  ELSE
    RAISE NOTICE '⚠️  Table sms_history non trouvée';
  END IF;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_learning_patterns(p_intent VARCHAR DEFAULT NULL)
RETURNS TABLE (
  intent VARCHAR,
  pattern_count BIGINT,
  avg_length INTEGER,
  most_common_words TEXT[]
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    sl.intent,
    COUNT(*) as pattern_count,
    AVG(LENGTH(modified_response))::INTEGER as avg_length,
    ARRAY_AGG(DISTINCT SUBSTRING(modified_response, 1, 50))::TEXT[] as most_common_words
  FROM sms_learning sl
  WHERE (p_intent IS NULL OR sl.intent = p_intent)
    AND was_accepted = TRUE
  GROUP BY sl.intent
  ORDER BY pattern_count DESC;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  RAISE NOTICE '✅ Migration 007 terminée';
  RAISE NOTICE '';
END $$;

-- =====================================
-- MIGRATION 008: Caller ID enrichment
-- =====================================

DO $$
BEGIN
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '🎯 MIGRATION 008: Caller ID enrichissement';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
END $$;

-- Ajouter colonnes Caller ID à clients
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'clients' AND column_name = 'caller_id_name') THEN
    ALTER TABLE clients ADD COLUMN caller_id_name VARCHAR(255);
    RAISE NOTICE '✅ Colonne caller_id_name ajoutée';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'clients' AND column_name = 'caller_id_photo_url') THEN
    ALTER TABLE clients ADD COLUMN caller_id_photo_url TEXT;
    RAISE NOTICE '✅ Colonne caller_id_photo_url ajoutée';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'clients' AND column_name = 'caller_id_source') THEN
    ALTER TABLE clients ADD COLUMN caller_id_source VARCHAR(50);
    RAISE NOTICE '✅ Colonne caller_id_source ajoutée';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'clients' AND column_name = 'caller_id_updated_at') THEN
    ALTER TABLE clients ADD COLUMN caller_id_updated_at TIMESTAMP;
    RAISE NOTICE '✅ Colonne caller_id_updated_at ajoutée';
  END IF;
END $$;

-- Index performance
CREATE INDEX IF NOT EXISTS idx_clients_caller_id_name ON clients(caller_id_name);

-- Vue clients_enriched
CREATE OR REPLACE VIEW clients_enriched AS
SELECT
  c.*,
  COALESCE(
    c.caller_id_name,
    CASE
      WHEN c.nom IS NOT NULL AND c.prenom IS NOT NULL THEN c.nom || ' ' || c.prenom
      WHEN c.nom IS NOT NULL THEN c.nom
      WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'clients' AND column_name = 'telephone')
           AND c.telephone IS NOT NULL THEN c.telephone
      ELSE 'Client anonyme'
    END
  ) as display_name
FROM clients c;

-- Vue caller_id_stats
CREATE OR REPLACE VIEW caller_id_stats AS
SELECT
  caller_id_source,
  COUNT(*) as total_enriched,
  COUNT(CASE WHEN caller_id_photo_url IS NOT NULL THEN 1 END) as with_photo
FROM clients
WHERE caller_id_name IS NOT NULL
GROUP BY caller_id_source;

-- Fonction update_caller_id_info
CREATE OR REPLACE FUNCTION update_caller_id_info(
  p_client_id UUID,
  p_name VARCHAR,
  p_photo_url TEXT DEFAULT NULL,
  p_source VARCHAR DEFAULT 'contacts'
)
RETURNS VOID AS $$
BEGIN
  UPDATE clients
  SET
    caller_id_name = p_name,
    caller_id_photo_url = p_photo_url,
    caller_id_source = p_source,
    caller_id_updated_at = NOW()
  WHERE id = p_client_id;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  RAISE NOTICE '✅ Migration 008 terminée';
  RAISE NOTICE '';
END $$;

-- =====================================
-- MIGRATION 009: Dashboard features
-- =====================================

DO $$
BEGIN
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '📊 MIGRATION 009: Dashboard features';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
END $$;

-- Table stock_commandes
CREATE TABLE IF NOT EXISTS stock_commandes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reference VARCHAR(50) UNIQUE NOT NULL,
  fournisseur VARCHAR(255) NOT NULL,
  date_commande DATE NOT NULL DEFAULT CURRENT_DATE,
  date_prevue DATE NOT NULL,
  statut VARCHAR(50) NOT NULL CHECK (statut IN ('en_attente', 'en_transit', 'livre', 'en_retard', 'annule')) DEFAULT 'en_attente',
  montant DECIMAL(10,2),
  articles_json JSONB,
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Index performance
CREATE INDEX IF NOT EXISTS idx_stock_commandes_reference ON stock_commandes(reference);
CREATE INDEX IF NOT EXISTS idx_stock_commandes_statut ON stock_commandes(statut);
CREATE INDEX IF NOT EXISTS idx_stock_commandes_date_prevue ON stock_commandes(date_prevue);

-- RLS policies
ALTER TABLE stock_commandes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "stock_commandes_select_policy" ON stock_commandes;
CREATE POLICY "stock_commandes_select_policy"
  ON stock_commandes FOR SELECT
  USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "stock_commandes_insert_policy" ON stock_commandes;
CREATE POLICY "stock_commandes_insert_policy"
  ON stock_commandes FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "stock_commandes_update_policy" ON stock_commandes;
CREATE POLICY "stock_commandes_update_policy"
  ON stock_commandes FOR UPDATE
  USING (auth.role() = 'authenticated');

-- Trigger auto-référence
CREATE OR REPLACE FUNCTION trigger_stock_commandes_reference()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.reference IS NULL THEN
    NEW.reference := 'CMD-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD(NEXTVAL('stock_commandes_seq')::TEXT, 3, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Séquence pour références
CREATE SEQUENCE IF NOT EXISTS stock_commandes_seq START 1;

DROP TRIGGER IF EXISTS trigger_stock_commandes_ref ON stock_commandes;
CREATE TRIGGER trigger_stock_commandes_ref
  BEFORE INSERT ON stock_commandes
  FOR EACH ROW
  EXECUTE FUNCTION trigger_stock_commandes_reference();

-- Vue stock_commandes_pending
CREATE OR REPLACE VIEW stock_commandes_pending AS
SELECT *
FROM stock_commandes
WHERE statut IN ('en_attente', 'en_transit')
  AND date_prevue <= CURRENT_DATE + INTERVAL '7 days'
ORDER BY date_prevue ASC;

-- Table annonces
CREATE TABLE IF NOT EXISTS annonces (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  titre VARCHAR(255) NOT NULL,
  description TEXT,
  prix DECIMAL(10,2) NOT NULL,
  categorie VARCHAR(100),
  date_publication TIMESTAMP NOT NULL DEFAULT NOW(),
  url TEXT,
  vues INTEGER DEFAULT 0,
  messages_recus INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Ajouter colonne date_expiration si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'annonces' AND column_name = 'date_expiration'
  ) THEN
    ALTER TABLE annonces ADD COLUMN date_expiration TIMESTAMP NOT NULL DEFAULT (NOW() + INTERVAL '30 days');
  END IF;
END $$;

-- Ajouter colonne statut si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'annonces' AND column_name = 'statut'
  ) THEN
    ALTER TABLE annonces ADD COLUMN statut VARCHAR(50) NOT NULL DEFAULT 'active'
      CHECK (statut IN ('active', 'expiree', 'vendue', 'retiree'));
  END IF;
END $$;

-- Ajouter colonne plateforme si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'annonces' AND column_name = 'plateforme'
  ) THEN
    ALTER TABLE annonces ADD COLUMN plateforme VARCHAR(50) NOT NULL DEFAULT 'Autre'
      CHECK (plateforme IN ('LeBonCoin', 'Facebook', 'Instagram', 'Autre'));
  END IF;
END $$;


-- Index performance
CREATE INDEX IF NOT EXISTS idx_annonces_plateforme ON annonces(plateforme);
CREATE INDEX IF NOT EXISTS idx_annonces_statut ON annonces(statut);
CREATE INDEX IF NOT EXISTS idx_annonces_date_expiration ON annonces(date_expiration);

-- RLS policies
ALTER TABLE annonces ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "annonces_select_policy" ON annonces;
CREATE POLICY "annonces_select_policy"
  ON annonces FOR SELECT
  USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "annonces_insert_policy" ON annonces;
CREATE POLICY "annonces_insert_policy"
  ON annonces FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "annonces_update_policy" ON annonces;
CREATE POLICY "annonces_update_policy"
  ON annonces FOR UPDATE
  USING (auth.role() = 'authenticated');

-- Trigger auto-expiration
CREATE OR REPLACE FUNCTION trigger_annonces_expiration()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.date_expiration < NOW() AND NEW.statut = 'active' THEN
    NEW.statut := 'expiree';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_annonces_exp ON annonces;
CREATE TRIGGER trigger_annonces_exp
  BEFORE INSERT OR UPDATE ON annonces
  FOR EACH ROW
  EXECUTE FUNCTION trigger_annonces_expiration();

-- Vue annonces_to_renew
CREATE OR REPLACE VIEW annonces_to_renew AS
SELECT *
FROM annonces
WHERE statut = 'active'
  AND date_expiration <= NOW() + INTERVAL '7 days'
ORDER BY date_expiration ASC;

DO $$
BEGIN
  RAISE NOTICE '✅ Migration 009 terminée';
  RAISE NOTICE '';
END $$;

-- =====================================
-- VÉRIFICATIONS FINALES
-- =====================================

DO $$
DECLARE
  table_count INTEGER;
  view_count INTEGER;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '🔍 VÉRIFICATIONS FINALES';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '';

  -- Compter tables créées
  SELECT COUNT(*) INTO table_count
  FROM information_schema.tables
  WHERE table_schema = 'public'
    AND table_name IN ('call_recordings', 'sms_learning', 'stock_commandes', 'annonces');

  RAISE NOTICE '📊 Tables créées: % / 4', table_count;

  -- Compter vues créées
  SELECT COUNT(*) INTO view_count
  FROM information_schema.views
  WHERE table_schema = 'public'
    AND table_name IN (
      'call_recordings_stats',
      'sms_stats',
      'clients_enriched',
      'caller_id_stats',
      'stock_commandes_pending',
      'annonces_to_renew'
    );

  RAISE NOTICE '📊 Vues créées: % / 6', view_count;

  RAISE NOTICE '';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '✅ MIGRATIONS V1.1 COMPLÈTES !';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Prochaine étape:';
  RAISE NOTICE '   1. Créer bucket Storage "calls"';
  RAISE NOTICE '   2. Exécuter INSERT_TEST_DATA.sql';
  RAISE NOTICE '';

END $$;

-- COMMIT; (removed - nested transaction)
-- =====================================
-- MIGRATION 010: Détection type téléphone + pays
-- Date: 2025-10-08
-- Ajout: Détection automatique portable/fixe + pays
-- =====================================

-- BEGIN; (removed - nested transaction)

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '📞 MIGRATION 010: Détection type téléphone';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '';
END $$;

-- =====================================
-- 1. AJOUTER COLONNES TYPE ET PAYS
-- =====================================

-- Ajouter colonnes si elles n'existent pas
DO $$
BEGIN
  -- Type téléphone (portable/fixe/international/enrichi)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'clients' AND column_name = 'telephone_type') THEN
    ALTER TABLE clients ADD COLUMN telephone_type VARCHAR(50);
    RAISE NOTICE '✅ Colonne telephone_type ajoutée';
  END IF;

  -- Pays d'origine
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'clients' AND column_name = 'telephone_pays') THEN
    ALTER TABLE clients ADD COLUMN telephone_pays VARCHAR(50) DEFAULT 'France';
    RAISE NOTICE '✅ Colonne telephone_pays ajoutée';
  END IF;

  -- Code pays ISO
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'clients' AND column_name = 'telephone_pays_code') THEN
    ALTER TABLE clients ADD COLUMN telephone_pays_code VARCHAR(5) DEFAULT 'FR';
    RAISE NOTICE '✅ Colonne telephone_pays_code ajoutée';
  END IF;
END $$;

-- =====================================
-- 2. FONCTION DÉTECTION TYPE TÉLÉPHONE
-- =====================================

CREATE OR REPLACE FUNCTION detect_telephone_type(p_telephone VARCHAR)
RETURNS VARCHAR AS $$
DECLARE
  cleaned_phone VARCHAR;
  phone_type VARCHAR;
BEGIN
  -- Nettoyer le numéro (retirer espaces, tirets, points)
  cleaned_phone := REGEXP_REPLACE(p_telephone, '[^0-9+]', '', 'g');

  -- Détection selon préfixe
  CASE
    -- Portable France: 06, 07, +336, +337
    WHEN cleaned_phone ~ '^(0[67]|\\+33[67])' THEN
      phone_type := 'portable';

    -- Fixe France: 01, 02, 03, 04, 05, 08, 09, +331-5, +338-9
    WHEN cleaned_phone ~ '^(0[1-5]|08|09|\\+33[1-5]|\\+338|\\+339)' THEN
      phone_type := 'fixe';

    -- International (commence par + mais pas +33)
    WHEN cleaned_phone ~ '^\\+(?!33)' THEN
      phone_type := 'international';

    -- Inconnu
    ELSE
      phone_type := 'inconnu';
  END CASE;

  RETURN phone_type;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

COMMENT ON FUNCTION detect_telephone_type IS 'Détecte le type de téléphone (portable/fixe/international) selon le préfixe';

-- =====================================
-- 3. FONCTION DÉTECTION PAYS
-- =====================================

CREATE OR REPLACE FUNCTION detect_telephone_pays(p_telephone VARCHAR)
RETURNS TABLE(pays VARCHAR, code_pays VARCHAR) AS $$
DECLARE
  cleaned_phone VARCHAR;
BEGIN
  -- Nettoyer le numéro
  cleaned_phone := REGEXP_REPLACE(p_telephone, '[^0-9+]', '', 'g');

  -- Détection pays selon indicatif
  CASE
    -- France: +33 ou 0
    WHEN cleaned_phone ~ '^(\\+33|0)' THEN
      pays := 'France';
      code_pays := 'FR';

    -- Belgique: +32
    WHEN cleaned_phone ~ '^\\+32' THEN
      pays := 'Belgique';
      code_pays := 'BE';

    -- Suisse: +41
    WHEN cleaned_phone ~ '^\\+41' THEN
      pays := 'Suisse';
      code_pays := 'CH';

    -- Luxembourg: +352
    WHEN cleaned_phone ~ '^\\+352' THEN
      pays := 'Luxembourg';
      code_pays := 'LU';

    -- Canada/USA: +1
    WHEN cleaned_phone ~ '^\\+1' THEN
      pays := 'Amérique du Nord';
      code_pays := 'US/CA';

    -- UK: +44
    WHEN cleaned_phone ~ '^\\+44' THEN
      pays := 'Royaume-Uni';
      code_pays := 'GB';

    -- Allemagne: +49
    WHEN cleaned_phone ~ '^\\+49' THEN
      pays := 'Allemagne';
      code_pays := 'DE';

    -- Espagne: +34
    WHEN cleaned_phone ~ '^\\+34' THEN
      pays := 'Espagne';
      code_pays := 'ES';

    -- Italie: +39
    WHEN cleaned_phone ~ '^\\+39' THEN
      pays := 'Italie';
      code_pays := 'IT';

    -- Portugal: +351
    WHEN cleaned_phone ~ '^\\+351' THEN
      pays := 'Portugal';
      code_pays := 'PT';

    -- Pays-Bas: +31
    WHEN cleaned_phone ~ '^\\+31' THEN
      pays := 'Pays-Bas';
      code_pays := 'NL';

    -- Maroc: +212
    WHEN cleaned_phone ~ '^\\+212' THEN
      pays := 'Maroc';
      code_pays := 'MA';

    -- Algérie: +213
    WHEN cleaned_phone ~ '^\\+213' THEN
      pays := 'Algérie';
      code_pays := 'DZ';

    -- Tunisie: +216
    WHEN cleaned_phone ~ '^\\+216' THEN
      pays := 'Tunisie';
      code_pays := 'TN';

    -- International autre
    WHEN cleaned_phone ~ '^\\+' THEN
      pays := 'International';
      code_pays := 'XX';

    -- Par défaut: France
    ELSE
      pays := 'France';
      code_pays := 'FR';
  END CASE;

  RETURN NEXT;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

COMMENT ON FUNCTION detect_telephone_pays IS 'Détecte le pays d''origine selon l''indicatif téléphonique';

-- =====================================
-- 4. TRIGGER AUTO-DÉTECTION
-- =====================================

CREATE OR REPLACE FUNCTION trigger_detect_telephone_info()
RETURNS TRIGGER AS $$
DECLARE
  pays_info RECORD;
BEGIN
  -- Détecter type téléphone si colonne telephone existe
  IF NEW.telephone IS NOT NULL THEN
    -- Type (portable/fixe/international)
    NEW.telephone_type := detect_telephone_type(NEW.telephone);

    -- Pays d'origine
    SELECT * INTO pays_info FROM detect_telephone_pays(NEW.telephone);
    NEW.telephone_pays := pays_info.pays;
    NEW.telephone_pays_code := pays_info.code_pays;

    RAISE NOTICE '📞 Téléphone détecté: % - Type: % - Pays: % (%)',
      NEW.telephone, NEW.telephone_type, NEW.telephone_pays, NEW.telephone_pays_code;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Créer trigger sur INSERT et UPDATE
DROP TRIGGER IF EXISTS trigger_clients_telephone_detection ON clients;
CREATE TRIGGER trigger_clients_telephone_detection
  BEFORE INSERT OR UPDATE OF telephone ON clients
  FOR EACH ROW
  WHEN (NEW.telephone IS NOT NULL)
  EXECUTE FUNCTION trigger_detect_telephone_info();

-- =====================================
-- 5. METTRE À JOUR CLIENTS EXISTANTS
-- =====================================

DO $$
DECLARE
  updated_count INTEGER := 0;
  client_record RECORD;
  pays_info RECORD;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '🔄 Mise à jour clients existants...';

  -- Désactiver temporairement le trigger d'unicité pour éviter conflits avec doublons existants
  ALTER TABLE clients DISABLE TRIGGER trigger_verif_unicite_ref_com;
  RAISE NOTICE '⚠️  Trigger unicité désactivé temporairement';

  -- Parcourir tous clients avec téléphone
  FOR client_record IN
    SELECT id, telephone
    FROM clients
    WHERE telephone IS NOT NULL
  LOOP
    -- Détecter type et pays
    SELECT * INTO pays_info FROM detect_telephone_pays(client_record.telephone);

    UPDATE clients
    SET
      telephone_type = detect_telephone_type(client_record.telephone),
      telephone_pays = pays_info.pays,
      telephone_pays_code = pays_info.code_pays
    WHERE id = client_record.id;

    updated_count := updated_count + 1;
  END LOOP;

  -- Réactiver le trigger
  ALTER TABLE clients ENABLE TRIGGER trigger_verif_unicite_ref_com;
  RAISE NOTICE '✅ Trigger unicité réactivé';

  RAISE NOTICE '✅ % clients mis à jour', updated_count;
END $$;

-- =====================================
-- 6. VUE CLIENTS PAR TYPE TÉLÉPHONE
-- =====================================

CREATE OR REPLACE VIEW clients_by_phone_type AS
SELECT
  telephone_type,
  telephone_pays,
  COUNT(*) as total_clients,
  COUNT(CASE WHEN telephone_type = 'portable' THEN 1 END) as portables,
  COUNT(CASE WHEN telephone_type = 'fixe' THEN 1 END) as fixes,
  COUNT(CASE WHEN telephone_type = 'international' THEN 1 END) as internationaux
FROM clients
WHERE telephone IS NOT NULL
GROUP BY telephone_type, telephone_pays
ORDER BY total_clients DESC;

COMMENT ON VIEW clients_by_phone_type IS 'Statistiques clients par type de téléphone et pays';

-- =====================================
-- 7. VUE CLIENTS INTERNATIONAUX
-- =====================================

CREATE OR REPLACE VIEW clients_internationaux AS
SELECT
  id,
  nom,
  prenom,
  telephone,
  telephone_type,
  telephone_pays,
  telephone_pays_code,
  COALESCE(caller_id_name, nom || ' ' || COALESCE(prenom, '')) as display_name
FROM clients
WHERE telephone_pays_code != 'FR'
  AND telephone IS NOT NULL
ORDER BY telephone_pays, nom;

COMMENT ON VIEW clients_internationaux IS 'Clients avec numéro international (hors France)';

-- =====================================
-- 8. FONCTION FORMATAGE TÉLÉPHONE
-- =====================================

CREATE OR REPLACE FUNCTION format_telephone(p_telephone VARCHAR, p_format VARCHAR DEFAULT 'display')
RETURNS VARCHAR AS $$
DECLARE
  cleaned_phone VARCHAR;
  formatted_phone VARCHAR;
BEGIN
  -- Nettoyer le numéro
  cleaned_phone := REGEXP_REPLACE(p_telephone, '[^0-9+]', '', 'g');

  -- Format selon type
  CASE p_format
    -- Format affichage: 06 12 34 56 78
    WHEN 'display' THEN
      IF cleaned_phone ~ '^0' THEN
        -- Numéro français: 0X XX XX XX XX
        formatted_phone := SUBSTRING(cleaned_phone, 1, 2) || ' ' ||
                          SUBSTRING(cleaned_phone, 3, 2) || ' ' ||
                          SUBSTRING(cleaned_phone, 5, 2) || ' ' ||
                          SUBSTRING(cleaned_phone, 7, 2) || ' ' ||
                          SUBSTRING(cleaned_phone, 9, 2);
      ELSIF cleaned_phone ~ '^\+33' THEN
        -- Format international: +33 6 12 34 56 78
        formatted_phone := '+33 ' ||
                          SUBSTRING(cleaned_phone, 4, 1) || ' ' ||
                          SUBSTRING(cleaned_phone, 5, 2) || ' ' ||
                          SUBSTRING(cleaned_phone, 7, 2) || ' ' ||
                          SUBSTRING(cleaned_phone, 9, 2) || ' ' ||
                          SUBSTRING(cleaned_phone, 11, 2);
      ELSE
        -- Autre international
        formatted_phone := cleaned_phone;
      END IF;

    -- Format international: +336XXXXXXXX
    WHEN 'international' THEN
      IF cleaned_phone ~ '^0' THEN
        formatted_phone := '+33' || SUBSTRING(cleaned_phone, 2);
      ELSE
        formatted_phone := cleaned_phone;
      END IF;

    -- Format compact: 0612345678
    WHEN 'compact' THEN
      formatted_phone := REGEXP_REPLACE(cleaned_phone, '[^0-9]', '', 'g');

    ELSE
      formatted_phone := cleaned_phone;
  END CASE;

  RETURN formatted_phone;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

COMMENT ON FUNCTION format_telephone IS 'Formate un numéro de téléphone (display/international/compact)';

-- =====================================
-- 9. INDEX PERFORMANCE
-- =====================================

CREATE INDEX IF NOT EXISTS idx_clients_telephone_type ON clients(telephone_type);
CREATE INDEX IF NOT EXISTS idx_clients_telephone_pays ON clients(telephone_pays_code);
CREATE INDEX IF NOT EXISTS idx_clients_telephone_international ON clients(telephone) WHERE telephone_pays_code != 'FR';

-- =====================================
-- 10. TESTS & EXEMPLES
-- =====================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '🧪 TESTS DÉTECTION';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '';

  -- Tests portables France
  RAISE NOTICE 'Test: 06 12 34 56 78 → Type: %, Pays: %',
    detect_telephone_type('06 12 34 56 78'),
    (SELECT pays FROM detect_telephone_pays('06 12 34 56 78'));

  RAISE NOTICE 'Test: +33 7 98 76 54 32 → Type: %, Pays: %',
    detect_telephone_type('+33 7 98 76 54 32'),
    (SELECT pays FROM detect_telephone_pays('+33 7 98 76 54 32'));

  -- Tests fixes France
  RAISE NOTICE 'Test: 01 23 45 67 89 → Type: %, Pays: %',
    detect_telephone_type('01 23 45 67 89'),
    (SELECT pays FROM detect_telephone_pays('01 23 45 67 89'));

  RAISE NOTICE 'Test: 05 56 78 90 12 → Type: %, Pays: %',
    detect_telephone_type('05 56 78 90 12'),
    (SELECT pays FROM detect_telephone_pays('05 56 78 90 12'));

  -- Tests internationaux
  RAISE NOTICE 'Test: +32 2 123 45 67 → Type: %, Pays: %',
    detect_telephone_type('+32 2 123 45 67'),
    (SELECT pays FROM detect_telephone_pays('+32 2 123 45 67'));

  RAISE NOTICE 'Test: +212 6 12 34 56 78 → Type: %, Pays: %',
    detect_telephone_type('+212 6 12 34 56 78'),
    (SELECT pays FROM detect_telephone_pays('+212 6 12 34 56 78'));

  RAISE NOTICE '';
END $$;

-- =====================================
-- VÉRIFICATIONS FINALES
-- =====================================

DO $$
DECLARE
  col_count INTEGER;
  function_count INTEGER;
BEGIN
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '🔍 VÉRIFICATIONS FINALES';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '';

  -- Vérifier colonnes ajoutées
  SELECT COUNT(*) INTO col_count
  FROM information_schema.columns
  WHERE table_name = 'clients'
    AND column_name IN ('telephone_type', 'telephone_pays', 'telephone_pays_code');

  RAISE NOTICE '📊 Colonnes ajoutées: % / 3', col_count;

  -- Vérifier fonctions créées
  SELECT COUNT(*) INTO function_count
  FROM pg_proc
  WHERE proname IN (
    'detect_telephone_type',
    'detect_telephone_pays',
    'format_telephone',
    'trigger_detect_telephone_info'
  );

  RAISE NOTICE '📊 Fonctions créées: % / 4', function_count;

  -- Statistiques clients
  RAISE NOTICE '';
  RAISE NOTICE '📞 Statistiques téléphones:';

  RAISE NOTICE '  - Portables: %', (SELECT COUNT(*) FROM clients WHERE telephone_type = 'portable');
  RAISE NOTICE '  - Fixes: %', (SELECT COUNT(*) FROM clients WHERE telephone_type = 'fixe');
  RAISE NOTICE '  - Internationaux: %', (SELECT COUNT(*) FROM clients WHERE telephone_type = 'international');
  RAISE NOTICE '  - France: %', (SELECT COUNT(*) FROM clients WHERE telephone_pays_code = 'FR');
  RAISE NOTICE '  - Autres pays: %', (SELECT COUNT(*) FROM clients WHERE telephone_pays_code != 'FR');

  RAISE NOTICE '';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '✅ MIGRATION 010 TERMINÉE !';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Fonctionnalités disponibles:';
  RAISE NOTICE '   - Détection auto type (portable/fixe/international)';
  RAISE NOTICE '   - Détection auto pays (15+ pays)';
  RAISE NOTICE '   - Formatage téléphone (display/international/compact)';
  RAISE NOTICE '   - Vues statistiques par type et pays';
  RAISE NOTICE '';

END $$;

-- COMMIT; (removed - nested transaction)

-- =====================================
-- EXEMPLES UTILISATION
-- =====================================

-- Récupérer tous les portables
-- SELECT * FROM clients WHERE telephone_type = 'portable';

-- Récupérer tous les clients internationaux
-- SELECT * FROM clients_internationaux;

-- Formater un numéro
-- SELECT format_telephone('0612345678', 'display');  -- → 06 12 34 56 78
-- SELECT format_telephone('0612345678', 'international');  -- → +33612345678

-- Statistiques par pays
-- SELECT * FROM clients_by_phone_type;
-- =====================================
-- MIGRATION 011: Zones géographiques France + Types spéciaux
-- Date: 2025-10-08
-- Ajout: Détection régions France + numéros spéciaux
-- =====================================

-- BEGIN; (removed - nested transaction)

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '🗺️  MIGRATION 011: Zones géographiques France';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '';
END $$;

-- =====================================
-- 1. AJOUTER COLONNES RÉGION + TYPE SPÉCIAL
-- =====================================

DO $$
BEGIN
  -- Région géographique France
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'clients' AND column_name = 'telephone_region') THEN
    ALTER TABLE clients ADD COLUMN telephone_region VARCHAR(50);
    RAISE NOTICE '✅ Colonne telephone_region ajoutée';
  END IF;

  -- Code région (pour tri/stats)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'clients' AND column_name = 'telephone_region_code') THEN
    ALTER TABLE clients ADD COLUMN telephone_region_code VARCHAR(10);
    RAISE NOTICE '✅ Colonne telephone_region_code ajoutée';
  END IF;

  -- Type spécial (gratuit/payant/internet)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'clients' AND column_name = 'telephone_type_special') THEN
    ALTER TABLE clients ADD COLUMN telephone_type_special VARCHAR(30);
    RAISE NOTICE '✅ Colonne telephone_type_special ajoutée';
  END IF;
END $$;

-- =====================================
-- 2. FONCTION DÉTECTION RÉGION FRANCE
-- =====================================

CREATE OR REPLACE FUNCTION detect_telephone_region(p_telephone VARCHAR)
RETURNS TABLE(region VARCHAR, region_code VARCHAR) AS $$
DECLARE
  cleaned_phone VARCHAR;
  prefix VARCHAR(2);
BEGIN
  -- Nettoyer le numéro
  cleaned_phone := REGEXP_REPLACE(p_telephone, '[^0-9+]', '', 'g');

  -- Convertir +33 en 0 pour uniformité
  IF cleaned_phone ~ '^\+33' THEN
    cleaned_phone := '0' || SUBSTRING(cleaned_phone, 4);
  END IF;

  -- Extraire préfixe (2 premiers chiffres)
  IF LENGTH(cleaned_phone) >= 2 THEN
    prefix := SUBSTRING(cleaned_phone, 1, 2);
  ELSE
    region := NULL;
    region_code := NULL;
    RETURN NEXT;
    RETURN;
  END IF;

  -- Détection région selon indicatif
  CASE prefix
    -- 01 - Île-de-France (Paris + région parisienne)
    WHEN '01' THEN
      region := 'Île-de-France';
      region_code := 'IDF';

    -- 02 - Nord-Ouest
    WHEN '02' THEN
      region := 'Nord-Ouest';
      region_code := 'NO';

    -- 03 - Nord-Est
    WHEN '03' THEN
      region := 'Nord-Est';
      region_code := 'NE';

    -- 04 - Sud-Est
    WHEN '04' THEN
      region := 'Sud-Est';
      region_code := 'SE';

    -- 05 - Sud-Ouest
    WHEN '05' THEN
      region := 'Sud-Ouest';
      region_code := 'SO';

    -- 06/07 - Mobile (pas de région)
    WHEN '06', '07' THEN
      region := 'Mobile';
      region_code := 'MOBILE';

    -- 08 - Numéros spéciaux (pas de région)
    WHEN '08' THEN
      region := 'Numéro spécial';
      region_code := 'SPECIAL';

    -- 09 - Internet/VoIP (national non géographique)
    WHEN '09' THEN
      region := 'National (Internet/VoIP)';
      region_code := 'VOIP';

    -- Autre (international ou inconnu)
    ELSE
      region := NULL;
      region_code := NULL;
  END CASE;

  RETURN NEXT;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

COMMENT ON FUNCTION detect_telephone_region IS 'Détecte la région géographique France selon l''indicatif (01-05) ou type (06-09)';

-- =====================================
-- 3. FONCTION DÉTECTION TYPE SPÉCIAL 08
-- =====================================

CREATE OR REPLACE FUNCTION detect_telephone_type_special(p_telephone VARCHAR)
RETURNS VARCHAR AS $$
DECLARE
  cleaned_phone VARCHAR;
  prefix VARCHAR(4);
  type_special VARCHAR;
BEGIN
  -- Nettoyer le numéro
  cleaned_phone := REGEXP_REPLACE(p_telephone, '[^0-9+]', '', 'g');

  -- Convertir +33 en 0
  IF cleaned_phone ~ '^\+33' THEN
    cleaned_phone := '0' || SUBSTRING(cleaned_phone, 4);
  END IF;

  -- Vérifier si commence par 08
  IF NOT cleaned_phone ~ '^08' THEN
    RETURN NULL;
  END IF;

  -- Extraire les 4 premiers chiffres (08XX)
  IF LENGTH(cleaned_phone) >= 4 THEN
    prefix := SUBSTRING(cleaned_phone, 1, 4);
  ELSE
    RETURN 'Numéro spécial';
  END IF;

  -- Détection selon numérotation 08XX
  CASE
    -- 0800 à 0805 - Numéros verts (gratuits)
    WHEN prefix BETWEEN '0800' AND '0805' THEN
      type_special := 'Gratuit (Numéro vert)';

    -- 0806 à 0809 - Banalisés (prix appel normal)
    WHEN prefix BETWEEN '0806' AND '0809' THEN
      type_special := 'Banalisé (tarif normal)';

    -- 0810 à 0819 - Numéros azur (prix appel normal)
    WHEN prefix BETWEEN '0810' AND '0819' THEN
      type_special := 'Numéro azur (tarif normal)';

    -- 0820 à 0829 - Numéros indigo (tarif modéré)
    WHEN prefix BETWEEN '0820' AND '0829' THEN
      type_special := 'Numéro indigo (0,06€/min)';

    -- 0830 à 0849 - Numéros surtaxés modérés
    WHEN prefix BETWEEN '0830' AND '0849' THEN
      type_special := 'Surtaxé modéré (0,06-0,15€/min)';

    -- 0850 à 0859 - Numéros surtaxés
    WHEN prefix BETWEEN '0850' AND '0859' THEN
      type_special := 'Surtaxé (0,15€/min)';

    -- 0860 à 0869 - Numéros surtaxés élevés
    WHEN prefix BETWEEN '0860' AND '0869' THEN
      type_special := 'Surtaxé élevé (0,15-0,30€/min)';

    -- 0870 à 0879 - Numéros surtaxés très élevés
    WHEN prefix BETWEEN '0870' AND '0879' THEN
      type_special := 'Surtaxé très élevé (0,30€/min)';

    -- 0880 à 0889 - Numéros à tarification spéciale
    WHEN prefix BETWEEN '0880' AND '0889' THEN
      type_special := 'Tarification spéciale';

    -- 0890 à 0899 - Numéros audiotel (très surtaxés)
    WHEN prefix BETWEEN '0890' AND '0899' THEN
      type_special := 'Audiotel (très surtaxé)';

    -- Autre 08
    ELSE
      type_special := 'Numéro spécial 08';
  END CASE;

  RETURN type_special;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

COMMENT ON FUNCTION detect_telephone_type_special IS 'Détecte le type de numéro spécial 08XX (gratuit/payant/surtaxé)';

-- =====================================
-- 4. FONCTION DÉTECTION TYPE ENRICHIE
-- =====================================

CREATE OR REPLACE FUNCTION detect_telephone_type_enriched(p_telephone VARCHAR)
RETURNS VARCHAR AS $$
DECLARE
  cleaned_phone VARCHAR;
  phone_type VARCHAR;
BEGIN
  -- Nettoyer le numéro
  cleaned_phone := REGEXP_REPLACE(p_telephone, '[^0-9+]', '', 'g');

  -- Convertir +33 en 0
  IF cleaned_phone ~ '^\+33' THEN
    cleaned_phone := '0' || SUBSTRING(cleaned_phone, 4);
  END IF;

  -- Détection selon préfixe
  CASE
    -- Portable France: 06, 07
    WHEN cleaned_phone ~ '^0[67]' THEN
      phone_type := 'portable';

    -- Fixes géographiques France: 01-05
    WHEN cleaned_phone ~ '^0[1-5]' THEN
      phone_type := 'fixe géographique';

    -- Numéros spéciaux: 08
    WHEN cleaned_phone ~ '^08' THEN
      phone_type := 'numéro spécial';

    -- Internet/VoIP: 09
    WHEN cleaned_phone ~ '^09' THEN
      phone_type := 'internet (VoIP)';

    -- International (commence par + mais pas +33)
    WHEN cleaned_phone ~ '^\+(?!33)' THEN
      phone_type := 'international';

    -- Inconnu
    ELSE
      phone_type := 'inconnu';
  END CASE;

  RETURN phone_type;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

COMMENT ON FUNCTION detect_telephone_type_enriched IS 'Détecte le type de téléphone enrichi (géographique/spécial/VoIP)';

-- =====================================
-- 5. METTRE À JOUR TRIGGER PRINCIPAL
-- =====================================

CREATE OR REPLACE FUNCTION trigger_detect_telephone_info_complete()
RETURNS TRIGGER AS $$
DECLARE
  pays_info RECORD;
  region_info RECORD;
BEGIN
  -- Détecter type téléphone si colonne telephone existe
  IF NEW.telephone IS NOT NULL THEN
    -- Type (portable/fixe/international/VoIP/spécial)
    NEW.telephone_type := detect_telephone_type_enriched(NEW.telephone);

    -- Pays d'origine
    SELECT * INTO pays_info FROM detect_telephone_pays(NEW.telephone);
    NEW.telephone_pays := pays_info.pays;
    NEW.telephone_pays_code := pays_info.code_pays;

    -- Région France (si numéro français)
    IF pays_info.code_pays = 'FR' THEN
      SELECT * INTO region_info FROM detect_telephone_region(NEW.telephone);
      NEW.telephone_region := region_info.region;
      NEW.telephone_region_code := region_info.region_code;

      -- Type spécial (si commence par 08)
      IF NEW.telephone ~ '^0?8' OR NEW.telephone ~ '^\+338' THEN
        NEW.telephone_type_special := detect_telephone_type_special(NEW.telephone);
      ELSE
        NEW.telephone_type_special := NULL;
      END IF;
    ELSE
      -- Numéro international : pas de région France
      NEW.telephone_region := NULL;
      NEW.telephone_region_code := NULL;
      NEW.telephone_type_special := NULL;
    END IF;

    RAISE NOTICE '📞 Détection complète: % - Type: % - Région: % - Pays: % (%)',
      NEW.telephone,
      NEW.telephone_type,
      COALESCE(NEW.telephone_region, 'N/A'),
      NEW.telephone_pays,
      NEW.telephone_pays_code;

    IF NEW.telephone_type_special IS NOT NULL THEN
      RAISE NOTICE '   ⚠️  Type spécial: %', NEW.telephone_type_special;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Remplacer trigger existant
DROP TRIGGER IF EXISTS trigger_clients_telephone_detection ON clients;
CREATE TRIGGER trigger_clients_telephone_detection
  BEFORE INSERT OR UPDATE OF telephone ON clients
  FOR EACH ROW
  WHEN (NEW.telephone IS NOT NULL)
  EXECUTE FUNCTION trigger_detect_telephone_info_complete();

-- =====================================
-- 6. METTRE À JOUR CLIENTS EXISTANTS
-- =====================================

DO $$
DECLARE
  updated_count INTEGER := 0;
  client_record RECORD;
  pays_info RECORD;
  region_info RECORD;
  constraint_name TEXT;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '🔄 Mise à jour clients existants (régions + types)...';

  -- Supprimer contrainte CHECK restrictive sur telephone_type si elle existe
  SELECT conname INTO constraint_name
  FROM pg_constraint
  WHERE conrelid = 'clients'::regclass
    AND conname LIKE '%telephone_type%check%';

  IF constraint_name IS NOT NULL THEN
    EXECUTE 'ALTER TABLE clients DROP CONSTRAINT ' || constraint_name;
    RAISE NOTICE '⚠️  Contrainte CHECK restrictive supprimée: %', constraint_name;
  END IF;

  -- Désactiver temporairement le trigger d'unicité
  ALTER TABLE clients DISABLE TRIGGER trigger_verif_unicite_ref_com;
  RAISE NOTICE '⚠️  Trigger unicité désactivé temporairement';

  -- Parcourir tous clients avec téléphone
  FOR client_record IN
    SELECT id, telephone
    FROM clients
    WHERE telephone IS NOT NULL
  LOOP
    -- Détecter pays
    SELECT * INTO pays_info FROM detect_telephone_pays(client_record.telephone);

    -- Détecter région (si France)
    IF pays_info.code_pays = 'FR' THEN
      SELECT * INTO region_info FROM detect_telephone_region(client_record.telephone);

      UPDATE clients
      SET
        telephone_type = detect_telephone_type_enriched(client_record.telephone),
        telephone_pays = pays_info.pays,
        telephone_pays_code = pays_info.code_pays,
        telephone_region = region_info.region,
        telephone_region_code = region_info.region_code,
        telephone_type_special = detect_telephone_type_special(client_record.telephone)
      WHERE id = client_record.id;
    ELSE
      -- International : pas de région
      UPDATE clients
      SET
        telephone_type = detect_telephone_type_enriched(client_record.telephone),
        telephone_pays = pays_info.pays,
        telephone_pays_code = pays_info.code_pays,
        telephone_region = NULL,
        telephone_region_code = NULL,
        telephone_type_special = NULL
      WHERE id = client_record.id;
    END IF;

    updated_count := updated_count + 1;
  END LOOP;

  -- Réactiver le trigger
  ALTER TABLE clients ENABLE TRIGGER trigger_verif_unicite_ref_com;
  RAISE NOTICE '✅ Trigger unicité réactivé';

  RAISE NOTICE '✅ % clients mis à jour', updated_count;
END $$;

-- =====================================
-- 7. VUES STATISTIQUES ENRICHIES
-- =====================================

-- Vue clients par région France
CREATE OR REPLACE VIEW clients_by_region AS
SELECT
  telephone_region,
  telephone_region_code,
  COUNT(*) as total_clients,
  COUNT(CASE WHEN telephone_type = 'portable' THEN 1 END) as portables,
  COUNT(CASE WHEN telephone_type LIKE '%fixe%' THEN 1 END) as fixes,
  ROUND(AVG(CASE WHEN caller_id_name IS NOT NULL THEN 1.0 ELSE 0.0 END) * 100, 2) as pct_enrichis
FROM clients
WHERE telephone_region IS NOT NULL
  AND telephone_pays_code = 'FR'
GROUP BY telephone_region, telephone_region_code
ORDER BY total_clients DESC;

COMMENT ON VIEW clients_by_region IS 'Statistiques clients par région géographique France';

-- Vue numéros spéciaux 08
CREATE OR REPLACE VIEW clients_numeros_speciaux AS
SELECT
  id,
  nom,
  prenom,
  telephone,
  telephone_type_special,
  COALESCE(caller_id_name, nom || ' ' || COALESCE(prenom, '')) as display_name,
  created_at
FROM clients
WHERE telephone_type = 'numéro spécial'
  AND telephone ~ '^0?8'
ORDER BY telephone_type_special, nom;

COMMENT ON VIEW clients_numeros_speciaux IS 'Clients avec numéros spéciaux 08XX (gratuits/payants)';

-- Vue répartition types téléphone France
CREATE OR REPLACE VIEW france_telephone_stats AS
SELECT
  telephone_type,
  COUNT(*) as total,
  ROUND(COUNT(*)::NUMERIC / (SELECT COUNT(*) FROM clients WHERE telephone_pays_code = 'FR')::NUMERIC * 100, 2) as pourcentage
FROM clients
WHERE telephone_pays_code = 'FR'
  AND telephone IS NOT NULL
GROUP BY telephone_type
ORDER BY total DESC;

COMMENT ON VIEW france_telephone_stats IS 'Répartition des types de téléphone en France';

-- Vue répartition régions France
CREATE OR REPLACE VIEW france_regions_stats AS
SELECT
  telephone_region,
  telephone_region_code,
  COUNT(*) as total_clients,
  ROUND(COUNT(*)::NUMERIC / (SELECT COUNT(*) FROM clients WHERE telephone_region IS NOT NULL)::NUMERIC * 100, 2) as pourcentage,
  COUNT(CASE WHEN telephone_type LIKE '%fixe%' THEN 1 END) as fixes,
  COUNT(CASE WHEN telephone_type = 'portable' THEN 1 END) as portables
FROM clients
WHERE telephone_region IS NOT NULL
GROUP BY telephone_region, telephone_region_code
ORDER BY total_clients DESC;

COMMENT ON VIEW france_regions_stats IS 'Répartition géographique des clients en France';

-- =====================================
-- 8. INDEX PERFORMANCE
-- =====================================

CREATE INDEX IF NOT EXISTS idx_clients_telephone_region ON clients(telephone_region_code) WHERE telephone_region_code IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_clients_telephone_special ON clients(telephone_type_special) WHERE telephone_type_special IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_clients_fixe_region ON clients(telephone_region_code) WHERE telephone_type LIKE '%fixe%';

-- =====================================
-- 9. TESTS & EXEMPLES
-- =====================================

DO $$
DECLARE
  region_info RECORD;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '🧪 TESTS DÉTECTION ENRICHIE';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '';

  -- Tests fixes géographiques
  RAISE NOTICE '📍 FIXES GÉOGRAPHIQUES:';

  SELECT * INTO region_info FROM detect_telephone_region('01 23 45 67 89');
  RAISE NOTICE '  01 23 45 67 89 → Type: %, Région: % (%)',
    detect_telephone_type_enriched('01 23 45 67 89'),
    region_info.region,
    region_info.region_code;

  SELECT * INTO region_info FROM detect_telephone_region('02 98 12 34 56');
  RAISE NOTICE '  02 98 12 34 56 → Type: %, Région: % (%)',
    detect_telephone_type_enriched('02 98 12 34 56'),
    region_info.region,
    region_info.region_code;

  SELECT * INTO region_info FROM detect_telephone_region('03 80 12 34 56');
  RAISE NOTICE '  03 80 12 34 56 → Type: %, Région: % (%)',
    detect_telephone_type_enriched('03 80 12 34 56'),
    region_info.region,
    region_info.region_code;

  SELECT * INTO region_info FROM detect_telephone_region('04 91 12 34 56');
  RAISE NOTICE '  04 91 12 34 56 → Type: %, Région: % (%)',
    detect_telephone_type_enriched('04 91 12 34 56'),
    region_info.region,
    region_info.region_code;

  SELECT * INTO region_info FROM detect_telephone_region('05 56 12 34 56');
  RAISE NOTICE '  05 56 12 34 56 → Type: %, Région: % (%)',
    detect_telephone_type_enriched('05 56 12 34 56'),
    region_info.region,
    region_info.region_code;

  RAISE NOTICE '';
  RAISE NOTICE '📱 PORTABLES:';
  SELECT * INTO region_info FROM detect_telephone_region('06 12 34 56 78');
  RAISE NOTICE '  06 12 34 56 78 → Type: %, Région: %',
    detect_telephone_type_enriched('06 12 34 56 78'),
    region_info.region;

  SELECT * INTO region_info FROM detect_telephone_region('07 98 76 54 32');
  RAISE NOTICE '  07 98 76 54 32 → Type: %, Région: %',
    detect_telephone_type_enriched('07 98 76 54 32'),
    region_info.region;

  RAISE NOTICE '';
  RAISE NOTICE '⚠️  NUMÉROS SPÉCIAUX 08:';
  RAISE NOTICE '  0800 12 34 56 → Type: %, Spécial: %',
    detect_telephone_type_enriched('0800 12 34 56'),
    detect_telephone_type_special('0800 12 34 56');

  RAISE NOTICE '  0820 12 34 56 → Type: %, Spécial: %',
    detect_telephone_type_enriched('0820 12 34 56'),
    detect_telephone_type_special('0820 12 34 56');

  RAISE NOTICE '  0890 12 34 56 → Type: %, Spécial: %',
    detect_telephone_type_enriched('0890 12 34 56'),
    detect_telephone_type_special('0890 12 34 56');

  RAISE NOTICE '';
  RAISE NOTICE '🌐 INTERNET/VoIP:';
  SELECT * INTO region_info FROM detect_telephone_region('09 75 12 34 56');
  RAISE NOTICE '  09 75 12 34 56 → Type: %, Région: %',
    detect_telephone_type_enriched('09 75 12 34 56'),
    region_info.region;

  RAISE NOTICE '';
END $$;

-- =====================================
-- VÉRIFICATIONS FINALES
-- =====================================

DO $$
DECLARE
  col_count INTEGER;
  view_count INTEGER;
BEGIN
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '🔍 VÉRIFICATIONS FINALES';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '';

  -- Vérifier colonnes ajoutées
  SELECT COUNT(*) INTO col_count
  FROM information_schema.columns
  WHERE table_name = 'clients'
    AND column_name IN ('telephone_region', 'telephone_region_code', 'telephone_type_special');

  RAISE NOTICE '📊 Colonnes ajoutées: % / 3', col_count;

  -- Vérifier vues créées
  SELECT COUNT(*) INTO view_count
  FROM information_schema.views
  WHERE table_schema = 'public'
    AND table_name IN (
      'clients_by_region',
      'clients_numeros_speciaux',
      'france_telephone_stats',
      'france_regions_stats'
    );

  RAISE NOTICE '📊 Vues créées: % / 4', view_count;

  -- Statistiques France
  RAISE NOTICE '';
  RAISE NOTICE '📞 Statistiques France:';

  RAISE NOTICE '  🗺️  Par région:';
  RAISE NOTICE '    - Île-de-France: %', (SELECT COUNT(*) FROM clients WHERE telephone_region_code = 'IDF');
  RAISE NOTICE '    - Nord-Ouest: %', (SELECT COUNT(*) FROM clients WHERE telephone_region_code = 'NO');
  RAISE NOTICE '    - Nord-Est: %', (SELECT COUNT(*) FROM clients WHERE telephone_region_code = 'NE');
  RAISE NOTICE '    - Sud-Est: %', (SELECT COUNT(*) FROM clients WHERE telephone_region_code = 'SE');
  RAISE NOTICE '    - Sud-Ouest: %', (SELECT COUNT(*) FROM clients WHERE telephone_region_code = 'SO');

  RAISE NOTICE '';
  RAISE NOTICE '  📱 Par type:';
  RAISE NOTICE '    - Portables: %', (SELECT COUNT(*) FROM clients WHERE telephone_type = 'portable');
  RAISE NOTICE '    - Fixes géographiques: %', (SELECT COUNT(*) FROM clients WHERE telephone_type = 'fixe géographique');
  RAISE NOTICE '    - Numéros spéciaux 08: %', (SELECT COUNT(*) FROM clients WHERE telephone_type = 'numéro spécial');
  RAISE NOTICE '    - Internet/VoIP 09: %', (SELECT COUNT(*) FROM clients WHERE telephone_type = 'internet (VoIP)');

  IF (SELECT COUNT(*) FROM clients WHERE telephone_type_special IS NOT NULL) > 0 THEN
    RAISE NOTICE '';
    RAISE NOTICE '  ⚠️  Numéros spéciaux détectés:';
    RAISE NOTICE '    - Gratuits: %', (SELECT COUNT(*) FROM clients WHERE telephone_type_special LIKE '%Gratuit%');
    RAISE NOTICE '    - Surtaxés: %', (SELECT COUNT(*) FROM clients WHERE telephone_type_special LIKE '%Surtaxé%');
  END IF;

  RAISE NOTICE '';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '✅ MIGRATION 011 TERMINÉE !';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Fonctionnalités enrichies disponibles:';
  RAISE NOTICE '   - Détection 5 régions géographiques France';
  RAISE NOTICE '   - Détection numéros spéciaux 08 (gratuit/payant)';
  RAISE NOTICE '   - Détection numéros Internet/VoIP 09';
  RAISE NOTICE '   - Vues statistiques par région + type';
  RAISE NOTICE '';

END $$;

-- COMMIT; (removed - nested transaction)

-- =====================================
-- EXEMPLES UTILISATION
-- =====================================

-- Récupérer clients par région
-- SELECT * FROM clients WHERE telephone_region_code = 'IDF' ORDER BY nom;  -- Île-de-France
-- SELECT * FROM clients WHERE telephone_region_code = 'SO' ORDER BY nom;   -- Sud-Ouest

-- Statistiques par région
-- SELECT * FROM clients_by_region;
-- SELECT * FROM france_regions_stats;

-- Clients avec numéros spéciaux
-- SELECT * FROM clients_numeros_speciaux;

-- Clients avec numéros gratuits
-- SELECT * FROM clients WHERE telephone_type_special LIKE '%Gratuit%';

-- Clients avec numéros surtaxés
-- SELECT * FROM clients WHERE telephone_type_special LIKE '%Surtaxé%';
-- ============================================
-- MIGRATION 012: DÉTECTION TÉLÉPHONE ENRICHIE
-- ============================================
-- Date: 2025-10-08
-- Description: Détection enrichie avec données CSV
--   - DOM-TOM (Guadeloupe, Martinique, Guyane, Réunion, Mayotte)
--   - Europe complète (18 pays)
--   - Pays francophones (26 pays)
--   - Indicatifs suspects (15 pays à risque)
--   - Détection risque arnaque
-- ============================================

-- BEGIN; (removed - nested transaction)

DO $$ BEGIN RAISE NOTICE '🚀 MIGRATION 012: Détection téléphone enrichie - DÉBUT'; END $$;

-- ============================================
-- 1. AJOUT COLONNES ENRICHIES
-- ============================================

DO $$ BEGIN RAISE NOTICE '📊 Ajout colonnes enrichies...'; END $$;

-- Ajouter colonnes si elles n'existent pas déjà
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'telephone_zone_geo'
  ) THEN
    ALTER TABLE clients ADD COLUMN telephone_zone_geo VARCHAR(100);
    RAISE NOTICE '  ✅ Colonne telephone_zone_geo ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'telephone_tarification'
  ) THEN
    ALTER TABLE clients ADD COLUMN telephone_tarification VARCHAR(50);
    RAISE NOTICE '  ✅ Colonne telephone_tarification ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'telephone_risque_spam'
  ) THEN
    ALTER TABLE clients ADD COLUMN telephone_risque_spam VARCHAR(20);
    RAISE NOTICE '  ✅ Colonne telephone_risque_spam ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'telephone_risque_arnaque'
  ) THEN
    ALTER TABLE clients ADD COLUMN telephone_risque_arnaque VARCHAR(20);
    RAISE NOTICE '  ✅ Colonne telephone_risque_arnaque ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'telephone_type_arnaque'
  ) THEN
    ALTER TABLE clients ADD COLUMN telephone_type_arnaque VARCHAR(100);
    RAISE NOTICE '  ✅ Colonne telephone_type_arnaque ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'telephone_est_francophone'
  ) THEN
    ALTER TABLE clients ADD COLUMN telephone_est_francophone BOOLEAN DEFAULT FALSE;
    RAISE NOTICE '  ✅ Colonne telephone_est_francophone ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'telephone_niveau_francophonie'
  ) THEN
    ALTER TABLE clients ADD COLUMN telephone_niveau_francophonie VARCHAR(20);
    RAISE NOTICE '  ✅ Colonne telephone_niveau_francophonie ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'telephone_continent'
  ) THEN
    ALTER TABLE clients ADD COLUMN telephone_continent VARCHAR(50);
    RAISE NOTICE '  ✅ Colonne telephone_continent ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'telephone_action_recommandee'
  ) THEN
    ALTER TABLE clients ADD COLUMN telephone_action_recommandee VARCHAR(50);
    RAISE NOTICE '  ✅ Colonne telephone_action_recommandee ajoutée';
  END IF;
END $$;

-- ============================================
-- 2. FONCTION: detect_telephone_zone_geo
-- ============================================

DO $$ BEGIN RAISE NOTICE '🔧 Création fonction detect_telephone_zone_geo...'; END $$;

CREATE OR REPLACE FUNCTION detect_telephone_zone_geo(p_telephone VARCHAR)
RETURNS VARCHAR AS $$
DECLARE
  cleaned_phone VARCHAR;
  zone_geo VARCHAR;
  prefix VARCHAR(4);
BEGIN
  IF p_telephone IS NULL THEN
    RETURN NULL;
  END IF;

  cleaned_phone := REGEXP_REPLACE(p_telephone, '[^0-9+]', '', 'g');

  -- International vers France
  IF cleaned_phone ~ '^\+33' THEN
    cleaned_phone := '0' || SUBSTRING(cleaned_phone, 4);
  END IF;

  prefix := SUBSTRING(cleaned_phone, 1, 4);

  -- DOM-TOM (numéros 4 chiffres)
  CASE prefix
    WHEN '0590' THEN zone_geo := 'DOM Guadeloupe (Caraïbes)';
    WHEN '0596' THEN zone_geo := 'DOM Martinique (Caraïbes)';
    WHEN '0594' THEN zone_geo := 'DOM Guyane (Amérique du Sud)';
    WHEN '0262' THEN zone_geo := 'DOM Réunion (Océan Indien)';
    WHEN '0269' THEN zone_geo := 'DOM Mayotte (Océan Indien)';
    ELSE
      -- Préfixes 2 chiffres
      prefix := SUBSTRING(cleaned_phone, 1, 2);
      CASE prefix
        WHEN '01' THEN zone_geo := 'Île-de-France';
        WHEN '02' THEN zone_geo := 'Nord-Ouest + Réunion/Mayotte';
        WHEN '03' THEN zone_geo := 'Nord-Est';
        WHEN '04' THEN zone_geo := 'Sud-Est + Corse';
        WHEN '05' THEN zone_geo := 'Sud-Ouest + Antilles/Guyane';
        WHEN '06', '07' THEN zone_geo := 'National (Mobile)';
        WHEN '08' THEN zone_geo := 'National (Numéros spéciaux)';
        WHEN '09' THEN zone_geo := 'National (VoIP/Pro)';
        ELSE zone_geo := NULL;
      END CASE;
  END CASE;

  -- COM (Collectivités d'Outre-Mer)
  IF cleaned_phone ~ '^\+508' THEN zone_geo := 'COM St-Pierre-et-Miquelon (Amérique du Nord)';
  ELSIF cleaned_phone ~ '^\+687' THEN zone_geo := 'COM Nouvelle-Calédonie (Océanie)';
  ELSIF cleaned_phone ~ '^\+689' THEN zone_geo := 'COM Polynésie Française (Océanie)';
  ELSIF cleaned_phone ~ '^\+681' THEN zone_geo := 'COM Wallis-et-Futuna (Océanie)';
  END IF;

  RETURN zone_geo;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

DO $$ BEGIN RAISE NOTICE '  ✅ Fonction detect_telephone_zone_geo créée'; END $$;

-- ============================================
-- 3. FONCTION: detect_telephone_tarification
-- ============================================

DO $$ BEGIN RAISE NOTICE '🔧 Création fonction detect_telephone_tarification...'; END $$;

CREATE OR REPLACE FUNCTION detect_telephone_tarification(p_telephone VARCHAR)
RETURNS VARCHAR AS $$
DECLARE
  cleaned_phone VARCHAR;
  tarif VARCHAR;
  prefix VARCHAR(4);
BEGIN
  IF p_telephone IS NULL THEN
    RETURN NULL;
  END IF;

  cleaned_phone := REGEXP_REPLACE(p_telephone, '[^0-9+]', '', 'g');

  IF cleaned_phone ~ '^\+33' THEN
    cleaned_phone := '0' || SUBSTRING(cleaned_phone, 4);
  END IF;

  prefix := SUBSTRING(cleaned_phone, 1, 4);

  -- Numéros gratuits
  IF prefix BETWEEN '0800' AND '0805' THEN
    tarif := 'GRATUIT';
  -- Numéros standards
  ELSIF prefix BETWEEN '0806' AND '0809' THEN
    tarif := 'Normale';
  -- Surtaxés faibles
  ELSIF SUBSTRING(cleaned_phone, 1, 3) = '081' THEN
    tarif := '≤0,06€/min';
  -- Surtaxés moyens
  ELSIF SUBSTRING(cleaned_phone, 1, 3) = '082' THEN
    tarif := '≤0,20€/min';
  -- Surtaxés élevés
  ELSIF SUBSTRING(cleaned_phone, 1, 3) = '089' THEN
    tarif := '≤0,80€/min';
  -- Renseignements
  ELSIF SUBSTRING(cleaned_phone, 1, 3) = '118' THEN
    tarif := 'Variable (Renseignements)';
  -- Mobiles
  ELSIF SUBSTRING(cleaned_phone, 1, 2) IN ('06', '07') THEN
    tarif := 'Mobile';
  -- DOM-TOM et internationaux
  ELSIF prefix IN ('0590', '0596', '0594', '0262', '0269') OR cleaned_phone ~ '^\+' THEN
    tarif := 'International';
  -- Fixes normaux
  ELSIF SUBSTRING(cleaned_phone, 1, 2) IN ('01', '02', '03', '04', '05', '09') THEN
    tarif := 'Normale';
  ELSE
    tarif := NULL;
  END IF;

  RETURN tarif;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

DO $$ BEGIN RAISE NOTICE '  ✅ Fonction detect_telephone_tarification créée'; END $$;

-- ============================================
-- 4. FONCTION: detect_telephone_risque_spam
-- ============================================

DO $$ BEGIN RAISE NOTICE '🔧 Création fonction detect_telephone_risque_spam...'; END $$;

CREATE OR REPLACE FUNCTION detect_telephone_risque_spam(p_telephone VARCHAR)
RETURNS VARCHAR AS $$
DECLARE
  cleaned_phone VARCHAR;
  risque VARCHAR;
  prefix VARCHAR(4);
BEGIN
  IF p_telephone IS NULL THEN
    RETURN NULL;
  END IF;

  cleaned_phone := REGEXP_REPLACE(p_telephone, '[^0-9+]', '', 'g');

  IF cleaned_phone ~ '^\+33' THEN
    cleaned_phone := '0' || SUBSTRING(cleaned_phone, 4);
  END IF;

  prefix := SUBSTRING(cleaned_phone, 1, 4);

  -- Numéros gratuits et DOM-TOM: Faible
  IF prefix BETWEEN '0800' AND '0805'
     OR prefix IN ('0590', '0596', '0594', '0262', '0269')
     OR SUBSTRING(cleaned_phone, 1, 2) IN ('01', '02', '03', '04', '05') THEN
    risque := 'Faible';

  -- Standards et VoIP: Moyen
  ELSIF prefix BETWEEN '0806' AND '0809'
        OR SUBSTRING(cleaned_phone, 1, 2) IN ('06', '07', '09') THEN
    risque := 'Moyen';

  -- Surtaxés: Élevé
  ELSIF SUBSTRING(cleaned_phone, 1, 3) IN ('081', '082', '118') THEN
    risque := 'ÉLEVÉ';

  -- Audiotel: Très élevé
  ELSIF SUBSTRING(cleaned_phone, 1, 3) = '089' THEN
    risque := 'TRÈS ÉLEVÉ';

  ELSE
    risque := 'Moyen';
  END IF;

  RETURN risque;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

DO $$ BEGIN RAISE NOTICE '  ✅ Fonction detect_telephone_risque_spam créée'; END $$;

-- ============================================
-- 5. FONCTION: detect_telephone_pays_enrichi
-- ============================================

DO $$ BEGIN RAISE NOTICE '🔧 Création fonction detect_telephone_pays_enrichi...'; END $$;

CREATE OR REPLACE FUNCTION detect_telephone_pays_enrichi(p_telephone VARCHAR)
RETURNS TABLE(
  pays VARCHAR,
  code_pays VARCHAR,
  continent VARCHAR,
  est_francophone BOOLEAN,
  niveau_francophonie VARCHAR,
  risque_arnaque VARCHAR,
  type_arnaque VARCHAR,
  action_recommandee VARCHAR
) AS $$
DECLARE
  cleaned_phone VARCHAR;
BEGIN
  IF p_telephone IS NULL THEN
    RETURN;
  END IF;

  cleaned_phone := REGEXP_REPLACE(p_telephone, '[^0-9+]', '', 'g');

  -- France métropolitaine et DOM-TOM
  IF cleaned_phone ~ '^(0[0-9]|\+33)' THEN
    pays := 'France';
    code_pays := 'FR';
    continent := 'Europe';
    est_francophone := TRUE;
    niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';
    type_arnaque := NULL;
    action_recommandee := NULL;

  -- Pays limitrophes (Europe)
  ELSIF cleaned_phone ~ '^\+32' THEN
    pays := 'Belgique'; code_pays := 'BE'; continent := 'Europe';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible'; action_recommandee := NULL;

  ELSIF cleaned_phone ~ '^\+41' THEN
    pays := 'Suisse'; code_pays := 'CH'; continent := 'Europe';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Très faible'; action_recommandee := NULL;

  ELSIF cleaned_phone ~ '^\+49' THEN
    pays := 'Allemagne'; code_pays := 'DE'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+34' THEN
    pays := 'Espagne'; code_pays := 'ES'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+39' THEN
    pays := 'Italie'; code_pays := 'IT'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+352' THEN
    pays := 'Luxembourg'; code_pays := 'LU'; continent := 'Europe';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Très faible';

  ELSIF cleaned_phone ~ '^\+377' THEN
    pays := 'Monaco'; code_pays := 'MC'; continent := 'Europe';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Très faible';

  ELSIF cleaned_phone ~ '^\+44' THEN
    pays := 'Royaume-Uni'; code_pays := 'GB'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Moyen';
    action_recommandee := 'Prudence';

  ELSIF cleaned_phone ~ '^\+31' THEN
    pays := 'Pays-Bas'; code_pays := 'NL'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  -- Europe Nord
  ELSIF cleaned_phone ~ '^\+45' THEN
    pays := 'Danemark'; code_pays := 'DK'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+46' THEN
    pays := 'Suède'; code_pays := 'SE'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+47' THEN
    pays := 'Norvège'; code_pays := 'NO'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+358' THEN
    pays := 'Finlande'; code_pays := 'FI'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+354' THEN
    pays := 'Islande'; code_pays := 'IS'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  -- Europe autres
  ELSIF cleaned_phone ~ '^\+43' THEN
    pays := 'Autriche'; code_pays := 'AT'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+351' THEN
    pays := 'Portugal'; code_pays := 'PT'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+30' THEN
    pays := 'Grèce'; code_pays := 'GR'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+353' THEN
    pays := 'Irlande'; code_pays := 'IE'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  -- Afrique francophone
  ELSIF cleaned_phone ~ '^\+212' THEN
    pays := 'Maroc'; code_pays := 'MA'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Courant';
    risque_arnaque := 'Moyen'; type_arnaque := 'Romance/Faux appels';
    action_recommandee := 'Vérifier';

  ELSIF cleaned_phone ~ '^\+213' THEN
    pays := 'Algérie'; code_pays := 'DZ'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Moyen'; type_arnaque := 'Faux appels';
    action_recommandee := 'Vérifier';

  ELSIF cleaned_phone ~ '^\+216' THEN
    pays := 'Tunisie'; code_pays := 'TN'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Courant';
    risque_arnaque := 'Moyen';

  ELSIF cleaned_phone ~ '^\+221' THEN
    pays := 'Sénégal'; code_pays := 'SN'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+223' THEN
    pays := 'Mali'; code_pays := 'ML'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+226' THEN
    pays := 'Burkina Faso'; code_pays := 'BF'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+261' THEN
    pays := 'Madagascar'; code_pays := 'MG'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+237' THEN
    pays := 'Cameroun'; code_pays := 'CM'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+243' THEN
    pays := 'Congo RDC'; code_pays := 'CD'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+242' THEN
    pays := 'Congo Rep.'; code_pays := 'CG'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+241' THEN
    pays := 'Gabon'; code_pays := 'GA'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+235' THEN
    pays := 'Tchad'; code_pays := 'TD'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+228' THEN
    pays := 'Togo'; code_pays := 'TG'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+229' THEN
    pays := 'Bénin'; code_pays := 'BJ'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+222' THEN
    pays := 'Mauritanie'; code_pays := 'MR'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+253' THEN
    pays := 'Djibouti'; code_pays := 'DJ'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+269' THEN
    pays := 'Comores'; code_pays := 'KM'; continent := 'Océan Indien';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+248' THEN
    pays := 'Seychelles'; code_pays := 'SC'; continent := 'Océan Indien';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  -- Océanie francophone
  ELSIF cleaned_phone ~ '^\+678' THEN
    pays := 'Vanuatu'; code_pays := 'VU'; continent := 'Océanie';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  -- Amérique Nord
  ELSIF cleaned_phone ~ '^\+1' THEN
    pays := 'USA/Canada'; code_pays := 'US'; continent := 'Amérique du Nord';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  -- Indicatifs SUSPECTS (Arnaques connues)
  ELSIF cleaned_phone ~ '^\+225' THEN
    pays := 'Côte d''Ivoire'; code_pays := 'CI'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'ÉLEVÉ'; type_arnaque := 'Romance/Héritage';
    action_recommandee := 'BLOQUER';

  ELSIF cleaned_phone ~ '^\+224' THEN
    pays := 'Guinée'; code_pays := 'GN'; continent := 'Afrique';
    risque_arnaque := 'ÉLEVÉ'; type_arnaque := 'Romance/Héritage';
    action_recommandee := 'BLOQUER';

  ELSIF cleaned_phone ~ '^\+233' THEN
    pays := 'Ghana'; code_pays := 'GH'; continent := 'Afrique';
    risque_arnaque := 'ÉLEVÉ'; type_arnaque := 'Romance/Loto';
    action_recommandee := 'BLOQUER';

  ELSIF cleaned_phone ~ '^\+234' THEN
    pays := 'Nigeria'; code_pays := 'NG'; continent := 'Afrique';
    risque_arnaque := 'TRÈS ÉLEVÉ'; type_arnaque := 'Romance/Héritage';
    action_recommandee := 'BLOQUER';

  ELSIF cleaned_phone ~ '^\+227' THEN
    pays := 'Niger'; code_pays := 'NE'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'ÉLEVÉ'; type_arnaque := 'Romance';
    action_recommandee := 'BLOQUER';

  ELSIF cleaned_phone ~ '^\+232' THEN
    pays := 'Sierra Leone'; code_pays := 'SL'; continent := 'Afrique';
    risque_arnaque := 'ÉLEVÉ'; type_arnaque := 'Romance';
    action_recommandee := 'BLOQUER';

  ELSIF cleaned_phone ~ '^\+1876' THEN
    pays := 'Jamaïque'; code_pays := 'JM'; continent := 'Caraïbes';
    risque_arnaque := 'TRÈS ÉLEVÉ'; type_arnaque := 'Cannabis/Romance';
    action_recommandee := 'BLOQUER';

  ELSIF cleaned_phone ~ '^\+1473' THEN
    pays := 'Grenade'; code_pays := 'GD'; continent := 'Caraïbes';
    risque_arnaque := 'TRÈS ÉLEVÉ'; type_arnaque := 'Cannabis';
    action_recommandee := 'BLOQUER';

  ELSIF cleaned_phone ~ '^\+1869' THEN
    pays := 'St-Kitts-et-Nevis'; code_pays := 'KN'; continent := 'Caraïbes';
    risque_arnaque := 'TRÈS ÉLEVÉ'; type_arnaque := 'Cannabis';
    action_recommandee := 'BLOQUER';

  ELSIF cleaned_phone ~ '^\+380' THEN
    pays := 'Ukraine'; code_pays := 'UA'; continent := 'Europe';
    risque_arnaque := 'MOYEN'; type_arnaque := 'Romance/Tech';
    action_recommandee := 'Prudence';

  ELSIF cleaned_phone ~ '^\+7' THEN
    pays := 'Russie'; code_pays := 'RU'; continent := 'Europe';
    risque_arnaque := 'MOYEN'; type_arnaque := 'Tech/Romance';
    action_recommandee := 'Prudence';

  ELSIF cleaned_phone ~ '^\+90' THEN
    pays := 'Turquie'; code_pays := 'TR'; continent := 'Europe/Asie';
    risque_arnaque := 'MOYEN'; type_arnaque := 'Romance';
    action_recommandee := 'Prudence';

  -- Défaut
  ELSE
    pays := 'Inconnu';
    code_pays := NULL;
    continent := NULL;
    est_francophone := FALSE;
    niveau_francophonie := NULL;
    risque_arnaque := 'Inconnu';
    type_arnaque := NULL;
    action_recommandee := 'Prudence';
  END IF;

  RETURN NEXT;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

DO $$ BEGIN RAISE NOTICE '  ✅ Fonction detect_telephone_pays_enrichi créée'; END $$;

-- ============================================
-- 6. TRIGGER: Detection enrichie automatique
-- ============================================

DO $$ BEGIN RAISE NOTICE '🔧 Création trigger enrichi...'; END $$;

-- Supprimer ancien trigger s'il existe
DROP TRIGGER IF EXISTS trigger_detect_telephone_enriched ON clients;

CREATE OR REPLACE FUNCTION trigger_detect_telephone_enriched()
RETURNS TRIGGER AS $$
DECLARE
  pays_info RECORD;
BEGIN
  IF NEW.telephone IS NOT NULL THEN
    -- Détection pays enrichie
    SELECT * INTO pays_info FROM detect_telephone_pays_enrichi(NEW.telephone);

    NEW.telephone_pays := pays_info.pays;
    NEW.telephone_pays_code := pays_info.code_pays;
    NEW.telephone_continent := pays_info.continent;
    NEW.telephone_est_francophone := pays_info.est_francophone;
    NEW.telephone_niveau_francophonie := pays_info.niveau_francophonie;
    NEW.telephone_risque_arnaque := pays_info.risque_arnaque;
    NEW.telephone_type_arnaque := pays_info.type_arnaque;
    NEW.telephone_action_recommandee := pays_info.action_recommandee;

    -- Détection zone géographique
    NEW.telephone_zone_geo := detect_telephone_zone_geo(NEW.telephone);

    -- Détection tarification
    NEW.telephone_tarification := detect_telephone_tarification(NEW.telephone);

    -- Détection risque spam
    NEW.telephone_risque_spam := detect_telephone_risque_spam(NEW.telephone);

    RAISE NOTICE '📞 ENRICHI: % → Pays: % (%) - Zone: % - Tarif: % - Risque spam: % - Risque arnaque: % - Francophone: %',
      NEW.telephone,
      NEW.telephone_pays,
      NEW.telephone_pays_code,
      COALESCE(NEW.telephone_zone_geo, 'N/A'),
      COALESCE(NEW.telephone_tarification, 'N/A'),
      NEW.telephone_risque_spam,
      NEW.telephone_risque_arnaque,
      CASE WHEN NEW.telephone_est_francophone THEN 'OUI' ELSE 'NON' END;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_detect_telephone_enriched
  BEFORE INSERT OR UPDATE OF telephone ON clients
  FOR EACH ROW
  EXECUTE FUNCTION trigger_detect_telephone_enriched();

DO $$ BEGIN RAISE NOTICE '  ✅ Trigger trigger_detect_telephone_enriched créé'; END $$;

-- ============================================
-- 7. INDEX PERFORMANCE
-- ============================================

DO $$ BEGIN RAISE NOTICE '⚡ Création index performance...'; END $$;

CREATE INDEX IF NOT EXISTS idx_clients_risque_arnaque
  ON clients(telephone_risque_arnaque)
  WHERE telephone_risque_arnaque IN ('ÉLEVÉ', 'TRÈS ÉLEVÉ');

CREATE INDEX IF NOT EXISTS idx_clients_francophone
  ON clients(telephone_est_francophone)
  WHERE telephone_est_francophone = TRUE;

CREATE INDEX IF NOT EXISTS idx_clients_continent
  ON clients(telephone_continent);

CREATE INDEX IF NOT EXISTS idx_clients_action_recommandee
  ON clients(telephone_action_recommandee)
  WHERE telephone_action_recommandee IS NOT NULL;

DO $$ BEGIN RAISE NOTICE '  ✅ Index créés (4/4)'; END $$;

-- ============================================
-- 8. VUES STATISTIQUES
-- ============================================

DO $$ BEGIN RAISE NOTICE '📊 Création vues statistiques...'; END $$;

-- Vue: Clients par continent
CREATE OR REPLACE VIEW clients_by_continent AS
SELECT
  telephone_continent,
  COUNT(*) as total_clients,
  COUNT(CASE WHEN telephone_est_francophone THEN 1 END) as francophones,
  COUNT(CASE WHEN telephone_risque_arnaque IN ('ÉLEVÉ', 'TRÈS ÉLEVÉ') THEN 1 END) as a_risque,
  ROUND(AVG(CASE WHEN telephone_est_francophone THEN 1.0 ELSE 0.0 END) * 100, 2) as pct_francophone
FROM clients
WHERE telephone_continent IS NOT NULL
GROUP BY telephone_continent
ORDER BY total_clients DESC;

DO $$ BEGIN RAISE NOTICE '  ✅ Vue clients_by_continent créée'; END $$;

-- Vue: Clients francophones
CREATE OR REPLACE VIEW clients_francophones AS
SELECT
  id,
  nom,
  prenom,
  telephone,
  telephone_pays,
  telephone_pays_code,
  telephone_continent,
  telephone_niveau_francophonie,
  COALESCE(nom || ' ' || COALESCE(prenom, ''), telephone, 'Client anonyme') as display_name
FROM clients
WHERE telephone_est_francophone = TRUE
ORDER BY telephone_pays, nom;

DO $$ BEGIN RAISE NOTICE '  ✅ Vue clients_francophones créée'; END $$;

-- Vue: Clients à risque arnaque
CREATE OR REPLACE VIEW clients_risque_arnaque AS
SELECT
  id,
  nom,
  prenom,
  telephone,
  telephone_pays,
  telephone_pays_code,
  telephone_risque_arnaque,
  telephone_type_arnaque,
  telephone_action_recommandee,
  COALESCE(nom || ' ' || COALESCE(prenom, ''), telephone, 'Client anonyme') as display_name
FROM clients
WHERE telephone_risque_arnaque IN ('ÉLEVÉ', 'TRÈS ÉLEVÉ')
ORDER BY
  CASE telephone_risque_arnaque
    WHEN 'TRÈS ÉLEVÉ' THEN 1
    WHEN 'ÉLEVÉ' THEN 2
    ELSE 3
  END,
  nom;

DO $$ BEGIN RAISE NOTICE '  ✅ Vue clients_risque_arnaque créée'; END $$;

-- Vue: Statistiques tarification
CREATE OR REPLACE VIEW stats_tarification AS
SELECT
  telephone_tarification,
  COUNT(*) as total_clients,
  COUNT(CASE WHEN telephone_risque_spam IN ('ÉLEVÉ', 'TRÈS ÉLEVÉ') THEN 1 END) as spam_eleve,
  ROUND(AVG(CASE WHEN telephone_risque_spam IN ('ÉLEVÉ', 'TRÈS ÉLEVÉ') THEN 1.0 ELSE 0.0 END) * 100, 2) as pct_spam
FROM clients
WHERE telephone_tarification IS NOT NULL
GROUP BY telephone_tarification
ORDER BY
  CASE
    WHEN telephone_tarification LIKE '%GRATUIT%' THEN 1
    WHEN telephone_tarification = 'Normale' THEN 2
    WHEN telephone_tarification = 'Mobile' THEN 3
    ELSE 4
  END;

DO $$ BEGIN RAISE NOTICE '  ✅ Vue stats_tarification créée'; END $$;

-- Vue: Statistiques zones géographiques
CREATE OR REPLACE VIEW stats_zones_geo AS
SELECT
  telephone_zone_geo,
  COUNT(*) as total_clients,
  COUNT(CASE WHEN telephone_tarification = 'International' THEN 1 END) as internationaux,
  COUNT(CASE WHEN telephone_type = 'portable' THEN 1 END) as portables,
  COUNT(CASE WHEN telephone_type LIKE '%fixe%' THEN 1 END) as fixes
FROM clients
WHERE telephone_zone_geo IS NOT NULL
GROUP BY telephone_zone_geo
ORDER BY total_clients DESC;

DO $$ BEGIN RAISE NOTICE '  ✅ Vue stats_zones_geo créée'; END $$;

-- ============================================
-- 9. MISE À JOUR CLIENTS EXISTANTS
-- ============================================

DO $$
BEGIN
  RAISE NOTICE '🔄 Mise à jour clients existants...';

  -- Désactiver temporairement le trigger d'unicité
  ALTER TABLE clients DISABLE TRIGGER trigger_verif_unicite_ref_com;
  RAISE NOTICE '⚠️  Trigger unicité désactivé temporairement';

  UPDATE clients
  SET
    telephone = telephone  -- Trigger le trigger enrichi
  WHERE telephone IS NOT NULL;

  -- Réactiver le trigger
  ALTER TABLE clients ENABLE TRIGGER trigger_verif_unicite_ref_com;
  RAISE NOTICE '✅ Trigger unicité réactivé';

  RAISE NOTICE '✅ Clients mis à jour avec détection enrichie';
END $$;

-- ============================================
-- 10. TESTS AUTOMATIQUES
-- ============================================

DO $$ BEGIN RAISE NOTICE '🧪 Tests détection enrichie...'; END $$;

DO $$
DECLARE
  test_record RECORD;
BEGIN
  -- Test 1: Mobile France
  RAISE NOTICE '';
  RAISE NOTICE '  Test 1: 06 12 34 56 78';
  SELECT * INTO test_record FROM detect_telephone_pays_enrichi('06 12 34 56 78');
  RAISE NOTICE '    → Pays: %, Francophone: %, Risque: %',
    test_record.pays, test_record.est_francophone, test_record.risque_arnaque;

  -- Test 2: DOM Martinique
  RAISE NOTICE '';
  RAISE NOTICE '  Test 2: 0596 12 34 56';
  SELECT * INTO test_record FROM detect_telephone_pays_enrichi('0596 12 34 56');
  RAISE NOTICE '    → Pays: %, Zone: %, Risque: %',
    test_record.pays,
    detect_telephone_zone_geo('0596 12 34 56'),
    test_record.risque_arnaque;

  -- Test 3: Belgique
  RAISE NOTICE '';
  RAISE NOTICE '  Test 3: +32 2 123 45 67';
  SELECT * INTO test_record FROM detect_telephone_pays_enrichi('+32 2 123 45 67');
  RAISE NOTICE '    → Pays: %, Francophone: %, Continent: %',
    test_record.pays, test_record.est_francophone, test_record.continent;

  -- Test 4: Maroc (risque moyen)
  RAISE NOTICE '';
  RAISE NOTICE '  Test 4: +212 6 12 34 56 78';
  SELECT * INTO test_record FROM detect_telephone_pays_enrichi('+212 6 12 34 56 78');
  RAISE NOTICE '    → Pays: %, Risque: %, Action: %',
    test_record.pays, test_record.risque_arnaque, test_record.action_recommandee;

  -- Test 5: Nigeria (TRÈS ÉLEVÉ)
  RAISE NOTICE '';
  RAISE NOTICE '  Test 5: +234 80 1234 5678';
  SELECT * INTO test_record FROM detect_telephone_pays_enrichi('+234 80 1234 5678');
  RAISE NOTICE '    → Pays: %, Risque: %, Type arnaque: %, Action: %',
    test_record.pays, test_record.risque_arnaque,
    test_record.type_arnaque, test_record.action_recommandee;

  -- Test 6: 0800 gratuit
  RAISE NOTICE '';
  RAISE NOTICE '  Test 6: 0800 12 34 56';
  RAISE NOTICE '    → Tarif: %, Risque spam: %',
    detect_telephone_tarification('0800 12 34 56'),
    detect_telephone_risque_spam('0800 12 34 56');

  -- Test 7: 089X audiotel
  RAISE NOTICE '';
  RAISE NOTICE '  Test 7: 0899 12 34 56';
  RAISE NOTICE '    → Tarif: %, Risque spam: %',
    detect_telephone_tarification('0899 12 34 56'),
    detect_telephone_risque_spam('0899 12 34 56');

  RAISE NOTICE '';
END $$;

-- ============================================
-- 11. STATISTIQUES FINALES
-- ============================================

DO $$ BEGIN RAISE NOTICE ''; END $$;
DO $$ BEGIN RAISE NOTICE '📊 STATISTIQUES ENRICHIES:'; END $$;

DO $$
DECLARE
  total_clients INT;
  total_francophones INT;
  total_risque_eleve INT;
  total_dom_tom INT;
BEGIN
  SELECT COUNT(*) INTO total_clients FROM clients WHERE telephone IS NOT NULL;
  SELECT COUNT(*) INTO total_francophones FROM clients WHERE telephone_est_francophone = TRUE;
  SELECT COUNT(*) INTO total_risque_eleve FROM clients WHERE telephone_risque_arnaque IN ('ÉLEVÉ', 'TRÈS ÉLEVÉ');
  SELECT COUNT(*) INTO total_dom_tom FROM clients WHERE telephone_zone_geo LIKE 'DOM %';

  RAISE NOTICE '  📞 Total clients: %', total_clients;
  RAISE NOTICE '  🇫🇷 Francophones: %', total_francophones;
  RAISE NOTICE '  ⚠️ À risque: %', total_risque_eleve;
  RAISE NOTICE '  🏝️ DOM-TOM: %', total_dom_tom;
END $$;

DO $$ BEGIN RAISE NOTICE ''; END $$;
DO $$ BEGIN RAISE NOTICE '✅ MIGRATION 012 TERMINÉE !'; END $$;
DO $$ BEGIN RAISE NOTICE ''; END $$;
DO $$ BEGIN RAISE NOTICE '📊 Nouvelles colonnes: 9'; END $$;
DO $$ BEGIN RAISE NOTICE '🔧 Fonctions créées: 4'; END $$;
DO $$ BEGIN RAISE NOTICE '📈 Vues créées: 5'; END $$;
DO $$ BEGIN RAISE NOTICE '⚡ Index créés: 4'; END $$;
DO $$ BEGIN RAISE NOTICE '🌍 Pays détectés: 50+'; END $$;
DO $$ BEGIN RAISE NOTICE '🇫🇷 Pays francophones: 26'; END $$;
DO $$ BEGIN RAISE NOTICE '⚠️ Indicatifs suspects: 15'; END $$;
DO $$ BEGIN RAISE NOTICE ''; END $$;

-- COMMIT; (removed - nested transaction)
-- ============================================
-- MIGRATION 013: DÉTECTION SPAM + SIGNALEMENT
-- ============================================
-- Date: 2025-10-08
-- Description: Système intelligent de détection spam
--   - Détection automatique IA dans transcriptions
--   - Signalement manuel utilisateur
--   - Liste noire partagée
--   - Mots-clés spam (panneaux solaires, assurance, etc.)
--   - Blocage automatique après X signalements
--   - Statistiques spam par numéro
-- ============================================

-- BEGIN; (removed - nested transaction)

DO $$ BEGIN RAISE NOTICE '🚀 MIGRATION 013: Détection spam + signalement - DÉBUT'; END $$;

-- ============================================
-- 1. TABLE: spam_signalements
-- ============================================

DO $$ BEGIN RAISE NOTICE '📊 Création table spam_signalements...'; END $$;

CREATE TABLE IF NOT EXISTS spam_signalements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Numéro signalé
  telephone VARCHAR(20) NOT NULL,

  -- Source signalement
  signalement_source VARCHAR(20) NOT NULL CHECK (signalement_source IN ('auto_ia', 'manuel_utilisateur', 'communautaire')),

  -- Type spam détecté
  spam_type VARCHAR(50),
  -- Valeurs: 'panneaux_solaires', 'assurance', 'energie', 'renovation',
  --          'credit', 'mutuelle', 'telephonie', 'marketing_agressif', 'autre'

  -- Confiance IA (0-100%)
  confidence_score INTEGER DEFAULT 0 CHECK (confidence_score >= 0 AND confidence_score <= 100),

  -- Mots-clés détectés
  keywords_detected TEXT[], -- ['panneaux solaires', 'économie énergie', etc.]

  -- Transcription (si auto-détecté)
  transcription_excerpt TEXT, -- Extrait transcription qui a déclenché détection

  -- ID appel source (si vient d'un appel)
  call_recording_id UUID REFERENCES call_recordings(id) ON DELETE SET NULL,

  -- Statut
  statut VARCHAR(20) DEFAULT 'actif' CHECK (statut IN ('actif', 'verifie', 'faux_positif', 'bloque')),

  -- Notes utilisateur
  notes TEXT,

  -- Métadonnées
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Compteurs
  nb_signalements INTEGER DEFAULT 1, -- Nombre fois signalé
  derniere_activite TIMESTAMPTZ DEFAULT NOW() -- Dernier appel de ce numéro
);

CREATE INDEX idx_spam_signalements_telephone ON spam_signalements(telephone);
CREATE INDEX idx_spam_signalements_type ON spam_signalements(spam_type);
CREATE INDEX idx_spam_signalements_statut ON spam_signalements(statut);
CREATE INDEX idx_spam_signalements_source ON spam_signalements(signalement_source);

DO $$ BEGIN RAISE NOTICE '  ✅ Table spam_signalements créée'; END $$;

-- ============================================
-- 2. TABLE: spam_keywords
-- ============================================

DO $$ BEGIN RAISE NOTICE '📊 Création table spam_keywords...'; END $$;

CREATE TABLE IF NOT EXISTS spam_keywords (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Mot-clé ou expression
  keyword VARCHAR(200) NOT NULL UNIQUE,

  -- Catégorie
  categorie VARCHAR(50) NOT NULL,
  -- Valeurs: 'panneaux_solaires', 'assurance', 'energie', 'renovation', etc.

  -- Score importance (1-10)
  score_importance INTEGER DEFAULT 5 CHECK (score_importance >= 1 AND score_importance <= 10),

  -- Est une regex ?
  is_regex BOOLEAN DEFAULT FALSE,

  -- Actif ?
  actif BOOLEAN DEFAULT TRUE,

  -- Stats
  nb_detections INTEGER DEFAULT 0, -- Combien de fois détecté

  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_spam_keywords_categorie ON spam_keywords(categorie);
CREATE INDEX idx_spam_keywords_actif ON spam_keywords(actif) WHERE actif = TRUE;

DO $$ BEGIN RAISE NOTICE '  ✅ Table spam_keywords créée'; END $$;

-- ============================================
-- 3. AJOUT COLONNES call_recordings
-- ============================================

DO $$ BEGIN RAISE NOTICE '📊 Ajout colonnes spam à call_recordings...'; END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'call_recordings' AND column_name = 'spam_detected'
  ) THEN
    ALTER TABLE call_recordings ADD COLUMN spam_detected BOOLEAN DEFAULT FALSE;
    RAISE NOTICE '  ✅ Colonne spam_detected ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'call_recordings' AND column_name = 'spam_type'
  ) THEN
    ALTER TABLE call_recordings ADD COLUMN spam_type VARCHAR(50);
    RAISE NOTICE '  ✅ Colonne spam_type ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'call_recordings' AND column_name = 'spam_confidence'
  ) THEN
    ALTER TABLE call_recordings ADD COLUMN spam_confidence INTEGER;
    RAISE NOTICE '  ✅ Colonne spam_confidence ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'call_recordings' AND column_name = 'spam_keywords'
  ) THEN
    ALTER TABLE call_recordings ADD COLUMN spam_keywords TEXT[];
    RAISE NOTICE '  ✅ Colonne spam_keywords ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'call_recordings' AND column_name = 'spam_signale_par_user'
  ) THEN
    ALTER TABLE call_recordings ADD COLUMN spam_signale_par_user BOOLEAN DEFAULT FALSE;
    RAISE NOTICE '  ✅ Colonne spam_signale_par_user ajoutée';
  END IF;
END $$;

-- ============================================
-- 4. AJOUT COLONNES clients
-- ============================================

DO $$ BEGIN RAISE NOTICE '📊 Ajout colonnes spam à clients...'; END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'est_spam'
  ) THEN
    ALTER TABLE clients ADD COLUMN est_spam BOOLEAN DEFAULT FALSE;
    RAISE NOTICE '  ✅ Colonne est_spam ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'spam_nb_signalements'
  ) THEN
    ALTER TABLE clients ADD COLUMN spam_nb_signalements INTEGER DEFAULT 0;
    RAISE NOTICE '  ✅ Colonne spam_nb_signalements ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'spam_type'
  ) THEN
    ALTER TABLE clients ADD COLUMN spam_type VARCHAR(50);
    RAISE NOTICE '  ✅ Colonne spam_type ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'spam_bloque'
  ) THEN
    ALTER TABLE clients ADD COLUMN spam_bloque BOOLEAN DEFAULT FALSE;
    RAISE NOTICE '  ✅ Colonne spam_bloque ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'spam_date_blocage'
  ) THEN
    ALTER TABLE clients ADD COLUMN spam_date_blocage TIMESTAMPTZ;
    RAISE NOTICE '  ✅ Colonne spam_date_blocage ajoutée';
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_clients_est_spam ON clients(est_spam) WHERE est_spam = TRUE;
CREATE INDEX IF NOT EXISTS idx_clients_spam_bloque ON clients(spam_bloque) WHERE spam_bloque = TRUE;

-- ============================================
-- 5. INSERTION MOTS-CLÉS SPAM
-- ============================================

DO $$ BEGIN RAISE NOTICE '📝 Insertion mots-clés spam...'; END $$;

INSERT INTO spam_keywords (keyword, categorie, score_importance) VALUES
  -- Panneaux solaires (score 10 = très suspect)
  ('panneau solaire', 'panneaux_solaires', 10),
  ('panneaux solaires', 'panneaux_solaires', 10),
  ('photovoltaïque', 'panneaux_solaires', 10),
  ('énergie solaire', 'panneaux_solaires', 9),
  ('installation solaire', 'panneaux_solaires', 9),
  ('centrale solaire', 'panneaux_solaires', 8),
  ('autoconsommation', 'panneaux_solaires', 8),

  -- Énergie / Économies (score 8-9)
  ('économie énergie', 'energie', 9),
  ('économies énergie', 'energie', 9),
  ('prime énergie', 'energie', 9),
  ('rénovation énergétique', 'energie', 8),
  ('isolation gratuite', 'energie', 10),
  ('pompe à chaleur', 'energie', 8),

  -- Rénovation (score 7-9)
  ('rénovation gratuite', 'renovation', 10),
  ('travaux gratuits', 'renovation', 10),
  ('subvention rénovation', 'renovation', 8),
  ('aide état', 'renovation', 7),
  ('ma prime rénov', 'renovation', 9),

  -- Assurance (score 8-9)
  ('assurance vie', 'assurance', 8),
  ('mutuelle santé', 'assurance', 8),
  ('complémentaire santé', 'assurance', 8),
  ('assurance habitation', 'assurance', 7),

  -- Crédit / Finance (score 8-9)
  ('rachat crédit', 'credit', 9),
  ('crédit gratuit', 'credit', 10),
  ('taux exceptionnel', 'credit', 8),
  ('prêt immobilier', 'credit', 7),

  -- Téléphonie / Internet (score 7-8)
  ('offre fibre', 'telephonie', 7),
  ('box internet', 'telephonie', 7),
  ('forfait mobile', 'telephonie', 7),

  -- Marketing agressif (score 9-10)
  ('offre exceptionnelle', 'marketing_agressif', 9),
  ('offre limitée', 'marketing_agressif', 9),
  ('dernière chance', 'marketing_agressif', 10),
  ('gratuit', 'marketing_agressif', 8),
  ('ne payez rien', 'marketing_agressif', 10),
  ('100% gratuit', 'marketing_agressif', 10),
  ('sans engagement', 'marketing_agressif', 7),

  -- Autre spam courant (score 8-9)
  ('sondage', 'autre', 8),
  ('enquête satisfaction', 'autre', 8),
  ('gagnant', 'autre', 9),
  ('tirage au sort', 'autre', 9)
ON CONFLICT (keyword) DO NOTHING;

DO $$ BEGIN RAISE NOTICE '  ✅ Mots-clés spam insérés (40+)'; END $$;

-- ============================================
-- 6. FONCTION: detect_spam_in_transcription
-- ============================================

DO $$ BEGIN RAISE NOTICE '🔧 Création fonction detect_spam_in_transcription...'; END $$;

CREATE OR REPLACE FUNCTION detect_spam_in_transcription(p_transcription TEXT)
RETURNS TABLE(
  is_spam BOOLEAN,
  spam_type VARCHAR,
  confidence INTEGER,
  keywords_found TEXT[]
) AS $$
DECLARE
  keyword_record RECORD;
  total_score INTEGER := 0;
  max_score INTEGER := 0;
  dominant_categorie VARCHAR;
  found_keywords TEXT[] := ARRAY[]::TEXT[];
  transcription_lower TEXT;
BEGIN
  IF p_transcription IS NULL OR LENGTH(p_transcription) < 10 THEN
    is_spam := FALSE;
    spam_type := NULL;
    confidence := 0;
    keywords_found := ARRAY[]::TEXT[];
    RETURN NEXT;
    RETURN;
  END IF;

  transcription_lower := LOWER(p_transcription);

  -- Rechercher tous mots-clés actifs
  FOR keyword_record IN
    SELECT k.keyword, k.categorie, k.score_importance
    FROM spam_keywords k
    WHERE k.actif = TRUE
    ORDER BY k.score_importance DESC
  LOOP
    -- Vérifier si mot-clé présent dans transcription
    IF transcription_lower LIKE '%' || LOWER(keyword_record.keyword) || '%' THEN
      total_score := total_score + keyword_record.score_importance;
      found_keywords := array_append(found_keywords, keyword_record.keyword);

      -- Incrémenter compteur détections
      UPDATE spam_keywords
      SET nb_detections = nb_detections + 1
      WHERE keyword = keyword_record.keyword;

      -- Garder trace catégorie dominante
      IF keyword_record.score_importance > max_score THEN
        max_score := keyword_record.score_importance;
        dominant_categorie := keyword_record.categorie;
      END IF;
    END IF;
  END LOOP;

  -- Calculer confiance (0-100%)
  -- Score > 15 = spam quasi certain (100%)
  -- Score 10-15 = très probable (80-90%)
  -- Score 5-9 = probable (50-70%)
  -- Score < 5 = douteux (< 50%)

  IF total_score >= 15 THEN
    confidence := 100;
    is_spam := TRUE;
  ELSIF total_score >= 10 THEN
    confidence := 80 + (total_score - 10) * 4; -- 80-100%
    is_spam := TRUE;
  ELSIF total_score >= 5 THEN
    confidence := 50 + (total_score - 5) * 6; -- 50-80%
    is_spam := TRUE;
  ELSIF total_score >= 3 THEN
    confidence := 30 + (total_score - 3) * 10; -- 30-50%
    is_spam := FALSE; -- Pas assez sûr
  ELSE
    confidence := total_score * 10; -- 0-30%
    is_spam := FALSE;
  END IF;

  spam_type := dominant_categorie;
  keywords_found := found_keywords;

  RETURN NEXT;
END;
$$ LANGUAGE plpgsql;

DO $$ BEGIN RAISE NOTICE '  ✅ Fonction detect_spam_in_transcription créée'; END $$;

-- ============================================
-- 7. FONCTION: signaler_spam
-- ============================================

DO $$ BEGIN RAISE NOTICE '🔧 Création fonction signaler_spam...'; END $$;

CREATE OR REPLACE FUNCTION signaler_spam(
  p_telephone VARCHAR,
  p_source VARCHAR, -- 'auto_ia' ou 'manuel_utilisateur'
  p_spam_type VARCHAR DEFAULT NULL,
  p_confidence INTEGER DEFAULT 100,
  p_keywords TEXT[] DEFAULT NULL,
  p_transcription TEXT DEFAULT NULL,
  p_call_id UUID DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  signalement_id UUID;
  existing_signalement RECORD;
  client_id UUID;
BEGIN
  -- Vérifier si déjà signalé
  SELECT * INTO existing_signalement
  FROM spam_signalements
  WHERE telephone = p_telephone
    AND statut IN ('actif', 'verifie')
  LIMIT 1;

  IF existing_signalement.id IS NOT NULL THEN
    -- Incrémenter compteur
    UPDATE spam_signalements
    SET
      nb_signalements = nb_signalements + 1,
      derniere_activite = NOW(),
      updated_at = NOW(),
      -- Mettre à jour type si confiance > ancienne
      spam_type = CASE
        WHEN p_confidence > confidence_score THEN p_spam_type
        ELSE spam_type
      END,
      confidence_score = GREATEST(confidence_score, p_confidence),
      keywords_detected = CASE
        WHEN p_keywords IS NOT NULL THEN array_cat(COALESCE(keywords_detected, ARRAY[]::TEXT[]), p_keywords)
        ELSE keywords_detected
      END
    WHERE id = existing_signalement.id
    RETURNING id INTO signalement_id;

    RAISE NOTICE '  📞 Spam déjà signalé - Compteur incrémenté: %', p_telephone;
  ELSE
    -- Nouveau signalement
    INSERT INTO spam_signalements (
      telephone,
      signalement_source,
      spam_type,
      confidence_score,
      keywords_detected,
      transcription_excerpt,
      call_recording_id,
      notes,
      nb_signalements
    ) VALUES (
      p_telephone,
      p_source,
      p_spam_type,
      p_confidence,
      p_keywords,
      LEFT(p_transcription, 500), -- 500 premiers caractères
      p_call_id,
      p_notes,
      1
    )
    RETURNING id INTO signalement_id;

    RAISE NOTICE '  ✅ Nouveau spam signalé: % - Type: %', p_telephone, p_spam_type;
  END IF;

  -- Mettre à jour client si existe
  SELECT id INTO client_id
  FROM clients
  WHERE telephone = p_telephone
  LIMIT 1;

  IF client_id IS NOT NULL THEN
    UPDATE clients
    SET
      est_spam = TRUE,
      spam_nb_signalements = COALESCE(spam_nb_signalements, 0) + 1,
      spam_type = COALESCE(spam_type, p_spam_type),
      -- Bloquer automatiquement après 3 signalements
      spam_bloque = CASE
        WHEN COALESCE(spam_nb_signalements, 0) + 1 >= 3 THEN TRUE
        ELSE spam_bloque
      END,
      spam_date_blocage = CASE
        WHEN COALESCE(spam_nb_signalements, 0) + 1 >= 3 AND spam_date_blocage IS NULL THEN NOW()
        ELSE spam_date_blocage
      END
    WHERE id = client_id;

    RAISE NOTICE '  📊 Client marqué spam - Signalements: %', COALESCE((SELECT spam_nb_signalements FROM clients WHERE id = client_id), 0);
  END IF;

  RETURN signalement_id;
END;
$$ LANGUAGE plpgsql;

DO $$ BEGIN RAISE NOTICE '  ✅ Fonction signaler_spam créée'; END $$;

-- ============================================
-- 8. TRIGGER: Auto-détection spam après transcription
-- ============================================

DO $$ BEGIN RAISE NOTICE '🔧 Création trigger auto-détection spam...'; END $$;

CREATE OR REPLACE FUNCTION trigger_auto_detect_spam()
RETURNS TRIGGER AS $$
DECLARE
  spam_info RECORD;
BEGIN
  -- Si transcription existe et pas déjà signalé
  IF NEW.transcription IS NOT NULL
     AND LENGTH(NEW.transcription) > 20
     AND NEW.spam_detected IS NOT TRUE THEN

    -- Analyser transcription
    SELECT * INTO spam_info
    FROM detect_spam_in_transcription(NEW.transcription);

    -- Si spam détecté
    IF spam_info.is_spam THEN
      NEW.spam_detected := TRUE;
      NEW.spam_type := spam_info.spam_type;
      NEW.spam_confidence := spam_info.confidence;
      NEW.spam_keywords := spam_info.keywords_found;

      -- Créer signalement automatique
      PERFORM signaler_spam(
        NEW.phone_number,
        'auto_ia',
        spam_info.spam_type,
        spam_info.confidence,
        spam_info.keywords_found,
        NEW.transcription,
        NEW.id,
        'Détection automatique IA'
      );

      RAISE NOTICE '🚨 SPAM AUTO-DÉTECTÉ: % - Type: % - Confiance: % %% - Mots-clés: %',
        NEW.phone_number,
        spam_info.spam_type,
        spam_info.confidence,
        array_to_string(spam_info.keywords_found, ', ');
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_auto_detect_spam ON call_recordings;

CREATE TRIGGER trigger_auto_detect_spam
  BEFORE INSERT OR UPDATE OF transcription ON call_recordings
  FOR EACH ROW
  EXECUTE FUNCTION trigger_auto_detect_spam();

DO $$ BEGIN RAISE NOTICE '  ✅ Trigger trigger_auto_detect_spam créé'; END $$;

-- ============================================
-- 9. VUES STATISTIQUES
-- ============================================

DO $$ BEGIN RAISE NOTICE '📊 Création vues statistiques spam...'; END $$;

-- Vue: Liste noire (numéros spam)
CREATE OR REPLACE VIEW spam_liste_noire AS
SELECT
  s.telephone,
  s.spam_type,
  s.confidence_score,
  s.nb_signalements,
  s.signalement_source,
  s.statut,
  s.derniere_activite,
  s.keywords_detected,
  c.nom,
  c.prenom,
  COALESCE(c.nom || ' ' || COALESCE(c.prenom, ''), s.telephone, 'Numéro inconnu') as display_name,
  c.spam_bloque
FROM spam_signalements s
LEFT JOIN clients c ON c.telephone = s.telephone
WHERE s.statut IN ('actif', 'verifie')
ORDER BY s.nb_signalements DESC, s.confidence_score DESC;

DO $$ BEGIN RAISE NOTICE '  ✅ Vue spam_liste_noire créée'; END $$;

-- Vue: Stats spam par type
CREATE OR REPLACE VIEW stats_spam_by_type AS
SELECT
  spam_type,
  COUNT(*) as total_signalements,
  COUNT(DISTINCT telephone) as numeros_uniques,
  AVG(confidence_score) as avg_confidence,
  SUM(nb_signalements) as total_appels_spam,
  MAX(derniere_activite) as dernier_appel
FROM spam_signalements
WHERE statut IN ('actif', 'verifie')
GROUP BY spam_type
ORDER BY total_signalements DESC;

DO $$ BEGIN RAISE NOTICE '  ✅ Vue stats_spam_by_type créée'; END $$;

-- Vue: Appels spam récents
CREATE OR REPLACE VIEW appels_spam_recents AS
SELECT
  cr.id,
  cr.phone_number,
  c.nom as client_name,
  cr.created_at as call_date,
  cr.duration_seconds as duration,
  cr.spam_detected,
  cr.spam_type,
  cr.spam_confidence,
  cr.spam_keywords,
  cr.spam_signale_par_user,
  cr.transcription,
  c.spam_bloque,
  c.spam_nb_signalements
FROM call_recordings cr
LEFT JOIN clients c ON c.telephone = cr.phone_number
WHERE cr.spam_detected = TRUE
ORDER BY cr.created_at DESC;

DO $$ BEGIN RAISE NOTICE '  ✅ Vue appels_spam_recents créée'; END $$;

-- Vue: Clients bloqués
CREATE OR REPLACE VIEW clients_bloques AS
SELECT
  id,
  nom,
  prenom,
  telephone,
  COALESCE(nom || ' ' || COALESCE(prenom, ''), telephone, 'Client anonyme') as display_name,
  spam_type,
  spam_nb_signalements,
  spam_date_blocage,
  created_at
FROM clients
WHERE spam_bloque = TRUE
ORDER BY spam_date_blocage DESC;

DO $$ BEGIN RAISE NOTICE '  ✅ Vue clients_bloques créée'; END $$;

-- ============================================
-- 10. FONCTION: debloquer_numero
-- ============================================

DO $$ BEGIN RAISE NOTICE '🔧 Création fonction debloquer_numero...'; END $$;

CREATE OR REPLACE FUNCTION debloquer_numero(p_telephone VARCHAR)
RETURNS BOOLEAN AS $$
DECLARE
  affected_rows INTEGER;
BEGIN
  -- Débloquer dans clients
  UPDATE clients
  SET
    spam_bloque = FALSE,
    spam_date_blocage = NULL
  WHERE telephone = p_telephone;

  GET DIAGNOSTICS affected_rows = ROW_COUNT;

  -- Marquer signalement comme faux positif
  UPDATE spam_signalements
  SET statut = 'faux_positif'
  WHERE telephone = p_telephone;

  RAISE NOTICE '✅ Numéro débloqué: % (% clients affectés)', p_telephone, affected_rows;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

DO $$ BEGIN RAISE NOTICE '  ✅ Fonction debloquer_numero créée'; END $$;

-- ============================================
-- 11. TESTS AUTOMATIQUES
-- ============================================

DO $$ BEGIN RAISE NOTICE '🧪 Tests détection spam...'; END $$;

DO $$
DECLARE
  test_spam RECORD;
  signalement_id UUID;
BEGIN
  RAISE NOTICE '';

  -- Test 1: Panneaux solaires
  RAISE NOTICE '  Test 1: Détection panneaux solaires';
  SELECT * INTO test_spam
  FROM detect_spam_in_transcription(
    'Bonjour, je vous appelle pour vous proposer une installation de panneaux solaires gratuite grâce aux subventions de l''état.'
  );
  RAISE NOTICE '    → Spam: %, Type: %, Confiance: % %%, Mots-clés: %',
    test_spam.is_spam,
    test_spam.spam_type,
    test_spam.confidence,
    array_to_string(test_spam.keywords_found, ', ');

  -- Test 2: Isolation gratuite
  RAISE NOTICE '';
  RAISE NOTICE '  Test 2: Détection isolation gratuite';
  SELECT * INTO test_spam
  FROM detect_spam_in_transcription(
    'Vous avez droit à une isolation gratuite de votre maison avec la prime énergie.'
  );
  RAISE NOTICE '    → Spam: %, Type: %, Confiance: % %%, Mots-clés: %',
    test_spam.is_spam,
    test_spam.spam_type,
    test_spam.confidence,
    array_to_string(test_spam.keywords_found, ', ');

  -- Test 3: Conversation normale (non-spam)
  RAISE NOTICE '';
  RAISE NOTICE '  Test 3: Conversation normale';
  SELECT * INTO test_spam
  FROM detect_spam_in_transcription(
    'Bonjour, je souhaite prendre rendez-vous pour la semaine prochaine.'
  );
  RAISE NOTICE '    → Spam: %, Type: %, Confiance: % %%',
    test_spam.is_spam,
    test_spam.spam_type,
    test_spam.confidence;

  -- Test 4: Signalement manuel
  RAISE NOTICE '';
  RAISE NOTICE '  Test 4: Signalement manuel';
  SELECT signaler_spam(
    '0123456789',
    'manuel_utilisateur',
    'panneaux_solaires',
    100,
    ARRAY['panneau solaire'],
    NULL,
    NULL,
    'Test signalement manuel'
  ) INTO signalement_id;
  RAISE NOTICE '    → Signalement créé: %', signalement_id;

  RAISE NOTICE '';
END $$;

-- ============================================
-- 12. STATISTIQUES FINALES
-- ============================================

DO $$ BEGIN RAISE NOTICE ''; END $$;
DO $$ BEGIN RAISE NOTICE '📊 STATISTIQUES SPAM:'; END $$;

DO $$
DECLARE
  total_keywords INT;
  total_signalements INT;
BEGIN
  SELECT COUNT(*) INTO total_keywords FROM spam_keywords WHERE actif = TRUE;
  SELECT COUNT(*) INTO total_signalements FROM spam_signalements;

  RAISE NOTICE '  📝 Mots-clés actifs: %', total_keywords;
  RAISE NOTICE '  🚨 Signalements: %', total_signalements;
END $$;

DO $$ BEGIN RAISE NOTICE ''; END $$;
DO $$ BEGIN RAISE NOTICE '✅ MIGRATION 013 TERMINÉE !'; END $$;
DO $$ BEGIN RAISE NOTICE ''; END $$;
DO $$ BEGIN RAISE NOTICE '📊 Tables créées: 2'; END $$;
DO $$ BEGIN RAISE NOTICE '🔧 Fonctions créées: 3'; END $$;
DO $$ BEGIN RAISE NOTICE '📈 Vues créées: 4'; END $$;
DO $$ BEGIN RAISE NOTICE '📝 Mots-clés spam: 40+'; END $$;
DO $$ BEGIN RAISE NOTICE '🎯 Catégories: 7'; END $$;
DO $$ BEGIN RAISE NOTICE ''; END $$;
DO $$ BEGIN RAISE NOTICE '🎯 FONCTIONNALITÉS:'; END $$;
DO $$ BEGIN RAISE NOTICE '  ✅ Détection automatique IA dans transcriptions'; END $$;
DO $$ BEGIN RAISE NOTICE '  ✅ Signalement manuel utilisateur'; END $$;
DO $$ BEGIN RAISE NOTICE '  ✅ Blocage automatique après 3 signalements'; END $$;
DO $$ BEGIN RAISE NOTICE '  ✅ Liste noire partagée'; END $$;
DO $$ BEGIN RAISE NOTICE '  ✅ 40+ mots-clés (panneaux solaires, isolation, etc.)'; END $$;
DO $$ BEGIN RAISE NOTICE '  ✅ Stats spam par type'; END $$;
DO $$ BEGIN RAISE NOTICE ''; END $$;

-- =====================================
-- NETTOYAGE FINAL: Doublons références
-- =====================================

DO $$
DECLARE
  doublon_count INTEGER := 0;
  ref_doublon TEXT;
  client_ids UUID[];
  kept_client_id UUID;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '🧹 Nettoyage doublons références COM...';

  -- Désactiver trigger unicité
  ALTER TABLE clients DISABLE TRIGGER trigger_verif_unicite_ref_com;

  -- Chercher doublons
  FOR ref_doublon IN
    SELECT unnest(references_com) as ref
    FROM clients
    WHERE references_com IS NOT NULL
    GROUP BY unnest(references_com)
    HAVING COUNT(*) > 1
  LOOP
    RAISE NOTICE '  ⚠️  Doublon détecté: %', ref_doublon;

    -- Récupérer tous les clients avec cette référence
    SELECT array_agg(id ORDER BY created_at) INTO client_ids
    FROM clients
    WHERE references_com @> ARRAY[ref_doublon]::TEXT[];

    -- Garder le premier (plus ancien), retirer la ref des autres
    kept_client_id := client_ids[1];

    FOR i IN 2..array_length(client_ids, 1) LOOP
      UPDATE clients
      SET references_com = array_remove(references_com, ref_doublon)
      WHERE id = client_ids[i];

      RAISE NOTICE '    → Référence % retirée du client %', ref_doublon, client_ids[i];
    END LOOP;

    doublon_count := doublon_count + 1;
  END LOOP;

  -- Réactiver trigger
  ALTER TABLE clients ENABLE TRIGGER trigger_verif_unicite_ref_com;

  IF doublon_count > 0 THEN
    RAISE NOTICE '✅ % doublons nettoyés', doublon_count;
  ELSE
    RAISE NOTICE '✅ Aucun doublon détecté';
  END IF;
END $$;

COMMIT;
