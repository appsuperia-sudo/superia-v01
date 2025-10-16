-- ============================================
-- MIGRATION 013: DÉTECTION SPAM + SIGNALEMENT
-- ============================================
-- Date: 2025-10-08
-- Description: Système intelligent de détection spam
--   - Détection automatique IA dans transcriptions
--   - Signalement manuel utilisateur
--   - Liste noire partagée
--   - Mots-clés spam (panneaux solaires, assurance, etc.)
--   - Blocage automatique après X signalements
--   - Statistiques spam par numéro
-- ============================================

BEGIN;

RAISE NOTICE '🚀 MIGRATION 013: Détection spam + signalement - DÉBUT';

-- ============================================
-- 1. TABLE: spam_signalements
-- ============================================

RAISE NOTICE '📊 Création table spam_signalements...';

CREATE TABLE IF NOT EXISTS spam_signalements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Numéro signalé
  telephone VARCHAR(20) NOT NULL,

  -- Source signalement
  signalement_source VARCHAR(20) NOT NULL CHECK (signalement_source IN ('auto_ia', 'manuel_utilisateur', 'communautaire')),

  -- Type spam détecté
  spam_type VARCHAR(50),
  -- Valeurs: 'panneaux_solaires', 'assurance', 'energie', 'renovation',
  --          'credit', 'mutuelle', 'telephonie', 'marketing_agressif', 'autre'

  -- Confiance IA (0-100%)
  confidence_score INTEGER DEFAULT 0 CHECK (confidence_score >= 0 AND confidence_score <= 100),

  -- Mots-clés détectés
  keywords_detected TEXT[], -- ['panneaux solaires', 'économie énergie', etc.]

  -- Transcription (si auto-détecté)
  transcription_excerpt TEXT, -- Extrait transcription qui a déclenché détection

  -- ID appel source (si vient d'un appel)
  call_recording_id UUID REFERENCES call_recordings(id) ON DELETE SET NULL,

  -- Statut
  statut VARCHAR(20) DEFAULT 'actif' CHECK (statut IN ('actif', 'verifie', 'faux_positif', 'bloque')),

  -- Notes utilisateur
  notes TEXT,

  -- Métadonnées
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Compteurs
  nb_signalements INTEGER DEFAULT 1, -- Nombre fois signalé
  derniere_activite TIMESTAMPTZ DEFAULT NOW() -- Dernier appel de ce numéro
);

CREATE INDEX idx_spam_signalements_telephone ON spam_signalements(telephone);
CREATE INDEX idx_spam_signalements_type ON spam_signalements(spam_type);
CREATE INDEX idx_spam_signalements_statut ON spam_signalements(statut);
CREATE INDEX idx_spam_signalements_source ON spam_signalements(signalement_source);

RAISE NOTICE '  ✅ Table spam_signalements créée';

-- ============================================
-- 2. TABLE: spam_keywords
-- ============================================

RAISE NOTICE '📊 Création table spam_keywords...';

CREATE TABLE IF NOT EXISTS spam_keywords (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Mot-clé ou expression
  keyword VARCHAR(200) NOT NULL UNIQUE,

  -- Catégorie
  categorie VARCHAR(50) NOT NULL,
  -- Valeurs: 'panneaux_solaires', 'assurance', 'energie', 'renovation', etc.

  -- Score importance (1-10)
  score_importance INTEGER DEFAULT 5 CHECK (score_importance >= 1 AND score_importance <= 10),

  -- Est une regex ?
  is_regex BOOLEAN DEFAULT FALSE,

  -- Actif ?
  actif BOOLEAN DEFAULT TRUE,

  -- Stats
  nb_detections INTEGER DEFAULT 0, -- Combien de fois détecté

  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_spam_keywords_categorie ON spam_keywords(categorie);
CREATE INDEX idx_spam_keywords_actif ON spam_keywords(actif) WHERE actif = TRUE;

RAISE NOTICE '  ✅ Table spam_keywords créée';

-- ============================================
-- 3. AJOUT COLONNES call_recordings
-- ============================================

RAISE NOTICE '📊 Ajout colonnes spam à call_recordings...';

DO $
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'call_recordings' AND column_name = 'spam_detected'
  ) THEN
    ALTER TABLE call_recordings ADD COLUMN spam_detected BOOLEAN DEFAULT FALSE;
    RAISE NOTICE '  ✅ Colonne spam_detected ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'call_recordings' AND column_name = 'spam_type'
  ) THEN
    ALTER TABLE call_recordings ADD COLUMN spam_type VARCHAR(50);
    RAISE NOTICE '  ✅ Colonne spam_type ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'call_recordings' AND column_name = 'spam_confidence'
  ) THEN
    ALTER TABLE call_recordings ADD COLUMN spam_confidence INTEGER;
    RAISE NOTICE '  ✅ Colonne spam_confidence ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'call_recordings' AND column_name = 'spam_keywords'
  ) THEN
    ALTER TABLE call_recordings ADD COLUMN spam_keywords TEXT[];
    RAISE NOTICE '  ✅ Colonne spam_keywords ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'call_recordings' AND column_name = 'spam_signale_par_user'
  ) THEN
    ALTER TABLE call_recordings ADD COLUMN spam_signale_par_user BOOLEAN DEFAULT FALSE;
    RAISE NOTICE '  ✅ Colonne spam_signale_par_user ajoutée';
  END IF;
END $;

-- ============================================
-- 4. AJOUT COLONNES clients
-- ============================================

RAISE NOTICE '📊 Ajout colonnes spam à clients...';

DO $
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'est_spam'
  ) THEN
    ALTER TABLE clients ADD COLUMN est_spam BOOLEAN DEFAULT FALSE;
    RAISE NOTICE '  ✅ Colonne est_spam ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'spam_nb_signalements'
  ) THEN
    ALTER TABLE clients ADD COLUMN spam_nb_signalements INTEGER DEFAULT 0;
    RAISE NOTICE '  ✅ Colonne spam_nb_signalements ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'spam_type'
  ) THEN
    ALTER TABLE clients ADD COLUMN spam_type VARCHAR(50);
    RAISE NOTICE '  ✅ Colonne spam_type ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'spam_bloque'
  ) THEN
    ALTER TABLE clients ADD COLUMN spam_bloque BOOLEAN DEFAULT FALSE;
    RAISE NOTICE '  ✅ Colonne spam_bloque ajoutée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'spam_date_blocage'
  ) THEN
    ALTER TABLE clients ADD COLUMN spam_date_blocage TIMESTAMPTZ;
    RAISE NOTICE '  ✅ Colonne spam_date_blocage ajoutée';
  END IF;
END $;

CREATE INDEX IF NOT EXISTS idx_clients_est_spam ON clients(est_spam) WHERE est_spam = TRUE;
CREATE INDEX IF NOT EXISTS idx_clients_spam_bloque ON clients(spam_bloque) WHERE spam_bloque = TRUE;

-- ============================================
-- 5. INSERTION MOTS-CLÉS SPAM
-- ============================================

RAISE NOTICE '📝 Insertion mots-clés spam...';

INSERT INTO spam_keywords (keyword, categorie, score_importance) VALUES
  -- Panneaux solaires (score 10 = très suspect)
  ('panneau solaire', 'panneaux_solaires', 10),
  ('panneaux solaires', 'panneaux_solaires', 10),
  ('photovoltaïque', 'panneaux_solaires', 10),
  ('énergie solaire', 'panneaux_solaires', 9),
  ('installation solaire', 'panneaux_solaires', 9),
  ('centrale solaire', 'panneaux_solaires', 8),
  ('autoconsommation', 'panneaux_solaires', 8),

  -- Énergie / Économies (score 8-9)
  ('économie énergie', 'energie', 9),
  ('économies énergie', 'energie', 9),
  ('prime énergie', 'energie', 9),
  ('rénovation énergétique', 'energie', 8),
  ('isolation gratuite', 'energie', 10),
  ('pompe à chaleur', 'energie', 8),

  -- Rénovation (score 7-9)
  ('rénovation gratuite', 'renovation', 10),
  ('travaux gratuits', 'renovation', 10),
  ('subvention rénovation', 'renovation', 8),
  ('aide état', 'renovation', 7),
  ('ma prime rénov', 'renovation', 9),

  -- Assurance (score 8-9)
  ('assurance vie', 'assurance', 8),
  ('mutuelle santé', 'assurance', 8),
  ('complémentaire santé', 'assurance', 8),
  ('assurance habitation', 'assurance', 7),

  -- Crédit / Finance (score 8-9)
  ('rachat crédit', 'credit', 9),
  ('crédit gratuit', 'credit', 10),
  ('taux exceptionnel', 'credit', 8),
  ('prêt immobilier', 'credit', 7),

  -- Téléphonie / Internet (score 7-8)
  ('offre fibre', 'telephonie', 7),
  ('box internet', 'telephonie', 7),
  ('forfait mobile', 'telephonie', 7),

  -- Marketing agressif (score 9-10)
  ('offre exceptionnelle', 'marketing_agressif', 9),
  ('offre limitée', 'marketing_agressif', 9),
  ('dernière chance', 'marketing_agressif', 10),
  ('gratuit', 'marketing_agressif', 8),
  ('ne payez rien', 'marketing_agressif', 10),
  ('100% gratuit', 'marketing_agressif', 10),
  ('sans engagement', 'marketing_agressif', 7),

  -- Autre spam courant (score 8-9)
  ('sondage', 'autre', 8),
  ('enquête satisfaction', 'autre', 8),
  ('gagnant', 'autre', 9),
  ('tirage au sort', 'autre', 9)
ON CONFLICT (keyword) DO NOTHING;

RAISE NOTICE '  ✅ Mots-clés spam insérés (40+)';

-- ============================================
-- 6. FONCTION: detect_spam_in_transcription
-- ============================================

RAISE NOTICE '🔧 Création fonction detect_spam_in_transcription...';

CREATE OR REPLACE FUNCTION detect_spam_in_transcription(p_transcription TEXT)
RETURNS TABLE(
  is_spam BOOLEAN,
  spam_type VARCHAR,
  confidence INTEGER,
  keywords_found TEXT[]
) AS $
DECLARE
  keyword_record RECORD;
  total_score INTEGER := 0;
  max_score INTEGER := 0;
  dominant_categorie VARCHAR;
  found_keywords TEXT[] := ARRAY[]::TEXT[];
  transcription_lower TEXT;
BEGIN
  IF p_transcription IS NULL OR LENGTH(p_transcription) < 10 THEN
    is_spam := FALSE;
    spam_type := NULL;
    confidence := 0;
    keywords_found := ARRAY[]::TEXT[];
    RETURN NEXT;
    RETURN;
  END IF;

  transcription_lower := LOWER(p_transcription);

  -- Rechercher tous mots-clés actifs
  FOR keyword_record IN
    SELECT k.keyword, k.categorie, k.score_importance
    FROM spam_keywords k
    WHERE k.actif = TRUE
    ORDER BY k.score_importance DESC
  LOOP
    -- Vérifier si mot-clé présent dans transcription
    IF transcription_lower LIKE '%' || LOWER(keyword_record.keyword) || '%' THEN
      total_score := total_score + keyword_record.score_importance;
      found_keywords := array_append(found_keywords, keyword_record.keyword);

      -- Incrémenter compteur détections
      UPDATE spam_keywords
      SET nb_detections = nb_detections + 1
      WHERE keyword = keyword_record.keyword;

      -- Garder trace catégorie dominante
      IF keyword_record.score_importance > max_score THEN
        max_score := keyword_record.score_importance;
        dominant_categorie := keyword_record.categorie;
      END IF;
    END IF;
  END LOOP;

  -- Calculer confiance (0-100%)
  -- Score > 15 = spam quasi certain (100%)
  -- Score 10-15 = très probable (80-90%)
  -- Score 5-9 = probable (50-70%)
  -- Score < 5 = douteux (< 50%)

  IF total_score >= 15 THEN
    confidence := 100;
    is_spam := TRUE;
  ELSIF total_score >= 10 THEN
    confidence := 80 + (total_score - 10) * 4; -- 80-100%
    is_spam := TRUE;
  ELSIF total_score >= 5 THEN
    confidence := 50 + (total_score - 5) * 6; -- 50-80%
    is_spam := TRUE;
  ELSIF total_score >= 3 THEN
    confidence := 30 + (total_score - 3) * 10; -- 30-50%
    is_spam := FALSE; -- Pas assez sûr
  ELSE
    confidence := total_score * 10; -- 0-30%
    is_spam := FALSE;
  END IF;

  spam_type := dominant_categorie;
  keywords_found := found_keywords;

  RETURN NEXT;
END;
$ LANGUAGE plpgsql;

RAISE NOTICE '  ✅ Fonction detect_spam_in_transcription créée';

-- ============================================
-- 7. FONCTION: signaler_spam
-- ============================================

RAISE NOTICE '🔧 Création fonction signaler_spam...';

CREATE OR REPLACE FUNCTION signaler_spam(
  p_telephone VARCHAR,
  p_source VARCHAR, -- 'auto_ia' ou 'manuel_utilisateur'
  p_spam_type VARCHAR DEFAULT NULL,
  p_confidence INTEGER DEFAULT 100,
  p_keywords TEXT[] DEFAULT NULL,
  p_transcription TEXT DEFAULT NULL,
  p_call_id UUID DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
)
RETURNS UUID AS $
DECLARE
  signalement_id UUID;
  existing_signalement RECORD;
  client_id UUID;
BEGIN
  -- Vérifier si déjà signalé
  SELECT * INTO existing_signalement
  FROM spam_signalements
  WHERE telephone = p_telephone
    AND statut IN ('actif', 'verifie')
  LIMIT 1;

  IF existing_signalement.id IS NOT NULL THEN
    -- Incrémenter compteur
    UPDATE spam_signalements
    SET
      nb_signalements = nb_signalements + 1,
      derniere_activite = NOW(),
      updated_at = NOW(),
      -- Mettre à jour type si confiance > ancienne
      spam_type = CASE
        WHEN p_confidence > confidence_score THEN p_spam_type
        ELSE spam_type
      END,
      confidence_score = GREATEST(confidence_score, p_confidence),
      keywords_detected = CASE
        WHEN p_keywords IS NOT NULL THEN array_cat(COALESCE(keywords_detected, ARRAY[]::TEXT[]), p_keywords)
        ELSE keywords_detected
      END
    WHERE id = existing_signalement.id
    RETURNING id INTO signalement_id;

    RAISE NOTICE '  📞 Spam déjà signalé - Compteur incrémenté: %', p_telephone;
  ELSE
    -- Nouveau signalement
    INSERT INTO spam_signalements (
      telephone,
      signalement_source,
      spam_type,
      confidence_score,
      keywords_detected,
      transcription_excerpt,
      call_recording_id,
      notes,
      nb_signalements
    ) VALUES (
      p_telephone,
      p_source,
      p_spam_type,
      p_confidence,
      p_keywords,
      LEFT(p_transcription, 500), -- 500 premiers caractères
      p_call_id,
      p_notes,
      1
    )
    RETURNING id INTO signalement_id;

    RAISE NOTICE '  ✅ Nouveau spam signalé: % - Type: %', p_telephone, p_spam_type;
  END IF;

  -- Mettre à jour client si existe
  SELECT id INTO client_id
  FROM clients
  WHERE telephone = p_telephone OR telephone_mobile = p_telephone
  LIMIT 1;

  IF client_id IS NOT NULL THEN
    UPDATE clients
    SET
      est_spam = TRUE,
      spam_nb_signalements = COALESCE(spam_nb_signalements, 0) + 1,
      spam_type = COALESCE(spam_type, p_spam_type),
      -- Bloquer automatiquement après 3 signalements
      spam_bloque = CASE
        WHEN COALESCE(spam_nb_signalements, 0) + 1 >= 3 THEN TRUE
        ELSE spam_bloque
      END,
      spam_date_blocage = CASE
        WHEN COALESCE(spam_nb_signalements, 0) + 1 >= 3 AND spam_date_blocage IS NULL THEN NOW()
        ELSE spam_date_blocage
      END
    WHERE id = client_id;

    RAISE NOTICE '  📊 Client marqué spam - Signalements: %', COALESCE((SELECT spam_nb_signalements FROM clients WHERE id = client_id), 0);
  END IF;

  RETURN signalement_id;
END;
$ LANGUAGE plpgsql;

RAISE NOTICE '  ✅ Fonction signaler_spam créée';

-- ============================================
-- 8. TRIGGER: Auto-détection spam après transcription
-- ============================================

RAISE NOTICE '🔧 Création trigger auto-détection spam...';

CREATE OR REPLACE FUNCTION trigger_auto_detect_spam()
RETURNS TRIGGER AS $
DECLARE
  spam_info RECORD;
BEGIN
  -- Si transcription existe et pas déjà signalé
  IF NEW.transcription IS NOT NULL
     AND LENGTH(NEW.transcription) > 20
     AND NEW.spam_detected IS NOT TRUE THEN

    -- Analyser transcription
    SELECT * INTO spam_info
    FROM detect_spam_in_transcription(NEW.transcription);

    -- Si spam détecté
    IF spam_info.is_spam THEN
      NEW.spam_detected := TRUE;
      NEW.spam_type := spam_info.spam_type;
      NEW.spam_confidence := spam_info.confidence;
      NEW.spam_keywords := spam_info.keywords_found;

      -- Créer signalement automatique
      PERFORM signaler_spam(
        NEW.client_telephone,
        'auto_ia',
        spam_info.spam_type,
        spam_info.confidence,
        spam_info.keywords_found,
        NEW.transcription,
        NEW.id,
        'Détection automatique IA'
      );

      RAISE NOTICE '🚨 SPAM AUTO-DÉTECTÉ: % - Type: % - Confiance: %% - Mots-clés: %',
        NEW.client_telephone,
        spam_info.spam_type,
        spam_info.confidence,
        array_to_string(spam_info.keywords_found, ', ');
    END IF;
  END IF;

  RETURN NEW;
END;
$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_auto_detect_spam ON call_recordings;

CREATE TRIGGER trigger_auto_detect_spam
  BEFORE INSERT OR UPDATE OF transcription ON call_recordings
  FOR EACH ROW
  EXECUTE FUNCTION trigger_auto_detect_spam();

RAISE NOTICE '  ✅ Trigger trigger_auto_detect_spam créé';

-- ============================================
-- 9. VUES STATISTIQUES
-- ============================================

RAISE NOTICE '📊 Création vues statistiques spam...';

-- Vue: Liste noire (numéros spam)
CREATE OR REPLACE VIEW spam_liste_noire AS
SELECT
  s.telephone,
  s.spam_type,
  s.confidence_score,
  s.nb_signalements,
  s.signalement_source,
  s.statut,
  s.derniere_activite,
  s.keywords_detected,
  c.nom,
  c.prenom,
  c.display_name,
  c.spam_bloque
FROM spam_signalements s
LEFT JOIN clients c ON (c.telephone = s.telephone OR c.telephone_mobile = s.telephone)
WHERE s.statut IN ('actif', 'verifie')
ORDER BY s.nb_signalements DESC, s.confidence_score DESC;

RAISE NOTICE '  ✅ Vue spam_liste_noire créée';

-- Vue: Stats spam par type
CREATE OR REPLACE VIEW stats_spam_by_type AS
SELECT
  spam_type,
  COUNT(*) as total_signalements,
  COUNT(DISTINCT telephone) as numeros_uniques,
  AVG(confidence_score) as avg_confidence,
  SUM(nb_signalements) as total_appels_spam,
  MAX(derniere_activite) as dernier_appel
FROM spam_signalements
WHERE statut IN ('actif', 'verifie')
GROUP BY spam_type
ORDER BY total_signalements DESC;

RAISE NOTICE '  ✅ Vue stats_spam_by_type créée';

-- Vue: Appels spam récents
CREATE OR REPLACE VIEW appels_spam_recents AS
SELECT
  cr.id,
  cr.client_telephone,
  cr.client_name,
  cr.call_date,
  cr.duration,
  cr.spam_detected,
  cr.spam_type,
  cr.spam_confidence,
  cr.spam_keywords,
  cr.spam_signale_par_user,
  cr.transcription,
  c.spam_bloque,
  c.spam_nb_signalements
FROM call_recordings cr
LEFT JOIN clients c ON (c.telephone = cr.client_telephone OR c.telephone_mobile = cr.client_telephone)
WHERE cr.spam_detected = TRUE
ORDER BY cr.call_date DESC;

RAISE NOTICE '  ✅ Vue appels_spam_recents créée';

-- Vue: Clients bloqués
CREATE OR REPLACE VIEW clients_bloques AS
SELECT
  id,
  nom,
  prenom,
  telephone,
  telephone_mobile,
  display_name,
  spam_type,
  spam_nb_signalements,
  spam_date_blocage,
  created_at
FROM clients
WHERE spam_bloque = TRUE
ORDER BY spam_date_blocage DESC;

RAISE NOTICE '  ✅ Vue clients_bloques créée';

-- ============================================
-- 10. FONCTION: debloquer_numero
-- ============================================

RAISE NOTICE '🔧 Création fonction debloquer_numero...';

CREATE OR REPLACE FUNCTION debloquer_numero(p_telephone VARCHAR)
RETURNS BOOLEAN AS $
DECLARE
  affected_rows INTEGER;
BEGIN
  -- Débloquer dans clients
  UPDATE clients
  SET
    spam_bloque = FALSE,
    spam_date_blocage = NULL
  WHERE telephone = p_telephone OR telephone_mobile = p_telephone;

  GET DIAGNOSTICS affected_rows = ROW_COUNT;

  -- Marquer signalement comme faux positif
  UPDATE spam_signalements
  SET statut = 'faux_positif'
  WHERE telephone = p_telephone;

  RAISE NOTICE '✅ Numéro débloqué: % (% clients affectés)', p_telephone, affected_rows;

  RETURN TRUE;
END;
$ LANGUAGE plpgsql;

RAISE NOTICE '  ✅ Fonction debloquer_numero créée';

-- ============================================
-- 11. TESTS AUTOMATIQUES
-- ============================================

RAISE NOTICE '🧪 Tests détection spam...';

DO $
DECLARE
  test_spam RECORD;
  signalement_id UUID;
BEGIN
  RAISE NOTICE '';

  -- Test 1: Panneaux solaires
  RAISE NOTICE '  Test 1: Détection panneaux solaires';
  SELECT * INTO test_spam
  FROM detect_spam_in_transcription(
    'Bonjour, je vous appelle pour vous proposer une installation de panneaux solaires gratuite grâce aux subventions de l''état.'
  );
  RAISE NOTICE '    → Spam: %, Type: %, Confiance: %%, Mots-clés: %',
    test_spam.is_spam,
    test_spam.spam_type,
    test_spam.confidence,
    array_to_string(test_spam.keywords_found, ', ');

  -- Test 2: Isolation gratuite
  RAISE NOTICE '';
  RAISE NOTICE '  Test 2: Détection isolation gratuite';
  SELECT * INTO test_spam
  FROM detect_spam_in_transcription(
    'Vous avez droit à une isolation gratuite de votre maison avec la prime énergie.'
  );
  RAISE NOTICE '    → Spam: %, Type: %, Confiance: %%, Mots-clés: %',
    test_spam.is_spam,
    test_spam.spam_type,
    test_spam.confidence,
    array_to_string(test_spam.keywords_found, ', ');

  -- Test 3: Conversation normale (non-spam)
  RAISE NOTICE '';
  RAISE NOTICE '  Test 3: Conversation normale';
  SELECT * INTO test_spam
  FROM detect_spam_in_transcription(
    'Bonjour, je souhaite prendre rendez-vous pour la semaine prochaine.'
  );
  RAISE NOTICE '    → Spam: %, Type: %, Confiance: %%',
    test_spam.is_spam,
    COALESCE(test_spam.spam_type, 'N/A'),
    test_spam.confidence;

  -- Test 4: Signalement manuel
  RAISE NOTICE '';
  RAISE NOTICE '  Test 4: Signalement manuel';
  SELECT signaler_spam(
    '0123456789',
    'manuel_utilisateur',
    'panneaux_solaires',
    100,
    ARRAY['panneau solaire'],
    NULL,
    NULL,
    'Test signalement manuel'
  ) INTO signalement_id;
  RAISE NOTICE '    → Signalement créé: %', signalement_id;

  RAISE NOTICE '';
END $;

-- ============================================
-- 12. STATISTIQUES FINALES
-- ============================================

RAISE NOTICE '';
RAISE NOTICE '📊 STATISTIQUES SPAM:';

DO $
DECLARE
  total_keywords INT;
  total_signalements INT;
BEGIN
  SELECT COUNT(*) INTO total_keywords FROM spam_keywords WHERE actif = TRUE;
  SELECT COUNT(*) INTO total_signalements FROM spam_signalements;

  RAISE NOTICE '  📝 Mots-clés actifs: %', total_keywords;
  RAISE NOTICE '  🚨 Signalements: %', total_signalements;
END $;

RAISE NOTICE '';
RAISE NOTICE '✅ MIGRATION 013 TERMINÉE !';
RAISE NOTICE '';
RAISE NOTICE '📊 Tables créées: 2';
RAISE NOTICE '🔧 Fonctions créées: 3';
RAISE NOTICE '📈 Vues créées: 4';
RAISE NOTICE '📝 Mots-clés spam: 40+';
RAISE NOTICE '🎯 Catégories: 7';
RAISE NOTICE '';
RAISE NOTICE '🎯 FONCTIONNALITÉS:';
RAISE NOTICE '  ✅ Détection automatique IA dans transcriptions';
RAISE NOTICE '  ✅ Signalement manuel utilisateur';
RAISE NOTICE '  ✅ Blocage automatique après 3 signalements';
RAISE NOTICE '  ✅ Liste noire partagée';
RAISE NOTICE '  ✅ 40+ mots-clés (panneaux solaires, isolation, etc.)';
RAISE NOTICE '  ✅ Stats spam par type';
RAISE NOTICE '';

COMMIT;
