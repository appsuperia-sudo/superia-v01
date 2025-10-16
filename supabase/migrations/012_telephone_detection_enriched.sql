-- ============================================
-- MIGRATION 012: DÉTECTION TÉLÉPHONE ENRICHIE
-- ============================================
-- Date: 2025-10-08
-- Description: Détection enrichie avec données CSV
--   - DOM-TOM (Guadeloupe, Martinique, Guyane, Réunion, Mayotte)
--   - Europe complète (18 pays)
--   - Pays francophones (26 pays)
--   - Indicatifs suspects (15 pays à risque)
--   - Détection risque arnaque
-- ============================================

BEGIN;

RAISE NOTICE '🚀 MIGRATION 012: Détection téléphone enrichie - DÉBUT';

-- ============================================
-- 1. AJOUT COLONNES ENRICHIES
-- ============================================

RAISE NOTICE '📊 Ajout colonnes enrichies...';

-- Ajouter colonnes si elles n'existent pas déjà
DO $
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'telephone_zone_geo'
  ) THEN
    ALTER TABLE clients ADD COLUMN telephone_zone_geo VARCHAR(100);
    RAISE NOTICE '  ✅ Colonne telephone_zone_geo ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'telephone_tarification'
  ) THEN
    ALTER TABLE clients ADD COLUMN telephone_tarification VARCHAR(50);
    RAISE NOTICE '  ✅ Colonne telephone_tarification ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'telephone_risque_spam'
  ) THEN
    ALTER TABLE clients ADD COLUMN telephone_risque_spam VARCHAR(20);
    RAISE NOTICE '  ✅ Colonne telephone_risque_spam ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'telephone_risque_arnaque'
  ) THEN
    ALTER TABLE clients ADD COLUMN telephone_risque_arnaque VARCHAR(20);
    RAISE NOTICE '  ✅ Colonne telephone_risque_arnaque ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'telephone_type_arnaque'
  ) THEN
    ALTER TABLE clients ADD COLUMN telephone_type_arnaque VARCHAR(100);
    RAISE NOTICE '  ✅ Colonne telephone_type_arnaque ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'telephone_est_francophone'
  ) THEN
    ALTER TABLE clients ADD COLUMN telephone_est_francophone BOOLEAN DEFAULT FALSE;
    RAISE NOTICE '  ✅ Colonne telephone_est_francophone ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'telephone_niveau_francophonie'
  ) THEN
    ALTER TABLE clients ADD COLUMN telephone_niveau_francophonie VARCHAR(20);
    RAISE NOTICE '  ✅ Colonne telephone_niveau_francophonie ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'telephone_continent'
  ) THEN
    ALTER TABLE clients ADD COLUMN telephone_continent VARCHAR(50);
    RAISE NOTICE '  ✅ Colonne telephone_continent ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'telephone_action_recommandee'
  ) THEN
    ALTER TABLE clients ADD COLUMN telephone_action_recommandee VARCHAR(50);
    RAISE NOTICE '  ✅ Colonne telephone_action_recommandee ajoutée';
  END IF;
END $;

-- ============================================
-- 2. FONCTION: detect_telephone_zone_geo
-- ============================================

RAISE NOTICE '🔧 Création fonction detect_telephone_zone_geo...';

CREATE OR REPLACE FUNCTION detect_telephone_zone_geo(p_telephone VARCHAR)
RETURNS VARCHAR AS $
DECLARE
  cleaned_phone VARCHAR;
  zone_geo VARCHAR;
  prefix VARCHAR(4);
BEGIN
  IF p_telephone IS NULL THEN
    RETURN NULL;
  END IF;

  cleaned_phone := REGEXP_REPLACE(p_telephone, '[^0-9+]', '', 'g');

  -- International vers France
  IF cleaned_phone ~ '^\+33' THEN
    cleaned_phone := '0' || SUBSTRING(cleaned_phone, 4);
  END IF;

  prefix := SUBSTRING(cleaned_phone, 1, 4);

  -- DOM-TOM (numéros 4 chiffres)
  CASE prefix
    WHEN '0590' THEN zone_geo := 'DOM Guadeloupe (Caraïbes)';
    WHEN '0596' THEN zone_geo := 'DOM Martinique (Caraïbes)';
    WHEN '0594' THEN zone_geo := 'DOM Guyane (Amérique du Sud)';
    WHEN '0262' THEN zone_geo := 'DOM Réunion (Océan Indien)';
    WHEN '0269' THEN zone_geo := 'DOM Mayotte (Océan Indien)';
    ELSE
      -- Préfixes 2 chiffres
      prefix := SUBSTRING(cleaned_phone, 1, 2);
      CASE prefix
        WHEN '01' THEN zone_geo := 'Île-de-France';
        WHEN '02' THEN zone_geo := 'Nord-Ouest + Réunion/Mayotte';
        WHEN '03' THEN zone_geo := 'Nord-Est';
        WHEN '04' THEN zone_geo := 'Sud-Est + Corse';
        WHEN '05' THEN zone_geo := 'Sud-Ouest + Antilles/Guyane';
        WHEN '06', '07' THEN zone_geo := 'National (Mobile)';
        WHEN '08' THEN zone_geo := 'National (Numéros spéciaux)';
        WHEN '09' THEN zone_geo := 'National (VoIP/Pro)';
        ELSE zone_geo := NULL;
      END CASE;
  END CASE;

  -- COM (Collectivités d'Outre-Mer)
  IF cleaned_phone ~ '^\+508' THEN zone_geo := 'COM St-Pierre-et-Miquelon (Amérique du Nord)';
  ELSIF cleaned_phone ~ '^\+687' THEN zone_geo := 'COM Nouvelle-Calédonie (Océanie)';
  ELSIF cleaned_phone ~ '^\+689' THEN zone_geo := 'COM Polynésie Française (Océanie)';
  ELSIF cleaned_phone ~ '^\+681' THEN zone_geo := 'COM Wallis-et-Futuna (Océanie)';
  END IF;

  RETURN zone_geo;
END;
$ LANGUAGE plpgsql IMMUTABLE;

RAISE NOTICE '  ✅ Fonction detect_telephone_zone_geo créée';

-- ============================================
-- 3. FONCTION: detect_telephone_tarification
-- ============================================

RAISE NOTICE '🔧 Création fonction detect_telephone_tarification...';

CREATE OR REPLACE FUNCTION detect_telephone_tarification(p_telephone VARCHAR)
RETURNS VARCHAR AS $
DECLARE
  cleaned_phone VARCHAR;
  tarif VARCHAR;
  prefix VARCHAR(4);
BEGIN
  IF p_telephone IS NULL THEN
    RETURN NULL;
  END IF;

  cleaned_phone := REGEXP_REPLACE(p_telephone, '[^0-9+]', '', 'g');

  IF cleaned_phone ~ '^\+33' THEN
    cleaned_phone := '0' || SUBSTRING(cleaned_phone, 4);
  END IF;

  prefix := SUBSTRING(cleaned_phone, 1, 4);

  -- Numéros gratuits
  IF prefix BETWEEN '0800' AND '0805' THEN
    tarif := 'GRATUIT';
  -- Numéros standards
  ELSIF prefix BETWEEN '0806' AND '0809' THEN
    tarif := 'Normale';
  -- Surtaxés faibles
  ELSIF SUBSTRING(cleaned_phone, 1, 3) = '081' THEN
    tarif := '≤0,06€/min';
  -- Surtaxés moyens
  ELSIF SUBSTRING(cleaned_phone, 1, 3) = '082' THEN
    tarif := '≤0,20€/min';
  -- Surtaxés élevés
  ELSIF SUBSTRING(cleaned_phone, 1, 3) = '089' THEN
    tarif := '≤0,80€/min';
  -- Renseignements
  ELSIF SUBSTRING(cleaned_phone, 1, 3) = '118' THEN
    tarif := 'Variable (Renseignements)';
  -- Mobiles
  ELSIF SUBSTRING(cleaned_phone, 1, 2) IN ('06', '07') THEN
    tarif := 'Mobile';
  -- DOM-TOM et internationaux
  ELSIF prefix IN ('0590', '0596', '0594', '0262', '0269') OR cleaned_phone ~ '^\+' THEN
    tarif := 'International';
  -- Fixes normaux
  ELSIF SUBSTRING(cleaned_phone, 1, 2) IN ('01', '02', '03', '04', '05', '09') THEN
    tarif := 'Normale';
  ELSE
    tarif := NULL;
  END IF;

  RETURN tarif;
END;
$ LANGUAGE plpgsql IMMUTABLE;

RAISE NOTICE '  ✅ Fonction detect_telephone_tarification créée';

-- ============================================
-- 4. FONCTION: detect_telephone_risque_spam
-- ============================================

RAISE NOTICE '🔧 Création fonction detect_telephone_risque_spam...';

CREATE OR REPLACE FUNCTION detect_telephone_risque_spam(p_telephone VARCHAR)
RETURNS VARCHAR AS $
DECLARE
  cleaned_phone VARCHAR;
  risque VARCHAR;
  prefix VARCHAR(4);
BEGIN
  IF p_telephone IS NULL THEN
    RETURN NULL;
  END IF;

  cleaned_phone := REGEXP_REPLACE(p_telephone, '[^0-9+]', '', 'g');

  IF cleaned_phone ~ '^\+33' THEN
    cleaned_phone := '0' || SUBSTRING(cleaned_phone, 4);
  END IF;

  prefix := SUBSTRING(cleaned_phone, 1, 4);

  -- Numéros gratuits et DOM-TOM: Faible
  IF prefix BETWEEN '0800' AND '0805'
     OR prefix IN ('0590', '0596', '0594', '0262', '0269')
     OR SUBSTRING(cleaned_phone, 1, 2) IN ('01', '02', '03', '04', '05') THEN
    risque := 'Faible';

  -- Standards et VoIP: Moyen
  ELSIF prefix BETWEEN '0806' AND '0809'
        OR SUBSTRING(cleaned_phone, 1, 2) IN ('06', '07', '09') THEN
    risque := 'Moyen';

  -- Surtaxés: Élevé
  ELSIF SUBSTRING(cleaned_phone, 1, 3) IN ('081', '082', '118') THEN
    risque := 'ÉLEVÉ';

  -- Audiotel: Très élevé
  ELSIF SUBSTRING(cleaned_phone, 1, 3) = '089' THEN
    risque := 'TRÈS ÉLEVÉ';

  ELSE
    risque := 'Moyen';
  END IF;

  RETURN risque;
END;
$ LANGUAGE plpgsql IMMUTABLE;

RAISE NOTICE '  ✅ Fonction detect_telephone_risque_spam créée';

-- ============================================
-- 5. FONCTION: detect_telephone_pays_enrichi
-- ============================================

RAISE NOTICE '🔧 Création fonction detect_telephone_pays_enrichi...';

CREATE OR REPLACE FUNCTION detect_telephone_pays_enrichi(p_telephone VARCHAR)
RETURNS TABLE(
  pays VARCHAR,
  code_pays VARCHAR,
  continent VARCHAR,
  est_francophone BOOLEAN,
  niveau_francophonie VARCHAR,
  risque_arnaque VARCHAR,
  type_arnaque VARCHAR,
  action_recommandee VARCHAR
) AS $
DECLARE
  cleaned_phone VARCHAR;
BEGIN
  IF p_telephone IS NULL THEN
    RETURN;
  END IF;

  cleaned_phone := REGEXP_REPLACE(p_telephone, '[^0-9+]', '', 'g');

  -- France métropolitaine et DOM-TOM
  IF cleaned_phone ~ '^(0[0-9]|\+33)' THEN
    pays := 'France';
    code_pays := 'FR';
    continent := 'Europe';
    est_francophone := TRUE;
    niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';
    type_arnaque := NULL;
    action_recommandee := NULL;

  -- Pays limitrophes (Europe)
  ELSIF cleaned_phone ~ '^\+32' THEN
    pays := 'Belgique'; code_pays := 'BE'; continent := 'Europe';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible'; action_recommandee := NULL;

  ELSIF cleaned_phone ~ '^\+41' THEN
    pays := 'Suisse'; code_pays := 'CH'; continent := 'Europe';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Très faible'; action_recommandee := NULL;

  ELSIF cleaned_phone ~ '^\+49' THEN
    pays := 'Allemagne'; code_pays := 'DE'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+34' THEN
    pays := 'Espagne'; code_pays := 'ES'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+39' THEN
    pays := 'Italie'; code_pays := 'IT'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+352' THEN
    pays := 'Luxembourg'; code_pays := 'LU'; continent := 'Europe';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Très faible';

  ELSIF cleaned_phone ~ '^\+377' THEN
    pays := 'Monaco'; code_pays := 'MC'; continent := 'Europe';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Très faible';

  ELSIF cleaned_phone ~ '^\+44' THEN
    pays := 'Royaume-Uni'; code_pays := 'GB'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Moyen';
    action_recommandee := 'Prudence';

  ELSIF cleaned_phone ~ '^\+31' THEN
    pays := 'Pays-Bas'; code_pays := 'NL'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  -- Europe Nord
  ELSIF cleaned_phone ~ '^\+45' THEN
    pays := 'Danemark'; code_pays := 'DK'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+46' THEN
    pays := 'Suède'; code_pays := 'SE'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+47' THEN
    pays := 'Norvège'; code_pays := 'NO'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+358' THEN
    pays := 'Finlande'; code_pays := 'FI'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+354' THEN
    pays := 'Islande'; code_pays := 'IS'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  -- Europe autres
  ELSIF cleaned_phone ~ '^\+43' THEN
    pays := 'Autriche'; code_pays := 'AT'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+351' THEN
    pays := 'Portugal'; code_pays := 'PT'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+30' THEN
    pays := 'Grèce'; code_pays := 'GR'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+353' THEN
    pays := 'Irlande'; code_pays := 'IE'; continent := 'Europe';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  -- Afrique francophone
  ELSIF cleaned_phone ~ '^\+212' THEN
    pays := 'Maroc'; code_pays := 'MA'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Courant';
    risque_arnaque := 'Moyen'; type_arnaque := 'Romance/Faux appels';
    action_recommandee := 'Vérifier';

  ELSIF cleaned_phone ~ '^\+213' THEN
    pays := 'Algérie'; code_pays := 'DZ'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Moyen'; type_arnaque := 'Faux appels';
    action_recommandee := 'Vérifier';

  ELSIF cleaned_phone ~ '^\+216' THEN
    pays := 'Tunisie'; code_pays := 'TN'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Courant';
    risque_arnaque := 'Moyen';

  ELSIF cleaned_phone ~ '^\+221' THEN
    pays := 'Sénégal'; code_pays := 'SN'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+223' THEN
    pays := 'Mali'; code_pays := 'ML'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+226' THEN
    pays := 'Burkina Faso'; code_pays := 'BF'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+261' THEN
    pays := 'Madagascar'; code_pays := 'MG'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+237' THEN
    pays := 'Cameroun'; code_pays := 'CM'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+243' THEN
    pays := 'Congo RDC'; code_pays := 'CD'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+242' THEN
    pays := 'Congo Rep.'; code_pays := 'CG'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+241' THEN
    pays := 'Gabon'; code_pays := 'GA'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+235' THEN
    pays := 'Tchad'; code_pays := 'TD'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+228' THEN
    pays := 'Togo'; code_pays := 'TG'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+229' THEN
    pays := 'Bénin'; code_pays := 'BJ'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+222' THEN
    pays := 'Mauritanie'; code_pays := 'MR'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+253' THEN
    pays := 'Djibouti'; code_pays := 'DJ'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+269' THEN
    pays := 'Comores'; code_pays := 'KM'; continent := 'Océan Indien';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  ELSIF cleaned_phone ~ '^\+248' THEN
    pays := 'Seychelles'; code_pays := 'SC'; continent := 'Océan Indien';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  -- Océanie francophone
  ELSIF cleaned_phone ~ '^\+678' THEN
    pays := 'Vanuatu'; code_pays := 'VU'; continent := 'Océanie';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'Faible';

  -- Amérique Nord
  ELSIF cleaned_phone ~ '^\+1' THEN
    pays := 'USA/Canada'; code_pays := 'US'; continent := 'Amérique du Nord';
    est_francophone := FALSE; risque_arnaque := 'Faible';

  -- Indicatifs SUSPECTS (Arnaques connues)
  ELSIF cleaned_phone ~ '^\+225' THEN
    pays := 'Côte d''Ivoire'; code_pays := 'CI'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'ÉLEVÉ'; type_arnaque := 'Romance/Héritage';
    action_recommandee := 'BLOQUER';

  ELSIF cleaned_phone ~ '^\+224' THEN
    pays := 'Guinée'; code_pays := 'GN'; continent := 'Afrique';
    risque_arnaque := 'ÉLEVÉ'; type_arnaque := 'Romance/Héritage';
    action_recommandee := 'BLOQUER';

  ELSIF cleaned_phone ~ '^\+233' THEN
    pays := 'Ghana'; code_pays := 'GH'; continent := 'Afrique';
    risque_arnaque := 'ÉLEVÉ'; type_arnaque := 'Romance/Loto';
    action_recommandee := 'BLOQUER';

  ELSIF cleaned_phone ~ '^\+234' THEN
    pays := 'Nigeria'; code_pays := 'NG'; continent := 'Afrique';
    risque_arnaque := 'TRÈS ÉLEVÉ'; type_arnaque := 'Romance/Héritage';
    action_recommandee := 'BLOQUER';

  ELSIF cleaned_phone ~ '^\+227' THEN
    pays := 'Niger'; code_pays := 'NE'; continent := 'Afrique';
    est_francophone := TRUE; niveau_francophonie := 'Officiel';
    risque_arnaque := 'ÉLEVÉ'; type_arnaque := 'Romance';
    action_recommandee := 'BLOQUER';

  ELSIF cleaned_phone ~ '^\+232' THEN
    pays := 'Sierra Leone'; code_pays := 'SL'; continent := 'Afrique';
    risque_arnaque := 'ÉLEVÉ'; type_arnaque := 'Romance';
    action_recommandee := 'BLOQUER';

  ELSIF cleaned_phone ~ '^\+1876' THEN
    pays := 'Jamaïque'; code_pays := 'JM'; continent := 'Caraïbes';
    risque_arnaque := 'TRÈS ÉLEVÉ'; type_arnaque := 'Cannabis/Romance';
    action_recommandee := 'BLOQUER';

  ELSIF cleaned_phone ~ '^\+1473' THEN
    pays := 'Grenade'; code_pays := 'GD'; continent := 'Caraïbes';
    risque_arnaque := 'TRÈS ÉLEVÉ'; type_arnaque := 'Cannabis';
    action_recommandee := 'BLOQUER';

  ELSIF cleaned_phone ~ '^\+1869' THEN
    pays := 'St-Kitts-et-Nevis'; code_pays := 'KN'; continent := 'Caraïbes';
    risque_arnaque := 'TRÈS ÉLEVÉ'; type_arnaque := 'Cannabis';
    action_recommandee := 'BLOQUER';

  ELSIF cleaned_phone ~ '^\+380' THEN
    pays := 'Ukraine'; code_pays := 'UA'; continent := 'Europe';
    risque_arnaque := 'MOYEN'; type_arnaque := 'Romance/Tech';
    action_recommandee := 'Prudence';

  ELSIF cleaned_phone ~ '^\+7' THEN
    pays := 'Russie'; code_pays := 'RU'; continent := 'Europe';
    risque_arnaque := 'MOYEN'; type_arnaque := 'Tech/Romance';
    action_recommandee := 'Prudence';

  ELSIF cleaned_phone ~ '^\+90' THEN
    pays := 'Turquie'; code_pays := 'TR'; continent := 'Europe/Asie';
    risque_arnaque := 'MOYEN'; type_arnaque := 'Romance';
    action_recommandee := 'Prudence';

  -- Défaut
  ELSE
    pays := 'Inconnu';
    code_pays := NULL;
    continent := NULL;
    est_francophone := FALSE;
    niveau_francophonie := NULL;
    risque_arnaque := 'Inconnu';
    type_arnaque := NULL;
    action_recommandee := 'Prudence';
  END IF;

  RETURN NEXT;
END;
$ LANGUAGE plpgsql IMMUTABLE;

RAISE NOTICE '  ✅ Fonction detect_telephone_pays_enrichi créée';

-- ============================================
-- 6. TRIGGER: Detection enrichie automatique
-- ============================================

RAISE NOTICE '🔧 Création trigger enrichi...';

-- Supprimer ancien trigger s'il existe
DROP TRIGGER IF EXISTS trigger_detect_telephone_enriched ON clients;

CREATE OR REPLACE FUNCTION trigger_detect_telephone_enriched()
RETURNS TRIGGER AS $
DECLARE
  pays_info RECORD;
BEGIN
  IF NEW.telephone IS NOT NULL THEN
    -- Détection pays enrichie
    SELECT * INTO pays_info FROM detect_telephone_pays_enrichi(NEW.telephone);

    NEW.telephone_pays := pays_info.pays;
    NEW.telephone_pays_code := pays_info.code_pays;
    NEW.telephone_continent := pays_info.continent;
    NEW.telephone_est_francophone := pays_info.est_francophone;
    NEW.telephone_niveau_francophonie := pays_info.niveau_francophonie;
    NEW.telephone_risque_arnaque := pays_info.risque_arnaque;
    NEW.telephone_type_arnaque := pays_info.type_arnaque;
    NEW.telephone_action_recommandee := pays_info.action_recommandee;

    -- Détection zone géographique
    NEW.telephone_zone_geo := detect_telephone_zone_geo(NEW.telephone);

    -- Détection tarification
    NEW.telephone_tarification := detect_telephone_tarification(NEW.telephone);

    -- Détection risque spam
    NEW.telephone_risque_spam := detect_telephone_risque_spam(NEW.telephone);

    RAISE NOTICE '📞 ENRICHI: % → Pays: % (%) - Zone: % - Tarif: % - Risque spam: % - Risque arnaque: % - Francophone: %',
      NEW.telephone,
      NEW.telephone_pays,
      NEW.telephone_pays_code,
      COALESCE(NEW.telephone_zone_geo, 'N/A'),
      COALESCE(NEW.telephone_tarification, 'N/A'),
      NEW.telephone_risque_spam,
      NEW.telephone_risque_arnaque,
      CASE WHEN NEW.telephone_est_francophone THEN 'OUI' ELSE 'NON' END;
  END IF;

  RETURN NEW;
END;
$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_detect_telephone_enriched
  BEFORE INSERT OR UPDATE OF telephone ON clients
  FOR EACH ROW
  EXECUTE FUNCTION trigger_detect_telephone_enriched();

RAISE NOTICE '  ✅ Trigger trigger_detect_telephone_enriched créé';

-- ============================================
-- 7. INDEX PERFORMANCE
-- ============================================

RAISE NOTICE '⚡ Création index performance...';

CREATE INDEX IF NOT EXISTS idx_clients_risque_arnaque
  ON clients(telephone_risque_arnaque)
  WHERE telephone_risque_arnaque IN ('ÉLEVÉ', 'TRÈS ÉLEVÉ');

CREATE INDEX IF NOT EXISTS idx_clients_francophone
  ON clients(telephone_est_francophone)
  WHERE telephone_est_francophone = TRUE;

CREATE INDEX IF NOT EXISTS idx_clients_continent
  ON clients(telephone_continent);

CREATE INDEX IF NOT EXISTS idx_clients_action_recommandee
  ON clients(telephone_action_recommandee)
  WHERE telephone_action_recommandee IS NOT NULL;

RAISE NOTICE '  ✅ Index créés (4/4)';

-- ============================================
-- 8. VUES STATISTIQUES
-- ============================================

RAISE NOTICE '📊 Création vues statistiques...';

-- Vue: Clients par continent
CREATE OR REPLACE VIEW clients_by_continent AS
SELECT
  telephone_continent,
  COUNT(*) as total_clients,
  COUNT(CASE WHEN telephone_est_francophone THEN 1 END) as francophones,
  COUNT(CASE WHEN telephone_risque_arnaque IN ('ÉLEVÉ', 'TRÈS ÉLEVÉ') THEN 1 END) as a_risque,
  ROUND(AVG(CASE WHEN telephone_est_francophone THEN 1.0 ELSE 0.0 END) * 100, 2) as pct_francophone
FROM clients
WHERE telephone_continent IS NOT NULL
GROUP BY telephone_continent
ORDER BY total_clients DESC;

RAISE NOTICE '  ✅ Vue clients_by_continent créée';

-- Vue: Clients francophones
CREATE OR REPLACE VIEW clients_francophones AS
SELECT
  id,
  nom,
  prenom,
  telephone,
  telephone_pays,
  telephone_pays_code,
  telephone_continent,
  telephone_niveau_francophonie,
  display_name
FROM clients
WHERE telephone_est_francophone = TRUE
ORDER BY telephone_pays, nom;

RAISE NOTICE '  ✅ Vue clients_francophones créée';

-- Vue: Clients à risque arnaque
CREATE OR REPLACE VIEW clients_risque_arnaque AS
SELECT
  id,
  nom,
  prenom,
  telephone,
  telephone_pays,
  telephone_pays_code,
  telephone_risque_arnaque,
  telephone_type_arnaque,
  telephone_action_recommandee,
  display_name
FROM clients
WHERE telephone_risque_arnaque IN ('ÉLEVÉ', 'TRÈS ÉLEVÉ')
ORDER BY
  CASE telephone_risque_arnaque
    WHEN 'TRÈS ÉLEVÉ' THEN 1
    WHEN 'ÉLEVÉ' THEN 2
    ELSE 3
  END,
  nom;

RAISE NOTICE '  ✅ Vue clients_risque_arnaque créée';

-- Vue: Statistiques tarification
CREATE OR REPLACE VIEW stats_tarification AS
SELECT
  telephone_tarification,
  COUNT(*) as total_clients,
  COUNT(CASE WHEN telephone_risque_spam IN ('ÉLEVÉ', 'TRÈS ÉLEVÉ') THEN 1 END) as spam_eleve,
  ROUND(AVG(CASE WHEN telephone_risque_spam IN ('ÉLEVÉ', 'TRÈS ÉLEVÉ') THEN 1.0 ELSE 0.0 END) * 100, 2) as pct_spam
FROM clients
WHERE telephone_tarification IS NOT NULL
GROUP BY telephone_tarification
ORDER BY
  CASE
    WHEN telephone_tarification LIKE '%GRATUIT%' THEN 1
    WHEN telephone_tarification = 'Normale' THEN 2
    WHEN telephone_tarification = 'Mobile' THEN 3
    ELSE 4
  END;

RAISE NOTICE '  ✅ Vue stats_tarification créée';

-- Vue: Statistiques zones géographiques
CREATE OR REPLACE VIEW stats_zones_geo AS
SELECT
  telephone_zone_geo,
  COUNT(*) as total_clients,
  COUNT(CASE WHEN telephone_tarification = 'International' THEN 1 END) as internationaux,
  COUNT(CASE WHEN telephone_type = 'portable' THEN 1 END) as portables,
  COUNT(CASE WHEN telephone_type LIKE '%fixe%' THEN 1 END) as fixes
FROM clients
WHERE telephone_zone_geo IS NOT NULL
GROUP BY telephone_zone_geo
ORDER BY total_clients DESC;

RAISE NOTICE '  ✅ Vue stats_zones_geo créée';

-- ============================================
-- 9. MISE À JOUR CLIENTS EXISTANTS
-- ============================================

RAISE NOTICE '🔄 Mise à jour clients existants...';

UPDATE clients
SET
  telephone = telephone  -- Trigger le trigger enrichi
WHERE telephone IS NOT NULL;

-- ============================================
-- 10. TESTS AUTOMATIQUES
-- ============================================

RAISE NOTICE '🧪 Tests détection enrichie...';

DO $
DECLARE
  test_record RECORD;
BEGIN
  -- Test 1: Mobile France
  RAISE NOTICE '';
  RAISE NOTICE '  Test 1: 06 12 34 56 78';
  SELECT * INTO test_record FROM detect_telephone_pays_enrichi('06 12 34 56 78');
  RAISE NOTICE '    → Pays: %, Francophone: %, Risque: %',
    test_record.pays, test_record.est_francophone, test_record.risque_arnaque;

  -- Test 2: DOM Martinique
  RAISE NOTICE '';
  RAISE NOTICE '  Test 2: 0596 12 34 56';
  SELECT * INTO test_record FROM detect_telephone_pays_enrichi('0596 12 34 56');
  RAISE NOTICE '    → Pays: %, Zone: %, Risque: %',
    test_record.pays,
    detect_telephone_zone_geo('0596 12 34 56'),
    test_record.risque_arnaque;

  -- Test 3: Belgique
  RAISE NOTICE '';
  RAISE NOTICE '  Test 3: +32 2 123 45 67';
  SELECT * INTO test_record FROM detect_telephone_pays_enrichi('+32 2 123 45 67');
  RAISE NOTICE '    → Pays: %, Francophone: %, Continent: %',
    test_record.pays, test_record.est_francophone, test_record.continent;

  -- Test 4: Maroc (risque moyen)
  RAISE NOTICE '';
  RAISE NOTICE '  Test 4: +212 6 12 34 56 78';
  SELECT * INTO test_record FROM detect_telephone_pays_enrichi('+212 6 12 34 56 78');
  RAISE NOTICE '    → Pays: %, Risque: %, Action: %',
    test_record.pays, test_record.risque_arnaque, test_record.action_recommandee;

  -- Test 5: Nigeria (TRÈS ÉLEVÉ)
  RAISE NOTICE '';
  RAISE NOTICE '  Test 5: +234 80 1234 5678';
  SELECT * INTO test_record FROM detect_telephone_pays_enrichi('+234 80 1234 5678');
  RAISE NOTICE '    → Pays: %, Risque: %, Type arnaque: %, Action: %',
    test_record.pays, test_record.risque_arnaque,
    test_record.type_arnaque, test_record.action_recommandee;

  -- Test 6: 0800 gratuit
  RAISE NOTICE '';
  RAISE NOTICE '  Test 6: 0800 12 34 56';
  RAISE NOTICE '    → Tarif: %, Risque spam: %',
    detect_telephone_tarification('0800 12 34 56'),
    detect_telephone_risque_spam('0800 12 34 56');

  -- Test 7: 089X audiotel
  RAISE NOTICE '';
  RAISE NOTICE '  Test 7: 0899 12 34 56';
  RAISE NOTICE '    → Tarif: %, Risque spam: %',
    detect_telephone_tarification('0899 12 34 56'),
    detect_telephone_risque_spam('0899 12 34 56');

  RAISE NOTICE '';
END $;

-- ============================================
-- 11. STATISTIQUES FINALES
-- ============================================

RAISE NOTICE '';
RAISE NOTICE '📊 STATISTIQUES ENRICHIES:';

DO $
DECLARE
  total_clients INT;
  total_francophones INT;
  total_risque_eleve INT;
  total_dom_tom INT;
BEGIN
  SELECT COUNT(*) INTO total_clients FROM clients WHERE telephone IS NOT NULL;
  SELECT COUNT(*) INTO total_francophones FROM clients WHERE telephone_est_francophone = TRUE;
  SELECT COUNT(*) INTO total_risque_eleve FROM clients WHERE telephone_risque_arnaque IN ('ÉLEVÉ', 'TRÈS ÉLEVÉ');
  SELECT COUNT(*) INTO total_dom_tom FROM clients WHERE telephone_zone_geo LIKE 'DOM %';

  RAISE NOTICE '  📞 Total clients: %', total_clients;
  RAISE NOTICE '  🇫🇷 Francophones: %', total_francophones;
  RAISE NOTICE '  ⚠️ À risque: %', total_risque_eleve;
  RAISE NOTICE '  🏝️ DOM-TOM: %', total_dom_tom;
END $;

RAISE NOTICE '';
RAISE NOTICE '✅ MIGRATION 012 TERMINÉE !';
RAISE NOTICE '';
RAISE NOTICE '📊 Nouvelles colonnes: 9';
RAISE NOTICE '🔧 Fonctions créées: 4';
RAISE NOTICE '📈 Vues créées: 5';
RAISE NOTICE '⚡ Index créés: 4';
RAISE NOTICE '🌍 Pays détectés: 50+';
RAISE NOTICE '🇫🇷 Pays francophones: 26';
RAISE NOTICE '⚠️ Indicatifs suspects: 15';
RAISE NOTICE '';

COMMIT;
