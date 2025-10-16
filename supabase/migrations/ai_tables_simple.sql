/**
 * MIGRATION: AI TABLES (Version simplifiée sans RLS)
 * ==================================================
 * À copier/coller dans le SQL Editor du dashboard Supabase
 * https://supabase.com/dashboard/project/wxkxxikbnmhljwnhxgot/sql
 */

-- ============================================
-- VOICE NOTES
-- ============================================
CREATE TABLE IF NOT EXISTS voice_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  intervention_id UUID REFERENCES interventions(id) ON DELETE SET NULL,
  audio_path TEXT NOT NULL,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  transcription TEXT,
  transcription_source TEXT CHECK (transcription_source IN ('auto', 'manual', 'hyperos')),
  key_points TEXT[],
  entities JSONB DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'recording' CHECK (status IN ('recording', 'completed', 'analyzing', 'error')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_voice_notes_client ON voice_notes(client_id);
CREATE INDEX IF NOT EXISTS idx_voice_notes_intervention ON voice_notes(intervention_id);
CREATE INDEX IF NOT EXISTS idx_voice_notes_created ON voice_notes(created_at DESC);

-- ============================================
-- SMS ANALYSIS
-- ============================================
CREATE TABLE IF NOT EXISTS sms_analysis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sms_id UUID NOT NULL,
  phone_number TEXT NOT NULL,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  intervention_id UUID REFERENCES interventions(id) ON DELETE SET NULL,
  commodo_status_detected BOOLEAN NOT NULL DEFAULT false,
  commodo_status TEXT CHECK (commodo_status IN (
    'attente_reception', 'recu', 'en_diagnostic',
    'en_reparation', 'expedie', 'livre', 'probleme'
  )),
  commodo_status_confidence DECIMAL(3,2),
  commodo_status_info TEXT,
  urgency_level TEXT NOT NULL CHECK (urgency_level IN ('critical', 'high', 'medium', 'low')),
  urgency_reasons TEXT[],
  sentiment TEXT NOT NULL CHECK (sentiment IN ('positive', 'neutral', 'negative')),
  technical_references TEXT[],
  technical_symptoms TEXT[],
  technical_vehicle_info TEXT,
  intent TEXT NOT NULL CHECK (intent IN (
    'suivi_commodo', 'question_technique', 'urgence',
    'satisfaction', 'reclamation', 'autre'
  )),
  requires_action BOOLEAN NOT NULL DEFAULT false,
  suggested_action TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sms_analysis_sms ON sms_analysis(sms_id);
CREATE INDEX IF NOT EXISTS idx_sms_analysis_client ON sms_analysis(client_id);
CREATE INDEX IF NOT EXISTS idx_sms_analysis_urgency ON sms_analysis(urgency_level);
CREATE INDEX IF NOT EXISTS idx_sms_analysis_requires_action ON sms_analysis(requires_action);
CREATE INDEX IF NOT EXISTS idx_sms_analysis_created ON sms_analysis(created_at DESC);

-- ============================================
-- VISION SCANS
-- ============================================
CREATE TABLE IF NOT EXISTS vision_scans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  intervention_id UUID REFERENCES interventions(id) ON DELETE SET NULL,
  detection_type TEXT NOT NULL CHECK (detection_type IN ('commodo', 'piece', 'defaut')),
  detected BOOLEAN NOT NULL DEFAULT false,
  confidence DECIMAL(3,2),
  commodo_marque TEXT,
  commodo_modele TEXT,
  commodo_reference TEXT,
  commodo_generation TEXT,
  defauts JSONB DEFAULT '[]',
  etat_note INTEGER CHECK (etat_note >= 0 AND etat_note <= 10),
  etat_reparable BOOLEAN,
  etat_commentaire TEXT,
  image_url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vision_scans_client ON vision_scans(client_id);
CREATE INDEX IF NOT EXISTS idx_vision_scans_intervention ON vision_scans(intervention_id);
CREATE INDEX IF NOT EXISTS idx_vision_scans_type ON vision_scans(detection_type);
CREATE INDEX IF NOT EXISTS idx_vision_scans_created ON vision_scans(created_at DESC);

-- ============================================
-- PREDICTIVE ANALYSIS
-- ============================================
CREATE TABLE IF NOT EXISTS predictive_analysis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  intervention_id UUID REFERENCES interventions(id) ON DELETE SET NULL,
  vehicule_marque TEXT,
  vehicule_modele TEXT,
  vehicule_annee INTEGER,
  probability_panne DECIMAL(3,2) NOT NULL,
  confidence DECIMAL(3,2) NOT NULL,
  timeframe TEXT NOT NULL CHECK (timeframe IN ('1-3 mois', '3-6 mois', '6-12 mois', '>12 mois')),
  risk_level TEXT NOT NULL CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
  has_recurring_issue BOOLEAN NOT NULL DEFAULT false,
  recurring_symptoms TEXT[],
  average_repair_duration INTEGER,
  repair_frequency DECIMAL(4,2),
  preventive_maintenance BOOLEAN NOT NULL DEFAULT false,
  suggested_actions TEXT[],
  estimated_cost INTEGER,
  piece_lifespan_months INTEGER,
  piece_lifespan_factors TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_predictive_client ON predictive_analysis(client_id);
CREATE INDEX IF NOT EXISTS idx_predictive_intervention ON predictive_analysis(intervention_id);
CREATE INDEX IF NOT EXISTS idx_predictive_risk ON predictive_analysis(risk_level);
CREATE INDEX IF NOT EXISTS idx_predictive_preventive ON predictive_analysis(preventive_maintenance);
CREATE INDEX IF NOT EXISTS idx_predictive_created ON predictive_analysis(created_at DESC);

-- ============================================
-- AI PROMPTS CACHE
-- ============================================
CREATE TABLE IF NOT EXISTS ai_prompts_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prompt_hash TEXT NOT NULL UNIQUE,
  prompt_text TEXT NOT NULL,
  response_text TEXT NOT NULL,
  model_used TEXT,
  tokens_used INTEGER,
  response_time_ms INTEGER,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours'),
  hit_count INTEGER NOT NULL DEFAULT 0,
  last_used_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_cache_hash ON ai_prompts_cache(prompt_hash);
CREATE INDEX IF NOT EXISTS idx_ai_cache_expires ON ai_prompts_cache(expires_at);

-- ============================================
-- FONCTIONS UTILITAIRES
-- ============================================

CREATE OR REPLACE FUNCTION cleanup_expired_ai_cache()
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM ai_prompts_cache WHERE expires_at < NOW();
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_latest_predictive_analysis(p_client_id UUID)
RETURNS TABLE (
  id UUID,
  risk_level TEXT,
  probability_panne DECIMAL,
  timeframe TEXT,
  preventive_maintenance BOOLEAN,
  suggested_actions TEXT[],
  created_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    pa.id, pa.risk_level, pa.probability_panne, pa.timeframe,
    pa.preventive_maintenance, pa.suggested_actions, pa.created_at
  FROM predictive_analysis pa
  WHERE pa.client_id = p_client_id
  ORDER BY pa.created_at DESC
  LIMIT 1;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_sms_stats(p_client_id UUID)
RETURNS TABLE (
  total_sms BIGINT,
  urgent_count BIGINT,
  avg_sentiment TEXT,
  last_sms_date TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(*) as total_sms,
    COUNT(*) FILTER (WHERE urgency_level IN ('critical', 'high')) as urgent_count,
    MODE() WITHIN GROUP (ORDER BY sentiment) as avg_sentiment,
    MAX(created_at) as last_sms_date
  FROM sms_analysis
  WHERE client_id = p_client_id;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- SEED DATA (optionnel)
-- ============================================
INSERT INTO ai_prompts_cache (prompt_hash, prompt_text, response_text, model_used)
VALUES (
  md5('test_prompt_sentiment'),
  'Analyse le sentiment de: "Merci beaucoup, réparation parfaite!"',
  'positive',
  'gemini-nano'
) ON CONFLICT DO NOTHING;

-- Log succès
DO $$
BEGIN
  RAISE NOTICE '✅ Migration AI tables terminée';
END $$;
