-- =====================================
-- MIGRATION: Auto-génération références COM XXXX
-- Format: COM 3867, COM 3868, etc.
-- Date: 2025-10-07
-- =====================================

-- =====================================
-- ÉTAPE 1: Table compteur COM
-- =====================================

-- Table pour stocker le prochain numéro COM
CREATE TABLE IF NOT EXISTS compteur_com (
  id INTEGER PRIMARY KEY DEFAULT 1,
  prochain_numero INTEGER NOT NULL DEFAULT 1,
  derniere_mise_a_jour TIMESTAMP DEFAULT NOW(),

  -- Contrainte: 1 seule ligne
  CONSTRAINT single_row CHECK (id = 1)
);

-- Déterminer le numéro COM le plus élevé actuellement utilisé
DO $$
DECLARE
  max_com INTEGER;
BEGIN
  -- Extraire tous les numéros COM des références existantes
  SELECT COALESCE(MAX(
    CAST(
      REGEXP_REPLACE(ref, '[^0-9]', '', 'g') AS INTEGER
    )
  ), 0) INTO max_com
  FROM clients, unnest(references_com) AS ref
  WHERE references_com IS NOT NULL
    AND array_length(references_com, 1) > 0;

  RAISE NOTICE '📊 Numéro COM maximum actuel: %', max_com;
  RAISE NOTICE '📊 Prochain numéro COM: %', max_com + 1;

  -- Insérer compteur avec prochain numéro
  INSERT INTO compteur_com (id, prochain_numero)
  VALUES (1, max_com + 1)
  ON CONFLICT (id) DO UPDATE
  SET prochain_numero = max_com + 1,
      derniere_mise_a_jour = NOW();

  RAISE NOTICE '✅ Compteur COM initialisé: prochain = %', max_com + 1;
END $$;

-- =====================================
-- ÉTAPE 2: Fonction génération référence COM
-- =====================================

/**
 * Génère prochaine référence COM XXXX
 * Format: COM 3867, COM 3868, etc.
 *
 * @return TEXT - Référence générée (ex: "COM 3867")
 */
CREATE OR REPLACE FUNCTION generer_reference_com()
RETURNS TEXT AS $$
DECLARE
  numero INTEGER;
  ref TEXT;
BEGIN
  -- Récupérer et incrémenter compteur de manière atomique
  UPDATE compteur_com
  SET prochain_numero = prochain_numero + 1,
      derniere_mise_a_jour = NOW()
  WHERE id = 1
  RETURNING prochain_numero - 1 INTO numero;

  -- Vérifier que le UPDATE a fonctionné
  IF numero IS NULL THEN
    RAISE EXCEPTION 'Compteur COM non initialisé';
  END IF;

  -- Formater: COM XXXX (4 chiffres avec padding zéros)
  ref := 'COM ' || LPAD(numero::TEXT, 4, '0');

  -- Log pour debug
  RAISE NOTICE 'Référence COM générée: %', ref;

  RETURN ref;
END;
$$ LANGUAGE plpgsql;

-- Commentaire
COMMENT ON FUNCTION generer_reference_com() IS
'Génère automatiquement la prochaine référence COM séquentielle (format: COM XXXX)';

-- =====================================
-- ÉTAPE 3: Trigger auto création client
-- =====================================

/**
 * Fonction trigger: Ajouter référence COM automatiquement
 * Déclenché lors de la création d'un nouveau client
 */
CREATE OR REPLACE FUNCTION trigger_auto_reference_com()
RETURNS TRIGGER AS $$
DECLARE
  nouvelle_ref TEXT;
BEGIN
  -- Vérifier que le client n'a pas déjà de références
  -- (permet de créer client avec références prédéfinies si besoin)
  IF NEW.references_com IS NULL OR array_length(NEW.references_com, 1) = 0 THEN
    -- Générer référence COM
    nouvelle_ref := generer_reference_com();

    -- Ajouter au tableau references_com
    NEW.references_com := ARRAY[nouvelle_ref];

    -- Log
    RAISE NOTICE '✅ Référence % assignée au nouveau client: %', nouvelle_ref, NEW.nom;
  ELSE
    RAISE NOTICE 'ℹ️  Client % créé avec références existantes: %', NEW.nom, NEW.references_com;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Supprimer ancien trigger si existe
DROP TRIGGER IF EXISTS trigger_auto_ref_com ON clients;

-- Créer trigger
CREATE TRIGGER trigger_auto_ref_com
  BEFORE INSERT ON clients
  FOR EACH ROW
  EXECUTE FUNCTION trigger_auto_reference_com();

COMMENT ON TRIGGER trigger_auto_ref_com ON clients IS
'Génère automatiquement une référence COM pour chaque nouveau client';

-- =====================================
-- ÉTAPE 4: Fonction ajout référence supplémentaire
-- =====================================

/**
 * Ajouter nouvelle référence COM à un client existant
 * Utile pour clients avec multiples interventions
 *
 * @param p_client_id UUID - ID du client
 * @return TEXT - Nouvelle référence générée
 *
 * Exemple: SELECT ajouter_reference_com('uuid-client-id');
 */
CREATE OR REPLACE FUNCTION ajouter_reference_com(p_client_id UUID)
RETURNS TEXT AS $$
DECLARE
  nouvelle_ref TEXT;
  client_nom TEXT;
BEGIN
  -- Vérifier que le client existe
  SELECT nom INTO client_nom
  FROM clients
  WHERE id = p_client_id;

  IF client_nom IS NULL THEN
    RAISE EXCEPTION 'Client % introuvable', p_client_id;
  END IF;

  -- Générer nouvelle référence
  nouvelle_ref := generer_reference_com();

  -- Ajouter au tableau existant
  UPDATE clients
  SET references_com = COALESCE(references_com, ARRAY[]::TEXT[]) || nouvelle_ref
  WHERE id = p_client_id;

  RAISE NOTICE '✅ Référence % ajoutée au client: %', nouvelle_ref, client_nom;

  RETURN nouvelle_ref;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION ajouter_reference_com(UUID) IS
'Ajoute une nouvelle référence COM à un client existant';

-- =====================================
-- ÉTAPE 5: Protection unicité (optionnel)
-- =====================================

/**
 * Fonction trigger: Vérifier unicité des références COM
 * Empêche doublons (ne devrait jamais arriver avec compteur atomique)
 */
CREATE OR REPLACE FUNCTION verifier_unicite_reference_com()
RETURNS TRIGGER AS $$
DECLARE
  ref TEXT;
  doublon_count INTEGER;
BEGIN
  -- Vérifier chaque référence du nouveau tableau
  FOREACH ref IN ARRAY NEW.references_com
  LOOP
    -- Compter combien de fois cette référence existe
    SELECT COUNT(*) INTO doublon_count
    FROM clients
    WHERE id != NEW.id
      AND references_com @> ARRAY[ref]::TEXT[];

    IF doublon_count > 0 THEN
      RAISE EXCEPTION '⛔ Référence % existe déjà pour un autre client', ref;
    END IF;
  END LOOP;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger vérification unicité
DROP TRIGGER IF EXISTS trigger_verif_unicite_ref_com ON clients;

CREATE TRIGGER trigger_verif_unicite_ref_com
  BEFORE INSERT OR UPDATE ON clients
  FOR EACH ROW
  EXECUTE FUNCTION verifier_unicite_reference_com();

COMMENT ON TRIGGER trigger_verif_unicite_ref_com ON clients IS
'Vérifie l''unicité des références COM (protection contre doublons)';

-- =====================================
-- ÉTAPE 6: Vue statistiques
-- =====================================

/**
 * Vue: Statistiques références COM
 */
CREATE OR REPLACE VIEW stats_references_com AS
SELECT
  COUNT(DISTINCT client_id) as total_clients,
  COUNT(*) as total_references,
  MIN(numero_com) as premier_com,
  MAX(numero_com) as dernier_com,
  MAX(numero_com) - MIN(numero_com) + 1 as plage_utilisee,
  COUNT(*) as references_actives,
  (MAX(numero_com) - MIN(numero_com) + 1) - COUNT(*) as numeros_non_utilises,
  (SELECT prochain_numero FROM compteur_com) as prochain_numero
FROM (
  SELECT
    c.id as client_id,
    CAST(REGEXP_REPLACE(ref, '[^0-9]', '', 'g') AS INTEGER) as numero_com
  FROM clients c, unnest(c.references_com) AS ref
  WHERE c.references_com IS NOT NULL
    AND array_length(c.references_com, 1) > 0
) refs;

COMMENT ON VIEW stats_references_com IS
'Statistiques sur les références COM utilisées';

-- =====================================
-- VÉRIFICATIONS FINALES
-- =====================================

DO $$
DECLARE
  compteur_info RECORD;
  stats_info RECORD;
BEGIN
  -- Afficher info compteur
  SELECT * INTO compteur_info FROM compteur_com WHERE id = 1;
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '📊 COMPTEUR COM';
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE 'Prochain numéro: %', compteur_info.prochain_numero;
  RAISE NOTICE 'Dernière MAJ: %', compteur_info.derniere_mise_a_jour;
  RAISE NOTICE '';

  -- Afficher stats
  SELECT * INTO stats_info FROM stats_references_com;
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '📊 STATISTIQUES RÉFÉRENCES COM';
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE 'Total clients avec réf: %', stats_info.total_clients;
  RAISE NOTICE 'Total références: %', stats_info.total_references;
  RAISE NOTICE 'Plage: COM % → COM %',
    LPAD(stats_info.premier_com::TEXT, 4, '0'),
    LPAD(stats_info.dernier_com::TEXT, 4, '0');
  RAISE NOTICE 'Numéros non utilisés: %', stats_info.numeros_non_utilises;
  RAISE NOTICE '';

  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '✅ MIGRATION TERMINÉE';
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE 'Système auto-génération COM actif !';
  RAISE NOTICE 'Prochain client créé aura: COM %',
    LPAD(stats_info.prochain_numero::TEXT, 4, '0');
END $$;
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
