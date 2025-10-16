-- =====================================
-- MIGRATION: Table enregistrements appels
-- Enregistrements automatiques avec transcription IA
-- Date: 2025-10-08
-- =====================================

-- =====================================
-- TABLE: call_recordings
-- =====================================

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
  transcription TEXT, -- Speech-to-Text
  summary TEXT, -- Résumé IA
  is_new_client BOOLEAN DEFAULT FALSE,

  -- Metadata
  created_at TIMESTAMP DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

-- Index performance
CREATE INDEX IF NOT EXISTS idx_call_recordings_phone ON call_recordings(phone_number);
CREATE INDEX IF NOT EXISTS idx_call_recordings_client ON call_recordings(client_id);
CREATE INDEX IF NOT EXISTS idx_call_recordings_date ON call_recordings(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_call_recordings_new_client ON call_recordings(is_new_client) WHERE is_new_client = TRUE;

COMMENT ON TABLE call_recordings IS 'Enregistrements appels automatiques avec transcription IA';

-- =====================================
-- VUE: Statistiques enregistrements
-- =====================================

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

COMMENT ON VIEW call_recordings_stats IS 'Statistiques enregistrements appels';

-- =====================================
-- FONCTION: Récupérer enregistrements client
-- =====================================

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

COMMENT ON FUNCTION get_client_recordings IS 'Récupère tous les enregistrements d''un client';

-- =====================================
-- RLS (Row Level Security)
-- =====================================

ALTER TABLE call_recordings ENABLE ROW LEVEL SECURITY;

-- Tout le monde peut lire
CREATE POLICY "Anyone can view call recordings"
  ON call_recordings FOR SELECT
  USING (true);

-- Seuls users authentifiés peuvent ajouter
CREATE POLICY "Authenticated users can insert recordings"
  ON call_recordings FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- Seuls users authentifiés peuvent modifier
CREATE POLICY "Authenticated users can update recordings"
  ON call_recordings FOR UPDATE
  USING (auth.uid() IS NOT NULL);

-- =====================================
-- VÉRIFICATIONS FINALES
-- =====================================

DO $$
BEGIN
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '✅ MIGRATION TERMINÉE';
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE 'Table call_recordings créée';
  RAISE NOTICE 'Fonctionnalités:';
  RAISE NOTICE '  - Enregistrement automatique appels';
  RAISE NOTICE '  - Transcription Speech-to-Text';
  RAISE NOTICE '  - Résumé IA conversation';
  RAISE NOTICE '  - Détection nouveaux clients';
  RAISE NOTICE '  - 2 modes: Haut-parleur / Accessibilité';
  RAISE NOTICE '═══════════════════════════════════════';
END $$;
