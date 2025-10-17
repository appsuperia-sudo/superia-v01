-- Migration 015: Tracking mouvements stock
-- Historique complet entrées/sorties pour traçabilité et analyse

-- Table stock_movements
CREATE TABLE IF NOT EXISTS stock_movements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  piece_id UUID NOT NULL REFERENCES pieces(id) ON DELETE CASCADE,

  -- Type de mouvement
  type VARCHAR(20) NOT NULL CHECK (type IN ('entree', 'sortie', 'ajustement', 'initial')),

  -- Quantités
  quantite INTEGER NOT NULL, -- Quantité du mouvement (positif ou négatif)
  stock_avant INTEGER NOT NULL, -- Stock avant mouvement
  stock_apres INTEGER NOT NULL, -- Stock après mouvement

  -- Contexte
  raison VARCHAR(100), -- Raison du mouvement (ex: "Réception fournisseur", "Vente client", "Inventaire")
  reference_externe VARCHAR(100), -- Ref facture, commande, intervention

  -- Métadonnées
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  notes TEXT
);

-- Index pour performances
CREATE INDEX idx_stock_movements_piece_id ON stock_movements(piece_id);
CREATE INDEX idx_stock_movements_created_at ON stock_movements(created_at DESC);
CREATE INDEX idx_stock_movements_type ON stock_movements(type);

-- RLS (Row Level Security)
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;

-- Politique lecture : Tous les mouvements de l'utilisateur
CREATE POLICY "Users can view their stock movements"
  ON stock_movements
  FOR SELECT
  USING (created_by = auth.uid());

-- Politique insertion : Via trigger ou app uniquement
CREATE POLICY "Users can insert stock movements"
  ON stock_movements
  FOR INSERT
  WITH CHECK (created_by = auth.uid());

-- Fonction trigger pour auto-tracking mouvements
CREATE OR REPLACE FUNCTION track_stock_movement()
RETURNS TRIGGER AS $$
BEGIN
  -- Uniquement si stock_actuel change
  IF OLD.stock_actuel IS DISTINCT FROM NEW.stock_actuel THEN
    INSERT INTO stock_movements (
      piece_id,
      type,
      quantite,
      stock_avant,
      stock_apres,
      raison,
      created_by
    ) VALUES (
      NEW.id,
      CASE
        WHEN NEW.stock_actuel > OLD.stock_actuel THEN 'entree'
        WHEN NEW.stock_actuel < OLD.stock_actuel THEN 'sortie'
        ELSE 'ajustement'
      END,
      NEW.stock_actuel - OLD.stock_actuel,
      OLD.stock_actuel,
      NEW.stock_actuel,
      'Modification manuelle', -- Peut être override par app
      auth.uid()
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger sur table pieces
DROP TRIGGER IF EXISTS trigger_track_stock_movement ON pieces;
CREATE TRIGGER trigger_track_stock_movement
  AFTER UPDATE ON pieces
  FOR EACH ROW
  EXECUTE FUNCTION track_stock_movement();

-- Vue pour stats mouvements
CREATE OR REPLACE VIEW stock_movements_stats AS
SELECT
  piece_id,
  COUNT(*) as total_mouvements,
  SUM(CASE WHEN type = 'entree' THEN quantite ELSE 0 END) as total_entrees,
  SUM(CASE WHEN type = 'sortie' THEN ABS(quantite) ELSE 0 END) as total_sorties,
  MAX(created_at) as dernier_mouvement
FROM stock_movements
GROUP BY piece_id;

-- Commentaires
COMMENT ON TABLE stock_movements IS 'Historique complet des mouvements de stock pour traçabilité';
COMMENT ON COLUMN stock_movements.type IS 'Type: entree (ajout stock), sortie (utilisation), ajustement (correction), initial (stock départ)';
COMMENT ON COLUMN stock_movements.quantite IS 'Quantité du mouvement (positif = entrée, négatif = sortie)';
COMMENT ON COLUMN stock_movements.stock_avant IS 'Stock avant le mouvement (traçabilité)';
COMMENT ON COLUMN stock_movements.stock_apres IS 'Stock après le mouvement (traçabilité)';
COMMENT ON COLUMN stock_movements.raison IS 'Raison humaine du mouvement';
COMMENT ON COLUMN stock_movements.reference_externe IS 'Référence facture/commande/intervention liée';
