-- 🗑️ SUPERIA COM2000 - Vider table clients pour réimport
-- Exécute ce script avant de réimporter les clients corrigés

-- Supprimer tous les clients existants
DELETE FROM clients;

-- Réinitialiser l'auto-increment (si besoin)
-- ALTER SEQUENCE clients_id_seq RESTART WITH 1;

-- Vérification
SELECT COUNT(*) as nb_clients FROM clients;

-- ✅ Table clients vide, prête pour le nouvel import
