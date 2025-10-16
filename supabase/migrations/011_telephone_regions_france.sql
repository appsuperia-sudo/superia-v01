-- =====================================
-- MIGRATION 011: Zones géographiques France + Types spéciaux
-- Date: 2025-10-08
-- Ajout: Détection régions France + numéros spéciaux
-- =====================================

BEGIN;

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '🗺️  MIGRATION 011: Zones géographiques France';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '';
END $$;

-- =====================================
-- 1. AJOUTER COLONNES RÉGION + TYPE SPÉCIAL
-- =====================================

DO $$
BEGIN
  -- Région géographique France
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'clients' AND column_name = 'telephone_region') THEN
    ALTER TABLE clients ADD COLUMN telephone_region VARCHAR(50);
    RAISE NOTICE '✅ Colonne telephone_region ajoutée';
  END IF;

  -- Code région (pour tri/stats)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'clients' AND column_name = 'telephone_region_code') THEN
    ALTER TABLE clients ADD COLUMN telephone_region_code VARCHAR(10);
    RAISE NOTICE '✅ Colonne telephone_region_code ajoutée';
  END IF;

  -- Type spécial (gratuit/payant/internet)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'clients' AND column_name = 'telephone_type_special') THEN
    ALTER TABLE clients ADD COLUMN telephone_type_special VARCHAR(30);
    RAISE NOTICE '✅ Colonne telephone_type_special ajoutée';
  END IF;
END $$;

-- =====================================
-- 2. FONCTION DÉTECTION RÉGION FRANCE
-- =====================================

CREATE OR REPLACE FUNCTION detect_telephone_region(p_telephone VARCHAR)
RETURNS TABLE(region VARCHAR, region_code VARCHAR) AS $$
DECLARE
  cleaned_phone VARCHAR;
  prefix VARCHAR(2);
BEGIN
  -- Nettoyer le numéro
  cleaned_phone := REGEXP_REPLACE(p_telephone, '[^0-9+]', '', 'g');

  -- Convertir +33 en 0 pour uniformité
  IF cleaned_phone ~ '^\+33' THEN
    cleaned_phone := '0' || SUBSTRING(cleaned_phone, 4);
  END IF;

  -- Extraire préfixe (2 premiers chiffres)
  IF LENGTH(cleaned_phone) >= 2 THEN
    prefix := SUBSTRING(cleaned_phone, 1, 2);
  ELSE
    region := NULL;
    region_code := NULL;
    RETURN NEXT;
    RETURN;
  END IF;

  -- Détection région selon indicatif
  CASE prefix
    -- 01 - Île-de-France (Paris + région parisienne)
    WHEN '01' THEN
      region := 'Île-de-France';
      region_code := 'IDF';

    -- 02 - Nord-Ouest
    WHEN '02' THEN
      region := 'Nord-Ouest';
      region_code := 'NO';

    -- 03 - Nord-Est
    WHEN '03' THEN
      region := 'Nord-Est';
      region_code := 'NE';

    -- 04 - Sud-Est
    WHEN '04' THEN
      region := 'Sud-Est';
      region_code := 'SE';

    -- 05 - Sud-Ouest
    WHEN '05' THEN
      region := 'Sud-Ouest';
      region_code := 'SO';

    -- 06/07 - Mobile (pas de région)
    WHEN '06', '07' THEN
      region := 'Mobile';
      region_code := 'MOBILE';

    -- 08 - Numéros spéciaux (pas de région)
    WHEN '08' THEN
      region := 'Numéro spécial';
      region_code := 'SPECIAL';

    -- 09 - Internet/VoIP (national non géographique)
    WHEN '09' THEN
      region := 'National (Internet/VoIP)';
      region_code := 'VOIP';

    -- Autre (international ou inconnu)
    ELSE
      region := NULL;
      region_code := NULL;
  END CASE;

  RETURN NEXT;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

COMMENT ON FUNCTION detect_telephone_region IS 'Détecte la région géographique France selon l''indicatif (01-05) ou type (06-09)';

-- =====================================
-- 3. FONCTION DÉTECTION TYPE SPÉCIAL 08
-- =====================================

CREATE OR REPLACE FUNCTION detect_telephone_type_special(p_telephone VARCHAR)
RETURNS VARCHAR AS $$
DECLARE
  cleaned_phone VARCHAR;
  prefix VARCHAR(4);
  type_special VARCHAR;
BEGIN
  -- Nettoyer le numéro
  cleaned_phone := REGEXP_REPLACE(p_telephone, '[^0-9+]', '', 'g');

  -- Convertir +33 en 0
  IF cleaned_phone ~ '^\+33' THEN
    cleaned_phone := '0' || SUBSTRING(cleaned_phone, 4);
  END IF;

  -- Vérifier si commence par 08
  IF NOT cleaned_phone ~ '^08' THEN
    RETURN NULL;
  END IF;

  -- Extraire les 4 premiers chiffres (08XX)
  IF LENGTH(cleaned_phone) >= 4 THEN
    prefix := SUBSTRING(cleaned_phone, 1, 4);
  ELSE
    RETURN 'Numéro spécial';
  END IF;

  -- Détection selon numérotation 08XX
  CASE
    -- 0800 à 0805 - Numéros verts (gratuits)
    WHEN prefix BETWEEN '0800' AND '0805' THEN
      type_special := 'Gratuit (Numéro vert)';

    -- 0806 à 0809 - Banalisés (prix appel normal)
    WHEN prefix BETWEEN '0806' AND '0809' THEN
      type_special := 'Banalisé (tarif normal)';

    -- 0810 à 0819 - Numéros azur (prix appel normal)
    WHEN prefix BETWEEN '0810' AND '0819' THEN
      type_special := 'Numéro azur (tarif normal)';

    -- 0820 à 0829 - Numéros indigo (tarif modéré)
    WHEN prefix BETWEEN '0820' AND '0829' THEN
      type_special := 'Numéro indigo (0,06€/min)';

    -- 0830 à 0849 - Numéros surtaxés modérés
    WHEN prefix BETWEEN '0830' AND '0849' THEN
      type_special := 'Surtaxé modéré (0,06-0,15€/min)';

    -- 0850 à 0859 - Numéros surtaxés
    WHEN prefix BETWEEN '0850' AND '0859' THEN
      type_special := 'Surtaxé (0,15€/min)';

    -- 0860 à 0869 - Numéros surtaxés élevés
    WHEN prefix BETWEEN '0860' AND '0869' THEN
      type_special := 'Surtaxé élevé (0,15-0,30€/min)';

    -- 0870 à 0879 - Numéros surtaxés très élevés
    WHEN prefix BETWEEN '0870' AND '0879' THEN
      type_special := 'Surtaxé très élevé (0,30€/min)';

    -- 0880 à 0889 - Numéros à tarification spéciale
    WHEN prefix BETWEEN '0880' AND '0889' THEN
      type_special := 'Tarification spéciale';

    -- 0890 à 0899 - Numéros audiotel (très surtaxés)
    WHEN prefix BETWEEN '0890' AND '0899' THEN
      type_special := 'Audiotel (très surtaxé)';

    -- Autre 08
    ELSE
      type_special := 'Numéro spécial 08';
  END CASE;

  RETURN type_special;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

COMMENT ON FUNCTION detect_telephone_type_special IS 'Détecte le type de numéro spécial 08XX (gratuit/payant/surtaxé)';

-- =====================================
-- 4. FONCTION DÉTECTION TYPE ENRICHIE
-- =====================================

CREATE OR REPLACE FUNCTION detect_telephone_type_enriched(p_telephone VARCHAR)
RETURNS VARCHAR AS $$
DECLARE
  cleaned_phone VARCHAR;
  phone_type VARCHAR;
BEGIN
  -- Nettoyer le numéro
  cleaned_phone := REGEXP_REPLACE(p_telephone, '[^0-9+]', '', 'g');

  -- Convertir +33 en 0
  IF cleaned_phone ~ '^\+33' THEN
    cleaned_phone := '0' || SUBSTRING(cleaned_phone, 4);
  END IF;

  -- Détection selon préfixe
  CASE
    -- Portable France: 06, 07
    WHEN cleaned_phone ~ '^0[67]' THEN
      phone_type := 'portable';

    -- Fixes géographiques France: 01-05
    WHEN cleaned_phone ~ '^0[1-5]' THEN
      phone_type := 'fixe géographique';

    -- Numéros spéciaux: 08
    WHEN cleaned_phone ~ '^08' THEN
      phone_type := 'numéro spécial';

    -- Internet/VoIP: 09
    WHEN cleaned_phone ~ '^09' THEN
      phone_type := 'internet (VoIP)';

    -- International (commence par + mais pas +33)
    WHEN cleaned_phone ~ '^\+(?!33)' THEN
      phone_type := 'international';

    -- Inconnu
    ELSE
      phone_type := 'inconnu';
  END CASE;

  RETURN phone_type;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

COMMENT ON FUNCTION detect_telephone_type_enriched IS 'Détecte le type de téléphone enrichi (géographique/spécial/VoIP)';

-- =====================================
-- 5. METTRE À JOUR TRIGGER PRINCIPAL
-- =====================================

CREATE OR REPLACE FUNCTION trigger_detect_telephone_info_complete()
RETURNS TRIGGER AS $$
DECLARE
  pays_info RECORD;
  region_info RECORD;
BEGIN
  -- Détecter type téléphone si colonne telephone existe
  IF NEW.telephone IS NOT NULL THEN
    -- Type (portable/fixe/international/VoIP/spécial)
    NEW.telephone_type := detect_telephone_type_enriched(NEW.telephone);

    -- Pays d'origine
    SELECT * INTO pays_info FROM detect_telephone_pays(NEW.telephone);
    NEW.telephone_pays := pays_info.pays;
    NEW.telephone_pays_code := pays_info.code_pays;

    -- Région France (si numéro français)
    IF pays_info.code_pays = 'FR' THEN
      SELECT * INTO region_info FROM detect_telephone_region(NEW.telephone);
      NEW.telephone_region := region_info.region;
      NEW.telephone_region_code := region_info.region_code;

      -- Type spécial (si commence par 08)
      IF NEW.telephone ~ '^0?8' OR NEW.telephone ~ '^\+338' THEN
        NEW.telephone_type_special := detect_telephone_type_special(NEW.telephone);
      ELSE
        NEW.telephone_type_special := NULL;
      END IF;
    ELSE
      -- Numéro international : pas de région France
      NEW.telephone_region := NULL;
      NEW.telephone_region_code := NULL;
      NEW.telephone_type_special := NULL;
    END IF;

    RAISE NOTICE '📞 Détection complète: % - Type: % - Région: % - Pays: % (%)',
      NEW.telephone,
      NEW.telephone_type,
      COALESCE(NEW.telephone_region, 'N/A'),
      NEW.telephone_pays,
      NEW.telephone_pays_code;

    IF NEW.telephone_type_special IS NOT NULL THEN
      RAISE NOTICE '   ⚠️  Type spécial: %', NEW.telephone_type_special;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Remplacer trigger existant
DROP TRIGGER IF EXISTS trigger_clients_telephone_detection ON clients;
CREATE TRIGGER trigger_clients_telephone_detection
  BEFORE INSERT OR UPDATE OF telephone ON clients
  FOR EACH ROW
  WHEN (NEW.telephone IS NOT NULL)
  EXECUTE FUNCTION trigger_detect_telephone_info_complete();

-- =====================================
-- 6. METTRE À JOUR CLIENTS EXISTANTS
-- =====================================

DO $$
DECLARE
  updated_count INTEGER := 0;
  client_record RECORD;
  pays_info RECORD;
  region_info RECORD;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '🔄 Mise à jour clients existants (régions + types)...';

  -- Parcourir tous clients avec téléphone
  FOR client_record IN
    SELECT id, telephone
    FROM clients
    WHERE telephone IS NOT NULL
  LOOP
    -- Détecter pays
    SELECT * INTO pays_info FROM detect_telephone_pays(client_record.telephone);

    -- Détecter région (si France)
    IF pays_info.code_pays = 'FR' THEN
      SELECT * INTO region_info FROM detect_telephone_region(client_record.telephone);

      UPDATE clients
      SET
        telephone_type = detect_telephone_type_enriched(client_record.telephone),
        telephone_pays = pays_info.pays,
        telephone_pays_code = pays_info.code_pays,
        telephone_region = region_info.region,
        telephone_region_code = region_info.region_code,
        telephone_type_special = detect_telephone_type_special(client_record.telephone)
      WHERE id = client_record.id;
    ELSE
      -- International : pas de région
      UPDATE clients
      SET
        telephone_type = detect_telephone_type_enriched(client_record.telephone),
        telephone_pays = pays_info.pays,
        telephone_pays_code = pays_info.code_pays,
        telephone_region = NULL,
        telephone_region_code = NULL,
        telephone_type_special = NULL
      WHERE id = client_record.id;
    END IF;

    updated_count := updated_count + 1;
  END LOOP;

  RAISE NOTICE '✅ % clients mis à jour', updated_count;
END $$;

-- =====================================
-- 7. VUES STATISTIQUES ENRICHIES
-- =====================================

-- Vue clients par région France
CREATE OR REPLACE VIEW clients_by_region AS
SELECT
  telephone_region,
  telephone_region_code,
  COUNT(*) as total_clients,
  COUNT(CASE WHEN telephone_type = 'portable' THEN 1 END) as portables,
  COUNT(CASE WHEN telephone_type LIKE '%fixe%' THEN 1 END) as fixes,
  ROUND(AVG(CASE WHEN caller_id_name IS NOT NULL THEN 1.0 ELSE 0.0 END) * 100, 2) as pct_enrichis
FROM clients
WHERE telephone_region IS NOT NULL
  AND telephone_pays_code = 'FR'
GROUP BY telephone_region, telephone_region_code
ORDER BY total_clients DESC;

COMMENT ON VIEW clients_by_region IS 'Statistiques clients par région géographique France';

-- Vue numéros spéciaux 08
CREATE OR REPLACE VIEW clients_numeros_speciaux AS
SELECT
  id,
  nom,
  prenom,
  telephone,
  telephone_type_special,
  COALESCE(caller_id_name, nom || ' ' || COALESCE(prenom, '')) as display_name,
  created_at
FROM clients
WHERE telephone_type = 'numéro spécial'
  AND telephone ~ '^0?8'
ORDER BY telephone_type_special, nom;

COMMENT ON VIEW clients_numeros_speciaux IS 'Clients avec numéros spéciaux 08XX (gratuits/payants)';

-- Vue répartition types téléphone France
CREATE OR REPLACE VIEW france_telephone_stats AS
SELECT
  telephone_type,
  COUNT(*) as total,
  ROUND(COUNT(*)::NUMERIC / (SELECT COUNT(*) FROM clients WHERE telephone_pays_code = 'FR')::NUMERIC * 100, 2) as pourcentage
FROM clients
WHERE telephone_pays_code = 'FR'
  AND telephone IS NOT NULL
GROUP BY telephone_type
ORDER BY total DESC;

COMMENT ON VIEW france_telephone_stats IS 'Répartition des types de téléphone en France';

-- Vue répartition régions France
CREATE OR REPLACE VIEW france_regions_stats AS
SELECT
  telephone_region,
  telephone_region_code,
  COUNT(*) as total_clients,
  ROUND(COUNT(*)::NUMERIC / (SELECT COUNT(*) FROM clients WHERE telephone_region IS NOT NULL)::NUMERIC * 100, 2) as pourcentage,
  COUNT(CASE WHEN telephone_type LIKE '%fixe%' THEN 1 END) as fixes,
  COUNT(CASE WHEN telephone_type = 'portable' THEN 1 END) as portables
FROM clients
WHERE telephone_region IS NOT NULL
GROUP BY telephone_region, telephone_region_code
ORDER BY total_clients DESC;

COMMENT ON VIEW france_regions_stats IS 'Répartition géographique des clients en France';

-- =====================================
-- 8. INDEX PERFORMANCE
-- =====================================

CREATE INDEX IF NOT EXISTS idx_clients_telephone_region ON clients(telephone_region_code) WHERE telephone_region_code IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_clients_telephone_special ON clients(telephone_type_special) WHERE telephone_type_special IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_clients_fixe_region ON clients(telephone_region_code) WHERE telephone_type LIKE '%fixe%';

-- =====================================
-- 9. TESTS & EXEMPLES
-- =====================================

DO $$
DECLARE
  region_info RECORD;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '🧪 TESTS DÉTECTION ENRICHIE';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '';

  -- Tests fixes géographiques
  RAISE NOTICE '📍 FIXES GÉOGRAPHIQUES:';

  SELECT * INTO region_info FROM detect_telephone_region('01 23 45 67 89');
  RAISE NOTICE '  01 23 45 67 89 → Type: %, Région: % (%)',
    detect_telephone_type_enriched('01 23 45 67 89'),
    region_info.region,
    region_info.region_code;

  SELECT * INTO region_info FROM detect_telephone_region('02 98 12 34 56');
  RAISE NOTICE '  02 98 12 34 56 → Type: %, Région: % (%)',
    detect_telephone_type_enriched('02 98 12 34 56'),
    region_info.region,
    region_info.region_code;

  SELECT * INTO region_info FROM detect_telephone_region('03 80 12 34 56');
  RAISE NOTICE '  03 80 12 34 56 → Type: %, Région: % (%)',
    detect_telephone_type_enriched('03 80 12 34 56'),
    region_info.region,
    region_info.region_code;

  SELECT * INTO region_info FROM detect_telephone_region('04 91 12 34 56');
  RAISE NOTICE '  04 91 12 34 56 → Type: %, Région: % (%)',
    detect_telephone_type_enriched('04 91 12 34 56'),
    region_info.region,
    region_info.region_code;

  SELECT * INTO region_info FROM detect_telephone_region('05 56 12 34 56');
  RAISE NOTICE '  05 56 12 34 56 → Type: %, Région: % (%)',
    detect_telephone_type_enriched('05 56 12 34 56'),
    region_info.region,
    region_info.region_code;

  RAISE NOTICE '';
  RAISE NOTICE '📱 PORTABLES:';
  SELECT * INTO region_info FROM detect_telephone_region('06 12 34 56 78');
  RAISE NOTICE '  06 12 34 56 78 → Type: %, Région: %',
    detect_telephone_type_enriched('06 12 34 56 78'),
    region_info.region;

  SELECT * INTO region_info FROM detect_telephone_region('07 98 76 54 32');
  RAISE NOTICE '  07 98 76 54 32 → Type: %, Région: %',
    detect_telephone_type_enriched('07 98 76 54 32'),
    region_info.region;

  RAISE NOTICE '';
  RAISE NOTICE '⚠️  NUMÉROS SPÉCIAUX 08:';
  RAISE NOTICE '  0800 12 34 56 → Type: %, Spécial: %',
    detect_telephone_type_enriched('0800 12 34 56'),
    detect_telephone_type_special('0800 12 34 56');

  RAISE NOTICE '  0820 12 34 56 → Type: %, Spécial: %',
    detect_telephone_type_enriched('0820 12 34 56'),
    detect_telephone_type_special('0820 12 34 56');

  RAISE NOTICE '  0890 12 34 56 → Type: %, Spécial: %',
    detect_telephone_type_enriched('0890 12 34 56'),
    detect_telephone_type_special('0890 12 34 56');

  RAISE NOTICE '';
  RAISE NOTICE '🌐 INTERNET/VoIP:';
  SELECT * INTO region_info FROM detect_telephone_region('09 75 12 34 56');
  RAISE NOTICE '  09 75 12 34 56 → Type: %, Région: %',
    detect_telephone_type_enriched('09 75 12 34 56'),
    region_info.region;

  RAISE NOTICE '';
END $$;

-- =====================================
-- VÉRIFICATIONS FINALES
-- =====================================

DO $$
DECLARE
  col_count INTEGER;
  view_count INTEGER;
BEGIN
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '🔍 VÉRIFICATIONS FINALES';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '';

  -- Vérifier colonnes ajoutées
  SELECT COUNT(*) INTO col_count
  FROM information_schema.columns
  WHERE table_name = 'clients'
    AND column_name IN ('telephone_region', 'telephone_region_code', 'telephone_type_special');

  RAISE NOTICE '📊 Colonnes ajoutées: % / 3', col_count;

  -- Vérifier vues créées
  SELECT COUNT(*) INTO view_count
  FROM information_schema.views
  WHERE table_schema = 'public'
    AND table_name IN (
      'clients_by_region',
      'clients_numeros_speciaux',
      'france_telephone_stats',
      'france_regions_stats'
    );

  RAISE NOTICE '📊 Vues créées: % / 4', view_count;

  -- Statistiques France
  RAISE NOTICE '';
  RAISE NOTICE '📞 Statistiques France:';

  RAISE NOTICE '  🗺️  Par région:';
  RAISE NOTICE '    - Île-de-France: %', (SELECT COUNT(*) FROM clients WHERE telephone_region_code = 'IDF');
  RAISE NOTICE '    - Nord-Ouest: %', (SELECT COUNT(*) FROM clients WHERE telephone_region_code = 'NO');
  RAISE NOTICE '    - Nord-Est: %', (SELECT COUNT(*) FROM clients WHERE telephone_region_code = 'NE');
  RAISE NOTICE '    - Sud-Est: %', (SELECT COUNT(*) FROM clients WHERE telephone_region_code = 'SE');
  RAISE NOTICE '    - Sud-Ouest: %', (SELECT COUNT(*) FROM clients WHERE telephone_region_code = 'SO');

  RAISE NOTICE '';
  RAISE NOTICE '  📱 Par type:';
  RAISE NOTICE '    - Portables: %', (SELECT COUNT(*) FROM clients WHERE telephone_type = 'portable');
  RAISE NOTICE '    - Fixes géographiques: %', (SELECT COUNT(*) FROM clients WHERE telephone_type = 'fixe géographique');
  RAISE NOTICE '    - Numéros spéciaux 08: %', (SELECT COUNT(*) FROM clients WHERE telephone_type = 'numéro spécial');
  RAISE NOTICE '    - Internet/VoIP 09: %', (SELECT COUNT(*) FROM clients WHERE telephone_type = 'internet (VoIP)');

  IF (SELECT COUNT(*) FROM clients WHERE telephone_type_special IS NOT NULL) > 0 THEN
    RAISE NOTICE '';
    RAISE NOTICE '  ⚠️  Numéros spéciaux détectés:';
    RAISE NOTICE '    - Gratuits: %', (SELECT COUNT(*) FROM clients WHERE telephone_type_special LIKE '%Gratuit%');
    RAISE NOTICE '    - Surtaxés: %', (SELECT COUNT(*) FROM clients WHERE telephone_type_special LIKE '%Surtaxé%');
  END IF;

  RAISE NOTICE '';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '✅ MIGRATION 011 TERMINÉE !';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Fonctionnalités enrichies disponibles:';
  RAISE NOTICE '   - Détection 5 régions géographiques France';
  RAISE NOTICE '   - Détection numéros spéciaux 08 (gratuit/payant)';
  RAISE NOTICE '   - Détection numéros Internet/VoIP 09';
  RAISE NOTICE '   - Vues statistiques par région + type';
  RAISE NOTICE '';

END $$;

COMMIT;

-- =====================================
-- EXEMPLES UTILISATION
-- =====================================

-- Récupérer clients par région
-- SELECT * FROM clients WHERE telephone_region_code = 'IDF' ORDER BY nom;  -- Île-de-France
-- SELECT * FROM clients WHERE telephone_region_code = 'SO' ORDER BY nom;   -- Sud-Ouest

-- Statistiques par région
-- SELECT * FROM clients_by_region;
-- SELECT * FROM france_regions_stats;

-- Clients avec numéros spéciaux
-- SELECT * FROM clients_numeros_speciaux;

-- Clients avec numéros gratuits
-- SELECT * FROM clients WHERE telephone_type_special LIKE '%Gratuit%';

-- Clients avec numéros surtaxés
-- SELECT * FROM clients WHERE telephone_type_special LIKE '%Surtaxé%';
