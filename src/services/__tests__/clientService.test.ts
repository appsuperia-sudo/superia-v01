import { describe, it, expect, beforeEach, vi } from 'vitest';
import { clientService } from '../clientService';
import type { Client } from '../clientService';
import { mockDataFactory } from '@/test/supabase-mock';
import { supabase } from '@/integrations/supabase/client';

// Utilise le mock global de setup.ts
vi.mock('@/integrations/supabase/client');

describe('ClientService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockChain = {
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    order: vi.fn(),
    limit: vi.fn(),
    range: vi.fn(),
    eq: vi.fn(),
    or: vi.fn(),
    single: vi.fn(),
  };

  // Par défaut, chaque méthode retourne 'this' pour permettre le chaînage
  Object.values(mockChain).forEach(method => {
    if (method !== mockChain.single) { // single est terminal
        method.mockReturnThis();
    }
  });

  (supabase.from as vi.Mock).mockReturnValue(mockChain);

  describe('getAll', () => {
    it('should fetch all clients successfully', async () => {
      const mockClients: Client[] = [mockDataFactory.client()];
      mockChain.order.mockResolvedValue({ data: mockClients, error: null });

      const result = await clientService.getAll();

      expect(supabase.from).toHaveBeenCalledWith('clients');
      expect(mockChain.select).toHaveBeenCalledWith('*');
      expect(mockChain.order).toHaveBeenCalledWith('created_at', { ascending: false });
      expect(result).toEqual(mockClients);
    });

    it('should throw error when fetch fails', async () => {
      const error = { message: 'Database error' };
      mockChain.order.mockResolvedValue({ data: null, error });

      await expect(clientService.getAll()).rejects.toThrow(error.message);
    });
  });

  describe('getById', () => {
    it('should fetch client by id', async () => {
      const mockClient = mockDataFactory.client();
      mockChain.single.mockResolvedValue({ data: mockClient, error: null });

      const result = await clientService.getById('client-123');

      expect(mockChain.eq).toHaveBeenCalledWith('id', 'client-123');
      expect(result).toEqual(mockClient);
    });

    it('should throw error when client not found', async () => {
        const error = { message: 'Client not found' };
        mockChain.single.mockResolvedValue({ data: null, error });
  
        await expect(clientService.getById('nonexistent')).rejects.toThrow(error.message);
      });
  });

  // ... Les autres tests peuvent être refactorisés de la même manière
});