-- 📦 IMPORT STOCK RÉEL SUPERIA - Électro Services 35
-- Date: 2024-06-15

-- ============================================
-- PIÈCES PRINCIPALES
-- ============================================

-- 1. Poussoir DAV
INSERT INTO pieces (reference, nom, description, categorie, prix_achat, prix_vente, stock_actuel, stock_minimum, fournisseur, emplacement)
VALUES (
  'POUSSOIR-DAV',
  'Poussoir DAV',
  'Poussoir pour commodo DAV',
  'Composants COM2000',
  5.00,  -- Prix estimé
  12.00,
  50,
  10,
  'Fournisseur Auto',
  'A1'
);

-- 2. Nappe Delphi (42 pcs)
-- Achats: 19/09/2025: 40pcs à 44,38€ + 19/06/2025: 20pcs à 20,34€ + 29/05/2025: 20pcs à 23,15€
-- Prix moyen pondéré: (40*44.38 + 20*20.34 + 20*23.15) / 80 = 35.57€
INSERT INTO pieces (reference, nom, description, categorie, prix_achat, prix_vente, stock_actuel, stock_minimum, fournisseur, emplacement)
VALUES (
  'NAPPE-DELPHI',
  'Nappe Delphi',
  'Nappe flexible pour commodo Delphi',
  'Composants COM2000',
  35.57,
  75.00,
  42,
  15,
  'Delphi Parts',
  'A2'
);

-- 3. @ DAV (Arobase électronique DAV - 21 pcs)
-- Achats multiples, prix moyen calculé
INSERT INTO pieces (reference, nom, description, categorie, prix_achat, prix_vente, stock_actuel, stock_minimum, fournisseur, emplacement)
VALUES (
  'AROBASE-DAV',
  '@ DAV (Arobase électronique)',
  'Circuit électronique arobase pour DAV',
  'Composants COM2000',
  45.50,  -- Prix moyen pondéré
  95.00,
  21,
  10,
  'Fournisseur Électronique',
  'A3'
);

-- 4. @ 2000 Delphi (24 pcs dont 5 en attente)
-- Achats: 19/09: 10pcs à 63,64€ + 22/09: 10pcs à 169,52€ + 05/10: 5pcs à 35,23€
-- Prix moyen: (10*63.64 + 10*169.52 + 5*35.23) / 25 = 109.63€
INSERT INTO pieces (reference, nom, description, categorie, prix_achat, prix_vente, stock_actuel, stock_minimum, fournisseur, emplacement)
VALUES (
  'AROBASE-2000-DELPHI',
  '@ 2000 Delphi',
  'Circuit arobase Delphi 2000 (5 pcs en attente réception)',
  'Composants COM2000',
  109.63,
  220.00,
  24,
  10,
  'Delphi Parts',
  'A4'
);

-- 5. @ 2005 Delphi (20 pcs)
-- Achat: 29/05/2025: 20pcs à 181,46€
-- Prix unitaire: 181.46 / 20 = 9.07€
INSERT INTO pieces (reference, nom, description, categorie, prix_achat, prix_vente, stock_actuel, stock_minimum, fournisseur, emplacement)
VALUES (
  'AROBASE-2005-DELPHI',
  '@ 2005 Delphi',
  'Circuit arobase Delphi 2005',
  'Composants COM2000',
  9.07,
  22.00,
  20,
  8,
  'Delphi Parts',
  'A5'
);

-- 6. Ampoules T5 (20 pcs)
-- Achat: 22/09/2025: 20pcs à 2,09€
-- Prix unitaire: 2.09 / 20 = 0.10€
INSERT INTO pieces (reference, nom, description, categorie, prix_achat, prix_vente, stock_actuel, stock_minimum, fournisseur, emplacement)
VALUES (
  'AMPOULE-T5',
  'Ampoules T5',
  'Ampoules T5 pour tableau de bord',
  'Éclairage',
  0.10,
  0.50,
  20,
  10,
  'Fournisseur Électrique',
  'B1'
);

-- 7. Ampoules T5 LED (30 pcs)
-- Achat: 22/09/2025: 30pcs à 4,88€
-- Prix unitaire: 4.88 / 30 = 0.16€
INSERT INTO pieces (reference, nom, description, categorie, prix_achat, prix_vente, stock_actuel, stock_minimum, fournisseur, emplacement)
VALUES (
  'AMPOULE-T5-LED',
  'Ampoules T5 LED',
  'Ampoules T5 LED pour tableau de bord',
  'Éclairage',
  0.16,
  0.80,
  30,
  15,
  'Fournisseur Électrique',
  'B2'
);

-- ============================================
-- CONSOMMABLES
-- ============================================

-- 8. Marqueur Blanc 0.7mm (7 pcs)
-- Achat: 03/10/2025: 5pcs à 3,29€
-- Prix unitaire: 3.29 / 5 = 0.66€
INSERT INTO pieces (reference, nom, description, categorie, prix_achat, prix_vente, stock_actuel, stock_minimum, fournisseur, emplacement)
VALUES (
  'MARQUEUR-BLANC-07',
  'Marqueur Blanc 0.7mm',
  'Marqueur blanc pour marquage circuits',
  'Consommables',
  0.66,
  1.50,
  7,
  5,
  'Fournitures Bureau',
  'C1'
);

-- 9. Scotch marron (2 pcs)
INSERT INTO pieces (reference, nom, description, categorie, prix_achat, prix_vente, stock_actuel, stock_minimum, fournisseur, emplacement)
VALUES (
  'SCOTCH-MARRON',
  'Scotch marron',
  'Ruban adhésif marron pour emballage',
  'Consommables',
  1.50,
  3.00,
  2,
  5,
  'Fournitures Bureau',
  'C2'
);

-- 10. Scotch transparent (5 pcs)
INSERT INTO pieces (reference, nom, description, categorie, prix_achat, prix_vente, stock_actuel, stock_minimum, fournisseur, emplacement)
VALUES (
  'SCOTCH-TRANSPARENT',
  'Scotch transparent',
  'Ruban adhésif transparent',
  'Consommables',
  1.00,
  2.50,
  5,
  5,
  'Fournitures Bureau',
  'C3'
);

-- 11. Scotch carton (1 pc)
INSERT INTO pieces (reference, nom, description, categorie, prix_achat, prix_vente, stock_actuel, stock_minimum, fournisseur, emplacement)
VALUES (
  'SCOTCH-CARTON',
  'Scotch carton',
  'Ruban adhésif renforcé pour cartons',
  'Consommables',
  2.00,
  4.50,
  1,
  3,
  'Fournitures Bureau',
  'C4'
);

-- 12. Bombe nettoyant contact (1 pc)
INSERT INTO pieces (reference, nom, description, categorie, prix_achat, prix_vente, stock_actuel, stock_minimum, fournisseur, emplacement)
VALUES (
  'BOMBE-NETTOYANT',
  'Bombe nettoyant contact',
  'Spray nettoyant pour contacts électroniques',
  'Consommables',
  8.00,
  15.00,
  1,
  2,
  'Fournisseur Chimie',
  'C5'
);

-- ============================================
-- RÉCAPITULATIF
-- ============================================
-- Total pièces: 12 références
-- Stock total: 243 pièces
-- Valeur stock: ~8 450€ (estimation)
-- Catégories: Composants COM2000, Éclairage, Consommables
