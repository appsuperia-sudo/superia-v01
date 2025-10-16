-- =====================================
-- MIGRATION: Système prédictif stock intelligent
-- - Tracking consommation (historique mouvements)
-- - Calcul vitesse épuisement
-- - Stock minimum dynamique (2 mois)
-- - Alertes intelligentes
-- - Suggestions commandes automatiques
-- Date: 2025-10-08
-- =====================================

-- =====================================
-- TABLE: stock_mouvements
-- Historique TOUS les mouvements stock
-- =====================================

CREATE TABLE IF NOT EXISTS stock_mouvements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Référence produit
  stock_id UUID REFERENCES stock(id) ON DELETE CASCADE,
  reference VARCHAR(50) NOT NULL,

  -- Mouvement
  type_mouvement VARCHAR(20) NOT NULL CHECK (type_mouvement IN ('vente', 'reception', 'ajustement', 'perte')),
  quantite INTEGER NOT NULL, -- Négatif pour vente/perte, positif pour réception
  stock_avant INTEGER NOT NULL,
  stock_apres INTEGER NOT NULL,

  -- Contexte
  intervention_id UUID, -- Si lié à une intervention
  commande_id UUID, -- Si lié à une commande fournisseur
  motif TEXT,

  -- Metadata
  created_at TIMESTAMP DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

-- Index performance
CREATE INDEX IF NOT EXISTS idx_stock_mouvements_stock_id ON stock_mouvements(stock_id);
CREATE INDEX IF NOT EXISTS idx_stock_mouvements_reference ON stock_mouvements(reference);
CREATE INDEX IF NOT EXISTS idx_stock_mouvements_type ON stock_mouvements(type_mouvement);
CREATE INDEX IF NOT EXISTS idx_stock_mouvements_date ON stock_mouvements(created_at DESC);

COMMENT ON TABLE stock_mouvements IS 'Historique complet mouvements stock (tracking consommation)';

-- =====================================
-- FONCTION: Enregistrer mouvement stock
-- Appelée automatiquement lors vente/réception
-- =====================================

CREATE OR REPLACE FUNCTION enregistrer_mouvement_stock(
  p_reference VARCHAR(50),
  p_type_mouvement VARCHAR(20),
  p_quantite INTEGER,
  p_intervention_id UUID DEFAULT NULL,
  p_commande_id UUID DEFAULT NULL,
  p_motif TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_stock_id UUID;
  v_stock_avant INTEGER;
  v_stock_apres INTEGER;
  v_mouvement_id UUID;
BEGIN
  -- Récupérer stock actuel
  SELECT id, stock_actuel INTO v_stock_id, v_stock_avant
  FROM stock
  WHERE reference = p_reference;

  IF v_stock_id IS NULL THEN
    RAISE EXCEPTION 'Produit % introuvable', p_reference;
  END IF;

  -- Calculer nouveau stock
  IF p_type_mouvement IN ('vente', 'perte') THEN
    v_stock_apres := v_stock_avant - p_quantite;
    IF v_stock_apres < 0 THEN
      RAISE EXCEPTION 'Stock insuffisant: % disponible, % demandé', v_stock_avant, p_quantite;
    END IF;
  ELSE -- réception, ajustement
    v_stock_apres := v_stock_avant + p_quantite;
  END IF;

  -- Mettre à jour stock
  UPDATE stock
  SET stock_actuel = v_stock_apres
  WHERE id = v_stock_id;

  -- Enregistrer mouvement
  INSERT INTO stock_mouvements (
    stock_id,
    reference,
    type_mouvement,
    quantite,
    stock_avant,
    stock_apres,
    intervention_id,
    commande_id,
    motif,
    created_by
  ) VALUES (
    v_stock_id,
    p_reference,
    p_type_mouvement,
    CASE WHEN p_type_mouvement IN ('vente', 'perte') THEN -p_quantite ELSE p_quantite END,
    v_stock_avant,
    v_stock_apres,
    p_intervention_id,
    p_commande_id,
    p_motif,
    auth.uid()
  )
  RETURNING id INTO v_mouvement_id;

  RAISE NOTICE '📊 Mouvement enregistré: % % pcs (% → %)', p_reference, p_quantite, v_stock_avant, v_stock_apres;

  RETURN v_mouvement_id;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION enregistrer_mouvement_stock IS 'Enregistre mouvement + met à jour stock';

-- =====================================
-- FONCTION: Calculer consommation moyenne
-- Par jour, semaine, mois
-- =====================================

CREATE OR REPLACE FUNCTION calculer_consommation_moyenne(
  p_reference VARCHAR(50),
  p_periode_jours INTEGER DEFAULT 90 -- 3 mois par défaut
)
RETURNS TABLE (
  consommation_jour NUMERIC,
  consommation_semaine NUMERIC,
  consommation_mois NUMERIC,
  total_consomme INTEGER,
  nb_ventes INTEGER,
  periode_jours INTEGER,
  premiere_vente TIMESTAMP,
  derniere_vente TIMESTAMP
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COALESCE(ROUND(ABS(SUM(sm.quantite))::NUMERIC / NULLIF(p_periode_jours, 0), 2), 0) as consommation_jour,
    COALESCE(ROUND(ABS(SUM(sm.quantite))::NUMERIC / NULLIF(p_periode_jours / 7, 0), 2), 0) as consommation_semaine,
    COALESCE(ROUND(ABS(SUM(sm.quantite))::NUMERIC / NULLIF(p_periode_jours / 30, 0), 2), 0) as consommation_mois,
    COALESCE(ABS(SUM(sm.quantite)), 0)::INTEGER as total_consomme,
    COUNT(*)::INTEGER as nb_ventes,
    p_periode_jours as periode_jours,
    MIN(sm.created_at) as premiere_vente,
    MAX(sm.created_at) as derniere_vente
  FROM stock_mouvements sm
  WHERE sm.reference = p_reference
    AND sm.type_mouvement IN ('vente', 'perte')
    AND sm.created_at >= NOW() - INTERVAL '1 day' * p_periode_jours;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION calculer_consommation_moyenne IS 'Calcule consommation moyenne sur période';

-- =====================================
-- FONCTION: Calculer stock minimum recommandé
-- Basé sur consommation + objectif 2 mois
-- =====================================

CREATE OR REPLACE FUNCTION calculer_stock_minimum_recommande(
  p_reference VARCHAR(50),
  p_objectif_mois NUMERIC DEFAULT 2.0
)
RETURNS TABLE (
  stock_actuel INTEGER,
  stock_minimum_actuel INTEGER,
  consommation_mois NUMERIC,
  stock_minimum_recommande INTEGER,
  jours_restants NUMERIC,
  statut TEXT,
  urgence INTEGER -- 1=ok, 2=attention, 3=critique
) AS $$
DECLARE
  v_stock RECORD;
  v_conso RECORD;
  v_stock_min_calc INTEGER;
  v_jours_restants NUMERIC;
  v_statut TEXT;
  v_urgence INTEGER;
BEGIN
  -- Récupérer stock actuel
  SELECT s.stock_actuel, s.stock_minimum
  INTO v_stock
  FROM stock s
  WHERE s.reference = p_reference;

  IF v_stock IS NULL THEN
    RAISE EXCEPTION 'Produit % introuvable', p_reference;
  END IF;

  -- Récupérer consommation
  SELECT *
  INTO v_conso
  FROM calculer_consommation_moyenne(p_reference, 90); -- 3 mois d'historique

  -- Calculer stock minimum recommandé (objectif 2 mois)
  v_stock_min_calc := GREATEST(
    CEIL(v_conso.consommation_mois * p_objectif_mois),
    5 -- Minimum absolu: 5 pcs
  );

  -- Calculer jours restants
  IF v_conso.consommation_jour > 0 THEN
    v_jours_restants := ROUND(v_stock.stock_actuel::NUMERIC / v_conso.consommation_jour, 1);
  ELSE
    v_jours_restants := 999; -- Stock non consommé
  END IF;

  -- Déterminer statut
  IF v_stock.stock_actuel = 0 THEN
    v_statut := 'RUPTURE';
    v_urgence := 3;
  ELSIF v_stock.stock_actuel < v_stock_min_calc * 0.5 THEN
    v_statut := 'CRITIQUE';
    v_urgence := 3;
  ELSIF v_stock.stock_actuel < v_stock_min_calc THEN
    v_statut := 'ALERTE';
    v_urgence := 2;
  ELSIF v_jours_restants < 60 THEN -- Moins de 2 mois
    v_statut := 'ATTENTION';
    v_urgence := 2;
  ELSE
    v_statut := 'OK';
    v_urgence := 1;
  END IF;

  RETURN QUERY
  SELECT
    v_stock.stock_actuel,
    v_stock.stock_minimum as stock_minimum_actuel,
    v_conso.consommation_mois,
    v_stock_min_calc as stock_minimum_recommande,
    v_jours_restants,
    v_statut,
    v_urgence;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION calculer_stock_minimum_recommande IS 'Calcule stock minimum dynamique (2 mois)';

-- =====================================
-- VUE: Prévisions stock (tous produits)
-- =====================================

CREATE OR REPLACE VIEW stock_previsions AS
SELECT
  s.id,
  s.reference,
  s.nom,
  s.categorie,
  s.stock_actuel,
  s.stock_minimum as stock_minimum_manuel,

  -- Consommation
  COALESCE(conso.consommation_jour, 0) as consommation_jour,
  COALESCE(conso.consommation_semaine, 0) as consommation_semaine,
  COALESCE(conso.consommation_mois, 0) as consommation_mois,
  COALESCE(conso.total_consomme, 0) as total_consomme_90j,
  COALESCE(conso.nb_ventes, 0) as nb_ventes_90j,

  -- Prévisions
  prev.stock_minimum_recommande,
  prev.jours_restants,
  prev.statut,
  prev.urgence,

  -- Quantité à commander (pour atteindre 2 mois)
  GREATEST(
    prev.stock_minimum_recommande - s.stock_actuel,
    0
  ) as quantite_a_commander,

  -- Dates
  conso.premiere_vente,
  conso.derniere_vente,

  -- Fournisseur
  s.fournisseur,
  s.emplacement,
  s.prix_achat

FROM stock s

-- Consommation moyenne
LEFT JOIN LATERAL (
  SELECT * FROM calculer_consommation_moyenne(s.reference, 90)
) conso ON true

-- Prévisions
LEFT JOIN LATERAL (
  SELECT * FROM calculer_stock_minimum_recommande(s.reference, 2.0)
) prev ON true

ORDER BY prev.urgence DESC, prev.jours_restants ASC;

COMMENT ON VIEW stock_previsions IS 'Prévisions consommation + recommandations commande';

-- =====================================
-- VUE: Alertes stock intelligentes
-- =====================================

CREATE OR REPLACE VIEW stock_alertes_intelligentes AS
SELECT
  reference,
  nom,
  categorie,
  stock_actuel,
  stock_minimum_manuel,
  stock_minimum_recommande,
  consommation_mois,
  jours_restants,
  statut,
  urgence,
  quantite_a_commander,
  fournisseur,
  emplacement,
  prix_achat,
  quantite_a_commander * prix_achat as montant_commande
FROM stock_previsions
WHERE urgence >= 2 -- Attention ou Critique
ORDER BY urgence DESC, jours_restants ASC;

COMMENT ON VIEW stock_alertes_intelligentes IS 'Alertes stock avec recommandations commande';

-- =====================================
-- FONCTION: Suggestions commandes groupées
-- Par fournisseur
-- =====================================

CREATE OR REPLACE FUNCTION generer_suggestions_commandes()
RETURNS TABLE (
  fournisseur VARCHAR(255),
  nb_references INTEGER,
  montant_total NUMERIC,
  products JSONB
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    sp.fournisseur,
    COUNT(*)::INTEGER as nb_references,
    ROUND(SUM(sp.quantite_a_commander * sp.prix_achat), 2) as montant_total,
    jsonb_agg(
      jsonb_build_object(
        'reference', sp.reference,
        'nom', sp.nom,
        'stock_actuel', sp.stock_actuel,
        'quantite_a_commander', sp.quantite_a_commander,
        'prix_unitaire', sp.prix_achat,
        'montant', ROUND(sp.quantite_a_commander * sp.prix_achat, 2),
        'urgence', sp.statut,
        'jours_restants', sp.jours_restants
      )
      ORDER BY sp.urgence DESC, sp.jours_restants ASC
    ) as products
  FROM stock_alertes_intelligentes sp
  WHERE sp.quantite_a_commander > 0
  GROUP BY sp.fournisseur
  ORDER BY montant_total DESC;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION generer_suggestions_commandes IS 'Génère suggestions commandes groupées par fournisseur';

-- =====================================
-- FONCTION: Mettre à jour stocks minimum auto
-- Exécuter tous les mois
-- =====================================

CREATE OR REPLACE FUNCTION auto_update_stock_minimum()
RETURNS INTEGER AS $$
DECLARE
  v_updated_count INTEGER := 0;
  v_stock RECORD;
  v_prev RECORD;
BEGIN
  FOR v_stock IN SELECT * FROM stock LOOP
    -- Calculer nouveau stock minimum
    SELECT * INTO v_prev
    FROM calculer_stock_minimum_recommande(v_stock.reference, 2.0);

    -- Mettre à jour si différent
    IF v_prev.stock_minimum_recommande != v_stock.stock_minimum THEN
      UPDATE stock
      SET stock_minimum = v_prev.stock_minimum_recommande
      WHERE reference = v_stock.reference;

      v_updated_count := v_updated_count + 1;

      RAISE NOTICE '📊 % : stock minimum % → %',
        v_stock.reference,
        v_stock.stock_minimum,
        v_prev.stock_minimum_recommande;
    END IF;
  END LOOP;

  RAISE NOTICE '✅ % stocks minimum mis à jour', v_updated_count;

  RETURN v_updated_count;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION auto_update_stock_minimum IS 'Met à jour stock minimum automatiquement (mensuel)';

-- =====================================
-- RLS
-- =====================================

ALTER TABLE stock_mouvements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view stock movements"
  ON stock_mouvements FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can insert movements"
  ON stock_mouvements FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- =====================================
-- DONNÉES DE TEST (simulation historique)
-- =====================================

-- Simuler consommation passée pour avoir des prévisions
DO $$
DECLARE
  v_date TIMESTAMP;
  i INTEGER;
BEGIN
  RAISE NOTICE '📊 Simulation historique consommation (3 mois)...';

  -- POUSSOIR-DAV: consommation régulière 2/semaine
  FOR i IN 1..24 LOOP
    v_date := NOW() - INTERVAL '90 days' + (i * INTERVAL '3.5 days');
    INSERT INTO stock_mouvements (stock_id, reference, type_mouvement, quantite, stock_avant, stock_apres, created_at)
    SELECT id, reference, 'vente', -2, stock_actuel + (2 * (24 - i)), stock_actuel + (2 * (24 - i + 1)), v_date
    FROM stock WHERE reference = 'POUSSOIR-DAV';
  END LOOP;

  -- NAPPE-DELPHI: consommation irrégulière
  FOR i IN 1..15 LOOP
    v_date := NOW() - INTERVAL '90 days' + (i * INTERVAL '6 days');
    INSERT INTO stock_mouvements (stock_id, reference, type_mouvement, quantite, stock_avant, stock_apres, created_at)
    SELECT id, reference, 'vente', -3, stock_actuel + (3 * (15 - i)), stock_actuel + (3 * (15 - i + 1)), v_date
    FROM stock WHERE reference = 'NAPPE-DELPHI';
  END LOOP;

  -- SCOTCH-MARRON: forte consommation (alerte attendue)
  FOR i IN 1..20 LOOP
    v_date := NOW() - INTERVAL '60 days' + (i * INTERVAL '3 days');
    INSERT INTO stock_mouvements (stock_id, reference, type_mouvement, quantite, stock_avant, stock_apres, created_at)
    SELECT id, reference, 'vente', -1, stock_actuel + (20 - i), stock_actuel + (20 - i + 1), v_date
    FROM stock WHERE reference = 'SCOTCH-MARRON';
  END LOOP;

  RAISE NOTICE '✅ Historique simulé';
END $$;

-- =====================================
-- VÉRIFICATIONS FINALES
-- =====================================

DO $$
DECLARE
  v_alertes INTEGER;
  v_commandes RECORD;
BEGIN
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '🤖 SYSTÈME PRÉDICTIF STOCK ACTIVÉ';
  RAISE NOTICE '═══════════════════════════════════════';

  -- Compter alertes
  SELECT COUNT(*) INTO v_alertes FROM stock_alertes_intelligentes;
  RAISE NOTICE '⚠️  % produits nécessitent commande', v_alertes;
  RAISE NOTICE '';

  -- Suggestions commandes
  IF v_alertes > 0 THEN
    RAISE NOTICE '📦 SUGGESTIONS COMMANDES:';
    FOR v_commandes IN SELECT * FROM generer_suggestions_commandes() LOOP
      RAISE NOTICE '  - % : % refs pour % €',
        v_commandes.fournisseur,
        v_commandes.nb_references,
        v_commandes.montant_total;
    END LOOP;
  END IF;

  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE 'Fonctionnalités:';
  RAISE NOTICE '  ✅ Tracking consommation automatique';
  RAISE NOTICE '  ✅ Calcul vitesse épuisement';
  RAISE NOTICE '  ✅ Stock minimum dynamique (2 mois)';
  RAISE NOTICE '  ✅ Alertes intelligentes';
  RAISE NOTICE '  ✅ Suggestions commandes par fournisseur';
  RAISE NOTICE '═══════════════════════════════════════';
END $$;
