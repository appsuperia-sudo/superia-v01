import { describe, it, expect, beforeEach, vi } from 'vitest';
import { stockService, type Piece, type CreatePieceData } from '../stockService';
import { createMockQueryBuilder, mockDataFactory } from '../../test/supabase-mock';
import { supabase } from '@/integrations/supabase/client';

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn(),
  },
}));

describe('StockService', () => {
  const mockSuccessResponse = (data: any) => ({ data, error: null });
  const mockErrorResponse = (error: any) => ({ data: null, error });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getAll', () => {
    it('should fetch all pieces successfully', async () => {
      const mockPieces: Piece[] = [
        mockDataFactory.piece({ id: '1', nom: 'COM2000', reference: 'REF001' }),
        mockDataFactory.piece({ id: '2', nom: 'Airbag', reference: 'REF002' }),
        mockDataFactory.piece({ id: '3', nom: 'Module ESP', reference: 'REF003' }),
      ];

      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue(mockSuccessResponse(mockPieces)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await stockService.getAll();

      expect(supabase.from).toHaveBeenCalledWith('pieces');
      expect(mockQuery.select).toHaveBeenCalledWith('*');
      expect(mockQuery.order).toHaveBeenCalledWith('nom', { ascending: true });
      expect(result).toEqual(mockPieces);
      expect(result.length).toBe(3);
    });

    it('should throw error when fetch fails', async () => {
      const mockError = new Error('Database connection failed');
      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue(mockErrorResponse(mockError)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      await expect(stockService.getAll()).rejects.toThrow('Database connection failed');
    });

    it('should return empty array when no pieces', async () => {
      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue(mockSuccessResponse([])),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await stockService.getAll();

      expect(result).toEqual([]);
      expect(result.length).toBe(0);
    });
  });

  describe('getById', () => {
    it('should fetch piece by id', async () => {
      const mockPiece = mockDataFactory.piece({
        id: 'piece-123',
        nom: 'COM2000',
        reference: 'REF001',
      });

      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse(mockPiece)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await stockService.getById('piece-123');

      expect(supabase.from).toHaveBeenCalledWith('pieces');
      expect(mockQuery.eq).toHaveBeenCalledWith('id', 'piece-123');
      expect(result).toEqual(mockPiece);
      expect(result.nom).toBe('COM2000');
    });

    it('should throw error when piece not found', async () => {
      const mockError = new Error('Piece not found');
      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockErrorResponse(mockError)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      await expect(stockService.getById('nonexistent')).rejects.toThrow('Piece not found');
    });
  });

  describe('create', () => {
    it('should create new piece with all fields', async () => {
      const newPiece: CreatePieceData = {
        reference: 'REF-NEW-001',
        nom: 'Nouveau COM2000',
        description: 'Pièce de test',
        marque: 'Peugeot',
        categorie: 'Electronique',
        prix_achat: 50.00,
        prix_vente: 100.00,
        stock_actuel: 10,
        stock_minimum: 5,
        fournisseur: 'Fournisseur Test',
      };

      const mockCreated = mockDataFactory.piece({
        id: 'new-piece-id',
        ...newPiece,
      });

      const mockQuery = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse(mockCreated)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await stockService.create(newPiece);

      expect(mockQuery.insert).toHaveBeenCalledWith([newPiece]);
      expect(result).toEqual(mockCreated);
    });

    it('should create piece with default stock values', async () => {
      const minimalPiece: CreatePieceData = {
        reference: 'REF-MIN-001',
        nom: 'Piece Minimale',
        prix_vente: 75.00,
      };

      const mockCreated = mockDataFactory.piece({
        id: 'minimal-piece-id',
        ...minimalPiece,
        stock_actuel: 0,
        stock_minimum: 5,
      });

      const mockQuery = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse(mockCreated)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await stockService.create(minimalPiece);

      expect(mockQuery.insert).toHaveBeenCalledWith([{
        ...minimalPiece,
        stock_actuel: 0,
        stock_minimum: 5,
      }]);
      expect(result.stock_actuel).toBe(0);
      expect(result.stock_minimum).toBe(5);
    });

    it('should throw error on creation failure', async () => {
      const mockError = new Error('Duplicate reference');
      const mockQuery = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockErrorResponse(mockError)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      await expect(stockService.create({
        reference: 'DUP',
        nom: 'Test',
        prix_vente: 100,
      })).rejects.toThrow('Duplicate reference');
    });
  });

  describe('update', () => {
    it('should update piece fields', async () => {
      const updates: Partial<CreatePieceData> = {
        prix_vente: 120.00,
        stock_actuel: 15,
      };

      const mockUpdated = mockDataFactory.piece({
        id: 'piece-789',
        nom: 'COM2000',
        prix_vente: 120.00,
        stock_actuel: 15,
      });

      const mockQuery = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse(mockUpdated)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await stockService.update('piece-789', updates);

      expect(mockQuery.update).toHaveBeenCalledWith(updates);
      expect(mockQuery.eq).toHaveBeenCalledWith('id', 'piece-789');
      expect(result).toEqual(mockUpdated);
    });

    it('should throw error when updating non-existent piece', async () => {
      const mockError = new Error('Piece not found');
      const mockQuery = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockErrorResponse(mockError)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      await expect(stockService.update('nonexistent', { prix_vente: 100 }))
        .rejects.toThrow('Piece not found');
    });
  });

  describe('delete', () => {
    it('should delete piece by id', async () => {
      const mockQuery = {
        delete: vi.fn().mockReturnThis(),
        eq: vi.fn().mockResolvedValue(mockSuccessResponse(null)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      await stockService.delete('piece-to-delete');

      expect(supabase.from).toHaveBeenCalledWith('pieces');
      expect(mockQuery.delete).toHaveBeenCalled();
      expect(mockQuery.eq).toHaveBeenCalledWith('id', 'piece-to-delete');
    });

    it('should throw error on delete failure', async () => {
      const mockError = new Error('Cannot delete: piece used in interventions');
      const mockQuery = {
        delete: vi.fn().mockReturnThis(),
        eq: vi.fn().mockResolvedValue(mockErrorResponse(mockError)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      await expect(stockService.delete('piece-in-use')).rejects.toThrow('Cannot delete');
    });
  });

  describe('stockIn', () => {
    it('should add stock quantity', async () => {
      const existingPiece = mockDataFactory.piece({
        id: 'stock-1',
        stock_actuel: 10,
      });

      const updatedPiece = { ...existingPiece, stock_actuel: 15 };

      // Mock getById
      const getByIdQuery = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse(existingPiece)),
      };

      // Mock update
      const updateQuery = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse(updatedPiece)),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(getByIdQuery as any)
        .mockReturnValueOnce(updateQuery as any);

      const result = await stockService.stockIn('stock-1', 5);

      expect(result.stock_actuel).toBe(15);
    });
  });

  describe('stockOut', () => {
    it('should remove stock quantity', async () => {
      const existingPiece = mockDataFactory.piece({
        id: 'stock-2',
        stock_actuel: 20,
        stock_minimum: 5,
      });

      const updatedPiece = { ...existingPiece, stock_actuel: 12 };

      const getByIdQuery = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse(existingPiece)),
      };

      const updateQuery = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse(updatedPiece)),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(getByIdQuery as any)
        .mockReturnValueOnce(updateQuery as any);

      const result = await stockService.stockOut('stock-2', 8);

      expect(result.stock_actuel).toBe(12);
    });

    it('should never go below 0', async () => {
      const existingPiece = mockDataFactory.piece({
        id: 'stock-3',
        stock_actuel: 5,
        stock_minimum: 3,
      });

      const updatedPiece = { ...existingPiece, stock_actuel: 0 };

      const getByIdQuery = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse(existingPiece)),
      };

      const updateQuery = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse(updatedPiece)),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(getByIdQuery as any)
        .mockReturnValueOnce(updateQuery as any);

      const result = await stockService.stockOut('stock-3', 10); // Try to remove more than available

      expect(result.stock_actuel).toBe(0);
    });

    it('should warn when stock below minimum', async () => {
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      const existingPiece = mockDataFactory.piece({
        id: 'stock-4',
        nom: 'Piece Test',
        stock_actuel: 10,
        stock_minimum: 5,
      });

      const updatedPiece = { ...existingPiece, stock_actuel: 3 };

      const getByIdQuery = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse(existingPiece)),
      };

      const updateQuery = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse(updatedPiece)),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(getByIdQuery as any)
        .mockReturnValueOnce(updateQuery as any);

      await stockService.stockOut('stock-4', 7);

      expect(consoleWarnSpy).toHaveBeenCalledWith(
        expect.stringContaining('ALERTE: Stock pièce Piece Test sous le minimum')
      );

      consoleWarnSpy.mockRestore();
    });
  });

  describe('getLowStock', () => {
    it('should fetch pieces with low or zero stock', async () => {
      const lowStockPieces: Piece[] = [
        mockDataFactory.piece({ id: '1', stock_actuel: 0, stock_minimum: 5 }),
        mockDataFactory.piece({ id: '2', stock_actuel: 2, stock_minimum: 10 }),
        mockDataFactory.piece({ id: '3', stock_actuel: 3, stock_minimum: 5 }),
      ];

      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        or: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue(mockSuccessResponse(lowStockPieces)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await stockService.getLowStock();

      expect(mockQuery.or).toHaveBeenCalledWith('stock_actuel.eq.0,stock_actuel.lte.stock_minimum');
      expect(mockQuery.order).toHaveBeenCalledWith('stock_actuel', { ascending: true });
      expect(result).toEqual(lowStockPieces);
      expect(result.length).toBe(3);
    });

    it('should throw error on fetch failure', async () => {
      const mockError = new Error('Query failed');
      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        or: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue(mockErrorResponse(mockError)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      await expect(stockService.getLowStock()).rejects.toThrow('Query failed');
    });
  });

  describe('search', () => {
    it('should search pieces by term', async () => {
      const mockPieces: Piece[] = [
        mockDataFactory.piece({ nom: 'COM2000', reference: 'REF001' }),
        mockDataFactory.piece({ nom: 'COM2000 Pro', reference: 'REF002' }),
      ];

      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        or: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue(mockSuccessResponse(mockPieces)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await stockService.search('COM2000');

      expect(mockQuery.or).toHaveBeenCalledWith(
        'nom.ilike.%COM2000%,reference.ilike.%COM2000%,description.ilike.%COM2000%'
      );
      expect(result).toEqual(mockPieces);
      expect(result.length).toBe(2);
    });

    it('should return empty array when no matches', async () => {
      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        or: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue(mockSuccessResponse([])),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await stockService.search('NonExistentPart');

      expect(result).toEqual([]);
    });

    it('should throw error on search failure', async () => {
      const mockError = new Error('Search failed');
      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        or: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue(mockErrorResponse(mockError)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      await expect(stockService.search('test')).rejects.toThrow('Search failed');
    });
  });

  describe('getByCategorie', () => {
    it('should fetch pieces by category', async () => {
      const mockPieces: Piece[] = [
        mockDataFactory.piece({ categorie: 'Electronique', nom: 'COM2000' }),
        mockDataFactory.piece({ categorie: 'Electronique', nom: 'Airbag' }),
      ];

      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue(mockSuccessResponse(mockPieces)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await stockService.getByCategorie('Electronique');

      expect(mockQuery.eq).toHaveBeenCalledWith('categorie', 'Electronique');
      expect(result).toEqual(mockPieces);
      expect(result.length).toBe(2);
    });

    it('should throw error on filter failure', async () => {
      const mockError = new Error('Filter failed');
      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue(mockErrorResponse(mockError)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      await expect(stockService.getByCategorie('Invalid')).rejects.toThrow('Filter failed');
    });
  });

  describe('getStats', () => {
    it('should calculate stock statistics', async () => {
      const mockPieces = [
        {
          stock_actuel: 10,
          prix_achat: 50,
          prix_vente: 100,
          stock_minimum: 5,
        },
        {
          stock_actuel: 5,
          prix_achat: 30,
          prix_vente: 60,
          stock_minimum: 10, // Below minimum
        },
        {
          stock_actuel: 0, // Rupture
          prix_achat: 20,
          prix_vente: 40,
          stock_minimum: 3,
        },
        {
          stock_actuel: 20,
          prix_achat: null, // No achat price
          prix_vente: 80,
          stock_minimum: 2,
        },
      ];

      const mockQuery = {
        select: vi.fn().mockResolvedValue(mockSuccessResponse(mockPieces)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const stats = await stockService.getStats();

      expect(stats.total_pieces).toBe(4);
      expect(stats.total_quantite).toBe(35); // 10 + 5 + 0 + 20
      expect(stats.valeur_stock_achat).toBe(650); // (50*10) + (30*5) + (20*0) + (0*20) = 650
      expect(stats.valeur_stock_vente).toBe(2900); // (100*10) + (60*5) + (40*0) + (80*20) = 2900
      expect(stats.pieces_alerte).toBe(2); // stock_actuel <= stock_minimum (5<=10, 0<=3)
      expect(stats.pieces_rupture).toBe(1); // stock_actuel === 0
    });

    it('should handle empty stock', async () => {
      const mockQuery = {
        select: vi.fn().mockResolvedValue(mockSuccessResponse([])),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const stats = await stockService.getStats();

      expect(stats.total_pieces).toBe(0);
      expect(stats.total_quantite).toBe(0);
      expect(stats.valeur_stock_achat).toBe(0);
      expect(stats.valeur_stock_vente).toBe(0);
      expect(stats.pieces_alerte).toBe(0);
      expect(stats.pieces_rupture).toBe(0);
    });

    it('should throw error on stats fetch failure', async () => {
      const mockError = new Error('Stats failed');
      const mockQuery = {
        select: vi.fn().mockResolvedValue(mockErrorResponse(mockError)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      await expect(stockService.getStats()).rejects.toThrow('Stats failed');
    });
  });
});
