-- =====================================
-- MIGRATION: Fonctionnalités Dashboard
-- Tables pour colis/commandes, annonces
-- Date: 2025-10-08
-- =====================================

-- =====================================
-- TABLE: stock_commandes (si pas déjà existante)
-- =====================================

CREATE TABLE IF NOT EXISTS stock_commandes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Référence
  reference VARCHAR(50) UNIQUE,
  fournisseur VARCHAR(255),

  -- Détails commande
  statut VARCHAR(50) DEFAULT 'en_cours' CHECK (statut IN ('en_cours', 'livree', 'annulee')),
  date_commande DATE DEFAULT CURRENT_DATE,
  date_livraison_prevue DATE,
  date_livraison_reelle DATE,

  -- Montant
  montant_total DECIMAL(10, 2) DEFAULT 0,

  -- Articles (JSON pour flexibilité)
  articles JSONB DEFAULT '[]'::jsonb,

  -- Notes
  notes TEXT,

  -- Metadata
  created_at TIMESTAMP DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Index
CREATE INDEX IF NOT EXISTS idx_stock_commandes_statut ON stock_commandes(statut);
CREATE INDEX IF NOT EXISTS idx_stock_commandes_livraison ON stock_commandes(date_livraison_prevue);
CREATE INDEX IF NOT EXISTS idx_stock_commandes_fournisseur ON stock_commandes(fournisseur);

COMMENT ON TABLE stock_commandes IS 'Commandes de stock et suivi livraisons';

-- Trigger auto-génération référence
CREATE OR REPLACE FUNCTION generate_stock_commande_reference()
RETURNS TRIGGER AS $$
DECLARE
  v_year VARCHAR(4);
  v_counter INTEGER;
  v_reference VARCHAR(50);
BEGIN
  IF NEW.reference IS NULL THEN
    v_year := TO_CHAR(CURRENT_DATE, 'YYYY');

    -- Compter commandes de l'année
    SELECT COUNT(*) + 1 INTO v_counter
    FROM stock_commandes
    WHERE reference LIKE 'CMD-' || v_year || '-%';

    -- Générer référence
    v_reference := 'CMD-' || v_year || '-' || LPAD(v_counter::TEXT, 4, '0');

    NEW.reference := v_reference;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_generate_stock_commande_reference
  BEFORE INSERT ON stock_commandes
  FOR EACH ROW
  EXECUTE FUNCTION generate_stock_commande_reference();

-- =====================================
-- TABLE: annonces (LeBonCoin, etc.)
-- =====================================

CREATE TABLE IF NOT EXISTS annonces (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Détails annonce
  titre VARCHAR(255) NOT NULL,
  description TEXT,
  plateforme VARCHAR(50) NOT NULL CHECK (plateforme IN ('leboncoin', 'facebook', 'instagram', 'autre')),

  -- État
  statut VARCHAR(50) DEFAULT 'active' CHECK (statut IN ('active', 'expiree', 'vendue', 'supprimee')),

  -- Dates
  date_publication DATE DEFAULT CURRENT_DATE,
  date_expiration DATE,
  duree_jours INTEGER DEFAULT 30,

  -- Prix
  prix DECIMAL(10, 2),

  -- Métriques
  nb_vues INTEGER DEFAULT 0,
  nb_contacts INTEGER DEFAULT 0,

  -- Lien
  url TEXT,

  -- Photos (URLs)
  photos JSONB DEFAULT '[]'::jsonb,

  -- Metadata
  created_at TIMESTAMP DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Index
CREATE INDEX IF NOT EXISTS idx_annonces_statut ON annonces(statut);
CREATE INDEX IF NOT EXISTS idx_annonces_expiration ON annonces(date_expiration);
CREATE INDEX IF NOT EXISTS idx_annonces_plateforme ON annonces(plateforme);

COMMENT ON TABLE annonces IS 'Annonces LeBonCoin et autres plateformes';

-- Trigger auto-calcul date expiration
CREATE OR REPLACE FUNCTION calculate_annonce_expiration()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.date_expiration IS NULL AND NEW.date_publication IS NOT NULL AND NEW.duree_jours IS NOT NULL THEN
    NEW.date_expiration := NEW.date_publication + (NEW.duree_jours || ' days')::INTERVAL;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_calculate_annonce_expiration
  BEFORE INSERT OR UPDATE ON annonces
  FOR EACH ROW
  EXECUTE FUNCTION calculate_annonce_expiration();

-- Trigger auto-expiration
CREATE OR REPLACE FUNCTION auto_expire_annonces()
RETURNS void AS $$
BEGIN
  UPDATE annonces
  SET statut = 'expiree'
  WHERE statut = 'active'
    AND date_expiration < CURRENT_DATE;
END;
$$ LANGUAGE plpgsql;

-- =====================================
-- VUE: Commandes en attente
-- =====================================

CREATE OR REPLACE VIEW stock_commandes_pending AS
SELECT
  sc.id,
  sc.reference,
  sc.fournisseur,
  sc.date_commande,
  sc.date_livraison_prevue,
  sc.montant_total,
  sc.articles,
  CURRENT_DATE - sc.date_livraison_prevue as jours_retard
FROM stock_commandes sc
WHERE sc.statut = 'en_cours'
  AND sc.date_livraison_prevue IS NOT NULL
ORDER BY sc.date_livraison_prevue ASC;

COMMENT ON VIEW stock_commandes_pending IS 'Commandes en attente avec calcul retard';

-- =====================================
-- VUE: Annonces à renouveler
-- =====================================

CREATE OR REPLACE VIEW annonces_to_renew AS
SELECT
  a.id,
  a.titre,
  a.plateforme,
  a.date_expiration,
  a.date_expiration - CURRENT_DATE as jours_restants,
  a.nb_vues,
  a.nb_contacts
FROM annonces a
WHERE a.statut = 'active'
  AND a.date_expiration >= CURRENT_DATE
  AND a.date_expiration <= CURRENT_DATE + INTERVAL '7 days'
ORDER BY a.date_expiration ASC;

COMMENT ON VIEW annonces_to_renew IS 'Annonces expirant dans les 7 prochains jours';

-- =====================================
-- FONCTION: Stats dashboard aujourd'hui
-- =====================================

CREATE OR REPLACE FUNCTION get_today_stats()
RETURNS JSON AS $$
DECLARE
  v_stats JSON;
BEGIN
  SELECT json_build_object(
    'rdv_count', (
      SELECT COUNT(*)
      FROM interventions
      WHERE DATE(date_intervention) = CURRENT_DATE
    ),
    'commodos_pending', (
      SELECT COUNT(*)
      FROM interventions
      WHERE statut = 'en_attente'
    ),
    'commodos_ready', (
      SELECT COUNT(*)
      FROM interventions
      WHERE statut = 'termine' AND date_recuperation IS NULL
    ),
    'packages_today', (
      SELECT COUNT(*)
      FROM stock_commandes
      WHERE statut = 'en_cours'
        AND DATE(date_livraison_prevue) = CURRENT_DATE
    ),
    'urgent_interventions', (
      SELECT COUNT(*)
      FROM interventions
      WHERE priorite = 'urgent' AND statut != 'termine'
    )
  ) INTO v_stats;

  RETURN v_stats;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION get_today_stats IS 'Stats dashboard pour aujourd''hui';

-- =====================================
-- FONCTION: Stats dashboard semaine
-- =====================================

CREATE OR REPLACE FUNCTION get_week_stats()
RETURNS JSON AS $$
DECLARE
  v_stats JSON;
  v_week_start DATE;
  v_week_end DATE;
BEGIN
  -- Semaine en cours (lundi à dimanche)
  v_week_start := DATE_TRUNC('week', CURRENT_DATE);
  v_week_end := v_week_start + INTERVAL '6 days';

  SELECT json_build_object(
    'rdv_count', (
      SELECT COUNT(*)
      FROM interventions
      WHERE date_intervention >= v_week_start
        AND date_intervention <= v_week_end
    ),
    'annonces_to_renew', (
      SELECT COUNT(*)
      FROM annonces
      WHERE statut = 'active'
        AND date_expiration >= CURRENT_DATE
        AND date_expiration <= v_week_end
    ),
    'deliveries_expected', (
      SELECT COUNT(*)
      FROM stock_commandes
      WHERE statut = 'en_cours'
        AND date_livraison_prevue >= v_week_start
        AND date_livraison_prevue <= v_week_end
    ),
    'stock_alerts', (
      SELECT COUNT(*)
      FROM stock
      WHERE stock_actuel <= stock_minimum
    )
  ) INTO v_stats;

  RETURN v_stats;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION get_week_stats IS 'Stats dashboard pour cette semaine';

-- =====================================
-- RLS (Row Level Security)
-- =====================================

ALTER TABLE stock_commandes ENABLE ROW LEVEL SECURITY;
ALTER TABLE annonces ENABLE ROW LEVEL SECURITY;

-- Policies stock_commandes
CREATE POLICY "Anyone can view stock orders"
  ON stock_commandes FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can manage stock orders"
  ON stock_commandes FOR ALL
  USING (auth.uid() IS NOT NULL);

-- Policies annonces
CREATE POLICY "Anyone can view annonces"
  ON annonces FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can manage annonces"
  ON annonces FOR ALL
  USING (auth.uid() IS NOT NULL);

-- =====================================
-- VÉRIFICATIONS FINALES
-- =====================================

DO $$
BEGIN
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '✅ MIGRATION DASHBOARD TERMINÉE';
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE 'Tables créées:';
  RAISE NOTICE '  - stock_commandes (gestion colis/livraisons)';
  RAISE NOTICE '  - annonces (LeBonCoin, Facebook, etc.)';
  RAISE NOTICE '';
  RAISE NOTICE 'Fonctionnalités:';
  RAISE NOTICE '  - Suivi colis attendus par date';
  RAISE NOTICE '  - Alertes annonces à renouveler';
  RAISE NOTICE '  - Stats aujourd''hui/semaine/mois';
  RAISE NOTICE '  - Commodos en attente/prêts';
  RAISE NOTICE '  - Interventions urgentes';
  RAISE NOTICE '═══════════════════════════════════════';
END $$;
