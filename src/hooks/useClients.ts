import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { clientService, type Client, type CreateClientData, type UpdateClientData } from '@/services';

/**
 * Hook pour récupérer tous les clients avec filtres
 */
export function useClients(filters?: { continent?: string; isFrancophone?: boolean; riskLevel?: string }) {
  return useQuery({
    queryKey: ['clients', filters],
    queryFn: () => clientService.getAll(1, 1000, filters),
    staleTime: 30000, // 30 secondes
  });
}

/**
 * Hook pour récupérer clients paginés
 */
export function useClientsPaginated(page: number = 1, pageSize: number = 50, searchTerm?: string, statut?: string) {
  return useQuery({
    queryKey: ['clients', 'paginated', page, pageSize, searchTerm, statut],
    queryFn: () => clientService.getPaginated(page, pageSize, searchTerm, statut),
    staleTime: 30000, // 30 secondes
    keepPreviousData: true, // Important pour pagination fluide
  });
}

/**
 * Hook pour récupérer un client par ID
 */
export function useClient(id: string) {
  return useQuery({
    queryKey: ['clients', id],
    queryFn: () => clientService.getById(id),
    enabled: !!id,
  });
}

/**
 * Hook pour rechercher des clients
 */
export function useClientSearch(searchTerm: string) {
  return useQuery({
    queryKey: ['clients', 'search', searchTerm],
    queryFn: () => clientService.search(searchTerm),
    enabled: searchTerm.length >= 2,
  });
}

/**
 * Hook pour filtrer clients par statut
 */
export function useClientsByStatut(statut: Client['statut']) {
  return useQuery({
    queryKey: ['clients', 'statut', statut],
    queryFn: () => clientService.getByStatut(statut),
  });
}

/**
 * Hook pour récupérer clients VIP
 */
export function useVIPClients(limit: number = 10) {
  return useQuery({
    queryKey: ['clients', 'vip', limit],
    queryFn: () => clientService.getVIPClients(limit),
  });
}

/**
 * Hook pour statistiques clients avec filtres
 */
export function useClientStats(filters?: { continent?: string; isFrancophone?: boolean; riskLevel?: string }) {
  return useQuery({
    queryKey: ['clients', 'stats', filters],
    queryFn: () => clientService.getStats(filters),
    staleTime: 60000, // 1 minute
  });
}

/**
 * Hook pour créer un client
 */
export function useCreateClient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateClientData) => clientService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
    },
  });
}

/**
 * Hook pour mettre à jour un client
 */
export function useUpdateClient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateClientData }) =>
      clientService.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['clients', variables.id] });
    },
  });
}

/**
 * Hook pour supprimer un client
 */
export function useDeleteClient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => clientService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
    },
  });
}
