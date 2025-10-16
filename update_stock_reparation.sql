-- Mise à jour du stock : pièces détachées pour réparation commodo COM2000
-- Ces pièces ne sont PAS destinées à la vente directe mais pour l'activité de réparation

-- Mise à jour des pièces pour commodo
UPDATE pieces SET
  categorie = 'Composants Réparation',
  prix_vente = 0,
  description = 'Poussoir DAV - Composant pour réparation commodo COM2000 (non destiné à la vente)'
WHERE reference = 'POUSS-DAV-001';

UPDATE pieces SET
  categorie = 'Composants Réparation',
  prix_vente = 0,
  description = 'Nappe Delphi - Composant pour réparation commodo COM2000 - Achats: 19/09/2025 (40pcs à 44,38€), 19/06/2025 (20pcs à 20,34€), 29/05/2025 (20pcs à 23,15€)'
WHERE reference = 'NAPPE-DELPHI-001';

UPDATE pieces SET
  categorie = 'Composants Réparation',
  prix_vente = 0,
  description = '@ DAV - Composant pour réparation commodo COM2000 - Multiples achats entre 29/05/2025 et 19/06/2025'
WHERE reference = 'AROBAS-DAV-001';

UPDATE pieces SET
  categorie = 'Composants Réparation',
  prix_vente = 0,
  description = '@ 2000 Delphi - Composant pour réparation commodo COM2000 version 2000 - Achats: 19/09/2025 (10pcs à 63,64€), 22/09/2025 (10pcs à 169,52€), 05/10/2025 (5pcs à 35,23€)'
WHERE reference = 'AROBAS-2000-DELPHI-001';

UPDATE pieces SET
  categorie = 'Composants Réparation',
  prix_vente = 0,
  description = '@ 2005 Delphi - Composant pour réparation commodo COM2000 version 2005 - Achat le 29/05/2025 (20pcs à 181,46€)'
WHERE reference = 'AROBAS-2005-DELPHI-001';

UPDATE pieces SET
  categorie = 'Composants Réparation',
  prix_vente = 0,
  description = 'Ampoules T5 - Composant éclairage pour réparation commodo COM2000 - Achat le 22/09/2025 (20pcs à 2,09€)'
WHERE reference = 'AMPOULE-T5-001';

UPDATE pieces SET
  categorie = 'Composants Réparation',
  prix_vente = 0,
  description = 'Ampoules T5 LED - Composant éclairage pour réparation commodo COM2000 - Achat le 22/09/2025 (30pcs à 4,88€)'
WHERE reference = 'AMPOULE-T5-LED-001';

-- Mise à jour des consomables
UPDATE pieces SET
  categorie = 'Consomables Atelier',
  prix_vente = 0
WHERE reference IN ('MARQ-BLANC-07-001', 'SCOTCH-MARRON-001', 'SCOTCH-TRANSP-001', 'SCOTCH-CARTON-001', 'BOMBE-NETT-CONT-001');
