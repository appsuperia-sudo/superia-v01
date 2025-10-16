-- 🧹 SUPERIA COM2000 - Nettoyage complet base de données
-- Exécute CE fichier AVANT schema.sql si tu as des erreurs

-- Supprimer les vues
DROP VIEW IF EXISTS clients_stats CASCADE;
DROP VIEW IF EXISTS interventions_enrichies CASCADE;

-- Supprimer les tables (CASCADE supprime aussi les dépendances)
DROP TABLE IF EXISTS intervention_pieces CASCADE;
DROP TABLE IF EXISTS communications CASCADE;
DROP TABLE IF EXISTS rendez_vous CASCADE;
DROP TABLE IF EXISTS factures CASCADE;
DROP TABLE IF EXISTS interventions CASCADE;
DROP TABLE IF EXISTS pieces CASCADE;
DROP TABLE IF EXISTS vehicules CASCADE;
DROP TABLE IF EXISTS templates_messages CASCADE;
DROP TABLE IF EXISTS clients CASCADE;
DROP TABLE IF EXISTS codes_metier CASCADE;

-- Supprimer la fonction trigger
DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;

-- Message de confirmation
DO $$
BEGIN
  RAISE NOTICE '✅ Base de données nettoyée - Prêt pour schema.sql';
END $$;
