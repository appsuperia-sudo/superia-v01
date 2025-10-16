-- =====================================
-- MIGRATION: Tables pour nouvelles fonctionnalités
-- - voice_notes (notes vocales interventions)
-- - call_logs (historique appels clients)
-- - intervention_photos (photos avant/après)
-- Date: 2025-10-08
-- =====================================

-- =====================================
-- TABLE: voice_notes
-- =====================================

CREATE TABLE IF NOT EXISTS voice_notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  intervention_id UUID REFERENCES interventions(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,

  -- Fichier
  filename VARCHAR(255) NOT NULL,
  url TEXT NOT NULL,
  size INTEGER NOT NULL, -- bytes
  duration INTEGER NOT NULL, -- secondes

  -- Transcription (optionnel)
  transcription TEXT,

  -- Metadata
  created_at TIMESTAMP DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),

  -- Index
  CONSTRAINT voice_notes_intervention_fkey FOREIGN KEY (intervention_id) REFERENCES interventions(id) ON DELETE CASCADE,
  CONSTRAINT voice_notes_client_fkey FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
);

-- Index performance
CREATE INDEX IF NOT EXISTS idx_voice_notes_intervention ON voice_notes(intervention_id);
CREATE INDEX IF NOT EXISTS idx_voice_notes_client ON voice_notes(client_id);
CREATE INDEX IF NOT EXISTS idx_voice_notes_created_at ON voice_notes(created_at DESC);

-- Commentaire
COMMENT ON TABLE voice_notes IS 'Notes vocales enregistrées lors des interventions';

-- =====================================
-- TABLE: call_logs
-- =====================================

CREATE TABLE IF NOT EXISTS call_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,

  -- Infos appel
  phone_number VARCHAR(50) NOT NULL,
  call_type VARCHAR(20) NOT NULL CHECK (call_type IN ('incoming', 'outgoing', 'missed')),
  duration_seconds INTEGER DEFAULT 0, -- 0 pour appels manqués
  timestamp TIMESTAMP NOT NULL DEFAULT NOW(),

  -- Note post-appel
  note TEXT,

  -- Metadata
  created_at TIMESTAMP DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),

  -- Index
  CONSTRAINT call_logs_client_fkey FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
);

-- Index performance
CREATE INDEX IF NOT EXISTS idx_call_logs_client ON call_logs(client_id);
CREATE INDEX IF NOT EXISTS idx_call_logs_timestamp ON call_logs(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_call_logs_phone ON call_logs(phone_number);
CREATE INDEX IF NOT EXISTS idx_call_logs_type ON call_logs(call_type);

-- Commentaire
COMMENT ON TABLE call_logs IS 'Historique appels téléphoniques avec clients';

-- =====================================
-- TABLE: intervention_photos
-- =====================================

CREATE TABLE IF NOT EXISTS intervention_photos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  intervention_id UUID REFERENCES interventions(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,

  -- Type photo
  photo_type VARCHAR(20) NOT NULL CHECK (photo_type IN ('before', 'after', 'diagnostic', 'other')),

  -- Fichier
  filename VARCHAR(255) NOT NULL,
  url TEXT NOT NULL,
  thumbnail_url TEXT,
  size INTEGER NOT NULL, -- bytes

  -- Dimensions (optionnel)
  width INTEGER,
  height INTEGER,

  -- Description
  description TEXT,

  -- Metadata
  created_at TIMESTAMP DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),

  -- Index
  CONSTRAINT intervention_photos_intervention_fkey FOREIGN KEY (intervention_id) REFERENCES interventions(id) ON DELETE CASCADE,
  CONSTRAINT intervention_photos_client_fkey FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
);

-- Index performance
CREATE INDEX IF NOT EXISTS idx_intervention_photos_intervention ON intervention_photos(intervention_id);
CREATE INDEX IF NOT EXISTS idx_intervention_photos_client ON intervention_photos(client_id);
CREATE INDEX IF NOT EXISTS idx_intervention_photos_type ON intervention_photos(photo_type);
CREATE INDEX IF NOT EXISTS idx_intervention_photos_created_at ON intervention_photos(created_at DESC);

-- Commentaire
COMMENT ON TABLE intervention_photos IS 'Photos prises lors des interventions (avant/après travaux)';

-- =====================================
-- VUE: Statistiques appels client
-- =====================================

CREATE OR REPLACE VIEW client_call_stats AS
SELECT
  client_id,
  COUNT(*) as total_calls,
  COUNT(*) FILTER (WHERE call_type = 'incoming') as incoming_calls,
  COUNT(*) FILTER (WHERE call_type = 'outgoing') as outgoing_calls,
  COUNT(*) FILTER (WHERE call_type = 'missed') as missed_calls,
  SUM(duration_seconds) as total_duration_seconds,
  ROUND(AVG(duration_seconds)::numeric, 0) as avg_duration_seconds,
  MAX(timestamp) as last_call_date
FROM call_logs
GROUP BY client_id;

COMMENT ON VIEW client_call_stats IS 'Statistiques téléphonie par client';

-- =====================================
-- VUE: Compteur photos intervention
-- =====================================

CREATE OR REPLACE VIEW intervention_photo_counts AS
SELECT
  intervention_id,
  COUNT(*) as total_photos,
  COUNT(*) FILTER (WHERE photo_type = 'before') as before_photos,
  COUNT(*) FILTER (WHERE photo_type = 'after') as after_photos,
  COUNT(*) FILTER (WHERE photo_type = 'diagnostic') as diagnostic_photos,
  COUNT(*) FILTER (WHERE photo_type = 'other') as other_photos,
  SUM(size) as total_size_bytes
FROM intervention_photos
GROUP BY intervention_id;

COMMENT ON VIEW intervention_photo_counts IS 'Compteurs photos par intervention';

-- =====================================
-- FONCTION: Nettoyer anciennes notes vocales
-- =====================================

/**
 * Supprimer notes vocales > 1 an
 * Libérer espace Supabase Storage
 */
CREATE OR REPLACE FUNCTION cleanup_old_voice_notes()
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  -- Supprimer notes > 1 an
  DELETE FROM voice_notes
  WHERE created_at < NOW() - INTERVAL '1 year';

  GET DIAGNOSTICS deleted_count = ROW_COUNT;

  RAISE NOTICE '🗑️ % notes vocales supprimées (> 1 an)', deleted_count;

  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION cleanup_old_voice_notes() IS 'Nettoyer notes vocales de plus d''un an';

-- =====================================
-- FONCTION: Statistiques globales
-- =====================================

CREATE OR REPLACE FUNCTION get_global_stats()
RETURNS TABLE (
  total_voice_notes BIGINT,
  total_call_logs BIGINT,
  total_photos BIGINT,
  total_storage_mb NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    (SELECT COUNT(*) FROM voice_notes) as total_voice_notes,
    (SELECT COUNT(*) FROM call_logs) as total_call_logs,
    (SELECT COUNT(*) FROM intervention_photos) as total_photos,
    ROUND(
      (
        (SELECT COALESCE(SUM(size), 0) FROM voice_notes) +
        (SELECT COALESCE(SUM(size), 0) FROM intervention_photos)
      )::numeric / 1024 / 1024,
      2
    ) as total_storage_mb;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION get_global_stats() IS 'Statistiques globales médias';

-- =====================================
-- RLS (Row Level Security)
-- =====================================

-- Activer RLS
ALTER TABLE voice_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE call_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE intervention_photos ENABLE ROW LEVEL SECURITY;

-- Policies voice_notes
CREATE POLICY "Users can view own voice notes"
  ON voice_notes FOR SELECT
  USING (auth.uid() = created_by);

CREATE POLICY "Users can insert own voice notes"
  ON voice_notes FOR INSERT
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can delete own voice notes"
  ON voice_notes FOR DELETE
  USING (auth.uid() = created_by);

-- Policies call_logs
CREATE POLICY "Users can view own call logs"
  ON call_logs FOR SELECT
  USING (auth.uid() = created_by);

CREATE POLICY "Users can insert own call logs"
  ON call_logs FOR INSERT
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can delete own call logs"
  ON call_logs FOR DELETE
  USING (auth.uid() = created_by);

-- Policies intervention_photos
CREATE POLICY "Users can view own photos"
  ON intervention_photos FOR SELECT
  USING (auth.uid() = created_by);

CREATE POLICY "Users can insert own photos"
  ON intervention_photos FOR INSERT
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can delete own photos"
  ON intervention_photos FOR DELETE
  USING (auth.uid() = created_by);

-- =====================================
-- VÉRIFICATIONS FINALES
-- =====================================

DO $$
DECLARE
  stats RECORD;
BEGIN
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '✅ MIGRATION TERMINÉE';
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE 'Tables créées:';
  RAISE NOTICE '  - voice_notes';
  RAISE NOTICE '  - call_logs';
  RAISE NOTICE '  - intervention_photos';
  RAISE NOTICE '';
  RAISE NOTICE 'Vues créées:';
  RAISE NOTICE '  - client_call_stats';
  RAISE NOTICE '  - intervention_photo_counts';
  RAISE NOTICE '';
  RAISE NOTICE 'RLS activé sur toutes les tables';
  RAISE NOTICE '═══════════════════════════════════════';
END $$;
