-- Migration 014: Ajout tracking traitement SMS
-- Ajoute colonnes pour suivre le traitement des SMS par smsProcessingService

-- Ajouter colonnes à sms_history
ALTER TABLE sms_history
ADD COLUMN IF NOT EXISTS processed BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS processed_info TEXT;

-- Index pour recherche rapide SMS non traités
CREATE INDEX IF NOT EXISTS idx_sms_history_processed
ON sms_history(processed)
WHERE processed = FALSE;

-- Index pour recherche par date création
CREATE INDEX IF NOT EXISTS idx_sms_history_created_at
ON sms_history(created_at DESC);

-- Commentaires
COMMENT ON COLUMN sms_history.processed IS 'Indique si le SMS a été traité par smsProcessingService';
COMMENT ON COLUMN sms_history.processed_info IS 'Description du traitement effectué (ex: "Client créé", "RDV extrait", etc.)';
