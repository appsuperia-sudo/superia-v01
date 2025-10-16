-- =====================================
-- MIGRATION: SMS Intelligent avec IA
-- Auto-réponse + apprentissage
-- Date: 2025-10-08
-- =====================================

-- =====================================
-- TABLE: sms_history (étendue)
-- =====================================

-- Ajouter colonnes IA si elles n'existent pas déjà
DO $$
BEGIN
  -- Intent (intention détectée par IA)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sms_history' AND column_name = 'intent'
  ) THEN
    ALTER TABLE sms_history ADD COLUMN intent VARCHAR(50);
  END IF;

  -- Urgency (niveau d'urgence)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sms_history' AND column_name = 'urgency'
  ) THEN
    ALTER TABLE sms_history ADD COLUMN urgency VARCHAR(20) CHECK (urgency IN ('critical', 'high', 'medium', 'low'));
  END IF;

  -- Suggested response (réponse suggérée par IA)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sms_history' AND column_name = 'suggested_response'
  ) THEN
    ALTER TABLE sms_history ADD COLUMN suggested_response TEXT;
  END IF;

  -- Client ID (lien vers client)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sms_history' AND column_name = 'client_id'
  ) THEN
    ALTER TABLE sms_history ADD COLUMN client_id UUID REFERENCES clients(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Index performance
CREATE INDEX IF NOT EXISTS idx_sms_history_client ON sms_history(client_id);
CREATE INDEX IF NOT EXISTS idx_sms_history_intent ON sms_history(intent);
CREATE INDEX IF NOT EXISTS idx_sms_history_urgency ON sms_history(urgency) WHERE urgency IN ('critical', 'high');

-- =====================================
-- TABLE: sms_learning
-- Apprentissage des modifications utilisateur
-- =====================================

CREATE TABLE IF NOT EXISTS sms_learning (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Réponses
  original_response TEXT NOT NULL,      -- Réponse IA initiale
  modified_response TEXT NOT NULL,      -- Réponse modifiée par utilisateur

  -- Contexte
  intent VARCHAR(50) NOT NULL,          -- Type de message
  phone_number VARCHAR(50),             -- Numéro associé
  was_accepted BOOLEAN NOT NULL,        -- true = envoyée, false = rejetée

  -- Metadata
  created_at TIMESTAMP DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

-- Index performance
CREATE INDEX IF NOT EXISTS idx_sms_learning_intent ON sms_learning(intent);
CREATE INDEX IF NOT EXISTS idx_sms_learning_accepted ON sms_learning(was_accepted) WHERE was_accepted = TRUE;
CREATE INDEX IF NOT EXISTS idx_sms_learning_date ON sms_learning(created_at DESC);

COMMENT ON TABLE sms_learning IS 'Apprentissage machine - Modifications utilisateur des réponses IA';

-- =====================================
-- VUE: SMS Stats
-- =====================================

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

COMMENT ON VIEW sms_stats IS 'Statistiques SMS 30 derniers jours';

-- =====================================
-- FONCTION: Récupérer conversation client
-- =====================================

CREATE OR REPLACE FUNCTION get_sms_conversation(p_phone_number VARCHAR)
RETURNS TABLE (
  id UUID,
  phone_number VARCHAR(50),
  client_id UUID,
  client_name TEXT,
  message TEXT,
  direction VARCHAR(20),
  intent VARCHAR(50),
  urgency VARCHAR(20),
  created_at TIMESTAMP
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    sh.id,
    sh.phone_number,
    sh.client_id,
    CASE
      WHEN c.nom IS NOT NULL THEN CONCAT(COALESCE(c.prenom, ''), ' ', c.nom)
      ELSE sh.phone_number
    END as client_name,
    sh.message,
    sh.direction,
    sh.intent,
    sh.urgency,
    sh.created_at
  FROM sms_history sh
  LEFT JOIN clients c ON sh.client_id = c.id
  WHERE sh.phone_number = p_phone_number
  ORDER BY sh.created_at DESC
  LIMIT 50;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION get_sms_conversation IS 'Récupère historique conversation SMS avec un numéro';

-- =====================================
-- FONCTION: Analyse patterns apprentissage
-- =====================================

CREATE OR REPLACE FUNCTION get_learning_patterns(p_intent VARCHAR)
RETURNS TABLE (
  pattern_type TEXT,
  frequency BIGINT,
  example_original TEXT,
  example_modified TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    'modification_acceptée' as pattern_type,
    COUNT(*) as frequency,
    (ARRAY_AGG(original_response ORDER BY created_at DESC))[1] as example_original,
    (ARRAY_AGG(modified_response ORDER BY created_at DESC))[1] as example_modified
  FROM sms_learning
  WHERE intent = p_intent AND was_accepted = TRUE
  GROUP BY pattern_type;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION get_learning_patterns IS 'Analyse patterns de modifications pour apprentissage';

-- =====================================
-- RLS (Row Level Security)
-- =====================================

ALTER TABLE sms_learning ENABLE ROW LEVEL SECURITY;

-- Lecture pour tous
CREATE POLICY "Anyone can view sms learning"
  ON sms_learning FOR SELECT
  USING (true);

-- Insertion uniquement authentifiés
CREATE POLICY "Authenticated users can insert sms learning"
  ON sms_learning FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- =====================================
-- VÉRIFICATIONS FINALES
-- =====================================

DO $$
BEGIN
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '✅ MIGRATION SMS INTELLIGENT TERMINÉE';
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE 'Fonctionnalités:';
  RAISE NOTICE '  - Détection automatique SMS entrants';
  RAISE NOTICE '  - Analyse intention + urgence (IA)';
  RAISE NOTICE '  - Suggestion réponse intelligente';
  RAISE NOTICE '  - Apprentissage modifications utilisateur';
  RAISE NOTICE '  - Historique conversations';
  RAISE NOTICE '  - Statistiques SMS';
  RAISE NOTICE '═══════════════════════════════════════';
END $$;
