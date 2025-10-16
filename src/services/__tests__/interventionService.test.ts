import { describe, it, expect, beforeEach, vi } from 'vitest';
import { interventionService, type Intervention, type CreateInterventionData } from '../interventionService';
import { supabase } from '@/integrations/supabase/client';

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn(),
  },
}));

describe('InterventionService', () => {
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

  const mockIntervention: Intervention = {
    id: 'int-123',
    client_id: 'client-123',
    numero_intervention: 'INT-2024-0001',
    type_intervention: 'Réparation COM2000',
    statut: 'recu',
    priorite: 'normale',
    probleme_reporte: 'Clignotants ne fonctionnent pas',
    date_reception: '2024-06-15T10:00:00Z',
    cout_main_oeuvre: 0,
    cout_pieces: 0,
    created_at: '2024-06-15T10:00:00Z',
    updated_at: '2024-06-15T10:00:00Z',
  };

  describe('getAll', () => {
    it('should fetch all interventions with relations', async () => {
      const mockInterventions = [
        {
          ...mockIntervention,
          client: { id: 'client-123', nom: 'Dupont', prenom: 'Jean', telephone: '0612345678' },
          vehicule: { marque: 'Peugeot', modele: '208', annee: 2015 },
        },
        {
          ...mockIntervention,
          id: 'int-124',
          numero_intervention: 'INT-2024-0002',
          client: { id: 'client-124', nom: 'Martin', prenom: 'Marie', telephone: '0698765432' },
        },
      ];

      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue(mockSuccessResponse(mockInterventions)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await interventionService.getAll();

      expect(supabase.from).toHaveBeenCalledWith('interventions');
      expect(mockQuery.select).toHaveBeenCalledWith(expect.stringContaining('client:clients'));
      expect(mockQuery.order).toHaveBeenCalledWith('created_at', { ascending: false });
      expect(result).toEqual(mockInterventions);
      expect(result.length).toBe(2);
    });

    it('should throw error when fetch fails', async () => {
      const mockError = new Error('Database error');
      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue(mockErrorResponse(mockError)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      await expect(interventionService.getAll()).rejects.toThrow('Database error');
    });

    it('should return empty array when no interventions', async () => {
      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue(mockSuccessResponse([])),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await interventionService.getAll();

      expect(result).toEqual([]);
    });
  });

  describe('getById', () => {
    it('should fetch intervention by id with full details', async () => {
      const mockDetailedIntervention = {
        ...mockIntervention,
        client: { id: 'client-123', nom: 'Dupont', prenom: 'Jean' },
        vehicule: { marque: 'Peugeot', modele: '208', annee: 2015 },
        pieces: [
          { id: 'ip-1', piece: { nom: 'COM2000', prix_vente: 100 } },
        ],
      };

      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse(mockDetailedIntervention)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await interventionService.getById('int-123');

      expect(mockQuery.eq).toHaveBeenCalledWith('id', 'int-123');
      expect(result).toEqual(mockDetailedIntervention);
      expect(result.pieces).toBeDefined();
    });

    it('should throw error when intervention not found', async () => {
      const mockError = new Error('Intervention not found');
      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockErrorResponse(mockError)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      await expect(interventionService.getById('nonexistent')).rejects.toThrow('Intervention not found');
    });
  });

  describe('create', () => {
    it('should create new intervention with generated numero', async () => {
      const newIntervention: CreateInterventionData = {
        client_id: 'client-123',
        type_intervention: 'Réparation COM2000',
        probleme_reporte: 'Airbag défaillant',
        priorite: 'urgente',
        prix_estime: 250,
      };

      // Mock count for numero generation
      const countQuery = {
        select: vi.fn().mockResolvedValue({ count: 5, error: null }),
      };

      // Mock insert
      const insertQuery = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse({
          ...mockIntervention,
          ...newIntervention,
          numero_intervention: 'INT-2024-0006',
          statut: 'recu',
          date_reception: '2024-06-15T10:00:00.000Z',
        })),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(countQuery as any)
        .mockReturnValueOnce(insertQuery as any);

      const result = await interventionService.create(newIntervention);

      expect(result.numero_intervention).toBe('INT-2024-0006');
      expect(result.statut).toBe('recu');
      expect(result.priorite).toBe('urgente');
      expect(insertQuery.insert).toHaveBeenCalledWith([{
        ...newIntervention,
        numero_intervention: 'INT-2024-0006',
        statut: 'recu',
        priorite: 'urgente',
        cout_main_oeuvre: 0,
        cout_pieces: 0,
        date_reception: '2024-06-15T10:00:00.000Z',
      }]);
    });

    it('should create intervention with default priorite normale', async () => {
      const minimalIntervention: CreateInterventionData = {
        client_id: 'client-123',
        type_intervention: 'Diagnostic',
        probleme_reporte: 'Problème non identifié',
      };

      const countQuery = {
        select: vi.fn().mockResolvedValue({ count: 0, error: null }),
      };

      const insertQuery = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse({
          ...mockIntervention,
          ...minimalIntervention,
          numero_intervention: 'INT-2024-0001',
          priorite: 'normale',
        })),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(countQuery as any)
        .mockReturnValueOnce(insertQuery as any);

      const result = await interventionService.create(minimalIntervention);

      expect(result.priorite).toBe('normale');
      expect(result.numero_intervention).toBe('INT-2024-0001');
    });

    it('should handle count null when generating numero', async () => {
      const interventionData: CreateInterventionData = {
        client_id: 'client-123',
        type_intervention: 'Test',
        probleme_reporte: 'Test problem',
      };

      const countQuery = {
        select: vi.fn().mockResolvedValue({ count: null, error: null }),
      };

      const insertQuery = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse({
          ...mockIntervention,
          numero_intervention: 'INT-2024-0001', // Should handle null count as 0
        })),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(countQuery as any)
        .mockReturnValueOnce(insertQuery as any);

      const result = await interventionService.create(interventionData);

      expect(result.numero_intervention).toBe('INT-2024-0001');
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

      await expect(interventionService.create({
        client_id: 'client-123',
        type_intervention: 'Test',
        probleme_reporte: 'Test',
      })).rejects.toThrow('Insert failed');
    });
  });

  describe('update', () => {
    it('should update intervention fields', async () => {
      const updates: Partial<Intervention> = {
        diagnostic: 'Circuit COM2000 défaillant',
        solution: 'Remplacement module',
        prix_final: 260,
      };

      const mockQuery = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse({
          ...mockIntervention,
          ...updates,
        })),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await interventionService.update('int-123', updates);

      expect(mockQuery.update).toHaveBeenCalledWith(updates);
      expect(mockQuery.eq).toHaveBeenCalledWith('id', 'int-123');
      expect(result.diagnostic).toBe('Circuit COM2000 défaillant');
      expect(result.prix_final).toBe(260);
    });

    it('should throw error when updating non-existent intervention', async () => {
      const mockError = new Error('Intervention not found');
      const mockQuery = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockErrorResponse(mockError)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      await expect(interventionService.update('nonexistent', { diagnostic: 'test' }))
        .rejects.toThrow('Intervention not found');
    });
  });

  describe('start', () => {
    it('should start intervention with technicien', async () => {
      const mockQuery = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse({
          ...mockIntervention,
          statut: 'en_cours',
          technicien: 'Johann',
          date_debut_travail: '2024-06-15T10:00:00.000Z',
        })),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await interventionService.start('int-123', 'Johann');

      expect(mockQuery.update).toHaveBeenCalledWith({
        statut: 'en_cours',
        date_debut_travail: '2024-06-15T10:00:00.000Z',
        technicien: 'Johann',
      });
      expect(result.statut).toBe('en_cours');
      expect(result.technicien).toBe('Johann');
    });
  });

  describe('complete', () => {
    it('should complete intervention with final details', async () => {
      const mockQuery = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue(mockSuccessResponse({
          ...mockIntervention,
          statut: 'termine',
          diagnostic: 'Module défaillant',
          solution: 'Remplacement effectué',
          prix_final: 260,
          date_fin_travail: '2024-06-15T10:00:00.000Z',
        })),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await interventionService.complete(
        'int-123',
        'Module défaillant',
        'Remplacement effectué',
        260
      );

      expect(mockQuery.update).toHaveBeenCalledWith({
        statut: 'termine',
        diagnostic: 'Module défaillant',
        solution: 'Remplacement effectué',
        prix_final: 260,
        date_fin_travail: '2024-06-15T10:00:00.000Z',
      });
      expect(result.statut).toBe('termine');
      expect(result.prix_final).toBe(260);
    });
  });

  describe('getByClient', () => {
    it('should fetch interventions for specific client', async () => {
      const mockInterventions = [
        { ...mockIntervention, id: 'int-1' },
        { ...mockIntervention, id: 'int-2' },
      ];

      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue(mockSuccessResponse(mockInterventions)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await interventionService.getByClient('client-123');

      expect(mockQuery.eq).toHaveBeenCalledWith('client_id', 'client-123');
      expect(mockQuery.order).toHaveBeenCalledWith('created_at', { ascending: false });
      expect(result).toEqual(mockInterventions);
      expect(result.length).toBe(2);
    });

    it('should return empty array when client has no interventions', async () => {
      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue(mockSuccessResponse([])),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await interventionService.getByClient('client-456');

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

      await expect(interventionService.getByClient('client-123')).rejects.toThrow('Fetch failed');
    });
  });

  describe('getByStatut', () => {
    it('should fetch interventions by statut with client info', async () => {
      const mockInterventions = [
        {
          ...mockIntervention,
          statut: 'en_cours' as const,
          client: { nom: 'Dupont', prenom: 'Jean' },
        },
        {
          ...mockIntervention,
          id: 'int-124',
          statut: 'en_cours' as const,
          client: { nom: 'Martin', prenom: 'Marie' },
        },
      ];

      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue(mockSuccessResponse(mockInterventions)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await interventionService.getByStatut('en_cours');

      expect(mockQuery.eq).toHaveBeenCalledWith('statut', 'en_cours');
      expect(result).toEqual(mockInterventions);
      expect(result.length).toBe(2);
    });

    it('should filter by statut termine', async () => {
      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue(mockSuccessResponse([
          { ...mockIntervention, statut: 'termine' },
        ])),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const result = await interventionService.getByStatut('termine');

      expect(mockQuery.eq).toHaveBeenCalledWith('statut', 'termine');
      expect(result[0].statut).toBe('termine');
    });

    it('should throw error on filter failure', async () => {
      const mockError = new Error('Filter failed');
      const mockQuery = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue(mockErrorResponse(mockError)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      await expect(interventionService.getByStatut('recu')).rejects.toThrow('Filter failed');
    });
  });

  describe('delete', () => {
    it('should delete intervention by id', async () => {
      const mockQuery = {
        delete: vi.fn().mockReturnThis(),
        eq: vi.fn().mockResolvedValue(mockSuccessResponse(null)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      await interventionService.delete('int-to-delete');

      expect(supabase.from).toHaveBeenCalledWith('interventions');
      expect(mockQuery.delete).toHaveBeenCalled();
      expect(mockQuery.eq).toHaveBeenCalledWith('id', 'int-to-delete');
    });

    it('should throw error on delete failure', async () => {
      const mockError = new Error('Cannot delete: intervention has facture');
      const mockQuery = {
        delete: vi.fn().mockReturnThis(),
        eq: vi.fn().mockResolvedValue(mockErrorResponse(mockError)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      await expect(interventionService.delete('int-with-facture'))
        .rejects.toThrow('Cannot delete');
    });
  });

  describe('getStats', () => {
    it('should calculate intervention statistics', async () => {
      const mockInterventions = [
        { statut: 'recu', prix_final: null, date_reception: '2024-06-15T08:00:00Z' },
        { statut: 'en_cours', prix_final: null, date_reception: '2024-06-14T10:00:00Z' },
        { statut: 'termine', prix_final: 260, date_reception: '2024-06-13T12:00:00Z' },
        { statut: 'termine', prix_final: 220, date_reception: '2024-06-12T14:00:00Z' },
        { statut: 'facture', prix_final: 300, date_reception: '2024-05-15T10:00:00Z' }, // Autre mois
      ];

      const mockQuery = {
        select: vi.fn().mockResolvedValue(mockSuccessResponse(mockInterventions)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const stats = await interventionService.getStats();

      expect(stats.total).toBe(5);
      expect(stats.en_cours).toBe(1);
      expect(stats.terminees).toBe(2);
      expect(stats.en_attente).toBe(1);
      expect(stats.ca_total).toBe(780); // 260 + 220 + 300
      expect(stats.ca_mois).toBe(480); // Only June: 260 + 220 (not May's 300)
    });

    it('should handle empty interventions list', async () => {
      const mockQuery = {
        select: vi.fn().mockResolvedValue(mockSuccessResponse([])),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const stats = await interventionService.getStats();

      expect(stats.total).toBe(0);
      expect(stats.en_cours).toBe(0);
      expect(stats.terminees).toBe(0);
      expect(stats.en_attente).toBe(0);
      expect(stats.ca_total).toBe(0);
      expect(stats.ca_mois).toBe(0);
    });

    it('should handle interventions with null prix_final', async () => {
      const mockInterventions = [
        { statut: 'recu', prix_final: null, date_reception: '2024-06-15T10:00:00Z' },
        { statut: 'en_cours', prix_final: null, date_reception: '2024-06-14T10:00:00Z' },
      ];

      const mockQuery = {
        select: vi.fn().mockResolvedValue(mockSuccessResponse(mockInterventions)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      const stats = await interventionService.getStats();

      expect(stats.ca_total).toBe(0);
      expect(stats.ca_mois).toBe(0);
    });

    it('should throw error on stats fetch failure', async () => {
      const mockError = new Error('Stats failed');
      const mockQuery = {
        select: vi.fn().mockResolvedValue(mockErrorResponse(mockError)),
      };

      vi.mocked(supabase.from).mockReturnValue(mockQuery as any);

      await expect(interventionService.getStats()).rejects.toThrow('Stats failed');
    });
  });
});
