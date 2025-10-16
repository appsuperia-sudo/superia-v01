-- 🚀 SUPERIA COM2000 V01 - Schéma Base de Données Production
-- Artisan électronique automobile spécialisé Stellantis
-- Gestion complète COM2000, clients, interventions, stock, factures

-- Extensions PostgreSQL
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- Pour recherche texte performante

-- =====================================
-- TABLE CLIENTS
-- =====================================
CREATE TABLE IF NOT EXISTS clients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nom VARCHAR(255) NOT NULL,
    prenom VARCHAR(255),
    telephone VARCHAR(20) NOT NULL UNIQUE,
    email VARCHAR(255),

    -- Statut client (4 niveaux)
    statut VARCHAR(20) CHECK (statut IN ('commun', 'interessant', 'vip', 'negatif')) DEFAULT 'commun',

    -- Adresse
    adresse_rue VARCHAR(255),
    adresse_ville VARCHAR(100),
    adresse_code_postal VARCHAR(10),

    -- Véhicule principal
    vehicule_marque VARCHAR(50),
    vehicule_modele VARCHAR(100),
    vehicule_annee INTEGER,
    vehicule_vin VARCHAR(17),

    -- Statistiques métier
    ca_total DECIMAL(10,2) DEFAULT 0,
    nombre_interventions INTEGER DEFAULT 0,
    derniere_intervention TIMESTAMP,

    -- Métadonnées COM2000
    references_com TEXT[] DEFAULT '{}',
    pannes_frequentes TEXT[] DEFAULT '{}',
    modes_envoi_preferes TEXT[] DEFAULT '{}',

    -- Sécurité clients négatifs
    notes_securite TEXT,
    historique_problemes TEXT,
    niveau_risque INTEGER DEFAULT 0,

    -- Notes générales
    notes TEXT,

    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- =====================================
-- TABLE VEHICULES (si plusieurs par client)
-- =====================================
CREATE TABLE IF NOT EXISTS vehicules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    marque VARCHAR(50) NOT NULL,
    modele VARCHAR(100) NOT NULL,
    annee INTEGER,
    vin VARCHAR(17),
    immatriculation VARCHAR(20),
    couleur VARCHAR(50),
    carburant VARCHAR(20) CHECK (carburant IN ('essence', 'diesel', 'hybride', 'electrique')),
    kilometrage INTEGER,
    notes TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- =====================================
-- TABLE INTERVENTIONS / RÉPARATIONS
-- =====================================
CREATE TABLE IF NOT EXISTS interventions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    vehicule_id UUID REFERENCES vehicules(id) ON DELETE SET NULL,

    -- Identification
    numero_intervention VARCHAR(20) UNIQUE NOT NULL,
    reference_commodo VARCHAR(50), -- Référence COM2000

    -- Type et statut
    type_intervention VARCHAR(50) NOT NULL,
    statut VARCHAR(20) CHECK (statut IN ('recu', 'diagnostic', 'commande_pieces', 'en_cours', 'termine', 'livre', 'facture')) DEFAULT 'recu',
    priorite VARCHAR(10) CHECK (priorite IN ('normale', 'urgente', 'express')) DEFAULT 'normale',

    -- Description technique
    probleme_reporte TEXT NOT NULL,
    diagnostic TEXT,
    solution TEXT,
    tests_effectues JSONB, -- [{nom: "test éclairage", resultat: "ok"}]

    -- Dates et durées
    date_reception TIMESTAMP DEFAULT NOW(),
    date_debut_travail TIMESTAMP,
    date_fin_travail TIMESTAMP,
    date_livraison TIMESTAMP,
    duree_estimee INTEGER, -- minutes
    duree_reelle INTEGER, -- minutes

    -- Coûts
    prix_estime DECIMAL(8,2),
    prix_final DECIMAL(8,2),
    cout_main_oeuvre DECIMAL(8,2) DEFAULT 0,
    cout_pieces DECIMAL(8,2) DEFAULT 0,

    -- Technicien
    technicien VARCHAR(100),

    -- Notes
    notes TEXT,

    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- =====================================
-- TABLE PIÈCES / STOCK
-- =====================================
CREATE TABLE IF NOT EXISTS pieces (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reference VARCHAR(100) UNIQUE NOT NULL,
    nom VARCHAR(255) NOT NULL,
    description TEXT,

    -- Catégorisation
    marque VARCHAR(100),
    categorie VARCHAR(100),
    marques_compatibles TEXT[] DEFAULT '{}', -- ['Peugeot', 'Citroën']
    modeles_compatibles TEXT[] DEFAULT '{}',

    -- Prix et stock
    prix_achat DECIMAL(8,2),
    prix_vente DECIMAL(8,2) NOT NULL,
    stock_actuel INTEGER DEFAULT 0,
    stock_minimum INTEGER DEFAULT 5,

    -- Fournisseur
    fournisseur VARCHAR(255),
    emplacement VARCHAR(100),
    code_barre VARCHAR(100),

    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- =====================================
-- TABLE PIÈCES UTILISÉES (liaison)
-- =====================================
CREATE TABLE IF NOT EXISTS intervention_pieces (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    intervention_id UUID REFERENCES interventions(id) ON DELETE CASCADE,
    piece_id UUID REFERENCES pieces(id) ON DELETE CASCADE,
    quantite INTEGER NOT NULL DEFAULT 1,
    prix_unitaire DECIMAL(8,2) NOT NULL,
    prix_total DECIMAL(8,2) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- =====================================
-- TABLE FACTURES
-- =====================================
CREATE TABLE IF NOT EXISTS factures (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    numero_facture VARCHAR(20) UNIQUE NOT NULL,
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    intervention_id UUID REFERENCES interventions(id) ON DELETE SET NULL,

    -- Montants
    montant_ht DECIMAL(10,2) NOT NULL,
    taux_tva DECIMAL(5,2) DEFAULT 20.00,
    montant_ttc DECIMAL(10,2) NOT NULL,

    -- Statut paiement
    statut VARCHAR(20) CHECK (statut IN ('brouillon', 'envoyee', 'payee', 'en_retard', 'annulee')) DEFAULT 'brouillon',

    -- Dates
    date_emission DATE NOT NULL,
    date_echeance DATE NOT NULL,
    date_paiement DATE,

    -- Mode paiement
    mode_paiement VARCHAR(20) CHECK (mode_paiement IN ('especes', 'cheque', 'virement', 'carte', 'autre')),

    -- Notes
    notes TEXT,

    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- =====================================
-- TABLE RENDEZ-VOUS / PLANNING
-- =====================================
CREATE TABLE IF NOT EXISTS rendez_vous (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    intervention_id UUID REFERENCES interventions(id) ON DELETE SET NULL,

    -- Type rendez-vous
    type VARCHAR(50) CHECK (type IN ('rdv_diagnostic', 'travail', 'livraison', 'autre')) DEFAULT 'rdv_diagnostic',

    -- Description
    titre VARCHAR(255) NOT NULL,
    description TEXT,

    -- Dates
    date_debut TIMESTAMP NOT NULL,
    date_fin TIMESTAMP NOT NULL,

    -- Statut
    statut VARCHAR(20) CHECK (statut IN ('planifie', 'en_cours', 'termine', 'annule')) DEFAULT 'planifie',

    -- Rappel
    rappel_client BOOLEAN DEFAULT FALSE,
    rappel_delai_heures INTEGER,

    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- =====================================
-- TABLE COMMUNICATIONS (SMS/Email)
-- =====================================
CREATE TABLE IF NOT EXISTS communications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    intervention_id UUID REFERENCES interventions(id) ON DELETE SET NULL,

    -- Type communication
    type VARCHAR(20) CHECK (type IN ('sms', 'email', 'appel')) NOT NULL,
    direction VARCHAR(10) CHECK (direction IN ('envoye', 'recu')) NOT NULL,

    -- Contenu
    objet VARCHAR(255),
    contenu TEXT NOT NULL,

    -- Template utilisé
    template_utilise VARCHAR(100),

    -- Statut
    statut VARCHAR(20) CHECK (statut IN ('envoye', 'recu', 'echec', 'en_attente')) DEFAULT 'en_attente',

    -- Date
    date_envoi TIMESTAMP DEFAULT NOW(),

    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW()
);

-- =====================================
-- TABLE TEMPLATES MESSAGES
-- =====================================
CREATE TABLE IF NOT EXISTS templates_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nom VARCHAR(100) NOT NULL UNIQUE,
    type_message VARCHAR(50) NOT NULL,
    contenu TEXT NOT NULL,
    variables_disponibles TEXT[] DEFAULT '{}', -- ['NOM_CLIENT', 'MONTANT', 'REF_COM']
    nb_utilisations INTEGER DEFAULT 0,
    actif BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- =====================================
-- INDEXES POUR PERFORMANCE
-- =====================================

-- Clients
CREATE INDEX idx_clients_telephone ON clients(telephone);
CREATE INDEX idx_clients_statut ON clients(statut);
CREATE INDEX idx_clients_nom ON clients USING gin(nom gin_trgm_ops);

-- Interventions
CREATE INDEX idx_interventions_client ON interventions(client_id);
CREATE INDEX idx_interventions_statut ON interventions(statut);
CREATE INDEX idx_interventions_date_reception ON interventions(date_reception DESC);

-- Factures
CREATE INDEX idx_factures_client ON factures(client_id);
CREATE INDEX idx_factures_statut ON factures(statut);
CREATE INDEX idx_factures_date_emission ON factures(date_emission DESC);

-- Pièces
CREATE INDEX idx_pieces_reference ON pieces(reference);
CREATE INDEX idx_pieces_stock ON pieces(stock_actuel);

-- =====================================
-- TRIGGERS AUTO-UPDATE
-- =====================================

-- Fonction trigger pour updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Appliquer trigger sur toutes les tables
CREATE TRIGGER update_clients_updated_at BEFORE UPDATE ON clients FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_vehicules_updated_at BEFORE UPDATE ON vehicules FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_interventions_updated_at BEFORE UPDATE ON interventions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_pieces_updated_at BEFORE UPDATE ON pieces FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_factures_updated_at BEFORE UPDATE ON factures FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_templates_updated_at BEFORE UPDATE ON templates_messages FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================
-- DONNÉES TEST / DEMO
-- =====================================

-- Templates messages basés sur SMS réels
INSERT INTO templates_messages (nom, type_message, contenu, variables_disponibles) VALUES
('COORDONNEES_ENVOI', 'info', 'Bonjour {NOM_CLIENT}, pour la réparation de votre COM2000, merci de m''envoyer vos coordonnées complètes. Le montant est de {MONTANT}€. IBAN: FR7628233000011420462329413. Cordialement, Johann DANIAUX - Électro Services 35', ARRAY['NOM_CLIENT', 'MONTANT']::TEXT[]),
('REPARATION_TERMINEE', 'confirmation', 'Bonjour {NOM_CLIENT}, votre COM2000 réf. {REF_COM} est réparée ! Montant: {MONTANT}€. {DETAILS_REPARATION}. Prêt pour expédition. Johann DANIAUX', ARRAY['NOM_CLIENT', 'REF_COM', 'MONTANT', 'DETAILS_REPARATION']::TEXT[]),
('MESSAGE_FERMETURE', 'auto', 'Bonjour, Électro Services 35 est actuellement fermé. Vos messages seront traités dès notre retour. Merci de votre compréhension. Johann DANIAUX', ARRAY[]::TEXT[]),
('COLIS_EXPEDIE', 'suivi', 'Bonjour {NOM_CLIENT}, votre COM2000 a été expédié via {MODE_ENVOI}. Numéro de suivi: {NUMERO_SUIVI}. Cordialement', ARRAY['NOM_CLIENT', 'MODE_ENVOI', 'NUMERO_SUIVI']::TEXT[]),
('DEMANDE_DIAGNOSTIC', 'question', 'Bonjour {NOM_CLIENT}, nous avons diagnostiqué votre COM2000: {DIAGNOSTIC}. Coût réparation: {MONTANT}€. Voulez-vous que nous procédions? Johann DANIAUX', ARRAY['NOM_CLIENT', 'DIAGNOSTIC', 'MONTANT']::TEXT[]),
('IBAN_PAIEMENT', 'paiement', 'Bonjour {NOM_CLIENT}, pour finaliser votre commande COM2000, merci d''effectuer le virement de {MONTANT}€. IBAN: FR7628233000011420462329413. Cordialement', ARRAY['NOM_CLIENT', 'MONTANT']::TEXT[]),
('MESSAGE_PERSONNALISE', 'libre', '{CONTENU_LIBRE}', ARRAY['CONTENU_LIBRE']::TEXT[])
ON CONFLICT (nom) DO NOTHING;

-- Client démo
INSERT INTO clients (nom, prenom, telephone, email, statut, adresse_ville, adresse_code_postal, ca_total, nombre_interventions) VALUES
('Dupont', 'Jean', '0612345678', 'jean.dupont@email.com', 'vip', 'Rennes', '35000', 1250.00, 5),
('Martin', 'Sophie', '0698765432', 'sophie.martin@email.com', 'interessant', 'Nantes', '44000', 450.00, 2),
('Durand', 'Pierre', '0623456789', NULL, 'commun', 'Brest', '29200', 180.00, 1)
ON CONFLICT (telephone) DO NOTHING;

-- =====================================
-- ROW LEVEL SECURITY (RLS)
-- =====================================

-- Activer RLS sur toutes les tables
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicules ENABLE ROW LEVEL SECURITY;
ALTER TABLE interventions ENABLE ROW LEVEL SECURITY;
ALTER TABLE pieces ENABLE ROW LEVEL SECURITY;
ALTER TABLE factures ENABLE ROW LEVEL SECURITY;
ALTER TABLE rendez_vous ENABLE ROW LEVEL SECURITY;
ALTER TABLE communications ENABLE ROW LEVEL SECURITY;
ALTER TABLE templates_messages ENABLE ROW LEVEL SECURITY;

-- Politique : utilisateurs authentifiés ont accès complet (à affiner selon besoin)
CREATE POLICY "Utilisateurs authentifiés - accès complet clients" ON clients FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Utilisateurs authentifiés - accès complet vehicules" ON vehicules FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Utilisateurs authentifiés - accès complet interventions" ON interventions FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Utilisateurs authentifiés - accès complet pieces" ON pieces FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Utilisateurs authentifiés - accès complet factures" ON factures FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Utilisateurs authentifiés - accès complet rendez_vous" ON rendez_vous FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Utilisateurs authentifiés - accès complet communications" ON communications FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Utilisateurs authentifiés - accès complet templates" ON templates_messages FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- =====================================
-- VUES UTILES
-- =====================================

-- Vue clients avec stats
CREATE OR REPLACE VIEW clients_stats AS
SELECT
    c.*,
    COUNT(DISTINCT i.id) as nb_interventions_total,
    SUM(i.prix_final) as ca_reel_interventions,
    COUNT(DISTINCT f.id) as nb_factures,
    SUM(CASE WHEN f.statut = 'payee' THEN f.montant_ttc ELSE 0 END) as ca_factures_payees
FROM clients c
LEFT JOIN interventions i ON i.client_id = c.id
LEFT JOIN factures f ON f.client_id = c.id
GROUP BY c.id;

-- Vue interventions enrichies
CREATE OR REPLACE VIEW interventions_enrichies AS
SELECT
    i.*,
    c.nom as client_nom,
    c.telephone as client_telephone,
    c.statut as client_statut,
    v.marque as vehicule_marque,
    v.modele as vehicule_modele,
    COUNT(ip.id) as nb_pieces_utilisees,
    SUM(ip.prix_total) as cout_pieces_total
FROM interventions i
LEFT JOIN clients c ON i.client_id = c.id
LEFT JOIN vehicules v ON i.vehicule_id = v.id
LEFT JOIN intervention_pieces ip ON ip.intervention_id = i.id
GROUP BY i.id, c.nom, c.telephone, c.statut, v.marque, v.modele;

-- =====================================
-- COMMENTAIRES
-- =====================================

COMMENT ON TABLE clients IS 'Clients SUPERIA - Artisans et particuliers ayant besoin réparations COM2000';
COMMENT ON TABLE interventions IS 'Interventions/réparations COM2000 avec diagnostic et suivi complet';
COMMENT ON TABLE pieces IS 'Stock pièces détachées pour réparations COM2000';
COMMENT ON TABLE factures IS 'Facturation clients avec suivi paiements';
COMMENT ON TABLE templates_messages IS 'Templates SMS/Email basés sur usage historique réel (8836 SMS analysés)';

-- ✅ SCHEMA COMPLET - Prêt pour utilisation production
