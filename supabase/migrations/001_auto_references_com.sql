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
