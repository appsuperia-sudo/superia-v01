-- 🔄 MIGRATION INTERLOCUTEURS MULTIPLES
-- Permet de gérer plusieurs contacts/interlocuteurs par client
-- Répond au besoin: différencier nom contact téléphone VS nom réel client/entreprise

-- =====================================
-- TABLE INTERLOCUTEURS
-- =====================================
CREATE TABLE IF NOT EXISTS interlocuteurs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,

    -- Informations interlocuteur
    nom VARCHAR(255) NOT NULL,
    prenom VARCHAR(255),
    relation VARCHAR(50) CHECK (relation IN (
        'principal',     -- Contact principal
        'conjoint',      -- Conjoint(e)
        'famille',       -- Membre de la famille
        'ami',           -- Ami
        'collaborateur', -- Collaborateur entreprise
        'autre'          -- Autre relation
    )) DEFAULT 'principal',

    -- Coordonnées
    telephone VARCHAR(20),
    email VARCHAR(255),

    -- Préférences communication
    preference_contact VARCHAR(20) CHECK (preference_contact IN ('sms', 'appel', 'email', 'whatsapp')) DEFAULT 'sms',
    langue_preferee VARCHAR(10) DEFAULT 'fr',

    -- Metadata
    notes TEXT,
    est_principal BOOLEAN DEFAULT false,
    actif BOOLEAN DEFAULT true,

    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Index pour performances
CREATE INDEX idx_interlocuteurs_client_id ON interlocuteurs(client_id);
CREATE INDEX idx_interlocuteurs_telephone ON interlocuteurs(telephone);
CREATE INDEX idx_interlocuteurs_principal ON interlocuteurs(client_id, est_principal) WHERE est_principal = true;

-- =====================================
-- TRIGGER: Assurer un seul interlocuteur principal
-- =====================================
CREATE OR REPLACE FUNCTION ensure_single_principal()
RETURNS TRIGGER AS $$
BEGIN
    -- Si on définit un nouveau principal, désactiver les autres
    IF NEW.est_principal = true THEN
        UPDATE interlocuteurs
        SET est_principal = false
        WHERE client_id = NEW.client_id
        AND id != NEW.id
        AND est_principal = true;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_single_principal
BEFORE INSERT OR UPDATE ON interlocuteurs
FOR EACH ROW
EXECUTE FUNCTION ensure_single_principal();

-- =====================================
-- TRIGGER: Auto-update updated_at
-- =====================================
CREATE OR REPLACE FUNCTION update_interlocuteurs_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_interlocuteurs_updated_at
BEFORE UPDATE ON interlocuteurs
FOR EACH ROW
EXECUTE FUNCTION update_interlocuteurs_updated_at();

-- =====================================
-- MODIFICATION TABLE CLIENTS
-- =====================================
-- Ajout champs pour distinction nom contact / nom réel

-- Renommer 'nom' en 'nom_affichage' (nom affiché partout dans l'app)
ALTER TABLE clients RENAME COLUMN nom TO nom_affichage;

-- Ajouter nouveaux champs
ALTER TABLE clients ADD COLUMN IF NOT EXISTS nom_entreprise VARCHAR(255);
ALTER TABLE clients ADD COLUMN IF NOT EXISTS forme_juridique VARCHAR(50);
ALTER TABLE clients ADD COLUMN IF NOT EXISTS siret VARCHAR(14);

-- Ajouter commentaires pour clarté
COMMENT ON COLUMN clients.nom_affichage IS 'Nom d''affichage principal (peut être nom entreprise ou nom contact principal)';
COMMENT ON COLUMN clients.nom_entreprise IS 'Nom de l''entreprise si client professionnel';
COMMENT ON COLUMN clients.prenom IS 'Prénom du contact principal';
COMMENT ON COLUMN clients.telephone IS 'Téléphone principal (du contact enregistré dans le téléphone)';

-- =====================================
-- VUE: Clients avec interlocuteur principal
-- =====================================
CREATE OR REPLACE VIEW v_clients_avec_principal AS
SELECT
    c.*,
    i.id as interlocuteur_principal_id,
    i.nom as interlocuteur_nom,
    i.prenom as interlocuteur_prenom,
    i.telephone as interlocuteur_telephone,
    i.email as interlocuteur_email,
    i.relation as interlocuteur_relation,
    (
        SELECT COUNT(*)
        FROM interlocuteurs
        WHERE client_id = c.id AND actif = true
    ) as nb_interlocuteurs
FROM clients c
LEFT JOIN interlocuteurs i ON c.id = i.client_id AND i.est_principal = true;

-- =====================================
-- FONCTION: Migrer données existantes
-- =====================================
CREATE OR REPLACE FUNCTION migrer_interlocuteurs_existants()
RETURNS void AS $$
DECLARE
    client_record RECORD;
    interlocuteur_id UUID;
BEGIN
    -- Pour chaque client existant, créer un interlocuteur principal
    FOR client_record IN
        SELECT
            id,
            nom_affichage,
            prenom,
            telephone,
            email
        FROM clients
        WHERE NOT EXISTS (
            SELECT 1 FROM interlocuteurs WHERE client_id = clients.id
        )
    LOOP
        -- Créer interlocuteur principal avec les données actuelles
        INSERT INTO interlocuteurs (
            client_id,
            nom,
            prenom,
            telephone,
            email,
            relation,
            est_principal,
            actif
        ) VALUES (
            client_record.id,
            COALESCE(client_record.nom_affichage, 'Client'),
            client_record.prenom,
            client_record.telephone,
            client_record.email,
            'principal',
            true,
            true
        );

        RAISE NOTICE 'Interlocuteur créé pour client %', client_record.id;
    END LOOP;

    RAISE NOTICE 'Migration terminée: % interlocuteurs créés',
        (SELECT COUNT(*) FROM interlocuteurs);
END;
$$ LANGUAGE plpgsql;

-- =====================================
-- FONCTION: Obtenir contact principal
-- =====================================
CREATE OR REPLACE FUNCTION get_contact_principal(p_client_id UUID)
RETURNS TABLE (
    nom VARCHAR,
    prenom VARCHAR,
    telephone VARCHAR,
    email VARCHAR,
    nom_complet VARCHAR
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        i.nom,
        i.prenom,
        i.telephone,
        i.email,
        CONCAT(i.prenom, ' ', i.nom) as nom_complet
    FROM interlocuteurs i
    WHERE i.client_id = p_client_id
    AND i.est_principal = true
    AND i.actif = true
    LIMIT 1;
END;
$$ LANGUAGE plpgsql;

-- =====================================
-- RLS (Row Level Security)
-- =====================================
ALTER TABLE interlocuteurs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Utilisateurs authentifiés peuvent voir interlocuteurs"
ON interlocuteurs
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Utilisateurs authentifiés peuvent créer interlocuteurs"
ON interlocuteurs
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Utilisateurs authentifiés peuvent modifier interlocuteurs"
ON interlocuteurs
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Utilisateurs authentifiés peuvent supprimer interlocuteurs"
ON interlocuteurs
FOR DELETE
TO authenticated
USING (true);

-- =====================================
-- EXÉCUTION MIGRATION
-- =====================================
-- Lancer la migration des données existantes
SELECT migrer_interlocuteurs_existants();

-- =====================================
-- VÉRIFICATIONS POST-MIGRATION
-- =====================================
-- Vérifier que chaque client a au moins un interlocuteur
DO $$
DECLARE
    clients_sans_interlocuteur INTEGER;
BEGIN
    SELECT COUNT(*) INTO clients_sans_interlocuteur
    FROM clients c
    WHERE NOT EXISTS (
        SELECT 1 FROM interlocuteurs i WHERE i.client_id = c.id
    );

    IF clients_sans_interlocuteur > 0 THEN
        RAISE WARNING 'ATTENTION: % clients sans interlocuteur!', clients_sans_interlocuteur;
    ELSE
        RAISE NOTICE '✅ Tous les clients ont au moins un interlocuteur';
    END IF;
END $$;

-- Statistiques post-migration
SELECT
    'Migration completée' as statut,
    (SELECT COUNT(*) FROM clients) as total_clients,
    (SELECT COUNT(*) FROM interlocuteurs) as total_interlocuteurs,
    (SELECT COUNT(*) FROM interlocuteurs WHERE est_principal = true) as interlocuteurs_principaux,
    (SELECT AVG(cnt) FROM (
        SELECT COUNT(*) as cnt
        FROM interlocuteurs
        GROUP BY client_id
    ) subq) as moyenne_interlocuteurs_par_client;

-- =====================================
-- EXEMPLES D'UTILISATION
-- =====================================
/*
-- Exemple 1: Ajouter un interlocuteur secondaire
INSERT INTO interlocuteurs (
    client_id,
    nom,
    prenom,
    telephone,
    email,
    relation,
    est_principal
) VALUES (
    'uuid-client-id',
    'Dupont',
    'Marie',
    '+33612345679',
    'marie.dupont@email.com',
    'conjoint',
    false
);

-- Exemple 2: Obtenir tous les interlocuteurs d'un client
SELECT * FROM interlocuteurs
WHERE client_id = 'uuid-client-id'
AND actif = true
ORDER BY est_principal DESC, created_at ASC;

-- Exemple 3: Obtenir le contact principal
SELECT * FROM get_contact_principal('uuid-client-id');

-- Exemple 4: Changer l'interlocuteur principal
UPDATE interlocuteurs
SET est_principal = true
WHERE id = 'uuid-nouvel-interlocuteur-principal-id';
-- Le trigger désactivera automatiquement les autres

-- Exemple 5: Rechercher clients par nom d'interlocuteur
SELECT DISTINCT c.*
FROM clients c
INNER JOIN interlocuteurs i ON c.id = i.client_id
WHERE i.nom ILIKE '%Dupont%'
AND i.actif = true;
*/

-- =====================================
-- NOTES IMPORTANTES
-- =====================================
/*
🔑 CONCEPTS CLÉS:

1. CLIENTS vs INTERLOCUTEURS:
   - Un CLIENT = une entité (personne ou entreprise)
   - Un INTERLOCUTEUR = une personne de contact pour ce client
   - 1 client peut avoir N interlocuteurs

2. NOM D'AFFICHAGE:
   - clients.nom_affichage = nom affiché dans l'app
   - Peut être: nom entreprise OU nom contact principal

3. CONTACT TÉLÉPHONE:
   - clients.telephone = numéro enregistré dans le téléphone
   - Ce numéro peut correspondre à un interlocuteur secondaire
   - Les SMS utilisent le téléphone de l'interlocuteur principal

4. INTERLOCUTEUR PRINCIPAL:
   - Exactement 1 par client (garanti par trigger)
   - C'est le contact par défaut pour SMS, appels, etc.
   - Ses infos sont utilisées pour les salutations ("Bonjour Jean")

5. CAS D'USAGE:
   - Entreprise: nom_entreprise="Garage Auto Plus", interlocuteurs={Patron, Secrétaire}
   - Famille: nom_affichage="Famille Martin", interlocuteurs={Papa, Maman, Fils}
   - Ami: nom_affichage="Paul", interlocuteurs={Paul, Sa femme}

📊 IMPACT SUR L'APPLICATION:
   - Les SMS utiliseront: "Bonjour {interlocuteur_principal.prenom}"
   - Plus de confusion "Bonjour COM 3804" ou "Bonjour 0612345678"
   - Possible d'avoir plusieurs contacts pour même prestation
*/
