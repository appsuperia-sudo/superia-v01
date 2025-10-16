import { describe, it, expect } from 'vitest';

// Fonction calcul prix moyen pondéré
const calculPrixMoyen = (achats: Array<{qte: number, prixTotal: number}>) => {
  const totalQte = achats.reduce((sum, a) => sum + a.qte, 0);
  const totalPrix = achats.reduce((sum, a) => sum + a.prixTotal, 0);
  return Math.round((totalPrix / totalQte) * 100) / 100;
};

// Fonction calcul valeur stock
const calculerValeurStock = (pieces: Array<{prix_achat: number, stock_actuel: number}>) => {
  return pieces.reduce((sum, p) => sum + (p.prix_achat * p.stock_actuel), 0);
};

// Fonction détection stock faible
const detecterStockFaible = (pieces: Array<{nom: string, stock_actuel: number, stock_minimum: number}>) => {
  return pieces.filter(p => p.stock_actuel <= p.stock_minimum);
};

// Fonction calcul marge
const calculerMarge = (prixAchat: number, prixVente: number) => {
  return Math.round(((prixVente - prixAchat) / prixAchat * 100) * 10) / 10;
};

describe('Stock Calculations', () => {
  describe('calculPrixMoyen', () => {
    it('should calculate average price for single purchase', () => {
      const achats = [{ qte: 20, prixTotal: 100 }];
      expect(calculPrixMoyen(achats)).toBe(5.00);
    });

    it('should calculate weighted average for multiple purchases', () => {
      const achats = [
        { qte: 40, prixTotal: 44.38 },
        { qte: 20, prixTotal: 20.34 },
        { qte: 20, prixTotal: 23.15 }
      ];
      // Total: 87.87€ / 80 pcs = 1.098€ → 1.10€
      expect(calculPrixMoyen(achats)).toBe(1.10);
    });

    it('should handle Nappe Delphi real case', () => {
      const achats = [
        { qte: 40, prixTotal: 44.38 },
        { qte: 20, prixTotal: 20.34 },
        { qte: 20, prixTotal: 23.15 }
      ];
      expect(calculPrixMoyen(achats)).toBe(1.10);
    });

    it('should handle @ DAV complex case (8 purchases)', () => {
      const achats = [
        { qte: 10, prixTotal: 88.44 },
        { qte: 18, prixTotal: 169.52 },
        { qte: 1, prixTotal: 14.06 },
        { qte: 1, prixTotal: 10.72 },
        { qte: 1, prixTotal: 11.75 },
        { qte: 1, prixTotal: 9.95 },
        { qte: 1, prixTotal: 11.28 },
        { qte: 1, prixTotal: 13.36 }
      ];
      // Total: 329.08€ / 34 pcs = 9.68€
      const result = calculPrixMoyen(achats);
      expect(result).toBe(9.68);
    });

    it('should handle @ 2000 Delphi case', () => {
      const achats = [
        { qte: 10, prixTotal: 63.64 },
        { qte: 10, prixTotal: 169.52 },
        { qte: 5, prixTotal: 35.23 }
      ];
      const result = calculPrixMoyen(achats);
      expect(result).toBeCloseTo(10.74, 1);
    });

    it('should handle single unit price calculation', () => {
      const achats = [{ qte: 20, prixTotal: 181.46 }];
      expect(calculPrixMoyen(achats)).toBe(9.07);
    });

    it('should round to 2 decimals', () => {
      const achats = [{ qte: 3, prixTotal: 10 }];
      expect(calculPrixMoyen(achats)).toBe(3.33);
    });
  });

  describe('calculerValeurStock', () => {
    it('should calculate total stock value', () => {
      const pieces = [
        { prix_achat: 5.00, stock_actuel: 50 },
        { prix_achat: 1.10, stock_actuel: 42 }
      ];
      expect(calculerValeurStock(pieces)).toBe(296.20);
    });

    it('should handle empty stock', () => {
      expect(calculerValeurStock([])).toBe(0);
    });

    it('should handle zero quantities', () => {
      const pieces = [
        { prix_achat: 10, stock_actuel: 0 },
        { prix_achat: 20, stock_actuel: 5 }
      ];
      expect(calculerValeurStock(pieces)).toBe(100);
    });

    it('should calculate real stock value', () => {
      const pieces = [
        { prix_achat: 5.00, stock_actuel: 50 },
        { prix_achat: 1.10, stock_actuel: 42 },
        { prix_achat: 9.68, stock_actuel: 21 },
        { prix_achat: 10.74, stock_actuel: 24 },
        { prix_achat: 9.07, stock_actuel: 20 },
      ];
      const total = calculerValeurStock(pieces);
      expect(total).toBeCloseTo(938.64, 1);
    });
  });

  describe('detecterStockFaible', () => {
    it('should detect pieces below minimum stock', () => {
      const pieces = [
        { nom: 'Scotch marron', stock_actuel: 2, stock_minimum: 5 },
        { nom: 'Scotch carton', stock_actuel: 1, stock_minimum: 3 },
        { nom: 'Poussoir DAV', stock_actuel: 50, stock_minimum: 10 }
      ];
      const faibles = detecterStockFaible(pieces);
      expect(faibles).toHaveLength(2);
      expect(faibles[0].nom).toBe('Scotch marron');
      expect(faibles[1].nom).toBe('Scotch carton');
    });

    it('should detect pieces at exact minimum', () => {
      const pieces = [
        { nom: 'Scotch transparent', stock_actuel: 5, stock_minimum: 5 }
      ];
      const faibles = detecterStockFaible(pieces);
      expect(faibles).toHaveLength(1);
    });

    it('should return empty array when all stock is OK', () => {
      const pieces = [
        { nom: 'Piece 1', stock_actuel: 100, stock_minimum: 10 },
        { nom: 'Piece 2', stock_actuel: 50, stock_minimum: 20 }
      ];
      const faibles = detecterStockFaible(pieces);
      expect(faibles).toHaveLength(0);
    });

    it('should detect real stock alerts', () => {
      const pieces = [
        { nom: 'Scotch marron', stock_actuel: 2, stock_minimum: 5 },
        { nom: 'Scotch transparent', stock_actuel: 5, stock_minimum: 5 },
        { nom: 'Scotch carton', stock_actuel: 1, stock_minimum: 3 },
        { nom: 'Bombe nettoyant', stock_actuel: 1, stock_minimum: 2 },
        { nom: 'Poussoir DAV', stock_actuel: 50, stock_minimum: 10 }
      ];
      const faibles = detecterStockFaible(pieces);
      expect(faibles).toHaveLength(4);
    });
  });

  describe('calculerMarge', () => {
    it('should calculate margin percentage', () => {
      expect(calculerMarge(100, 200)).toBe(100.0);
    });

    it('should calculate Poussoir DAV margin', () => {
      expect(calculerMarge(5.00, 12.00)).toBe(140.0);
    });

    it('should calculate @ 2000 Delphi margin', () => {
      expect(calculerMarge(10.74, 25.00)).toBe(132.8);
    });

    it('should calculate @ DAV margin', () => {
      expect(calculerMarge(9.68, 20.00)).toBe(106.6);
    });

    it('should handle zero margin', () => {
      expect(calculerMarge(10, 10)).toBe(0.0);
    });

    it('should handle loss (negative margin)', () => {
      expect(calculerMarge(100, 80)).toBe(-20.0);
    });

    it('should round to 1 decimal', () => {
      expect(calculerMarge(3, 10)).toBe(233.3);
    });
  });
});

export { calculPrixMoyen, calculerValeurStock, detecterStockFaible, calculerMarge };
