-- V1.16 Data Bridge : colonnes phase + ratings persistants
-- Applique via Supabase Dashboard > SQL Editor

-- ==========================================
-- TABLE CLIENTS : ajout phase + ratings
-- ==========================================
ALTER TABLE clients ADD COLUMN IF NOT EXISTS vehicule_phase TEXT;
ALTER TABLE clients ADD COLUMN IF NOT EXISTS rating_communication INTEGER DEFAULT 0 CHECK (rating_communication >= 0 AND rating_communication <= 3);
ALTER TABLE clients ADD COLUMN IF NOT EXISTS rating_interet INTEGER DEFAULT 0 CHECK (rating_interet >= 0 AND rating_interet <= 3);

-- Index pour filtrage/tri par ratings
CREATE INDEX IF NOT EXISTS idx_clients_rating_comm ON clients(rating_communication);
CREATE INDEX IF NOT EXISTS idx_clients_rating_interet ON clients(rating_interet);
CREATE INDEX IF NOT EXISTS idx_clients_vehicule_phase ON clients(vehicule_phase);

-- ==========================================
-- TABLE INTERVENTIONS : ajout phase + ratings + defauts
-- ==========================================
ALTER TABLE interventions ADD COLUMN IF NOT EXISTS vehicule_phase TEXT;
ALTER TABLE interventions ADD COLUMN IF NOT EXISTS rating_communication INTEGER DEFAULT 0 CHECK (rating_communication >= 0 AND rating_communication <= 3);
ALTER TABLE interventions ADD COLUMN IF NOT EXISTS rating_interet INTEGER DEFAULT 0 CHECK (rating_interet >= 0 AND rating_interet <= 3);
ALTER TABLE interventions ADD COLUMN IF NOT EXISTS defauts_identifies JSONB DEFAULT '[]'::jsonb;

CREATE INDEX IF NOT EXISTS idx_interventions_phase ON interventions(vehicule_phase);
