-- 🔐 SUPERIA COM2000 - Activation RLS avec authentification
-- Exécute ce script pour sécuriser l'accès aux données

-- =====================================
-- SUPPRIMER LES ANCIENNES POLICIES
-- =====================================

DROP POLICY IF EXISTS "Allow public access" ON clients;
DROP POLICY IF EXISTS "Allow public access" ON vehicules;
DROP POLICY IF EXISTS "Allow public access" ON interventions;
DROP POLICY IF EXISTS "Allow public access" ON pieces;
DROP POLICY IF EXISTS "Allow public access" ON factures;
DROP POLICY IF EXISTS "Allow public access" ON rendez_vous;
DROP POLICY IF EXISTS "Allow public access" ON communications;
DROP POLICY IF EXISTS "Allow public access" ON templates_messages;

-- =====================================
-- ACTIVER RLS SUR TOUTES LES TABLES
-- =====================================

ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicules ENABLE ROW LEVEL SECURITY;
ALTER TABLE interventions ENABLE ROW LEVEL SECURITY;
ALTER TABLE pieces ENABLE ROW LEVEL SECURITY;
ALTER TABLE factures ENABLE ROW LEVEL SECURITY;
ALTER TABLE rendez_vous ENABLE ROW LEVEL SECURITY;
ALTER TABLE communications ENABLE ROW LEVEL SECURITY;
ALTER TABLE templates_messages ENABLE ROW LEVEL SECURITY;

-- =====================================
-- POLICIES AUTHENTIFIÉES
-- =====================================

-- Clients : utilisateurs authentifiés seulement
CREATE POLICY "Authenticated users - full access clients"
ON clients FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- Véhicules
CREATE POLICY "Authenticated users - full access vehicules"
ON vehicules FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- Interventions
CREATE POLICY "Authenticated users - full access interventions"
ON interventions FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- Pièces
CREATE POLICY "Authenticated users - full access pieces"
ON pieces FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- Factures
CREATE POLICY "Authenticated users - full access factures"
ON factures FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- Rendez-vous
CREATE POLICY "Authenticated users - full access rendez_vous"
ON rendez_vous FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- Communications
CREATE POLICY "Authenticated users - full access communications"
ON communications FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- Templates messages
CREATE POLICY "Authenticated users - full access templates"
ON templates_messages FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- =====================================
-- VÉRIFICATION
-- =====================================

-- Vérifier que RLS est activé
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
AND tablename IN ('clients', 'interventions', 'factures', 'pieces');

-- Vérifier les policies
SELECT schemaname, tablename, policyname, roles, cmd
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- Message de confirmation
DO $$
BEGIN
  RAISE NOTICE '✅ RLS activé avec authentification sur toutes les tables';
  RAISE NOTICE '🔒 Seuls les utilisateurs authentifiés peuvent accéder aux données';
END $$;
