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

  -- Metadata
  created_at TIMESTAMP DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

-- Index
CREATE INDEX IF NOT EXISTS idx_call_recordings_phone ON call_recordings(phone_number);
CREATE INDEX IF NOT EXISTS idx_call_recordings_client ON call_recordings(client_id);
CREATE INDEX IF NOT EXISTS idx_call_recordings_date ON call_recordings(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_call_recordings_new_client ON call_recordings(is_new_client) WHERE is_new_client = TRUE;

COMMENT ON TABLE call_recordings IS 'Enregistrements appels automatiques avec transcription IA';

-- Vue stats
CREATE OR REPLACE VIEW call_recordings_stats AS
SELECT
  COUNT(*) as total_recordings,
  COUNT(*) FILTER (WHERE direction = 'incoming') as incoming_calls,
  COUNT(*) FILTER (WHERE direction = 'outgoing') as outgoing_calls,
  COUNT(*) FILTER (WHERE is_new_client = TRUE) as new_clients_detected,
  COUNT(*) FILTER (WHERE transcription IS NOT NULL) as transcribed,
  SUM(duration_seconds) as total_duration_seconds,
  ROUND(AVG(duration_seconds)) as avg_duration_seconds
FROM call_recordings;

-- Fonction get_client_recordings
CREATE OR REPLACE FUNCTION get_client_recordings(p_client_id UUID)
RETURNS TABLE (
  id UUID,
  phone_number VARCHAR(50),
  direction VARCHAR(20),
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

-- RLS
ALTER TABLE call_recordings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view call recordings" ON call_recordings;
CREATE POLICY "Anyone can view call recordings"
  ON call_recordings FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can manage call recordings" ON call_recordings;
CREATE POLICY "Authenticated users can manage call recordings"
  ON call_recordings FOR ALL
  USING (auth.uid() IS NOT NULL);

DO $$
BEGIN
  RAISE NOTICE '✅ Migration 006 terminée';
  RAISE NOTICE '   - Table call_recordings créée';
  RAISE NOTICE '   - 4 index créés';
  RAISE NOTICE '   - Vue call_recordings_stats créée';
  RAISE NOTICE '';
END $$;

-- =====================================
-- MIGRATION 007: Smart SMS
-- =====================================

DO $$
BEGIN
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '💬 MIGRATION 007: SMS Intelligent';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
END $$;

-- Ajouter colonnes IA à sms_history (si table existe)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sms_history') THEN
    -- Intent
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'sms_history' AND column_name = 'intent') THEN
      ALTER TABLE sms_history ADD COLUMN intent VARCHAR(50);
    END IF;

    -- Urgency
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'sms_history' AND column_name = 'urgency') THEN
      ALTER TABLE sms_history ADD COLUMN urgency VARCHAR(20) CHECK (urgency IN ('critical', 'high', 'medium', 'low'));
    END IF;

    -- Suggested response
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'sms_history' AND column_name = 'suggested_response') THEN
      ALTER TABLE sms_history ADD COLUMN suggested_response TEXT;
    END IF;

    -- Client ID
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'sms_history' AND column_name = 'client_id') THEN
      ALTER TABLE sms_history ADD COLUMN client_id UUID REFERENCES clients(id) ON DELETE SET NULL;
    END IF;

    -- Index
    CREATE INDEX IF NOT EXISTS idx_sms_history_client ON sms_history(client_id);
    CREATE INDEX IF NOT EXISTS idx_sms_history_intent ON sms_history(intent);
    CREATE INDEX IF NOT EXISTS idx_sms_history_urgency ON sms_history(urgency) WHERE urgency IN ('critical', 'high');
  END IF;
END $$;

-- Table sms_learning
CREATE TABLE IF NOT EXISTS sms_learning (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Réponses
  original_response TEXT NOT NULL,
  modified_response TEXT NOT NULL,

  -- Contexte
  intent VARCHAR(50) NOT NULL,
  phone_number VARCHAR(50),
  was_accepted BOOLEAN NOT NULL,

  -- Metadata
  created_at TIMESTAMP DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

-- Index
CREATE INDEX IF NOT EXISTS idx_sms_learning_intent ON sms_learning(intent);
CREATE INDEX IF NOT EXISTS idx_sms_learning_accepted ON sms_learning(was_accepted) WHERE was_accepted = TRUE;
CREATE INDEX IF NOT EXISTS idx_sms_learning_date ON sms_learning(created_at DESC);

COMMENT ON TABLE sms_learning IS 'Apprentissage machine - Modifications utilisateur des réponses IA';

-- Vue stats SMS
CREATE OR REPLACE VIEW sms_stats AS
SELECT
  COUNT(*) as total_sms,
  COUNT(*) FILTER (WHERE direction = 'incoming') as incoming,
  COUNT(*) FILTER (WHERE direction = 'outgoing') as outgoing,
  COUNT(*) FILTER (WHERE urgency = 'critical') as critical_messages,
  COUNT(*) FILTER (WHERE urgency = 'high') as high_priority,
  COUNT(*) FILTER (WHERE intent = 'urgence') as urgency_intents,
  COUNT(*) FILTER (WHERE intent = 'demande_devis') as devis_requests,
  COUNT(DISTINCT client_id) as unique_clients
FROM sms_history
WHERE created_at >= NOW() - INTERVAL '30 days';

-- Fonction get_sms_conversation
CREATE OR REPLACE FUNCTION get_sms_conversation(p_phone_number VARCHAR(50))
RETURNS TABLE (
  id UUID,
  direction VARCHAR(20),
  message TEXT,
  intent VARCHAR(50),
  urgency VARCHAR(20),
  suggested_response TEXT,
  created_at TIMESTAMP
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    sh.id,
    sh.direction,
    sh.message,
    sh.intent,
    sh.urgency,
    sh.suggested_response,
    sh.created_at
  FROM sms_history sh
  WHERE sh.phone_number = p_phone_number
  ORDER BY sh.created_at DESC
  LIMIT 50;
END;
$$ LANGUAGE plpgsql;

-- Fonction get_learning_patterns
CREATE OR REPLACE FUNCTION get_learning_patterns(p_intent VARCHAR(50))
RETURNS TABLE (
  original_response TEXT,
  modified_response TEXT,
  usage_count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    sl.original_response,
    sl.modified_response,
    COUNT(*) as usage_count
  FROM sms_learning sl
  WHERE sl.intent = p_intent
    AND sl.was_accepted = TRUE
  GROUP BY sl.original_response, sl.modified_response
  ORDER BY usage_count DESC
  LIMIT 10;
END;
$$ LANGUAGE plpgsql;

-- RLS
ALTER TABLE sms_learning ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view sms learning" ON sms_learning;
CREATE POLICY "Anyone can view sms learning"
  ON sms_learning FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can manage sms learning" ON sms_learning;
CREATE POLICY "Authenticated users can manage sms learning"
  ON sms_learning FOR ALL
  USING (auth.uid() IS NOT NULL);

DO $$
BEGIN
  RAISE NOTICE '✅ Migration 007 terminée';
  RAISE NOTICE '   - Table sms_learning créée';
  RAISE NOTICE '   - Colonnes IA ajoutées à sms_history';
  RAISE NOTICE '   - Vue sms_stats créée';
  RAISE NOTICE '';
END $$;

-- =====================================
-- MIGRATION 008: Caller ID enrichment
-- =====================================

DO $$
BEGIN
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '📞 MIGRATION 008: Caller ID Enrichissement';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
END $$;

-- Ajouter colonnes Caller ID
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'clients' AND column_name = 'caller_id_name') THEN
    ALTER TABLE clients ADD COLUMN caller_id_name VARCHAR(255);
    COMMENT ON COLUMN clients.caller_id_name IS 'Nom entreprise/personne depuis Caller ID';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'clients' AND column_name = 'caller_id_photo_url') THEN
    ALTER TABLE clients ADD COLUMN caller_id_photo_url TEXT;
    COMMENT ON COLUMN clients.caller_id_photo_url IS 'URL photo/logo depuis Caller ID';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'clients' AND column_name = 'caller_id_source') THEN
    ALTER TABLE clients ADD COLUMN caller_id_source VARCHAR(50);
    COMMENT ON COLUMN clients.caller_id_source IS 'Source: contacts, google, unknown';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'clients' AND column_name = 'caller_id_updated_at') THEN
    ALTER TABLE clients ADD COLUMN caller_id_updated_at TIMESTAMP;
    COMMENT ON COLUMN clients.caller_id_updated_at IS 'Date dernière MAJ Caller ID';
  END IF;
END $$;

-- Index
CREATE INDEX IF NOT EXISTS idx_clients_caller_id_name ON clients(caller_id_name)
  WHERE caller_id_name IS NOT NULL;

-- Vue clients enrichis
CREATE OR REPLACE VIEW clients_enriched AS
SELECT
  c.id,
  c.reference,
  c.references_com,
  c.nom,
  c.prenom,
  c.telephone,
  c.telephone_mobile,
  c.email,
  c.adresse,

  -- Nom affiché (priorité: nom > caller_id_name > téléphone)
  COALESCE(
    CASE
      WHEN c.nom IS NOT NULL THEN CONCAT(COALESCE(c.prenom, ''), ' ', c.nom)
      ELSE NULL
    END,
    c.caller_id_name,
    c.telephone,
    c.telephone_mobile
  ) as display_name,

  -- Infos Caller ID
  c.caller_id_name,
  c.caller_id_photo_url,
  c.caller_id_source,
  c.caller_id_updated_at,

  -- Indicateur enrichissement
  CASE
    WHEN c.caller_id_name IS NOT NULL OR c.caller_id_photo_url IS NOT NULL THEN TRUE
    ELSE FALSE
  END as has_caller_id_enrichment,

  c.created_at,
  c.updated_at

FROM clients c;

COMMENT ON VIEW clients_enriched IS 'Clients avec infos Caller ID enrichies';

-- Fonction update_caller_id_info
CREATE OR REPLACE FUNCTION update_caller_id_info(
  p_client_id UUID,
  p_name VARCHAR(255),
  p_photo_url TEXT,
  p_source VARCHAR(50)
)
RETURNS BOOLEAN AS $$
BEGIN
  UPDATE clients
  SET
    caller_id_name = COALESCE(p_name, caller_id_name),
    caller_id_photo_url = COALESCE(p_photo_url, caller_id_photo_url),
    caller_id_source = COALESCE(p_source, caller_id_source),
    caller_id_updated_at = NOW()
  WHERE id = p_client_id;

  RETURN FOUND;
END;
$$ LANGUAGE plpgsql;

-- Vue stats Caller ID
CREATE OR REPLACE VIEW caller_id_stats AS
SELECT
  COUNT(*) as total_clients,
  COUNT(*) FILTER (WHERE caller_id_name IS NOT NULL) as enriched_with_name,
  COUNT(*) FILTER (WHERE caller_id_photo_url IS NOT NULL) as enriched_with_photo,
  COUNT(*) FILTER (WHERE caller_id_source = 'contacts') as from_contacts,
  COUNT(*) FILTER (WHERE caller_id_source = 'google') as from_google,
  ROUND(
    100.0 * COUNT(*) FILTER (WHERE caller_id_name IS NOT NULL) / NULLIF(COUNT(*), 0),
    2
  ) as enrichment_percentage
FROM clients;

DO $$
BEGIN
  RAISE NOTICE '✅ Migration 008 terminée';
  RAISE NOTICE '   - 4 colonnes Caller ID ajoutées';
  RAISE NOTICE '   - Vue clients_enriched créée';
  RAISE NOTICE '   - Fonction update_caller_id_info créée';
  RAISE NOTICE '';
END $$;

-- =====================================
-- MIGRATION 009: Dashboard features
-- =====================================

DO $$
BEGIN
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '📊 MIGRATION 009: Dashboard Features';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
END $$;

-- Table stock_commandes
CREATE TABLE IF NOT EXISTS stock_commandes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Référence
  reference VARCHAR(50) UNIQUE,
  fournisseur VARCHAR(255),

  -- Détails
  statut VARCHAR(50) DEFAULT 'en_cours' CHECK (statut IN ('en_cours', 'livree', 'annulee')),
  date_commande DATE DEFAULT CURRENT_DATE,
  date_livraison_prevue DATE,
  date_livraison_reelle DATE,

  -- Montant
  montant_total DECIMAL(10, 2) DEFAULT 0,

  -- Articles (JSON)
  articles JSONB DEFAULT '[]'::jsonb,

  -- Notes
  notes TEXT,

  -- Metadata
  created_at TIMESTAMP DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Index
CREATE INDEX IF NOT EXISTS idx_stock_commandes_statut ON stock_commandes(statut);
CREATE INDEX IF NOT EXISTS idx_stock_commandes_livraison ON stock_commandes(date_livraison_prevue);
CREATE INDEX IF NOT EXISTS idx_stock_commandes_fournisseur ON stock_commandes(fournisseur);

COMMENT ON TABLE stock_commandes IS 'Commandes de stock et suivi livraisons';

-- Trigger auto-référence commande
CREATE OR REPLACE FUNCTION generate_stock_commande_reference()
RETURNS TRIGGER AS $$
DECLARE
  v_year VARCHAR(4);
  v_counter INTEGER;
  v_reference VARCHAR(50);
BEGIN
  IF NEW.reference IS NULL THEN
    v_year := TO_CHAR(CURRENT_DATE, 'YYYY');

    SELECT COUNT(*) + 1 INTO v_counter
    FROM stock_commandes
    WHERE reference LIKE 'CMD-' || v_year || '-%';

    v_reference := 'CMD-' || v_year || '-' || LPAD(v_counter::TEXT, 4, '0');
    NEW.reference := v_reference;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_generate_stock_commande_reference ON stock_commandes;
CREATE TRIGGER trigger_generate_stock_commande_reference
  BEFORE INSERT ON stock_commandes
  FOR EACH ROW
  EXECUTE FUNCTION generate_stock_commande_reference();

-- Table annonces
CREATE TABLE IF NOT EXISTS annonces (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Détails
  titre VARCHAR(255) NOT NULL,
  description TEXT,
  plateforme VARCHAR(50) NOT NULL CHECK (plateforme IN ('leboncoin', 'facebook', 'instagram', 'autre')),

  -- État
  statut VARCHAR(50) DEFAULT 'active' CHECK (statut IN ('active', 'expiree', 'vendue', 'supprimee')),

  -- Dates
  date_publication DATE DEFAULT CURRENT_DATE,
  date_expiration DATE,
  duree_jours INTEGER DEFAULT 30,

  -- Prix
  prix DECIMAL(10, 2),

  -- Métriques
  nb_vues INTEGER DEFAULT 0,
  nb_contacts INTEGER DEFAULT 0,

  -- Lien
  url TEXT,

  -- Photos (URLs)
  photos JSONB DEFAULT '[]'::jsonb,

  -- Metadata
  created_at TIMESTAMP DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Index
CREATE INDEX IF NOT EXISTS idx_annonces_statut ON annonces(statut);
CREATE INDEX IF NOT EXISTS idx_annonces_expiration ON annonces(date_expiration);
CREATE INDEX IF NOT EXISTS idx_annonces_plateforme ON annonces(plateforme);

COMMENT ON TABLE annonces IS 'Annonces LeBonCoin et autres plateformes';

-- Trigger auto-expiration
CREATE OR REPLACE FUNCTION calculate_annonce_expiration()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.date_expiration IS NULL AND NEW.date_publication IS NOT NULL AND NEW.duree_jours IS NOT NULL THEN
    NEW.date_expiration := NEW.date_publication + (NEW.duree_jours || ' days')::INTERVAL;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_calculate_annonce_expiration ON annonces;
CREATE TRIGGER trigger_calculate_annonce_expiration
  BEFORE INSERT OR UPDATE ON annonces
  FOR EACH ROW
  EXECUTE FUNCTION calculate_annonce_expiration();

-- Vue commandes en attente
CREATE OR REPLACE VIEW stock_commandes_pending AS
SELECT
  sc.id,
  sc.reference,
  sc.fournisseur,
  sc.date_commande,
  sc.date_livraison_prevue,
  sc.montant_total,
  sc.articles,
  CURRENT_DATE - sc.date_livraison_prevue as jours_retard
FROM stock_commandes sc
WHERE sc.statut = 'en_cours'
  AND sc.date_livraison_prevue IS NOT NULL
ORDER BY sc.date_livraison_prevue ASC;

-- Vue annonces à renouveler
CREATE OR REPLACE VIEW annonces_to_renew AS
SELECT
  a.id,
  a.titre,
  a.plateforme,
  a.date_expiration,
  a.date_expiration - CURRENT_DATE as jours_restants,
  a.nb_vues,
  a.nb_contacts
FROM annonces a
WHERE a.statut = 'active'
  AND a.date_expiration >= CURRENT_DATE
  AND a.date_expiration <= CURRENT_DATE + INTERVAL '7 days'
ORDER BY a.date_expiration ASC;

-- RLS
ALTER TABLE stock_commandes ENABLE ROW LEVEL SECURITY;
ALTER TABLE annonces ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view stock orders" ON stock_commandes;
CREATE POLICY "Anyone can view stock orders"
  ON stock_commandes FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can manage stock orders" ON stock_commandes;
CREATE POLICY "Authenticated users can manage stock orders"
  ON stock_commandes FOR ALL
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Anyone can view annonces" ON annonces;
CREATE POLICY "Anyone can view annonces"
  ON annonces FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can manage annonces" ON annonces;
CREATE POLICY "Authenticated users can manage annonces"
  ON annonces FOR ALL
  USING (auth.uid() IS NOT NULL);

DO $$
BEGIN
  RAISE NOTICE '✅ Migration 009 terminée';
  RAISE NOTICE '   - Table stock_commandes créée';
  RAISE NOTICE '   - Table annonces créée';
  RAISE NOTICE '   - Vues stock_commandes_pending et annonces_to_renew créées';
  RAISE NOTICE '';
END $$;

-- =====================================
-- VÉRIFICATIONS FINALES
-- =====================================

DO $$
DECLARE
  v_tables_count INTEGER;
  v_views_count INTEGER;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '✅ VÉRIFICATIONS FINALES';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';

  -- Compter tables créées
  SELECT COUNT(*) INTO v_tables_count
  FROM information_schema.tables
  WHERE table_schema = 'public'
    AND table_name IN ('call_recordings', 'sms_learning', 'stock_commandes', 'annonces');

  RAISE NOTICE '📋 Tables créées: % / 4', v_tables_count;

  -- Compter vues créées
  SELECT COUNT(*) INTO v_views_count
  FROM information_schema.views
  WHERE table_schema = 'public'
    AND table_name IN ('call_recordings_stats', 'sms_stats', 'clients_enriched', 'caller_id_stats', 'stock_commandes_pending', 'annonces_to_renew');

  RAISE NOTICE '👁️  Vues créées: % / 6', v_views_count;

  -- Vérifier colonnes Caller ID
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'clients' AND column_name = 'caller_id_name') THEN
    RAISE NOTICE '📞 Colonnes Caller ID: ✅';
  ELSE
    RAISE NOTICE '📞 Colonnes Caller ID: ❌';
  END IF;

  RAISE NOTICE '';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '🎉 MIGRATIONS V1.1 COMPLÈTES !';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '';
  RAISE NOTICE 'Prochaines étapes:';
  RAISE NOTICE '  1. Créer bucket Storage "calls"';
  RAISE NOTICE '  2. Insérer données test';
  RAISE NOTICE '  3. Tester dashboard';
  RAISE NOTICE '';
END $$;

COMMIT;
