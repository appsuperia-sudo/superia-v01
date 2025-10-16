-- =====================================
-- SCRIPT DONNÉES TEST V1.1
-- À exécuter après EXECUTE_ALL_MIGRATIONS.sql
-- Date: 2025-10-08
-- =====================================

BEGIN;

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '📊 INSERTION DONNÉES TEST V1.1';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '';
END $$;

-- =====================================
-- 1. COMMANDES / COLIS (stock_commandes)
-- =====================================

DO $$
BEGIN
  RAISE NOTICE '📦 Insertion stock_commandes (colis)...';
END $$;

-- Colis en transit (arrive demain)
INSERT INTO stock_commandes (
  reference,
  fournisseur,
  date_commande,
  date_prevue,
  statut,
  montant,
  articles_json,
  notes
) VALUES
  (
    'CMD-2025-001',
    'Grossiste Électronique Pro',
    NOW() - INTERVAL '3 days',
    CURRENT_DATE + INTERVAL '1 day',
    'en_transit',
    450.00,
    '[{"sku":"ECRAN-15-001","nom":"Écran LCD 15 pouces","quantite":5,"prix_unitaire":85.00},{"sku":"BAT-UNIV-002","nom":"Batterie universelle","quantite":3,"prix_unitaire":15.00}]'::jsonb,
    'Colis UPS - Tracking: 1Z9999999999999999'
  ),

-- Colis en retard (prévu hier)
  (
    'CMD-2025-002',
    'Fournisseur Pièces Détachées',
    NOW() - INTERVAL '7 days',
    CURRENT_DATE - INTERVAL '1 day',
    'en_retard',
    125.50,
    '[{"sku":"NAPPE-KEY-001","nom":"Nappe clavier MacBook","quantite":2,"prix_unitaire":45.00},{"sku":"CHARG-USB-C","nom":"Chargeur USB-C 65W","quantite":1,"prix_unitaire":35.50}]'::jsonb,
    '⚠️ Retard fournisseur - Relance effectuée'
  ),

-- Colis en attente (dans 3 jours)
  (
    'CMD-2025-003',
    'Stock Pro France',
    NOW() - INTERVAL '2 days',
    CURRENT_DATE + INTERVAL '3 days',
    'en_attente',
    890.00,
    '[{"sku":"PHONE-SCREEN-PACK","nom":"Pack 10 écrans iPhone 13","quantite":1,"prix_unitaire":890.00}]'::jsonb,
    'Commande groupée mensuelle'
  ),

-- Colis livré (aujourd'hui)
  (
    'CMD-2025-004',
    'Express Parts',
    NOW() - INTERVAL '5 days',
    CURRENT_DATE,
    'livre',
    320.00,
    '[{"sku":"TOOL-KIT-PRO","nom":"Kit outils réparation","quantite":2,"prix_unitaire":120.00},{"sku":"CLEAN-SPRAY","nom":"Spray nettoyage contacts","quantite":4,"prix_unitaire":20.00}]'::jsonb,
    '✅ Livré ce matin 09:15 - Signature reçue'
  ),

-- Colis urgent (arrive aujourd'hui)
  (
    'CMD-2025-005',
    'SAV Express 24h',
    NOW() - INTERVAL '1 day',
    CURRENT_DATE,
    'en_transit',
    78.00,
    '[{"sku":"CAM-FRONT-IP12","nom":"Caméra avant iPhone 12","quantite":1,"prix_unitaire":78.00}]'::jsonb,
    '🚨 URGENT - Client attend pour RDV 14h'
  );

DO $$
BEGIN
  RAISE NOTICE '✅ 5 stock_commandes insérées';
  RAISE NOTICE '';
END $$;

-- =====================================
-- 2. ANNONCES (LeBonCoin, Facebook, Instagram)
-- =====================================

DO $$
BEGIN
  RAISE NOTICE '📢 Insertion annonces...';
END $$;

-- Annonce expire dans 2 jours (URGENT)
INSERT INTO annonces (
  plateforme,
  titre,
  description,
  prix,
  categorie,
  date_publication,
  date_expiration,
  statut,
  url,
  vues,
  messages_recus
) VALUES
  (
    'LeBonCoin',
    'iPhone 15 Pro Max 256GB - État neuf',
    'iPhone 15 Pro Max 256GB Titane Naturel, débloqué tout opérateur. Acheté il y a 3 mois, état impeccable, boîte + accessoires originaux. Garantie Apple jusqu''à Janvier 2026.',
    999.00,
    'Téléphonie',
    NOW() - INTERVAL '28 days',
    NOW() + INTERVAL '2 days',
    'active',
    'https://www.leboncoin.fr/ad/2512345678',
    287,
    12
  ),

-- Annonce expire dans 5 jours
  (
    'Facebook',
    'MacBook Pro M3 14" 16GB RAM',
    'MacBook Pro M3 14 pouces, 16GB RAM, 512GB SSD. Excellent état, très peu servi (bureau uniquement). Vente cause achat modèle supérieur.',
    1499.00,
    'Informatique',
    NOW() - INTERVAL '25 days',
    NOW() + INTERVAL '5 days',
    'active',
    'https://www.facebook.com/marketplace/item/987654321',
    156,
    8
  ),

-- Annonce expire dans 1 jour (TRÈS URGENT)
  (
    'Instagram',
    'Nintendo Switch OLED + 5 jeux',
    'Console Nintendo Switch OLED blanc + manette Pro + 5 jeux (Zelda, Mario Kart, Animal Crossing, Splatoon, Pokemon). État comme neuf, utilisée 10h max.',
    299.00,
    'Jeux vidéo',
    NOW() - INTERVAL '29 days',
    NOW() + INTERVAL '1 day',
    'active',
    'https://www.instagram.com/p/ABC123456/',
    423,
    19
  ),

-- Annonce expire dans 10 jours
  (
    'LeBonCoin',
    'PC Gamer complet - RTX 4070',
    'PC Gaming assemblé : i7-13700K, RTX 4070 12GB, 32GB DDR5, SSD 1TB NVMe, Watercooling. Écran 27" 165Hz inclus. Performances maximales, silencieux.',
    1799.00,
    'Informatique',
    NOW() - INTERVAL '20 days',
    NOW() + INTERVAL '10 days',
    'active',
    'https://www.leboncoin.fr/ad/2598765432',
    512,
    24
  ),

-- Annonce expirée (à renouveler)
  (
    'Facebook',
    'iPad Air 5 256GB WiFi + Cellular',
    'iPad Air 5ème génération 256GB WiFi + Cellular. Écran Liquid Retina 10.9", puce M1. Avec Smart Cover Apple et Apple Pencil 2. Parfait état.',
    499.00,
    'Tablettes',
    NOW() - INTERVAL '35 days',
    NOW() - INTERVAL '5 days',
    'expiree',
    'https://www.facebook.com/marketplace/item/456789123',
    89,
    3
  );

DO $$
BEGIN
  RAISE NOTICE '✅ 5 annonces insérées';
  RAISE NOTICE '';
END $$;

-- =====================================
-- 3. ENREGISTREMENTS APPELS (call_recordings)
-- =====================================

DO $$
BEGIN
  RAISE NOTICE '📞 Insertion call_recordings...';
END $$;

-- Appels d'aujourd'hui
INSERT INTO call_recordings (
  phone_number,
  direction,
  duration_seconds,
  audio_url,
  recording_mode,
  transcription,
  summary,
  is_new_client,
  created_at
) VALUES
  (
    '+33612345678',
    'incoming',
    185,
    'https://wxkxxikbnmhljwnhxgot.supabase.co/storage/v1/object/public/calls/call_001.mp3',
    'speaker',
    'Client : Bonjour, j''ai un problème avec mon iPhone, l''écran ne s''allume plus. Assistant : Bonjour ! Je comprends, c''est très ennuyeux. Avez-vous essayé de forcer le redémarrage ? Client : Oui j''ai essayé mais rien ne se passe. Assistant : D''accord, il faudra probablement changer l''écran. Je peux vous proposer un RDV demain 14h ? Client : Parfait, je confirme. Assistant : Super ! À demain alors.',
    'Client a un iPhone avec écran HS. Force restart testé sans succès. RDV programmé demain 14h pour remplacement écran.',
    false,
    NOW() - INTERVAL '2 hours'
  ),

  (
    '+33698765432',
    'outgoing',
    92,
    'https://wxkxxikbnmhljwnhxgot.supabase.co/storage/v1/object/public/calls/call_002.mp3',
    'speaker',
    'Assistant : Bonjour Madame Dupont, je vous appelle pour confirmer votre RDV de demain 10h. Client : Ah oui merci ! Toujours bon pour moi. Assistant : Parfait, à demain !',
    'Confirmation RDV Mme Dupont demain 10h. Client confirme sa présence.',
    false,
    NOW() - INTERVAL '4 hours'
  ),

-- Appels d'hier
  (
    '+33787654321',
    'incoming',
    245,
    'https://wxkxxikbnmhljwnhxgot.supabase.co/storage/v1/object/public/calls/call_003.mp3',
    'accessibility',
    'Client : Bonjour, je cherche quelqu''un pour réparer ma PS5 qui ne lit plus les disques. Assistant : Bonjour ! Oui je peux m''en occuper. C''est souvent le lecteur Blu-ray à changer. Vous êtes sur quelle ville ? Client : Je suis sur Lyon 3ème. Assistant : Parfait, je suis dans le secteur. Je peux passer la chercher jeudi si vous voulez ? Client : Jeudi après-midi ça m''arrange. Assistant : OK je note, je vous rappelle jeudi matin pour confirmer l''heure.',
    'Nouveau client Lyon 3 - PS5 ne lit plus disques. Diagnostic lecteur Blu-ray HS. Récupération prévue jeudi PM - rappel jeudi matin.',
    true,
    NOW() - INTERVAL '1 day' - INTERVAL '3 hours'
  ),

  (
    '+33656789012',
    'incoming',
    67,
    'https://wxkxxikbnmhljwnhxgot.supabase.co/storage/v1/object/public/calls/call_004.mp3',
    'speaker',
    'Client : Salut, j''ai reçu ton SMS, la pièce est arrivée ? Assistant : Oui elle vient d''arriver ce matin ! Je peux te la poser cet aprèm si tu veux. Client : Top, je passe vers 15h. Assistant : Nickel à tout à l''heure !',
    'Client régulier - Pièce commandée arrivée ce matin. Installation prévue 15h aujourd''hui.',
    false,
    NOW() - INTERVAL '1 day' - INTERVAL '6 hours'
  );

DO $$
BEGIN
  RAISE NOTICE '✅ 4 call_recordings insérés';
  RAISE NOTICE '';
END $$;

-- =====================================
-- 4. SMS LEARNING (apprentissage IA)
-- =====================================

DO $$
BEGIN
  RAISE NOTICE '💬 Insertion sms_learning...';
END $$;

INSERT INTO sms_learning (
  original_response,
  modified_response,
  intent,
  phone_number,
  was_accepted,
  created_at
) VALUES
  (
    'Bonjour ! Merci pour votre message concernant la réparation iPhone. Je peux vous proposer un rendez-vous demain à 14h. Confirmez-vous ?',
    'Hello ! Dispo demain 14h pour ton iPhone. OK pour toi ?',
    'rdv',
    '+33612345678',
    true,
    NOW() - INTERVAL '5 days'
  ),

  (
    'Bonjour, votre commande de pièce détachée est bien arrivée. Vous pouvez passer la récupérer quand vous voulez. Cordialement.',
    'Salut ! Ta pièce est arrivée, tu peux passer qd tu veux 👍',
    'notification',
    '+33698765432',
    true,
    NOW() - INTERVAL '3 days'
  ),

  (
    'Bonjour, je suis désolé mais je ne pourrai pas effectuer cette réparation. Je vous suggère de contacter un service agréé. Cordialement.',
    'Désolé, cette réparation est trop complexe pour moi. Je te conseille le SAV officiel.',
    'refus',
    '+33787654321',
    true,
    NOW() - INTERVAL '7 days'
  ),

  (
    'Bonjour ! Merci pour votre demande de devis. Pour un remplacement d''écran iPhone 13, c''est 120€ pièce + main d''oeuvre. Délai 2h.',
    'Salut ! Écran iPhone 13 = 120€ tout compris, je te le fais en 2h max.',
    'devis',
    '+33656789012',
    true,
    NOW() - INTERVAL '2 days'
  ),

  (
    'Message reçu, je vous rappelle dans la journée pour en discuter.',
    'OK reçu, je te call dans la journée !',
    'confirmation',
    '+33623456789',
    true,
    NOW() - INTERVAL '1 day'
  );

DO $$
BEGIN
  RAISE NOTICE '✅ 5 sms_learning insérés';
  RAISE NOTICE '';
END $$;

-- =====================================
-- 5. VÉRIFICATIONS FINALES
-- =====================================

DO $$
DECLARE
  count_commandes INT;
  count_annonces INT;
  count_calls INT;
  count_sms INT;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '🔍 VÉRIFICATIONS FINALES';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '';

  -- Compter insertions
  SELECT COUNT(*) INTO count_commandes FROM stock_commandes;
  SELECT COUNT(*) INTO count_annonces FROM annonces;
  SELECT COUNT(*) INTO count_calls FROM call_recordings;
  SELECT COUNT(*) INTO count_sms FROM sms_learning;

  RAISE NOTICE '📦 stock_commandes : % lignes', count_commandes;
  RAISE NOTICE '📢 annonces : % lignes', count_annonces;
  RAISE NOTICE '📞 call_recordings : % lignes', count_calls;
  RAISE NOTICE '💬 sms_learning : % lignes', count_sms;
  RAISE NOTICE '';

  -- Vérifier données dashboard
  RAISE NOTICE '🎯 VÉRIFICATIONS DASHBOARD:';
  RAISE NOTICE '';

  -- Colis attendus aujourd''hui
  RAISE NOTICE '📦 Colis attendus aujourd''hui : %',
    (SELECT COUNT(*) FROM stock_commandes WHERE date_prevue = CURRENT_DATE AND statut IN ('en_transit', 'en_attente'));

  -- Colis en retard
  RAISE NOTICE '⚠️  Colis en retard : %',
    (SELECT COUNT(*) FROM stock_commandes WHERE date_prevue < CURRENT_DATE AND statut NOT IN ('livre', 'annule'));

  -- Annonces à renouveler (< 7 jours)
  RAISE NOTICE '📢 Annonces à renouveler (< 7j) : %',
    (SELECT COUNT(*) FROM annonces WHERE date_expiration < NOW() + INTERVAL '7 days' AND statut = 'active');

  -- Annonces urgentes (≤ 2 jours)
  RAISE NOTICE '🚨 Annonces URGENTES (≤ 2j) : %',
    (SELECT COUNT(*) FROM annonces WHERE date_expiration <= NOW() + INTERVAL '2 days' AND statut = 'active');

  -- Appels aujourd'hui
  RAISE NOTICE '📞 Appels enregistrés aujourd''hui : %',
    (SELECT COUNT(*) FROM call_recordings WHERE DATE(created_at) = CURRENT_DATE);

  -- Nouveaux clients (appels)
  RAISE NOTICE '🆕 Nouveaux clients (via appels) : %',
    (SELECT COUNT(*) FROM call_recordings WHERE is_new_client = true);

  RAISE NOTICE '';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '✅ DONNÉES TEST INSÉRÉES AVEC SUCCÈS !';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Le dashboard devrait maintenant afficher :';
  RAISE NOTICE '   • Colis attendus/en retard';
  RAISE NOTICE '   • Annonces à renouveler (dont urgentes)';
  RAISE NOTICE '   • Statistiques appels + nouveaux clients';
  RAISE NOTICE '   • Patterns SMS appris';
  RAISE NOTICE '';
  RAISE NOTICE '🚀 Prochaine étape : Tester l''app !';
  RAISE NOTICE '';

END $$;

COMMIT;

-- =====================================
-- 📊 REQUÊTES UTILES POST-INSERTION
-- =====================================

-- Voir toutes les commandes avec statut
-- SELECT reference, fournisseur, date_prevue, statut, montant FROM stock_commandes ORDER BY date_prevue;

-- Voir annonces triées par urgence
-- SELECT titre, plateforme, date_expiration, EXTRACT(DAY FROM date_expiration - NOW()) as jours_restants, vues, messages_recus FROM annonces WHERE statut = 'active' ORDER BY date_expiration;

-- Voir appels du jour
-- SELECT phone_number, direction, duration_seconds, summary, is_new_client FROM call_recordings WHERE DATE(created_at) = CURRENT_DATE ORDER BY created_at DESC;

-- Voir patterns SMS appris
-- SELECT intent, COUNT(*) as nombre, AVG(CASE WHEN was_accepted THEN 1 ELSE 0 END)::NUMERIC(3,2) as taux_acceptation FROM sms_learning GROUP BY intent ORDER BY nombre DESC;
