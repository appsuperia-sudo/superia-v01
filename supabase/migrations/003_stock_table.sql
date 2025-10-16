-- =====================================
-- MIGRATION: Table stock + import données
-- 12 références produits
-- Date: 2025-10-08
-- =====================================

-- =====================================
-- TABLE: stock
-- =====================================

CREATE TABLE IF NOT EXISTS stock (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Identification produit
  reference VARCHAR(50) UNIQUE NOT NULL,
  nom VARCHAR(255) NOT NULL,
  description TEXT,
  categorie VARCHAR(100),

  -- Prix
  prix_achat DECIMAL(10, 2) NOT NULL DEFAULT 0,
  prix_vente DECIMAL(10, 2) NOT NULL DEFAULT 0,

  -- Stock
  stock_actuel INTEGER NOT NULL DEFAULT 0,
  stock_minimum INTEGER NOT NULL DEFAULT 0,

  -- Fournisseur
  fournisseur VARCHAR(255),
  emplacement VARCHAR(50),

  -- Metadata
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

-- Index performance
CREATE INDEX IF NOT EXISTS idx_stock_reference ON stock(reference);
CREATE INDEX IF NOT EXISTS idx_stock_categorie ON stock(categorie);
CREATE INDEX IF NOT EXISTS idx_stock_actuel ON stock(stock_actuel);
CREATE INDEX IF NOT EXISTS idx_stock_minimum ON stock(stock_minimum);

-- Trigger auto-update updated_at
CREATE OR REPLACE FUNCTION update_stock_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_stock_updated_at ON stock;

CREATE TRIGGER trigger_stock_updated_at
  BEFORE UPDATE ON stock
  FOR EACH ROW
  EXECUTE FUNCTION update_stock_updated_at();

-- Commentaire
COMMENT ON TABLE stock IS 'Inventaire stock pièces détachées';

-- =====================================
-- IMPORT DONNÉES: 12 produits
-- =====================================

INSERT INTO stock (reference, nom, description, categorie, prix_achat, prix_vente, stock_actuel, stock_minimum, fournisseur, emplacement) VALUES
  -- Composants COM2000
  ('POUSSOIR-DAV', 'Poussoir DAV', 'Poussoir pour commodo DAV', 'Composants COM2000', 5.00, 12.00, 50, 10, 'Fournisseur Auto', 'A1'),
  ('NAPPE-DELPHI', 'Nappe Delphi', 'Nappe flexible pour commodo Delphi. Achats: 40pcs@44.38€ + 20pcs@20.34€ + 20pcs@23.15€', 'Composants COM2000', 1.10, 2.50, 42, 15, 'Delphi Parts', 'A2'),
  ('AROBASE-DAV', '@ DAV (Arobase électronique)', 'Circuit électronique arobase pour DAV. Prix moyen pondéré de 8 achats', 'Composants COM2000', 9.40, 20.00, 21, 10, 'Fournisseur Électronique', 'A3'),
  ('AROBASE-2000-DELPHI', '@ 2000 Delphi', 'Circuit arobase Delphi 2000. ATTENTION: 5 pcs en attente réception (commande 05/10/2025)', 'Composants COM2000', 10.74, 25.00, 24, 10, 'Delphi Parts', 'A4'),
  ('AROBASE-2005-DELPHI', '@ 2005 Delphi', 'Circuit arobase Delphi 2005. Achat unique: 20pcs@181.46€', 'Composants COM2000', 9.07, 22.00, 20, 8, 'Delphi Parts', 'A5'),

  -- Éclairage
  ('AMPOULE-T5', 'Ampoules T5', 'Ampoules T5 pour tableau de bord. Achat: 20pcs@2.09€ le 22/09/2025', 'Éclairage', 0.10, 0.50, 20, 10, 'Fournisseur Électrique', 'B1'),
  ('AMPOULE-T5-LED', 'Ampoules T5 LED', 'Ampoules T5 LED pour tableau de bord. Achat: 30pcs@4.88€ le 22/09/2025', 'Éclairage', 0.16, 0.80, 30, 15, 'Fournisseur Électrique', 'B2'),

  -- Consommables
  ('MARQUEUR-BLANC-07', 'Marqueur Blanc 0.7mm', 'Marqueur blanc pour marquage circuits. Achat: 5pcs@3.29€ le 03/10/2025', 'Consommables', 0.66, 1.50, 7, 5, 'Fournitures Bureau', 'C1'),
  ('SCOTCH-MARRON', 'Scotch marron', 'Ruban adhésif marron pour emballage. ALERTE: Stock faible 2/5', 'Consommables', 1.50, 3.00, 2, 5, 'Fournitures Bureau', 'C2'),
  ('SCOTCH-TRANSPARENT', 'Scotch transparent', 'Ruban adhésif transparent. ALERTE: Seuil critique 5/5', 'Consommables', 1.00, 2.50, 5, 5, 'Fournitures Bureau', 'C3'),
  ('SCOTCH-CARTON', 'Scotch carton', 'Ruban adhésif renforcé pour cartons. ALERTE: Stock faible 1/3', 'Consommables', 2.00, 4.50, 1, 3, 'Fournitures Bureau', 'C4'),
  ('BOMBE-NETTOYANT', 'Bombe nettoyant contact', 'Spray nettoyant pour contacts électroniques. ALERTE: Stock faible 1/2', 'Consommables', 8.00, 15.00, 1, 2, 'Fournisseur Chimie', 'C5')
ON CONFLICT (reference) DO NOTHING;

-- =====================================
-- VUE: Statistiques stock
-- =====================================

CREATE OR REPLACE VIEW stock_stats AS
SELECT
  COUNT(*) as total_references,
  SUM(stock_actuel) as total_quantite,
  SUM(stock_actuel * prix_achat) as valeur_stock_achat,
  SUM(stock_actuel * prix_vente) as valeur_stock_vente,
  SUM((prix_vente - prix_achat) * stock_actuel) as marge_theorique,
  COUNT(*) FILTER (WHERE stock_actuel <= stock_minimum) as pieces_alerte,
  COUNT(*) FILTER (WHERE stock_actuel = 0) as pieces_rupture
FROM stock;

COMMENT ON VIEW stock_stats IS 'Statistiques globales stock';

-- =====================================
-- VUE: Stats par catégorie
-- =====================================

CREATE OR REPLACE VIEW stock_stats_categorie AS
SELECT
  categorie,
  COUNT(*) as nb_references,
  SUM(stock_actuel) as quantite_totale,
  SUM(stock_actuel * prix_achat) as valeur_achat,
  SUM(stock_actuel * prix_vente) as valeur_vente,
  SUM((prix_vente - prix_achat) * stock_actuel) as marge
FROM stock
GROUP BY categorie
ORDER BY valeur_vente DESC;

COMMENT ON VIEW stock_stats_categorie IS 'Statistiques stock par catégorie';

-- =====================================
-- VUE: Alertes stock faible
-- =====================================

CREATE OR REPLACE VIEW stock_alertes AS
SELECT
  id,
  reference,
  nom,
  categorie,
  stock_actuel,
  stock_minimum,
  stock_actuel - stock_minimum as ecart,
  CASE
    WHEN stock_actuel = 0 THEN 'rupture'
    WHEN stock_actuel < stock_minimum THEN 'critique'
    WHEN stock_actuel = stock_minimum THEN 'seuil'
    ELSE 'ok'
  END as niveau_alerte,
  emplacement,
  fournisseur
FROM stock
WHERE stock_actuel <= stock_minimum
ORDER BY stock_actuel ASC;

COMMENT ON VIEW stock_alertes IS 'Produits en stock faible ou rupture';

-- =====================================
-- FONCTION: Décrémenter stock (après vente)
-- =====================================

CREATE OR REPLACE FUNCTION decrement_stock(
  p_reference VARCHAR(50),
  p_quantite INTEGER
)
RETURNS BOOLEAN AS $$
DECLARE
  stock_disponible INTEGER;
BEGIN
  -- Vérifier stock disponible
  SELECT stock_actuel INTO stock_disponible
  FROM stock
  WHERE reference = p_reference;

  IF stock_disponible IS NULL THEN
    RAISE EXCEPTION 'Produit % introuvable', p_reference;
  END IF;

  IF stock_disponible < p_quantite THEN
    RAISE EXCEPTION 'Stock insuffisant: % disponible, % demandé', stock_disponible, p_quantite;
  END IF;

  -- Décrémenter
  UPDATE stock
  SET stock_actuel = stock_actuel - p_quantite
  WHERE reference = p_reference;

  RAISE NOTICE '✅ Stock décrémenté: % (-% pcs)', p_reference, p_quantite;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION decrement_stock(VARCHAR, INTEGER) IS 'Décrémenter stock après vente';

-- =====================================
-- FONCTION: Incrémenter stock (réception)
-- =====================================

CREATE OR REPLACE FUNCTION increment_stock(
  p_reference VARCHAR(50),
  p_quantite INTEGER
)
RETURNS BOOLEAN AS $$
BEGIN
  -- Vérifier produit existe
  IF NOT EXISTS (SELECT 1 FROM stock WHERE reference = p_reference) THEN
    RAISE EXCEPTION 'Produit % introuvable', p_reference;
  END IF;

  -- Incrémenter
  UPDATE stock
  SET stock_actuel = stock_actuel + p_quantite
  WHERE reference = p_reference;

  RAISE NOTICE '✅ Stock incrémenté: % (+% pcs)', p_reference, p_quantite;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION increment_stock(VARCHAR, INTEGER) IS 'Incrémenter stock après réception';

-- =====================================
-- RLS (Row Level Security)
-- =====================================

ALTER TABLE stock ENABLE ROW LEVEL SECURITY;

-- Policy: Tout le monde peut lire
CREATE POLICY "Anyone can view stock"
  ON stock FOR SELECT
  USING (true);

-- Policy: Seuls users authentifiés peuvent modifier
CREATE POLICY "Authenticated users can insert stock"
  ON stock FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update stock"
  ON stock FOR UPDATE
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete stock"
  ON stock FOR DELETE
  USING (auth.uid() IS NOT NULL);

-- =====================================
-- VÉRIFICATIONS FINALES
-- =====================================

DO $$
DECLARE
  stats_record RECORD;
  alertes_count INTEGER;
BEGIN
  -- Stats
  SELECT * INTO stats_record FROM stock_stats;

  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '📦 STOCK IMPORTÉ';
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE 'Références: %', stats_record.total_references;
  RAISE NOTICE 'Quantité totale: % pcs', stats_record.total_quantite;
  RAISE NOTICE 'Valeur achat: % €', ROUND(stats_record.valeur_stock_achat, 2);
  RAISE NOTICE 'Valeur vente: % €', ROUND(stats_record.valeur_stock_vente, 2);
  RAISE NOTICE 'Marge théorique: % €', ROUND(stats_record.marge_theorique, 2);
  RAISE NOTICE '';

  -- Alertes
  SELECT COUNT(*) INTO alertes_count FROM stock_alertes;
  RAISE NOTICE '⚠️  ALERTES: % produits en stock faible', alertes_count;

  IF alertes_count > 0 THEN
    RAISE NOTICE '';
    RAISE NOTICE 'Produits à commander:';
    FOR stats_record IN SELECT reference, nom, stock_actuel, stock_minimum FROM stock_alertes LOOP
      RAISE NOTICE '  - % (%/% pcs)', stats_record.nom, stats_record.stock_actuel, stats_record.stock_minimum;
    END LOOP;
  END IF;

  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '✅ MIGRATION TERMINÉE';
  RAISE NOTICE '═══════════════════════════════════════';
END $$;
