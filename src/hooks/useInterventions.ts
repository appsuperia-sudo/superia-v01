import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { interventionService, type Intervention, type CreateInterventionData } from '@/services';

/**
 * Hook pour récupérer toutes les interventions
 */
export function useInterventions() {
  return useQuery({
    queryKey: ['interventions'],
    queryFn: () => interventionService.getAll(),
    staleTime: 30000,
  });
}

/**
 * Hook pour récupérer une intervention par ID
 */
export function useIntervention(id: string) {
  return useQuery({
    queryKey: ['interventions', id],
    queryFn: () => interventionService.getById(id),
    enabled: !!id,
  });
}

/**
 * Hook pour interventions par client
 */
export function useInterventionsByClient(clientId: string) {
  return useQuery({
    queryKey: ['interventions', 'client', clientId],
    queryFn: () => interventionService.getByClient(clientId),
    enabled: !!clientId,
  });
}

/**
 * Hook pour interventions par statut
 */
export function useInterventionsByStatut(statut: Intervention['statut']) {
  return useQuery({
    queryKey: ['interventions', 'statut', statut],
    queryFn: () => interventionService.getByStatut(statut),
  });
}

/**
 * Hook pour statistiques interventions
 */
export function useInterventionStats() {
  return useQuery({
    queryKey: ['interventions', 'stats'],
    queryFn: () => interventionService.getStats(),
    staleTime: 60000,
  });
}

/**
 * Hook pour créer une intervention
 */
export function useCreateIntervention() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateInterventionData) => interventionService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interventions'] });
    },
  });
}

/**
 * Hook pour mettre à jour intervention
 */
export function useUpdateIntervention() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Intervention> }) =>
      interventionService.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['interventions'] });
      queryClient.invalidateQueries({ queryKey: ['interventions', variables.id] });
    },
  });
}

/**
 * Hook pour démarrer intervention
 */
export function useStartIntervention() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, technicien }: { id: string; technicien: string }) =>
      interventionService.start(id, technicien),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interventions'] });
    },
  });
}

/**
 * Hook pour terminer intervention
 */
export function useCompleteIntervention() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, diagnostic, solution, prixFinal }: {
      id: string;
      diagnostic: string;
      solution: string;
      prixFinal: number;
    }) => interventionService.complete(id, diagnostic, solution, prixFinal),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interventions'] });
    },
  });
}

/**
 * Hook pour supprimer intervention
 */
export function useDeleteIntervention() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => interventionService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interventions'] });
    },
  });
}
