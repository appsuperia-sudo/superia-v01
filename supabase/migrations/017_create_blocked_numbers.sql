-- Migration 017: Tables blocked_numbers et blocked_calls_log
-- Créé le: 2025-11-18
-- Description: Gestion des numéros bloqués et historique des appels bloqués

-- Table: blocked_numbers
CREATE TABLE IF NOT EXISTS blocked_numbers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  telephone VARCHAR(20) NOT NULL UNIQUE,
  raison TEXT NOT NULL,
  type_menace VARCHAR(50), -- 'spam', 'arnaque', 'harcelement', 'autre'
  source VARCHAR(50) DEFAULT 'manual', -- 'manual', 'auto', 'risk-based'
  blocked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: blocked_calls_log
CREATE TABLE IF NOT EXISTS blocked_calls_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  telephone VARCHAR(20) NOT NULL,
  blocked_number_id UUID REFERENCES blocked_numbers(id) ON DELETE SET NULL,
  blocked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  call_direction VARCHAR(10) DEFAULT 'incoming', -- 'incoming', 'outgoing'
  created_by UUID REFERENCES auth.users(id)
);

-- Index pour performance
CREATE INDEX IF NOT EXISTS idx_blocked_numbers_telephone ON blocked_numbers(telephone);
CREATE INDEX IF NOT EXISTS idx_blocked_numbers_type_menace ON blocked_numbers(type_menace);
CREATE INDEX IF NOT EXISTS idx_blocked_numbers_source ON blocked_numbers(source);
CREATE INDEX IF NOT EXISTS idx_blocked_calls_log_telephone ON blocked_calls_log(telephone);
CREATE INDEX IF NOT EXISTS idx_blocked_calls_log_blocked_number_id ON blocked_calls_log(blocked_number_id);
CREATE INDEX IF NOT EXISTS idx_blocked_calls_log_blocked_at ON blocked_calls_log(blocked_at DESC);

-- RLS (Row Level Security)
ALTER TABLE blocked_numbers ENABLE ROW LEVEL SECURITY;
ALTER TABLE blocked_calls_log ENABLE ROW LEVEL SECURITY;

-- Policies: blocked_numbers
CREATE POLICY "Users can view their own blocked numbers"
  ON blocked_numbers FOR SELECT
  USING (auth.uid() = created_by);

CREATE POLICY "Users can insert their own blocked numbers"
  ON blocked_numbers FOR INSERT
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update their own blocked numbers"
  ON blocked_numbers FOR UPDATE
  USING (auth.uid() = created_by);

CREATE POLICY "Users can delete their own blocked numbers"
  ON blocked_numbers FOR DELETE
  USING (auth.uid() = created_by);

-- Policies: blocked_calls_log
CREATE POLICY "Users can view their own blocked calls log"
  ON blocked_calls_log FOR SELECT
  USING (auth.uid() = created_by);

CREATE POLICY "Users can insert their own blocked calls log"
  ON blocked_calls_log FOR INSERT
  WITH CHECK (auth.uid() = created_by);

-- Trigger pour updated_at sur blocked_numbers
CREATE OR REPLACE FUNCTION update_blocked_numbers_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_blocked_numbers_updated_at
  BEFORE UPDATE ON blocked_numbers
  FOR EACH ROW
  EXECUTE FUNCTION update_blocked_numbers_updated_at();
