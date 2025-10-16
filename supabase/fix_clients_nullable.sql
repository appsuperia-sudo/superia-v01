-- 🔧 SUPERIA COM2000 - Rendre nom/prenom nullable pour import clients SMS
-- Les clients extraits des SMS n'ont souvent que des téléphones

ALTER TABLE clients
  ALTER COLUMN nom DROP NOT NULL,
  ALTER COLUMN prenom DROP NOT NULL;

-- Vérification
SELECT column_name, is_nullable, data_type
FROM information_schema.columns
WHERE table_name = 'clients'
AND column_name IN ('nom', 'prenom', 'telephone')
ORDER BY ordinal_position;

-- ✅ Maintenant tu peux importer tes 1935 clients sans erreur
