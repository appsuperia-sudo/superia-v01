import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { blockedNumbersService, type BlockedNumber, type CreateBlockedNumberData } from '@/services/blockedNumbersService';
import { useToast } from '@/hooks/use-toast';

const QUERY_KEY = 'blocked-numbers';

/**
 * Hook React pour gérer les numéros bloqués
 * Utilise TanStack Query pour le cache et les mutations
 */
export function useBlockedNumbers() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Query: Récupérer tous les numéros bloqués
  const {
    data: blockedNumbers = [],
    isLoading,
    error,
    refetch
  } = useQuery({
    queryKey: [QUERY_KEY],
    queryFn: () => blockedNumbersService.getAll(),
    staleTime: 30000, // 30 secondes
  });

  // Mutation: Bloquer un numéro
  const blockNumberMutation = useMutation({
    mutationFn: (data: CreateBlockedNumberData) => blockedNumbersService.blockNumber(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
      toast({
        title: "✅ Numéro bloqué",
        description: "Le numéro a été ajouté à la liste des numéros bloqués",
      });
    },
    onError: (error: unknown) => {
      console.error('[useBlockedNumbers] Error blocking number:', error);
      toast({
        variant: "destructive",
        title: "❌ Erreur",
        description: error instanceof Error ? error.message : "Impossible de bloquer le numéro",
      });
    },
  });

  // Mutation: Débloquer un numéro
  const unblockNumberMutation = useMutation({
    mutationFn: (id: string) => blockedNumbersService.unblockNumber(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
      toast({
        title: "✅ Numéro débloqué",
        description: "Le numéro a été retiré de la liste des numéros bloqués",
      });
    },
    onError: (error: unknown) => {
      console.error('[useBlockedNumbers] Error unblocking number:', error);
      toast({
        variant: "destructive",
        title: "❌ Erreur",
        description: error instanceof Error ? error.message : "Impossible de débloquer le numéro",
      });
    },
  });

  // Mutation: Supprimer un numéro
  const deleteNumberMutation = useMutation({
    mutationFn: (id: string) => blockedNumbersService.deleteNumber(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
      toast({
        title: "✅ Numéro supprimé",
        description: "Le numéro a été supprimé définitivement",
      });
    },
    onError: (error: unknown) => {
      console.error('[useBlockedNumbers] Error deleting number:', error);
      toast({
        variant: "destructive",
        title: "❌ Erreur",
        description: error instanceof Error ? error.message : "Impossible de supprimer le numéro",
      });
    },
  });

  // Fonction: Vérifier si un numéro est bloqué (temps réel)
  const isBlocked = async (telephone: string): Promise<boolean> => {
    try {
      return await blockedNumbersService.isBlocked(telephone);
    } catch (error) {
      console.error('[useBlockedNumbers] Error checking if blocked:', error);
      return false;
    }
  };

  // Fonction: Enregistrer un appel bloqué
  const logBlockedCall = async (telephone: string, blockedNumberId?: string): Promise<void> => {
    try {
      await blockedNumbersService.logBlockedCall(telephone, blockedNumberId);
      console.log('[useBlockedNumbers] Blocked call logged for:', telephone);
    } catch (error) {
      console.error('[useBlockedNumbers] Error logging blocked call:', error);
    }
  };

  // Fonction: Récupérer l'historique des appels bloqués
  const getBlockedCallsHistory = async (telephone: string) => {
    try {
      return await blockedNumbersService.getBlockedCallsHistory(telephone);
    } catch (error) {
      console.error('[useBlockedNumbers] Error fetching blocked calls history:', error);
      return [];
    }
  };

  // Fonction: Compter les appels bloqués
  const countBlockedCalls = async (blockedNumberId: string): Promise<number> => {
    try {
      return await blockedNumbersService.countBlockedCalls(blockedNumberId);
    } catch (error) {
      console.error('[useBlockedNumbers] Error counting blocked calls:', error);
      return 0;
    }
  };

  return {
    // Data
    blockedNumbers,
    isLoading,
    error,

    // Mutations
    blockNumber: blockNumberMutation.mutate,
    blockNumberAsync: blockNumberMutation.mutateAsync,
    isBlockingNumber: blockNumberMutation.isPending,

    unblockNumber: unblockNumberMutation.mutate,
    unblockNumberAsync: unblockNumberMutation.mutateAsync,
    isUnblockingNumber: unblockNumberMutation.isPending,

    deleteNumber: deleteNumberMutation.mutate,
    deleteNumberAsync: deleteNumberMutation.mutateAsync,
    isDeletingNumber: deleteNumberMutation.isPending,

    // Utilities
    isBlocked,
    logBlockedCall,
    getBlockedCallsHistory,
    countBlockedCalls,
    refetch,
  };
}
