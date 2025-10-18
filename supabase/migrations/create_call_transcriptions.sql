-- =====================================
-- TABLE CALL_TRANSCRIPTIONS
-- =====================================
-- Transcriptions appels téléphoniques temps réel
-- Utilise Android SpeechRecognizer natif (local, gratuit)

CREATE TABLE IF NOT EXISTS call_transcriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Identification appel
    phone_number VARCHAR(20) NOT NULL,
    client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
    direction VARCHAR(10) CHECK (direction IN ('incoming', 'outgoing')) NOT NULL,

    -- Transcription
    full_transcription TEXT,

    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- =====================================
-- INDEXES
-- =====================================
CREATE INDEX idx_call_transcriptions_phone ON call_transcriptions(phone_number);
CREATE INDEX idx_call_transcriptions_client ON call_transcriptions(client_id);
CREATE INDEX idx_call_transcriptions_created ON call_transcriptions(created_at DESC);

-- =====================================
-- RLS (Row Level Security)
-- =====================================
ALTER TABLE call_transcriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Utilisateurs authentifiés - accès complet call_transcriptions"
  ON call_transcriptions
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- =====================================
-- TRIGGER AUTO-UPDATE
-- =====================================
CREATE TRIGGER update_call_transcriptions_updated_at
  BEFORE UPDATE ON call_transcriptions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- =====================================
-- COMMENTAIRE
-- =====================================
COMMENT ON TABLE call_transcriptions IS 'Transcriptions appels téléphoniques temps réel via Android SpeechRecognizer';
