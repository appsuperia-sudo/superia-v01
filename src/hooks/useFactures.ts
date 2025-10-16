import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { factureService, type Facture, type CreateFactureData } from '@/services/factureService';

/**
 * Hook pour récupérer toutes les factures
 */
export function useFactures() {
  return useQuery({
    queryKey: ['factures'],
    queryFn: () => factureService.getAll(),
    staleTime: 30000, // 30 secondes
  });
}

/**
 * Hook pour récupérer une facture par ID
 */
export function useFacture(id: string) {
  return useQuery({
    queryKey: ['factures', id],
    queryFn: () => factureService.getById(id),
    enabled: !!id,
  });
}

/**
 * Hook pour récupérer factures par client
 */
export function useFacturesByClient(clientId: string) {
  return useQuery({
    queryKey: ['factures', 'client', clientId],
    queryFn: () => factureService.getByClient(clientId),
    enabled: !!clientId,
  });
}

/**
 * Hook pour récupérer factures par statut
 */
export function useFacturesByStatut(statut: Facture['statut']) {
  return useQuery({
    queryKey: ['factures', 'statut', statut],
    queryFn: () => factureService.getByStatut(statut),
    enabled: !!statut,
  });
}

/**
 * Hook pour récupérer factures impayées
 */
export function useFacturesUnpaid() {
  return useQuery({
    queryKey: ['factures', 'unpaid'],
    queryFn: () => factureService.getUnpaid(),
    staleTime: 10000, // 10 secondes
  });
}

/**
 * Hook pour statistiques factures
 */
export function useFacturesStats() {
  return useQuery({
    queryKey: ['factures', 'stats'],
    queryFn: () => factureService.getStats(),
    staleTime: 60000, // 1 minute
  });
}

/**
 * Hook pour créer une facture
 */
export function useCreateFacture() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateFactureData) => factureService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['factures'] });
    },
  });
}

/**
 * Hook pour mettre à jour une facture
 */
export function useUpdateFacture() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Facture> }) =>
      factureService.update(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['factures'] });
    },
  });
}

/**
 * Hook pour marquer facture comme envoyée
 */
export function useMarkFactureAsSent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => factureService.markAsSent(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['factures'] });
    },
  });
}

/**
 * Hook pour marquer facture comme payée
 */
export function useMarkFactureAsPaid() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, modePaiement }: { id: string; modePaiement: Facture['mode_paiement'] }) =>
      factureService.markAsPaid(id, modePaiement),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['factures'] });
    },
  });
}

/**
 * Hook pour annuler facture
 */
export function useCancelFacture() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => factureService.cancel(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['factures'] });
    },
  });
}

/**
 * Hook pour supprimer une facture
 */
export function useDeleteFacture() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => factureService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['factures'] });
    },
  });
}

/**
 * Hook pour marquer factures en retard
 */
export function useMarkOverdueFactures() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => factureService.markOverdueFactures(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['factures'] });
    },
  });
}
