/**
 * MIGRATION: AI TABLES
 * ====================
 * Crée toutes les tables pour les services IA Android 15
 *
 * Tables créées:
 * - voice_notes: Notes vocales avec transcription
 * - sms_analysis: Analyse SMS individuelle
 * - vision_scans: Scans pièces avec ML Kit
 * - predictive_analysis: Analyses prédictives maintenance
 * - ai_prompts_cache: Cache requêtes IA
 */

-- ============================================
-- VOICE NOTES
-- ============================================
CREATE TABLE IF NOT EXISTS voice_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Relations
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  intervention_id UUID REFERENCES interventions(id) ON DELETE SET NULL,

  -- Audio
  audio_path TEXT NOT NULL,
  duration_seconds INTEGER NOT NULL DEFAULT 0,

  -- Transcription
  transcription TEXT,
  transcription_source TEXT CHECK (transcription_source IN ('auto', 'manual', 'hyperos')),

  -- Analyse IA
  key_points TEXT[],
  entities JSONB DEFAULT '{}', -- { vehicules: [], pannes: [], localites: [] }

  -- Statut
  status TEXT NOT NULL DEFAULT 'recording' CHECK (status IN ('recording', 'completed', 'analyzing', 'error')),

  -- Méta
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_voice_notes_client ON voice_notes(client_id);
CREATE INDEX idx_voice_notes_intervention ON voice_notes(intervention_id);
CREATE INDEX idx_voice_notes_created ON voice_notes(created_at DESC);

-- Trigger auto-update updated_at
CREATE OR REPLACE FUNCTION update_voice_notes_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER voice_notes_updated_at
  BEFORE UPDATE ON voice_notes
  FOR EACH ROW
  EXECUTE FUNCTION update_voice_notes_updated_at();

-- ============================================
-- SMS ANALYSIS
-- ============================================
CREATE TABLE IF NOT EXISTS sms_analysis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Relations
  sms_id UUID NOT NULL, -- Référence sms_history.id
  phone_number TEXT NOT NULL,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  intervention_id UUID REFERENCES interventions(id) ON DELETE SET NULL,

  -- Statut commodo détecté
  commodo_status_detected BOOLEAN NOT NULL DEFAULT false,
  commodo_status TEXT CHECK (commodo_status IN (
    'attente_reception', 'recu', 'en_diagnostic',
    'en_reparation', 'expedie', 'livre', 'probleme'
  )),
  commodo_status_confidence DECIMAL(3,2),
  commodo_status_info TEXT,

  -- Urgence
  urgency_level TEXT NOT NULL CHECK (urgency_level IN ('critical', 'high', 'medium', 'low')),
  urgency_reasons TEXT[],

  -- Sentiment
  sentiment TEXT NOT NULL CHECK (sentiment IN ('positive', 'neutral', 'negative')),

  -- Infos techniques
  technical_references TEXT[],
  technical_symptoms TEXT[],
  technical_vehicle_info TEXT,

  -- Intent
  intent TEXT NOT NULL CHECK (intent IN (
    'suivi_commodo', 'question_technique', 'urgence',
    'satisfaction', 'reclamation', 'autre'
  )),

  -- Action
  requires_action BOOLEAN NOT NULL DEFAULT false,
  suggested_action TEXT,

  -- Méta
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_sms_analysis_sms ON sms_analysis(sms_id);
CREATE INDEX idx_sms_analysis_client ON sms_analysis(client_id);
CREATE INDEX idx_sms_analysis_urgency ON sms_analysis(urgency_level);
CREATE INDEX idx_sms_analysis_requires_action ON sms_analysis(requires_action);
CREATE INDEX idx_sms_analysis_created ON sms_analysis(created_at DESC);

-- ============================================
-- VISION SCANS
-- ============================================
CREATE TABLE IF NOT EXISTS vision_scans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Relations
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  intervention_id UUID REFERENCES interventions(id) ON DELETE SET NULL,

  -- Type détection
  detection_type TEXT NOT NULL CHECK (detection_type IN ('commodo', 'piece', 'defaut')),

  -- Résultat
  detected BOOLEAN NOT NULL DEFAULT false,
  confidence DECIMAL(3,2),

  -- Commodo info
  commodo_marque TEXT,
  commodo_modele TEXT,
  commodo_reference TEXT,
  commodo_generation TEXT,

  -- Défauts (JSON array)
  defauts JSONB DEFAULT '[]',
  -- [{ type, severity, location, confidence }]

  -- État général
  etat_note INTEGER CHECK (etat_note >= 0 AND etat_note <= 10),
  etat_reparable BOOLEAN,
  etat_commentaire TEXT,

  -- Image
  image_url TEXT NOT NULL,

  -- Méta
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_vision_scans_client ON vision_scans(client_id);
CREATE INDEX idx_vision_scans_intervention ON vision_scans(intervention_id);
CREATE INDEX idx_vision_scans_type ON vision_scans(detection_type);
CREATE INDEX idx_vision_scans_created ON vision_scans(created_at DESC);

-- ============================================
-- PREDICTIVE ANALYSIS
-- ============================================
CREATE TABLE IF NOT EXISTS predictive_analysis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Relations
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  intervention_id UUID REFERENCES interventions(id) ON DELETE SET NULL,

  -- Véhicule
  vehicule_marque TEXT,
  vehicule_modele TEXT,
  vehicule_annee INTEGER,

  -- Prédiction
  probability_panne DECIMAL(3,2) NOT NULL, -- 0-1
  confidence DECIMAL(3,2) NOT NULL, -- 0-1
  timeframe TEXT NOT NULL CHECK (timeframe IN ('1-3 mois', '3-6 mois', '6-12 mois', '>12 mois')),
  risk_level TEXT NOT NULL CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),

  -- Patterns
  has_recurring_issue BOOLEAN NOT NULL DEFAULT false,
  recurring_symptoms TEXT[],
  average_repair_duration INTEGER, -- jours
  repair_frequency DECIMAL(4,2), -- interventions/an

  -- Recommandations
  preventive_maintenance BOOLEAN NOT NULL DEFAULT false,
  suggested_actions TEXT[],
  estimated_cost INTEGER,

  -- Durée vie pièce
  piece_lifespan_months INTEGER,
  piece_lifespan_factors TEXT[],

  -- Méta
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_predictive_client ON predictive_analysis(client_id);
CREATE INDEX idx_predictive_intervention ON predictive_analysis(intervention_id);
CREATE INDEX idx_predictive_risk ON predictive_analysis(risk_level);
CREATE INDEX idx_predictive_preventive ON predictive_analysis(preventive_maintenance);
CREATE INDEX idx_predictive_created ON predictive_analysis(created_at DESC);

-- ============================================
-- AI PROMPTS CACHE
-- ============================================
CREATE TABLE IF NOT EXISTS ai_prompts_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Clé unique = hash du prompt
  prompt_hash TEXT NOT NULL UNIQUE,

  -- Prompt & réponse
  prompt_text TEXT NOT NULL,
  response_text TEXT NOT NULL,

  -- Méta
  model_used TEXT,
  tokens_used INTEGER,
  response_time_ms INTEGER,

  -- Cache expiration (24h par défaut)
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours'),

  -- Stats
  hit_count INTEGER NOT NULL DEFAULT 0,
  last_used_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ai_cache_hash ON ai_prompts_cache(prompt_hash);
CREATE INDEX idx_ai_cache_expires ON ai_prompts_cache(expires_at);

-- Fonction nettoyage cache expiré
CREATE OR REPLACE FUNCTION cleanup_expired_ai_cache()
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM ai_prompts_cache
  WHERE expires_at < NOW();

  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

-- Voice Notes: User peut voir ses propres notes + toutes si admin
ALTER TABLE voice_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own voice notes"
  ON voice_notes FOR SELECT
  USING (auth.uid() = created_by_user_id OR auth.uid() IN (SELECT id FROM users WHERE role = 'admin'));

CREATE POLICY "Users can insert voice notes"
  ON voice_notes FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can update own voice notes"
  ON voice_notes FOR UPDATE
  USING (auth.uid() = created_by_user_id OR auth.uid() IN (SELECT id FROM users WHERE role = 'admin'));

-- SMS Analysis: Accessible à tous les users authentifiés
ALTER TABLE sms_analysis ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view sms analysis"
  ON sms_analysis FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can insert sms analysis"
  ON sms_analysis FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- Vision Scans: Accessible à tous les users authentifiés
ALTER TABLE vision_scans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view vision scans"
  ON vision_scans FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can insert vision scans"
  ON vision_scans FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- Predictive Analysis: Accessible à tous les users authentifiés
ALTER TABLE predictive_analysis ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view predictive analysis"
  ON predictive_analysis FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can insert predictive analysis"
  ON predictive_analysis FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- AI Cache: Accessible à tous (lecture), insertion auth seulement
ALTER TABLE ai_prompts_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read ai cache"
  ON ai_prompts_cache FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can insert ai cache"
  ON ai_prompts_cache FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- ============================================
-- FONCTIONS UTILITAIRES
-- ============================================

/**
 * Récupérer dernière analyse prédictive pour un client
 */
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
    pa.id,
    pa.risk_level,
    pa.probability_panne,
    pa.timeframe,
    pa.preventive_maintenance,
    pa.suggested_actions,
    pa.created_at
  FROM predictive_analysis pa
  WHERE pa.client_id = p_client_id
  ORDER BY pa.created_at DESC
  LIMIT 1;
END;
$$ LANGUAGE plpgsql;

/**
 * Statistiques SMS par client
 */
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
-- GRANTS
-- ============================================

-- Donner accès authenticated role
GRANT ALL ON voice_notes TO authenticated;
GRANT ALL ON sms_analysis TO authenticated;
GRANT ALL ON vision_scans TO authenticated;
GRANT ALL ON predictive_analysis TO authenticated;
GRANT ALL ON ai_prompts_cache TO authenticated;

-- Donner accès anon role (lecture seulement cache)
GRANT SELECT ON ai_prompts_cache TO anon;

-- ============================================
-- COMMENTAIRES
-- ============================================

COMMENT ON TABLE voice_notes IS 'Notes vocales avec transcription IA (HyperOS/SpeechRecognition)';
COMMENT ON TABLE sms_analysis IS 'Analyse IA SMS pour détection statut commodo et urgences';
COMMENT ON TABLE vision_scans IS 'Scans pièces avec ML Kit (commodo identification + défauts)';
COMMENT ON TABLE predictive_analysis IS 'Analyses prédictives maintenance préventive';
COMMENT ON TABLE ai_prompts_cache IS 'Cache requêtes IA pour optimisation performance';

-- ============================================
-- SEEDS (données test optionnelles)
-- ============================================

-- Exemple cache AI (pour tests)
INSERT INTO ai_prompts_cache (prompt_hash, prompt_text, response_text, model_used)
VALUES (
  md5('test_prompt_sentiment'),
  'Analyse le sentiment de: "Merci beaucoup, réparation parfaite!"',
  'positive',
  'gemini-nano'
) ON CONFLICT DO NOTHING;

-- Log migration
DO $$
BEGIN
  RAISE NOTICE '✅ Migration AI tables terminée';
  RAISE NOTICE '   - voice_notes';
  RAISE NOTICE '   - sms_analysis';
  RAISE NOTICE '   - vision_scans';
  RAISE NOTICE '   - predictive_analysis';
  RAISE NOTICE '   - ai_prompts_cache';
END $$;
