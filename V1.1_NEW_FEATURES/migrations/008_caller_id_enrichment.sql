-- =====================================
-- MIGRATION: Enrichissement Caller ID
-- Sauvegarder nom entreprise + photo/logo depuis Caller ID
-- Date: 2025-10-08
-- =====================================

-- =====================================
-- TABLE: clients - Ajouter colonnes Caller ID
-- =====================================

DO $$
BEGIN
  -- Nom entreprise/personne affiché par Caller ID
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'caller_id_name'
  ) THEN
    ALTER TABLE clients ADD COLUMN caller_id_name VARCHAR(255);
    COMMENT ON COLUMN clients.caller_id_name IS 'Nom entreprise/personne depuis Caller ID (Google, opérateur)';
  END IF;

  -- URL photo/logo affiché par Caller ID
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'caller_id_photo_url'
  ) THEN
    ALTER TABLE clients ADD COLUMN caller_id_photo_url TEXT;
    COMMENT ON COLUMN clients.caller_id_photo_url IS 'URL photo/logo depuis Caller ID';
  END IF;

  -- Source Caller ID (contacts, google, etc.)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'caller_id_source'
  ) THEN
    ALTER TABLE clients ADD COLUMN caller_id_source VARCHAR(50);
    COMMENT ON COLUMN clients.caller_id_source IS 'Source Caller ID: contacts, google, unknown';
  END IF;

  -- Date dernière mise à jour Caller ID
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'caller_id_updated_at'
  ) THEN
    ALTER TABLE clients ADD COLUMN caller_id_updated_at TIMESTAMP;
    COMMENT ON COLUMN clients.caller_id_updated_at IS 'Date dernière mise à jour infos Caller ID';
  END IF;
END $$;

-- Index pour recherche par nom Caller ID
CREATE INDEX IF NOT EXISTS idx_clients_caller_id_name ON clients(caller_id_name)
  WHERE caller_id_name IS NOT NULL;

-- =====================================
-- VUE: Clients avec infos enrichies
-- =====================================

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

  -- Nom affiché (priorité: nom saisi > caller_id_name > téléphone)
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

COMMENT ON VIEW clients_enriched IS 'Clients avec infos Caller ID enrichies et nom affiché calculé';

-- =====================================
-- FONCTION: Mettre à jour Caller ID
-- =====================================

CREATE OR REPLACE FUNCTION update_caller_id_info(
  p_client_id UUID,
  p_caller_name VARCHAR(255),
  p_photo_url TEXT,
  p_source VARCHAR(50)
)
RETURNS BOOLEAN AS $$
DECLARE
  v_updated BOOLEAN := FALSE;
BEGIN
  -- Mettre à jour seulement si nouvelles infos disponibles
  UPDATE clients
  SET
    caller_id_name = COALESCE(p_caller_name, caller_id_name),
    caller_id_photo_url = COALESCE(p_photo_url, caller_id_photo_url),
    caller_id_source = COALESCE(p_source, caller_id_source),
    caller_id_updated_at = NOW()
  WHERE id = p_client_id
    AND (
      (p_caller_name IS NOT NULL AND caller_id_name IS NULL) OR
      (p_photo_url IS NOT NULL AND caller_id_photo_url IS NULL) OR
      (p_source IS NOT NULL AND caller_id_source IS NULL)
    );

  GET DIAGNOSTICS v_updated = ROW_COUNT;

  RETURN v_updated > 0;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION update_caller_id_info IS 'Mise à jour infos Caller ID client (ne remplace pas infos existantes)';

-- =====================================
-- TRIGGER: Log enrichissement Caller ID
-- =====================================

CREATE OR REPLACE FUNCTION log_caller_id_enrichment()
RETURNS TRIGGER AS $$
BEGIN
  -- Logger quand Caller ID est enrichi
  IF (NEW.caller_id_name IS NOT NULL AND OLD.caller_id_name IS NULL) OR
     (NEW.caller_id_photo_url IS NOT NULL AND OLD.caller_id_photo_url IS NULL) THEN

    RAISE NOTICE '📇 Client enrichi avec Caller ID: % (source: %)',
      NEW.caller_id_name,
      NEW.caller_id_source;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_log_caller_id_enrichment
  AFTER UPDATE ON clients
  FOR EACH ROW
  WHEN (
    (NEW.caller_id_name IS DISTINCT FROM OLD.caller_id_name) OR
    (NEW.caller_id_photo_url IS DISTINCT FROM OLD.caller_id_photo_url)
  )
  EXECUTE FUNCTION log_caller_id_enrichment();

-- =====================================
-- STATISTIQUES: Enrichissement Caller ID
-- =====================================

CREATE OR REPLACE VIEW caller_id_stats AS
SELECT
  COUNT(*) as total_clients,
  COUNT(*) FILTER (WHERE caller_id_name IS NOT NULL) as clients_with_name,
  COUNT(*) FILTER (WHERE caller_id_photo_url IS NOT NULL) as clients_with_photo,
  COUNT(*) FILTER (WHERE caller_id_source = 'contacts') as from_contacts,
  COUNT(*) FILTER (WHERE caller_id_source = 'google') as from_google,
  ROUND(
    100.0 * COUNT(*) FILTER (WHERE caller_id_name IS NOT NULL) / NULLIF(COUNT(*), 0),
    2
  ) as enrichment_percentage
FROM clients
WHERE telephone IS NOT NULL OR telephone_mobile IS NOT NULL;

COMMENT ON VIEW caller_id_stats IS 'Statistiques enrichissement Caller ID';

-- =====================================
-- VÉRIFICATIONS FINALES
-- =====================================

DO $$
DECLARE
  v_total_clients INTEGER;
  v_enriched INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_total_clients FROM clients;
  SELECT COUNT(*) INTO v_enriched FROM clients WHERE caller_id_name IS NOT NULL;

  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '✅ MIGRATION CALLER ID TERMINÉE';
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE 'Colonnes ajoutées:';
  RAISE NOTICE '  - caller_id_name (nom entreprise/personne)';
  RAISE NOTICE '  - caller_id_photo_url (logo/photo)';
  RAISE NOTICE '  - caller_id_source (contacts/google/unknown)';
  RAISE NOTICE '  - caller_id_updated_at (timestamp)';
  RAISE NOTICE '';
  RAISE NOTICE 'Clients total: %', v_total_clients;
  RAISE NOTICE 'Clients avec Caller ID: %', v_enriched;
  RAISE NOTICE '═══════════════════════════════════════';
END $$;
