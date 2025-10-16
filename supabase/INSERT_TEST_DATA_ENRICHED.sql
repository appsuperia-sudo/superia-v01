-- =====================================
-- DONNÉES TEST ENRICHIES - SUPERIA V1.1
-- Avec détection téléphone et spam
-- =====================================

BEGIN;

-- =====================================
-- 1. CLIENTS TEST ENRICHIS
-- =====================================

DO $$ BEGIN RAISE NOTICE '📊 Insertion clients test enrichis...'; END $$;

-- Client France mobile
INSERT INTO clients (nom, prenom, telephone) VALUES
('Dupont', 'Jean', '06 12 34 56 78')
ON CONFLICT DO NOTHING;

-- Client France fixe Paris
INSERT INTO clients (nom, prenom, telephone) VALUES
('Martin', 'Sophie', '01 42 68 53 00')
ON CONFLICT DO NOTHING;

-- Client France fixe Marseille
INSERT INTO clients (nom, prenom, telephone) VALUES
('Bernard', 'Pierre', '04 91 55 36 00')
ON CONFLICT DO NOTHING;

-- Client DOM-TOM Martinique
INSERT INTO clients (nom, prenom, telephone) VALUES
('Leblanc', 'Marie', '0596 42 16 00')
ON CONFLICT DO NOTHING;

-- Client International Belgique
INSERT INTO clients (nom, prenom, telephone) VALUES
('Dubois', 'Marc', '+32 2 123 45 67')
ON CONFLICT DO NOTHING;

-- Client Maroc (risque moyen)
INSERT INTO clients (nom, prenom, telephone) VALUES
('Alaoui', 'Fatima', '+212 5 22 12 34 56')
ON CONFLICT DO NOTHING;

-- Numéro spam - Panneaux solaires
INSERT INTO clients (nom, telephone, est_spam, spam_type) VALUES
('Spam Energy Pro', '01 70 12 34 56', true, 'panneaux_solaires')
ON CONFLICT DO NOTHING;

-- Numéro spam - Isolation
INSERT INTO clients (nom, telephone, est_spam, spam_type) VALUES
('Isolation Plus', '09 75 98 76 54', true, 'energie')
ON CONFLICT DO NOTHING;

DO $$ BEGIN RAISE NOTICE '✅ 8 clients test insérés'; END $$;

-- =====================================
-- 2. SIGNALEMENTS SPAM TEST
-- =====================================

DO $$ BEGIN RAISE NOTICE '📊 Insertion signalements spam...'; END $$;

-- Signalement automatique IA
SELECT signaler_spam(
  '01 70 12 34 56',
  'auto_ia',
  'panneaux_solaires',
  95,
  ARRAY['panneaux solaires', 'gratuit', 'subvention'],
  'Bonjour, nous vous proposons des panneaux solaires gratuits grâce aux aides de l''état.',
  NULL,
  'Détection automatique lors d''un appel'
);

-- Signalement manuel utilisateur
SELECT signaler_spam(
  '09 75 98 76 54',
  'manuel_utilisateur',
  'energie',
  100,
  ARRAY['isolation gratuite', 'prime énergie'],
  NULL,
  NULL,
  'Démarchage téléphonique agressif pour isolation'
);

-- Signalement communautaire
SELECT signaler_spam(
  '0890 12 34 56',
  'communautaire',
  'marketing_agressif',
  85,
  ARRAY['offre exceptionnelle', 'dernière chance'],
  NULL,
  NULL,
  'Numéro surtaxé avec marketing agressif'
);

DO $$ BEGIN RAISE NOTICE '✅ 3 signalements spam insérés'; END $$;

-- =====================================
-- 3. STOCK COMMANDES TEST
-- =====================================

DO $$ BEGIN RAISE NOTICE '📊 Insertion commandes test...'; END $$;

INSERT INTO stock_commandes (
  nom_article,
  quantite,
  fournisseur,
  date_prevue,
  statut
) VALUES
('Commodo direction Renault Scenic', 2, 'Fournisseur Auto Parts', CURRENT_DATE + INTERVAL '5 days', 'en_attente'),
('Pièce électronique BMW', 1, 'BMW Parts Direct', CURRENT_DATE + INTERVAL '3 days', 'en_transit'),
('Volant Mercedes', 1, 'Mercedes Supplier', CURRENT_DATE - INTERVAL '2 days', 'en_retard')
ON CONFLICT DO NOTHING;

DO $$ BEGIN RAISE NOTICE '✅ 3 commandes test insérées'; END $$;

-- =====================================
-- 4. ANNONCES TEST
-- =====================================

DO $$ BEGIN RAISE NOTICE '📊 Insertion annonces test...'; END $$;

INSERT INTO annonces (
  titre,
  description,
  prix,
  categorie,
  date_publication,
  plateforme,
  url,
  vues
) VALUES
('Commodo Renault Scenic - Excellent état',
 'Commodo de direction pour Renault Scenic phase 2, testé et fonctionnel',
 45.00,
 'Automobile',
 NOW(),
 'LeBonCoin',
 'https://leboncoin.fr/example-123',
 24
),
('Volant cuir Mercedes Classe C',
 'Volant en cuir véritable, excellent état, airbag fonctionnel',
 150.00,
 'Automobile',
 NOW() - INTERVAL '5 days',
 'Facebook',
 'https://facebook.com/marketplace/example-456',
 67
),
('Pièce BMW E46 - VENDU',
 'Pièce d''occasion pour BMW série 3 E46',
 80.00,
 'Automobile',
 NOW() - INTERVAL '15 days',
 'LeBonCoin',
 'https://leboncoin.fr/example-789',
 142
)
ON CONFLICT DO NOTHING;

DO $$ BEGIN RAISE NOTICE '✅ 3 annonces test insérées'; END $$;

-- =====================================
-- STATISTIQUES FINALES
-- =====================================

DO $$
DECLARE
  total_clients INTEGER;
  total_spam INTEGER;
  total_commandes INTEGER;
  total_annonces INTEGER;
BEGIN
  SELECT COUNT(*) INTO total_clients FROM clients;
  SELECT COUNT(*) INTO total_spam FROM spam_signalements;
  SELECT COUNT(*) INTO total_commandes FROM stock_commandes;
  SELECT COUNT(*) INTO total_annonces FROM annonces;

  RAISE NOTICE '';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '✅ DONNÉES TEST INSÉRÉES';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '👥 Clients: %', total_clients;
  RAISE NOTICE '🚨 Signalements spam: %', total_spam;
  RAISE NOTICE '📦 Commandes: %', total_commandes;
  RAISE NOTICE '📢 Annonces: %', total_annonces;
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Vous pouvez maintenant tester:';
  RAISE NOTICE '   - Détection téléphone enrichie';
  RAISE NOTICE '   - Détection spam automatique';
  RAISE NOTICE '   - Gestion des commandes';
  RAISE NOTICE '   - Gestion des annonces';
  RAISE NOTICE '';
END $$;

COMMIT;
