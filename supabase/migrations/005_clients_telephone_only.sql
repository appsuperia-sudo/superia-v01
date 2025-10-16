-- =====================================
-- MIGRATION: Clients avec téléphone uniquement
-- Nom et prénom deviennent optionnels
-- Date: 2025-10-08
-- =====================================

-- Rendre nom et prénom optionnels (NULL autorisé)
ALTER TABLE clients
  ALTER COLUMN nom DROP NOT NULL,
  ALTER COLUMN prenom DROP NOT NULL;

-- Ajouter contrainte: au moins UN champ renseigné (nom OU téléphone)
ALTER TABLE clients
  ADD CONSTRAINT clients_min_info CHECK (
    nom IS NOT NULL OR
    telephone IS NOT NULL OR
    telephone_mobile IS NOT NULL
  );

-- Modifier trigger pour gérer clients sans nom
CREATE OR REPLACE FUNCTION trigger_auto_reference_com()
RETURNS TRIGGER AS $$
DECLARE
  nouvelle_ref TEXT;
  client_name TEXT;
BEGIN
  -- Vérifier que le client n'a pas déjà de références
  IF NEW.references_com IS NULL OR array_length(NEW.references_com, 1) = 0 THEN
    -- Générer référence COM
    nouvelle_ref := generer_reference_com();

    -- Ajouter au tableau references_com
    NEW.references_com := ARRAY[nouvelle_ref];

    -- Déterminer nom pour log (téléphone si pas de nom)
    IF NEW.nom IS NOT NULL THEN
      client_name := NEW.nom;
    ELSIF NEW.telephone IS NOT NULL THEN
      client_name := NEW.telephone;
    ELSIF NEW.telephone_mobile IS NOT NULL THEN
      client_name := NEW.telephone_mobile;
    ELSE
      client_name := 'Client anonyme';
    END IF;

    -- Log
    RAISE NOTICE '✅ Référence % assignée au nouveau client: %', nouvelle_ref, client_name;
  ELSE
    RAISE NOTICE 'ℹ️  Client créé avec références existantes: %', NEW.references_com;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Commentaire
COMMENT ON TABLE clients IS 'Table clients - Téléphone obligatoire, nom/prénom optionnels';

-- =====================================
-- VÉRIFICATION
-- =====================================

DO $$
BEGIN
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '✅ MIGRATION TERMINÉE';
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE 'Clients peuvent maintenant être créés avec:';
  RAISE NOTICE '  - Téléphone uniquement (nom/prénom optionnels)';
  RAISE NOTICE '  - Référence COM auto-générée';
  RAISE NOTICE '';
  RAISE NOTICE 'Exemple:';
  RAISE NOTICE '  INSERT INTO clients (telephone)';
  RAISE NOTICE '  VALUES (''0612345678'');';
  RAISE NOTICE '  → Référence COM auto + nom NULL';
  RAISE NOTICE '═══════════════════════════════════════';
END $$;
