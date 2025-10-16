import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { factureService, type Facture, type CreateFactureData } from '../factureService';
import { supabase } from '@/integrations/supabase/client';

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn(),
  },
}));

describe('FactureService', () => {
  const mockSuccessResponse = (data: any) => ({ data, error: null });
  const mockErrorResponse = (error: any) => ({ data: null, error });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-06-15T10:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const mockFacture: Facture = {
    id: 'fac-123',
    numero_facture: 'FAC-2024-00001',
    client_id: 'client-123',
    intervention_id: 'int-123',
    montant_ht: 200,
    taux_tva: 20,
    montant_ttc: 240,
    statut: 'brouillon',
    date_emission: '2024-06-15',
    date_echeance: '2024-07-15',
    created_at: '2024-06-15T10:00:00Z',
    updated_at: '2024-06-15T10:00:00Z',
  };

  describe('getAll', () => {
    it('should fetch all factures with relations', async () => {
      const mockFactures = [
        {
          ...mockFacture,
          client: { id: 'client-123', nom: 'Dupont', prenom: 'Jean', telephone: '0612345678' },
          intervention: { numero_intervention: 'INT-2024-0001' },
        },
        {
          ...mockFacture,
          id: 'fac-124',
          numero_facture: 'FAC-2024-00002',
          client: { id: 'client-124', nom: 'Martin', prenom: 'Marie', telephone: '0698765432' },
        },
      ];

      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue(mockSuccessResponse(mockFactures)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await factureService.getAll();

      expect(supabase.from).toHaveBeenCalledWith('factures');
      expect(mockQuery.select).toHaveBeenCalledWith(expect.stringContaining('client:clients'));
      expect(mockQuery.order).toHaveBeenCalledWith('date_emission', { ascending: false });
      expect(result).toEqual(mockFactures);
      expect(result.length).toBe(2);
    });

    it('should throw error when fetch fails', async () => {
      const mockError = new Error('Database error');
      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue(mockErrorResponse(mockError)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      await expect(factureService.getAll()).rejects.toThrow('Database error');
    });

    it('should return empty array when no factures', async () => {
      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue(mockSuccessResponse([])),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await factureService.getAll();

      expect(result).toEqual([]);
    });
  });

  describe('getById', () => {
    it('should fetch facture by id with full details', async () => {
      const mockDetailedFacture = {
        ...mockFacture,
        client: { id: 'client-123', nom: 'Dupont', prenom: 'Jean', email: 'jean@example.com' },
        intervention: { id: 'int-123', numero_intervention: 'INT-2024-0001', probleme_reporte: 'Test' },
      };

      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse(mockDetailedFacture)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await factureService.getById('fac-123');

      expect(mockQuery.eq).toHaveBeenCalledWith('id', 'fac-123');
      expect(result).toEqual(mockDetailedFacture);
      expect(result.client).toBeDefined();
      expect(result.intervention).toBeDefined();
    });

    it('should throw error when facture not found', async () => {
      const mockError = new Error('Facture not found');
      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockErrorResponse(mockError)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      await expect(factureService.getById('nonexistent')).rejects.toThrow('Facture not found');
    });
  });

  describe('create', () => {
    it('should create facture with all fields and calculate TTC', async () => {
      const newFacture: CreateFactureData = {
        client_id: 'client-123',
        intervention_id: 'int-123',
        montant_ht: 200,
        taux_tva: 20,
        date_emission: '2024-06-15',
        date_echeance: '2024-07-15',
        notes: 'Test facture',
      };

      // Mock count for numero generation
      const countQuery = {
        select: vi.fn().mockResolvedValue({ count: 10, error: null }),
      };

      // Mock insert
      const insertQuery = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse({
          ...mockFacture,
          ...newFacture,
          numero_facture: 'FAC-2024-00011',
          montant_ttc: 240, // 200 * 1.20
          statut: 'brouillon',
        })),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(countQuery as any)
        .mockReturnValueOnce(insertQuery as any);

      const result = await factureService.create(newFacture);

      expect(result.numero_facture).toBe('FAC-2024-00011');
      expect(result.montant_ttc).toBe(240);
      expect(result.statut).toBe('brouillon');
      expect(insertQuery.insert).toHaveBeenCalledWith([{
        ...newFacture,
        numero_facture: 'FAC-2024-00011',
        taux_tva: 20,
        montant_ttc: 240,
        statut: 'brouillon',
        date_emission: '2024-06-15',
        date_echeance: '2024-07-15',
      }]);
    });

    it('should create facture with default TVA 20%', async () => {
      const minimalFacture: CreateFactureData = {
        client_id: 'client-123',
        montant_ht: 100,
      };

      const countQuery = {
        select: vi.fn().mockResolvedValue({ count: 0, error: null }),
      };

      const insertQuery = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse({
          ...mockFacture,
          numero_facture: 'FAC-2024-00001',
          montant_ht: 100,
          taux_tva: 20,
          montant_ttc: 120,
        })),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(countQuery as any)
        .mockReturnValueOnce(insertQuery as any);

      const result = await factureService.create(minimalFacture);

      expect(result.taux_tva).toBe(20);
      expect(result.montant_ttc).toBe(120);
    });

    it('should generate default dates (today + 30 days)', async () => {
      const factureData: CreateFactureData = {
        client_id: 'client-123',
        montant_ht: 200,
      };

      const countQuery = {
        select: vi.fn().mockResolvedValue({ count: 5, error: null }),
      };

      const insertQuery = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse({
          ...mockFacture,
          date_emission: '2024-06-15',
          date_echeance: '2024-07-15', // +30 days
        })),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(countQuery as any)
        .mockReturnValueOnce(insertQuery as any);

      const result = await factureService.create(factureData);

      expect(insertQuery.insert).toHaveBeenCalledWith([
        expect.objectContaining({
          date_emission: '2024-06-15',
          date_echeance: '2024-07-15',
        })
      ]);
    });

    it('should handle null count when generating numero', async () => {
      const factureData: CreateFactureData = {
        client_id: 'client-123',
        montant_ht: 200,
      };

      const countQuery = {
        select: vi.fn().mockResolvedValue({ count: null, error: null }),
      };

      const insertQuery = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse({
          ...mockFacture,
          numero_facture: 'FAC-2024-00001',
        })),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(countQuery as any)
        .mockReturnValueOnce(insertQuery as any);

      const result = await factureService.create(factureData);

      expect(result.numero_facture).toBe('FAC-2024-00001');
    });

    it('should throw error on creation failure', async () => {
      const countQuery = {
        select: vi.fn().mockResolvedValue({ count: 5, error: null }),
      };

      const mockError = new Error('Insert failed');
      const insertQuery = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockErrorResponse(mockError)),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(countQuery as any)
        .mockReturnValueOnce(insertQuery as any);

      await expect(factureService.create({
        client_id: 'client-123',
        montant_ht: 200,
      })).rejects.toThrow('Insert failed');
    });
  });

  describe('update', () => {
    it('should update simple fields without recalculation', async () => {
      const updates: Partial<Facture> = {
        notes: 'Updated notes',
        mode_paiement: 'virement',
      };

      const mockQuery = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse({
          ...mockFacture,
          ...updates,
        })),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await factureService.update('fac-123', updates);

      expect(mockQuery.update).toHaveBeenCalledWith(updates);
      expect(result.notes).toBe('Updated notes');
    });

    it('should recalculate montant_ttc when montant_ht changes', async () => {
      const updates: Partial<Facture> = {
        montant_ht: 300,
      };

      // Mock getById
      const getByIdQuery = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse(mockFacture)),
      };

      // Mock update
      const updateQuery = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse({
          ...mockFacture,
          montant_ht: 300,
          montant_ttc: 360, // 300 * 1.20
        })),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(getByIdQuery as any)
        .mockReturnValueOnce(updateQuery as any);

      const result = await factureService.update('fac-123', updates);

      expect(updateQuery.update).toHaveBeenCalledWith({
        montant_ht: 300,
        montant_ttc: 360,
      });
      expect(result.montant_ttc).toBe(360);
    });

    it('should recalculate montant_ttc when taux_tva changes', async () => {
      const updates: Partial<Facture> = {
        taux_tva: 10,
      };

      const getByIdQuery = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse(mockFacture)),
      };

      const updateQuery = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse({
          ...mockFacture,
          taux_tva: 10,
          montant_ttc: 220, // 200 * 1.10
        })),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(getByIdQuery as any)
        .mockReturnValueOnce(updateQuery as any);

      const result = await factureService.update('fac-123', updates);

      expect(result.montant_ttc).toBe(220);
    });

    it('should throw error when updating non-existent facture', async () => {
      const mockError = new Error('Facture not found');
      const mockQuery = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockErrorResponse(mockError)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      await expect(factureService.update('nonexistent', { notes: 'test' }))
        .rejects.toThrow('Facture not found');
    });
  });

  describe('markAsSent', () => {
    it('should mark facture as sent (envoyee)', async () => {
      const mockQuery = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse({
          ...mockFacture,
          statut: 'envoyee',
        })),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await factureService.markAsSent('fac-123');

      expect(mockQuery.update).toHaveBeenCalledWith({ statut: 'envoyee' });
      expect(result.statut).toBe('envoyee');
    });
  });

  describe('markAsPaid', () => {
    it('should mark facture as paid with mode and date', async () => {
      const mockQuery = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse({
          ...mockFacture,
          statut: 'payee',
          mode_paiement: 'virement',
          date_paiement: '2024-06-15',
        })),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await factureService.markAsPaid('fac-123', 'virement');

      expect(mockQuery.update).toHaveBeenCalledWith({
        statut: 'payee',
        mode_paiement: 'virement',
        date_paiement: '2024-06-15',
      });
      expect(result.statut).toBe('payee');
      expect(result.mode_paiement).toBe('virement');
    });
  });

  describe('cancel', () => {
    it('should mark facture as cancelled', async () => {
      const mockQuery = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse({
          ...mockFacture,
          statut: 'annulee',
        })),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await factureService.cancel('fac-123');

      expect(mockQuery.update).toHaveBeenCalledWith({ statut: 'annulee' });
      expect(result.statut).toBe('annulee');
    });
  });

  describe('delete', () => {
    it('should delete facture by id', async () => {
      const mockQuery = {
        delete: vi.fn().mockReturnThis(),
        eq: vi.fn().mockResolvedValue(mockSuccessResponse(null)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      await factureService.delete('fac-to-delete');

      expect(supabase.from).toHaveBeenCalledWith('factures');
      expect(mockQuery.delete).toHaveBeenCalled();
      expect(mockQuery.eq).toHaveBeenCalledWith('id', 'fac-to-delete');
    });

    it('should throw error on delete failure', async () => {
      const mockError = new Error('Cannot delete');
      const mockQuery = {
        delete: vi.fn().mockReturnThis(),
        eq: vi.fn().mockResolvedValue(mockErrorResponse(mockError)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      await expect(factureService.delete('fac-123')).rejects.toThrow('Cannot delete');
    });
  });

  describe('getByClient', () => {
    it('should fetch factures for specific client', async () => {
      const mockFactures = [
        { ...mockFacture, id: 'fac-1' },
        { ...mockFacture, id: 'fac-2' },
      ];

      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue(mockSuccessResponse(mockFactures)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await factureService.getByClient('client-123');

      expect(mockQuery.eq).toHaveBeenCalledWith('client_id', 'client-123');
      expect(mockQuery.order).toHaveBeenCalledWith('date_emission', { ascending: false });
      expect(result).toEqual(mockFactures);
      expect(result.length).toBe(2);
    });

    it('should return empty array when client has no factures', async () => {
      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue(mockSuccessResponse([])),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await factureService.getByClient('client-456');

      expect(result).toEqual([]);
    });

    it('should throw error on fetch failure', async () => {
      const mockError = new Error('Fetch failed');
      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue(mockErrorResponse(mockError)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      await expect(factureService.getByClient('client-123')).rejects.toThrow('Fetch failed');
    });
  });

  describe('getByStatut', () => {
    it('should fetch factures by statut with client info', async () => {
      const mockFactures = [
        {
          ...mockFacture,
          statut: 'payee' as const,
          client: { nom: 'Dupont', prenom: 'Jean' },
        },
        {
          ...mockFacture,
          id: 'fac-124',
          statut: 'payee' as const,
          client: { nom: 'Martin', prenom: 'Marie' },
        },
      ];

      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue(mockSuccessResponse(mockFactures)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await factureService.getByStatut('payee');

      expect(mockQuery.eq).toHaveBeenCalledWith('statut', 'payee');
      expect(result).toEqual(mockFactures);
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

      await expect(factureService.getByStatut('brouillon')).rejects.toThrow('Filter failed');
    });
  });

  describe('getUnpaid', () => {
    it('should fetch unpaid factures (envoyee + en_retard)', async () => {
      const mockUnpaidFactures = [
        { ...mockFacture, statut: 'envoyee' as const },
        { ...mockFacture, id: 'fac-124', statut: 'en_retard' as const },
      ];

      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        in: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue(mockSuccessResponse(mockUnpaidFactures)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await factureService.getUnpaid();

      expect(mockQuery.in).toHaveBeenCalledWith('statut', ['envoyee', 'en_retard']);
      expect(mockQuery.order).toHaveBeenCalledWith('date_echeance', { ascending: true });
      expect(result).toEqual(mockUnpaidFactures);
      expect(result.length).toBe(2);
    });

    it('should throw error on fetch failure', async () => {
      const mockError = new Error('Fetch failed');
      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        in: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue(mockErrorResponse(mockError)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      await expect(factureService.getUnpaid()).rejects.toThrow('Fetch failed');
    });
  });

  describe('markOverdueFactures', () => {
    it('should mark overdue factures as en_retard', async () => {
      const mockOverdueFactures = [
        { ...mockFacture, statut: 'en_retard' as const, date_echeance: '2024-06-01' },
      ];

      const mockQuery = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        lt: vi.fn().mockReturnThis(),
        select: vi.fn().mockResolvedValue(mockSuccessResponse(mockOverdueFactures)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await factureService.markOverdueFactures();

      expect(mockQuery.update).toHaveBeenCalledWith({ statut: 'en_retard' });
      expect(mockQuery.eq).toHaveBeenCalledWith('statut', 'envoyee');
      expect(mockQuery.lt).toHaveBeenCalledWith('date_echeance', '2024-06-15');
      expect(result).toEqual(mockOverdueFactures);
      expect(result.length).toBe(1);
    });

    it('should return empty array when no overdue factures', async () => {
      const mockQuery = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        lt: vi.fn().mockReturnThis(),
        select: vi.fn().mockResolvedValue(mockSuccessResponse([])),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await factureService.markOverdueFactures();

      expect(result).toEqual([]);
    });

    it('should throw error on update failure', async () => {
      const mockError = new Error('Update failed');
      const mockQuery = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        lt: vi.fn().mockReturnThis(),
        select: vi.fn().mockResolvedValue(mockErrorResponse(mockError)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      await expect(factureService.markOverdueFactures()).rejects.toThrow('Update failed');
    });
  });

  describe('getStats', () => {
    it('should calculate facture statistics', async () => {
      const mockFactures = [
        { statut: 'brouillon', montant_ttc: 100, date_emission: '2024-06-15' },
        { statut: 'envoyee', montant_ttc: 200, date_emission: '2024-06-14' },
        { statut: 'payee', montant_ttc: 300, date_emission: '2024-06-13' },
        { statut: 'payee', montant_ttc: 250, date_emission: '2024-06-12' },
        { statut: 'en_retard', montant_ttc: 150, date_emission: '2024-06-11' },
        { statut: 'payee', montant_ttc: 400, date_emission: '2024-05-15' }, // Autre mois
      ];

      const mockQuery = {
        select: vi.fn().mockResolvedValue(mockSuccessResponse(mockFactures)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const stats = await factureService.getStats();

      expect(stats.total).toBe(6);
      expect(stats.brouillon).toBe(1);
      expect(stats.envoyees).toBe(1);
      expect(stats.payees).toBe(3);
      expect(stats.en_retard).toBe(1);
      expect(stats.ca_total).toBe(950); // 300 + 250 + 400 (only payees)
      expect(stats.ca_mois).toBe(550); // June only: 300 + 250 (not May's 400)
      expect(stats.montant_impaye).toBe(350); // 200 (envoyee) + 150 (en_retard)
    });

    it('should handle empty factures list', async () => {
      const mockQuery = {
        select: vi.fn().mockResolvedValue(mockSuccessResponse([])),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const stats = await factureService.getStats();

      expect(stats.total).toBe(0);
      expect(stats.brouillon).toBe(0);
      expect(stats.envoyees).toBe(0);
      expect(stats.payees).toBe(0);
      expect(stats.en_retard).toBe(0);
      expect(stats.ca_total).toBe(0);
      expect(stats.ca_mois).toBe(0);
      expect(stats.montant_impaye).toBe(0);
    });

    it('should throw error on stats fetch failure', async () => {
      const mockError = new Error('Stats failed');
      const mockQuery = {
        select: vi.fn().mockResolvedValue(mockErrorResponse(mockError)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      await expect(factureService.getStats()).rejects.toThrow('Stats failed');
    });
  });
});
