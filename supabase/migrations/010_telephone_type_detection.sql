-- =====================================
-- MIGRATION 010: Détection type téléphone + pays
-- Date: 2025-10-08
-- Ajout: Détection automatique portable/fixe + pays
-- =====================================

BEGIN;

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '📞 MIGRATION 010: Détection type téléphone';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '';
END $$;

-- =====================================
-- 1. AJOUTER COLONNES TYPE ET PAYS
-- =====================================

-- Ajouter colonnes si elles n'existent pas
DO $$
BEGIN
  -- Type téléphone (portable/fixe/international)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'clients' AND column_name = 'telephone_type') THEN
    ALTER TABLE clients ADD COLUMN telephone_type VARCHAR(20) CHECK (telephone_type IN ('portable', 'fixe', 'international', 'inconnu'));
    RAISE NOTICE '✅ Colonne telephone_type ajoutée';
  END IF;

  -- Pays d'origine
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'clients' AND column_name = 'telephone_pays') THEN
    ALTER TABLE clients ADD COLUMN telephone_pays VARCHAR(50) DEFAULT 'France';
    RAISE NOTICE '✅ Colonne telephone_pays ajoutée';
  END IF;

  -- Code pays ISO
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'clients' AND column_name = 'telephone_pays_code') THEN
    ALTER TABLE clients ADD COLUMN telephone_pays_code VARCHAR(5) DEFAULT 'FR';
    RAISE NOTICE '✅ Colonne telephone_pays_code ajoutée';
  END IF;
END $$;

-- =====================================
-- 2. FONCTION DÉTECTION TYPE TÉLÉPHONE
-- =====================================

CREATE OR REPLACE FUNCTION detect_telephone_type(p_telephone VARCHAR)
RETURNS VARCHAR AS $$
DECLARE
  cleaned_phone VARCHAR;
  phone_type VARCHAR;
BEGIN
  -- Nettoyer le numéro (retirer espaces, tirets, points)
  cleaned_phone := REGEXP_REPLACE(p_telephone, '[^0-9+]', '', 'g');

  -- Détection selon préfixe
  CASE
    -- Portable France: 06, 07, +336, +337
    WHEN cleaned_phone ~ '^(0[67]|\\+33[67])' THEN
      phone_type := 'portable';

    -- Fixe France: 01, 02, 03, 04, 05, 08, 09, +331-5, +338-9
    WHEN cleaned_phone ~ '^(0[1-5]|08|09|\\+33[1-5]|\\+338|\\+339)' THEN
      phone_type := 'fixe';

    -- International (commence par + mais pas +33)
    WHEN cleaned_phone ~ '^\\+(?!33)' THEN
      phone_type := 'international';

    -- Inconnu
    ELSE
      phone_type := 'inconnu';
  END CASE;

  RETURN phone_type;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

COMMENT ON FUNCTION detect_telephone_type IS 'Détecte le type de téléphone (portable/fixe/international) selon le préfixe';

-- =====================================
-- 3. FONCTION DÉTECTION PAYS
-- =====================================

CREATE OR REPLACE FUNCTION detect_telephone_pays(p_telephone VARCHAR)
RETURNS TABLE(pays VARCHAR, code_pays VARCHAR) AS $$
DECLARE
  cleaned_phone VARCHAR;
BEGIN
  -- Nettoyer le numéro
  cleaned_phone := REGEXP_REPLACE(p_telephone, '[^0-9+]', '', 'g');

  -- Détection pays selon indicatif
  CASE
    -- France: +33 ou 0
    WHEN cleaned_phone ~ '^(\\+33|0)' THEN
      pays := 'France';
      code_pays := 'FR';

    -- Belgique: +32
    WHEN cleaned_phone ~ '^\\+32' THEN
      pays := 'Belgique';
      code_pays := 'BE';

    -- Suisse: +41
    WHEN cleaned_phone ~ '^\\+41' THEN
      pays := 'Suisse';
      code_pays := 'CH';

    -- Luxembourg: +352
    WHEN cleaned_phone ~ '^\\+352' THEN
      pays := 'Luxembourg';
      code_pays := 'LU';

    -- Canada/USA: +1
    WHEN cleaned_phone ~ '^\\+1' THEN
      pays := 'Amérique du Nord';
      code_pays := 'US/CA';

    -- UK: +44
    WHEN cleaned_phone ~ '^\\+44' THEN
      pays := 'Royaume-Uni';
      code_pays := 'GB';

    -- Allemagne: +49
    WHEN cleaned_phone ~ '^\\+49' THEN
      pays := 'Allemagne';
      code_pays := 'DE';

    -- Espagne: +34
    WHEN cleaned_phone ~ '^\\+34' THEN
      pays := 'Espagne';
      code_pays := 'ES';

    -- Italie: +39
    WHEN cleaned_phone ~ '^\\+39' THEN
      pays := 'Italie';
      code_pays := 'IT';

    -- Portugal: +351
    WHEN cleaned_phone ~ '^\\+351' THEN
      pays := 'Portugal';
      code_pays := 'PT';

    -- Pays-Bas: +31
    WHEN cleaned_phone ~ '^\\+31' THEN
      pays := 'Pays-Bas';
      code_pays := 'NL';

    -- Maroc: +212
    WHEN cleaned_phone ~ '^\\+212' THEN
      pays := 'Maroc';
      code_pays := 'MA';

    -- Algérie: +213
    WHEN cleaned_phone ~ '^\\+213' THEN
      pays := 'Algérie';
      code_pays := 'DZ';

    -- Tunisie: +216
    WHEN cleaned_phone ~ '^\\+216' THEN
      pays := 'Tunisie';
      code_pays := 'TN';

    -- International autre
    WHEN cleaned_phone ~ '^\\+' THEN
      pays := 'International';
      code_pays := 'XX';

    -- Par défaut: France
    ELSE
      pays := 'France';
      code_pays := 'FR';
  END CASE;

  RETURN NEXT;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

COMMENT ON FUNCTION detect_telephone_pays IS 'Détecte le pays d''origine selon l''indicatif téléphonique';

-- =====================================
-- 4. TRIGGER AUTO-DÉTECTION
-- =====================================

CREATE OR REPLACE FUNCTION trigger_detect_telephone_info()
RETURNS TRIGGER AS $$
DECLARE
  pays_info RECORD;
BEGIN
  -- Détecter type téléphone si colonne telephone existe
  IF NEW.telephone IS NOT NULL THEN
    -- Type (portable/fixe/international)
    NEW.telephone_type := detect_telephone_type(NEW.telephone);

    -- Pays d'origine
    SELECT * INTO pays_info FROM detect_telephone_pays(NEW.telephone);
    NEW.telephone_pays := pays_info.pays;
    NEW.telephone_pays_code := pays_info.code_pays;

    RAISE NOTICE '📞 Téléphone détecté: % - Type: % - Pays: % (%)',
      NEW.telephone, NEW.telephone_type, NEW.telephone_pays, NEW.telephone_pays_code;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Créer trigger sur INSERT et UPDATE
DROP TRIGGER IF EXISTS trigger_clients_telephone_detection ON clients;
CREATE TRIGGER trigger_clients_telephone_detection
  BEFORE INSERT OR UPDATE OF telephone ON clients
  FOR EACH ROW
  WHEN (NEW.telephone IS NOT NULL)
  EXECUTE FUNCTION trigger_detect_telephone_info();

-- =====================================
-- 5. METTRE À JOUR CLIENTS EXISTANTS
-- =====================================

DO $$
DECLARE
  updated_count INTEGER := 0;
  client_record RECORD;
  pays_info RECORD;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '🔄 Mise à jour clients existants...';

  -- Parcourir tous clients avec téléphone
  FOR client_record IN
    SELECT id, telephone
    FROM clients
    WHERE telephone IS NOT NULL
  LOOP
    -- Détecter type et pays
    SELECT * INTO pays_info FROM detect_telephone_pays(client_record.telephone);

    UPDATE clients
    SET
      telephone_type = detect_telephone_type(client_record.telephone),
      telephone_pays = pays_info.pays,
      telephone_pays_code = pays_info.code_pays
    WHERE id = client_record.id;

    updated_count := updated_count + 1;
  END LOOP;

  RAISE NOTICE '✅ % clients mis à jour', updated_count;
END $$;

-- =====================================
-- 6. VUE CLIENTS PAR TYPE TÉLÉPHONE
-- =====================================

CREATE OR REPLACE VIEW clients_by_phone_type AS
SELECT
  telephone_type,
  telephone_pays,
  COUNT(*) as total_clients,
  COUNT(CASE WHEN telephone_type = 'portable' THEN 1 END) as portables,
  COUNT(CASE WHEN telephone_type = 'fixe' THEN 1 END) as fixes,
  COUNT(CASE WHEN telephone_type = 'international' THEN 1 END) as internationaux
FROM clients
WHERE telephone IS NOT NULL
GROUP BY telephone_type, telephone_pays
ORDER BY total_clients DESC;

COMMENT ON VIEW clients_by_phone_type IS 'Statistiques clients par type de téléphone et pays';

-- =====================================
-- 7. VUE CLIENTS INTERNATIONAUX
-- =====================================

CREATE OR REPLACE VIEW clients_internationaux AS
SELECT
  id,
  nom,
  prenom,
  telephone,
  telephone_type,
  telephone_pays,
  telephone_pays_code,
  COALESCE(caller_id_name, nom || ' ' || COALESCE(prenom, '')) as display_name
FROM clients
WHERE telephone_pays_code != 'FR'
  AND telephone IS NOT NULL
ORDER BY telephone_pays, nom;

COMMENT ON VIEW clients_internationaux IS 'Clients avec numéro international (hors France)';

-- =====================================
-- 8. FONCTION FORMATAGE TÉLÉPHONE
-- =====================================

CREATE OR REPLACE FUNCTION format_telephone(p_telephone VARCHAR, p_format VARCHAR DEFAULT 'display')
RETURNS VARCHAR AS $$
DECLARE
  cleaned_phone VARCHAR;
  formatted_phone VARCHAR;
BEGIN
  -- Nettoyer le numéro
  cleaned_phone := REGEXP_REPLACE(p_telephone, '[^0-9+]', '', 'g');

  -- Format selon type
  CASE p_format
    -- Format affichage: 06 12 34 56 78
    WHEN 'display' THEN
      IF cleaned_phone ~ '^0' THEN
        -- Numéro français: 0X XX XX XX XX
        formatted_phone := SUBSTRING(cleaned_phone, 1, 2) || ' ' ||
                          SUBSTRING(cleaned_phone, 3, 2) || ' ' ||
                          SUBSTRING(cleaned_phone, 5, 2) || ' ' ||
                          SUBSTRING(cleaned_phone, 7, 2) || ' ' ||
                          SUBSTRING(cleaned_phone, 9, 2);
      ELSIF cleaned_phone ~ '^\+33' THEN
        -- Format international: +33 6 12 34 56 78
        formatted_phone := '+33 ' ||
                          SUBSTRING(cleaned_phone, 4, 1) || ' ' ||
                          SUBSTRING(cleaned_phone, 5, 2) || ' ' ||
                          SUBSTRING(cleaned_phone, 7, 2) || ' ' ||
                          SUBSTRING(cleaned_phone, 9, 2) || ' ' ||
                          SUBSTRING(cleaned_phone, 11, 2);
      ELSE
        -- Autre international
        formatted_phone := cleaned_phone;
      END IF;

    -- Format international: +336XXXXXXXX
    WHEN 'international' THEN
      IF cleaned_phone ~ '^0' THEN
        formatted_phone := '+33' || SUBSTRING(cleaned_phone, 2);
      ELSE
        formatted_phone := cleaned_phone;
      END IF;

    -- Format compact: 0612345678
    WHEN 'compact' THEN
      formatted_phone := REGEXP_REPLACE(cleaned_phone, '[^0-9]', '', 'g');

    ELSE
      formatted_phone := cleaned_phone;
  END CASE;

  RETURN formatted_phone;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

COMMENT ON FUNCTION format_telephone IS 'Formate un numéro de téléphone (display/international/compact)';

-- =====================================
-- 9. INDEX PERFORMANCE
-- =====================================

CREATE INDEX IF NOT EXISTS idx_clients_telephone_type ON clients(telephone_type);
CREATE INDEX IF NOT EXISTS idx_clients_telephone_pays ON clients(telephone_pays_code);
CREATE INDEX IF NOT EXISTS idx_clients_telephone_international ON clients(telephone) WHERE telephone_pays_code != 'FR';

-- =====================================
-- 10. TESTS & EXEMPLES
-- =====================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '🧪 TESTS DÉTECTION';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '';

  -- Tests portables France
  RAISE NOTICE 'Test: 06 12 34 56 78 → Type: %, Pays: %',
    detect_telephone_type('06 12 34 56 78'),
    (SELECT pays FROM detect_telephone_pays('06 12 34 56 78'));

  RAISE NOTICE 'Test: +33 7 98 76 54 32 → Type: %, Pays: %',
    detect_telephone_type('+33 7 98 76 54 32'),
    (SELECT pays FROM detect_telephone_pays('+33 7 98 76 54 32'));

  -- Tests fixes France
  RAISE NOTICE 'Test: 01 23 45 67 89 → Type: %, Pays: %',
    detect_telephone_type('01 23 45 67 89'),
    (SELECT pays FROM detect_telephone_pays('01 23 45 67 89'));

  RAISE NOTICE 'Test: 05 56 78 90 12 → Type: %, Pays: %',
    detect_telephone_type('05 56 78 90 12'),
    (SELECT pays FROM detect_telephone_pays('05 56 78 90 12'));

  -- Tests internationaux
  RAISE NOTICE 'Test: +32 2 123 45 67 → Type: %, Pays: %',
    detect_telephone_type('+32 2 123 45 67'),
    (SELECT pays FROM detect_telephone_pays('+32 2 123 45 67'));

  RAISE NOTICE 'Test: +212 6 12 34 56 78 → Type: %, Pays: %',
    detect_telephone_type('+212 6 12 34 56 78'),
    (SELECT pays FROM detect_telephone_pays('+212 6 12 34 56 78'));

  RAISE NOTICE '';
END $$;

-- =====================================
-- VÉRIFICATIONS FINALES
-- =====================================

DO $$
DECLARE
  col_count INTEGER;
  function_count INTEGER;
BEGIN
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '🔍 VÉRIFICATIONS FINALES';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '';

  -- Vérifier colonnes ajoutées
  SELECT COUNT(*) INTO col_count
  FROM information_schema.columns
  WHERE table_name = 'clients'
    AND column_name IN ('telephone_type', 'telephone_pays', 'telephone_pays_code');

  RAISE NOTICE '📊 Colonnes ajoutées: % / 3', col_count;

  -- Vérifier fonctions créées
  SELECT COUNT(*) INTO function_count
  FROM pg_proc
  WHERE proname IN (
    'detect_telephone_type',
    'detect_telephone_pays',
    'format_telephone',
    'trigger_detect_telephone_info'
  );

  RAISE NOTICE '📊 Fonctions créées: % / 4', function_count;

  -- Statistiques clients
  RAISE NOTICE '';
  RAISE NOTICE '📞 Statistiques téléphones:';

  RAISE NOTICE '  - Portables: %', (SELECT COUNT(*) FROM clients WHERE telephone_type = 'portable');
  RAISE NOTICE '  - Fixes: %', (SELECT COUNT(*) FROM clients WHERE telephone_type = 'fixe');
  RAISE NOTICE '  - Internationaux: %', (SELECT COUNT(*) FROM clients WHERE telephone_type = 'international');
  RAISE NOTICE '  - France: %', (SELECT COUNT(*) FROM clients WHERE telephone_pays_code = 'FR');
  RAISE NOTICE '  - Autres pays: %', (SELECT COUNT(*) FROM clients WHERE telephone_pays_code != 'FR');

  RAISE NOTICE '';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '✅ MIGRATION 010 TERMINÉE !';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Fonctionnalités disponibles:';
  RAISE NOTICE '   - Détection auto type (portable/fixe/international)';
  RAISE NOTICE '   - Détection auto pays (15+ pays)';
  RAISE NOTICE '   - Formatage téléphone (display/international/compact)';
  RAISE NOTICE '   - Vues statistiques par type et pays';
  RAISE NOTICE '';

END $$;

COMMIT;

-- =====================================
-- EXEMPLES UTILISATION
-- =====================================

-- Récupérer tous les portables
-- SELECT * FROM clients WHERE telephone_type = 'portable';

-- Récupérer tous les clients internationaux
-- SELECT * FROM clients_internationaux;

-- Formater un numéro
-- SELECT format_telephone('0612345678', 'display');  -- → 06 12 34 56 78
-- SELECT format_telephone('0612345678', 'international');  -- → +33612345678

-- Statistiques par pays
-- SELECT * FROM clients_by_phone_type;
