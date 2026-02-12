/**
 * 📊 STOCK HISTORY MODAL
 *
 * Modal affichant l'historique complet des mouvements d'une pièce
 * - Chronologie entrées/sorties
 * - Stock avant/après chaque mouvement
 * - Raisons et références
 * - Statistiques globales
 */

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  TrendingUp,
  TrendingDown,
  Edit,
  Package,
  Calendar,
  FileText,
  Loader2,
  AlertCircle
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

interface StockMovement {
  id: string;
  type: 'entree' | 'sortie' | 'ajustement' | 'initial';
  quantite: number;
  stock_avant: number;
  stock_apres: number;
  raison: string | null;
  reference_externe: string | null;
  created_at: string;
  notes: string | null;
}

interface StockHistoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pieceId: string | null;
  pieceNom: string;
}

export function StockHistoryModal({ open, onOpenChange, pieceId, pieceNom }: StockHistoryModalProps) {
  const [loading, setLoading] = useState(false);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Load movements when modal opens
  useEffect(() => {
    if (open && pieceId) {
      loadMovements();
    } else {
      setMovements([]);
      setError(null);
    }
  }, [open, pieceId]);

  const loadMovements = async () => {
    if (!pieceId) return;

    setLoading(true);
    setError(null);

    try {
      console.log(`📊 Chargement historique pièce ${pieceId}...`);

      const { data, error: queryError } = await supabase
        .from('stock_movements')
        .select('*')
        .eq('piece_id', pieceId)
        .order('created_at', { ascending: false }); // Plus récent en premier

      if (queryError) throw queryError;

      console.log(`✅ ${data?.length || 0} mouvements chargés`);
      setMovements(data || []);
    } catch (err: unknown) {
      console.error('❌ Erreur chargement historique:', err);
      setError(err instanceof Error ? err.message : 'Impossible de charger l\'historique');
    } finally {
      setLoading(false);
    }
  };

  // Calcul statistiques
  const stats = {
    totalMouvements: movements.length,
    totalEntrees: movements
      .filter(m => m.type === 'entree')
      .reduce((sum, m) => sum + m.quantite, 0),
    totalSorties: movements
      .filter(m => m.type === 'sortie')
      .reduce((sum, m) => sum + Math.abs(m.quantite), 0),
    stockActuel: movements.length > 0 ? movements[0].stock_apres : 0
  };

  // Icon et couleur par type
  const getTypeDisplay = (type: StockMovement['type']) => {
    switch (type) {
      case 'entree':
        return {
          icon: TrendingUp,
          label: 'Entrée',
          color: 'text-green-500',
          bgColor: 'bg-green-500/10',
          borderColor: 'border-green-500/20'
        };
      case 'sortie':
        return {
          icon: TrendingDown,
          label: 'Sortie',
          color: 'text-red-500',
          bgColor: 'bg-red-500/10',
          borderColor: 'border-red-500/20'
        };
      case 'ajustement':
        return {
          icon: Edit,
          label: 'Ajustement',
          color: 'text-blue-500',
          bgColor: 'bg-blue-500/10',
          borderColor: 'border-blue-500/20'
        };
      case 'initial':
        return {
          icon: Package,
          label: 'Initial',
          color: 'text-slate-500',
          bgColor: 'bg-slate-500/10',
          borderColor: 'border-slate-500/20'
        };
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="w-5 h-5" />
            Historique Stock - {pieceNom}
          </DialogTitle>
          <DialogDescription>
            Suivi complet des mouvements d'entrée et sortie
          </DialogDescription>
        </DialogHeader>

        {/* Stats globales */}
        {!loading && movements.length > 0 && (
          <div className="grid grid-cols-4 gap-3 p-4 bg-slate-800/30 rounded-lg border border-slate-700">
            <div className="text-center">
              <p className="text-xs text-slate-400">Mouvements</p>
              <p className="text-lg font-bold text-white">{stats.totalMouvements}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-slate-400">Entrées</p>
              <p className="text-lg font-bold text-green-400">+{stats.totalEntrees}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-slate-400">Sorties</p>
              <p className="text-lg font-bold text-red-400">-{stats.totalSorties}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-slate-400">Stock Actuel</p>
              <p className="text-lg font-bold text-blue-400">{stats.stockActuel}</p>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="w-12 h-12 animate-spin text-primary mb-4" />
            <p className="text-muted-foreground">Chargement historique...</p>
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
            <p className="text-red-400 font-semibold mb-2">Erreur</p>
            <p className="text-sm text-muted-foreground">{error}</p>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && movements.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12">
            <Package className="w-12 h-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Aucun mouvement enregistré</p>
            <p className="text-xs text-slate-400 mt-2">
              L'historique commencera à se remplir lors des prochaines modifications
            </p>
          </div>
        )}

        {/* Chronologie mouvements */}
        {!loading && !error && movements.length > 0 && (
          <div className="flex-1 overflow-y-auto space-y-3 pr-2">
            {movements.map((movement, index) => {
              const typeDisplay = getTypeDisplay(movement.type);
              const Icon = typeDisplay.icon;
              const isFirst = index === 0;

              return (
                <div
                  key={movement.id}
                  className={`
                    relative flex gap-4 p-4 rounded-lg border transition-all
                    ${typeDisplay.bgColor} ${typeDisplay.borderColor}
                    ${isFirst ? 'ring-2 ring-blue-500/30' : ''}
                  `}
                >
                  {/* Timeline dot */}
                  <div className="flex flex-col items-center">
                    <div className={`
                      flex items-center justify-center w-10 h-10 rounded-full
                      ${typeDisplay.bgColor} border-2 ${typeDisplay.borderColor}
                    `}>
                      <Icon className={`w-5 h-5 ${typeDisplay.color}`} />
                    </div>
                    {index < movements.length - 1 && (
                      <div className="w-0.5 flex-1 bg-slate-700 mt-2" />
                    )}
                  </div>

                  {/* Contenu */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="secondary" className="text-xs">
                            {typeDisplay.label}
                          </Badge>
                          {isFirst && (
                            <Badge className="text-xs bg-blue-500/20 text-blue-400 border-blue-500/30">
                              Dernier
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm font-semibold text-white">
                          {movement.raison || 'Mouvement sans raison'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <Calendar className="w-3 h-3" />
                        {format(new Date(movement.created_at), 'dd MMM yyyy HH:mm', { locale: fr })}
                      </div>
                    </div>

                    {/* Quantités */}
                    <div className="grid grid-cols-3 gap-3 mb-2">
                      <div>
                        <p className="text-xs text-slate-400">Quantité</p>
                        <p className={`font-mono font-bold ${
                          movement.quantite > 0 ? 'text-green-400' : 'text-red-400'
                        }`}>
                          {movement.quantite > 0 ? '+' : ''}{movement.quantite}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400">Stock Avant</p>
                        <p className="font-mono text-white">{movement.stock_avant}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400">Stock Après</p>
                        <p className="font-mono font-bold text-blue-400">{movement.stock_apres}</p>
                      </div>
                    </div>

                    {/* Référence externe */}
                    {movement.reference_externe && (
                      <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
                        <FileText className="w-3 h-3" />
                        <span>Réf: {movement.reference_externe}</span>
                      </div>
                    )}

                    {/* Notes */}
                    {movement.notes && (
                      <p className="text-xs text-slate-400 mt-2 italic border-t border-slate-700 pt-2">
                        {movement.notes}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
