import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { stockService, type Piece, type CreatePieceData } from '@/services/stockService';

/**
 * Hook pour récupérer toutes les pièces
 */
export function useStock() {
  return useQuery({
    queryKey: ['stock'],
    queryFn: () => stockService.getAll(),
    staleTime: 30000, // 30 secondes
  });
}

/**
 * Hook pour récupérer une pièce par ID
 */
export function usePiece(id: string) {
  return useQuery({
    queryKey: ['stock', id],
    queryFn: () => stockService.getById(id),
    enabled: !!id,
  });
}

/**
 * Hook pour rechercher des pièces
 */
export function useStockSearch(searchTerm: string) {
  return useQuery({
    queryKey: ['stock', 'search', searchTerm],
    queryFn: () => stockService.search(searchTerm),
    enabled: searchTerm.length >= 2,
  });
}

/**
 * Hook pour récupérer pièces en alerte stock
 */
export function useLowStock() {
  return useQuery({
    queryKey: ['stock', 'low'],
    queryFn: () => stockService.getLowStock(),
    staleTime: 10000, // 10 secondes - refresh plus fréquent
  });
}

/**
 * Hook pour filtrer par catégorie
 */
export function useStockByCategorie(categorie: string) {
  return useQuery({
    queryKey: ['stock', 'categorie', categorie],
    queryFn: () => stockService.getByCategorie(categorie),
    enabled: !!categorie,
  });
}

/**
 * Hook pour statistiques stock
 */
export function useStockStats() {
  return useQuery({
    queryKey: ['stock', 'stats'],
    queryFn: () => stockService.getStats(),
    staleTime: 60000, // 1 minute
  });
}

/**
 * Hook pour créer une pièce
 */
export function useCreatePiece() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreatePieceData) => stockService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock'] });
    },
  });
}

/**
 * Hook pour mettre à jour une pièce
 */
export function useUpdatePiece() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<CreatePieceData> }) =>
      stockService.update(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock'] });
    },
  });
}

/**
 * Hook pour supprimer une pièce
 */
export function useDeletePiece() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => stockService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock'] });
    },
  });
}

/**
 * Hook pour entrée stock (ajout quantité)
 */
export function useStockIn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, quantite }: { id: string; quantite: number }) =>
      stockService.stockIn(id, quantite),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock'] });
    },
  });
}

/**
 * Hook pour sortie stock (retrait quantité)
 */
export function useStockOut() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, quantite }: { id: string; quantite: number }) =>
      stockService.stockOut(id, quantite),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock'] });
    },
  });
}
