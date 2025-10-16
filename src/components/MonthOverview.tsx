/**
 * VUE CE MOIS - OPTIMISÉE
 * Métriques financières et objectifs simplifiés
 */

import { useEffect, useState, useCallback, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { CalendarRange, TrendingUp, TrendingDown, Users, DollarSign, Package, Award, RefreshCw, Minus } from 'lucide-react';
import { dashboardInsights, type MonthInsights } from '@/services/dashboardInsights';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export function MonthOverview() {
  const [insights, setInsights] = useState<MonthInsights | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  const loadInsights = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await dashboardInsights.getMonthInsights();
      setInsights(data);
      setLastUpdate(new Date());
    } catch (error) {
      console.error('❌ Erreur chargement insights mois:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInsights();

    // Auto-refresh toutes les 5 minutes
    const interval = setInterval(loadInsights, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [loadInsights]);

  const profitStatus = useMemo(() => {
    if (!insights) return 'neutral';
    if (insights.profit > 0) return 'positive';
    if (insights.profit < 0) return 'negative';
    return 'neutral';
  }, [insights]);

  const getProgressColor = (progress: number) => {
    if (progress >= 100) return 'text-green-400';
    if (progress >= 80) return 'text-blue-400';
    if (progress >= 50) return 'text-yellow-400';
    return 'text-zinc-500';
  };

  if (isLoading) {
    return (
      <Card className="bg-zinc-900 border-zinc-800">
        <CardContent className="pt-6">
          <div className="flex items-center justify-center h-48">
            <div className="flex flex-col items-center gap-3">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500"></div>
              <p className="text-sm text-zinc-500">Chargement...</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!insights) return null;

  return (
    <Card className="bg-zinc-900 border-zinc-800 hover:border-zinc-700 transition-colors">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <CalendarRange className="w-5 h-5 text-green-500" />
            Ce mois
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs text-zinc-500 capitalize">
              {format(new Date(), 'MMMM yyyy', { locale: fr })}
            </Badge>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={loadInsights}
              title="Actualiser"
            >
              <RefreshCw className="h-3 w-3" />
            </Button>
          </div>
        </div>
        <p className="text-xs text-zinc-500 mt-1">
          Mis à jour {format(lastUpdate, 'HH:mm')}
        </p>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Performance financière - Grille 3 colonnes */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-4 h-4 text-green-400" />
            <span className="font-medium text-white text-sm">Performance</span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {/* Revenus */}
            <div className="bg-green-500/5 border border-green-500/20 rounded-lg p-2.5 text-center">
              <div className="text-[10px] text-zinc-500 mb-0.5 uppercase tracking-wide">Revenus</div>
              <div className="text-base font-bold text-green-400">
                {(insights.revenue / 1000).toFixed(1)}k€
              </div>
            </div>

            {/* Dépenses */}
            <div className="bg-red-500/5 border border-red-500/20 rounded-lg p-2.5 text-center">
              <div className="text-[10px] text-zinc-500 mb-0.5 uppercase tracking-wide">Dépenses</div>
              <div className="text-base font-bold text-red-400">
                {(insights.expenses / 1000).toFixed(1)}k€
              </div>
            </div>

            {/* Profit */}
            <div className={`
              border rounded-lg p-2.5 text-center
              ${profitStatus === 'positive' && 'bg-blue-500/5 border-blue-500/20'}
              ${profitStatus === 'negative' && 'bg-orange-500/5 border-orange-500/20'}
              ${profitStatus === 'neutral' && 'bg-zinc-800/50 border-zinc-700'}
            `}>
              <div className="text-[10px] text-zinc-500 mb-0.5 uppercase tracking-wide">Profit</div>
              <div className={`
                text-base font-bold flex items-center justify-center gap-1
                ${profitStatus === 'positive' && 'text-blue-400'}
                ${profitStatus === 'negative' && 'text-orange-400'}
                ${profitStatus === 'neutral' && 'text-zinc-500'}
              `}>
                {profitStatus === 'positive' && <TrendingUp className="w-3 h-3" />}
                {profitStatus === 'negative' && <TrendingDown className="w-3 h-3" />}
                {profitStatus === 'neutral' && <Minus className="w-3 h-3" />}
                {Math.abs(insights.profit / 1000).toFixed(1)}k€
              </div>
            </div>
          </div>
        </div>

        {/* Objectifs - Compacts */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-yellow-400" />
            <span className="font-medium text-white text-sm">Objectifs</span>
          </div>

          {/* CA */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400">Chiffre d'affaires</span>
              <span className={getProgressColor(insights.objectives.revenueProgress)}>
                {insights.objectives.revenueProgress.toFixed(0)}%
              </span>
            </div>
            <Progress
              value={Math.min(insights.objectives.revenueProgress, 100)}
              className="h-1.5"
            />
            <div className="flex items-center justify-between text-[10px] text-zinc-600">
              <span>{(insights.revenue / 1000).toFixed(1)}k€</span>
              <span>{(insights.objectives.revenueTarget / 1000).toFixed(1)}k€</span>
            </div>
          </div>

          {/* Nouveaux clients */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400">Nouveaux clients</span>
              <span className={getProgressColor(insights.objectives.clientsProgress)}>
                {insights.objectives.clientsProgress.toFixed(0)}%
              </span>
            </div>
            <Progress
              value={Math.min(insights.objectives.clientsProgress, 100)}
              className="h-1.5"
            />
            <div className="flex items-center justify-between text-[10px] text-zinc-600">
              <span>{insights.newClientsCount}</span>
              <span>{insights.objectives.clientsTarget}</span>
            </div>
          </div>
        </div>

        {/* Clients - Compacte */}
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-green-500/5 border border-green-500/20 rounded-lg p-2.5">
            <div className="flex items-center gap-1.5 mb-1">
              <Users className="w-3.5 h-3.5 text-green-400" />
              <span className="text-xs text-zinc-400">Nouveaux</span>
            </div>
            <div className="text-lg font-bold text-green-400">{insights.newClientsCount}</div>
          </div>

          <div className="bg-blue-500/5 border border-blue-500/20 rounded-lg p-2.5">
            <div className="flex items-center gap-1.5 mb-1">
              <Users className="w-3.5 h-3.5 text-blue-400" />
              <span className="text-xs text-zinc-400">Fidèles</span>
            </div>
            <div className="text-lg font-bold text-blue-400">{insights.returningClientsCount}</div>
          </div>
        </div>

        {/* Top services - Podium compact */}
        {insights.topServices.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-purple-400" />
              <span className="font-medium text-white text-sm">Top services</span>
            </div>

            <div className="space-y-1.5">
              {insights.topServices.slice(0, 3).map((service, index) => {
                const medals = ['🥇', '🥈', '🥉'];
                const colors = [
                  'bg-yellow-500/10 border-yellow-500/30 text-yellow-400',
                  'bg-zinc-600/10 border-zinc-500/30 text-zinc-400',
                  'bg-orange-500/10 border-orange-500/30 text-orange-400'
                ];

                return (
                  <div
                    key={service.name}
                    className={`flex items-center justify-between text-sm rounded-lg p-2 border ${colors[index]}`}
                  >
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <span className="text-base">{medals[index]}</span>
                      <span className="font-medium truncate">{service.name}</span>
                    </div>
                    <div className="text-right ml-2">
                      <div className="font-bold text-xs">
                        {(service.revenue / 1000).toFixed(1)}k€
                      </div>
                      <div className="text-[10px] text-zinc-600">{service.count}×</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Stock alerte */}
        {insights.stockToReorderCount > 0 && (
          <div className="bg-orange-900/10 border border-orange-500/30 rounded-lg p-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Package className="w-3.5 h-3.5 text-orange-400" />
                <span className="text-xs text-orange-400">Stock bas</span>
              </div>
              <Badge className="bg-orange-500/20 text-orange-400 border-orange-500/30 text-xs">
                {insights.stockToReorderCount}
              </Badge>
            </div>
          </div>
        )}

        {/* Activité - Compact footer */}
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-zinc-800/50">
          <div className="text-center">
            <div className="text-xl font-bold text-white">{insights.rdvCount}</div>
            <div className="text-[10px] text-zinc-500 uppercase tracking-wide">RDV</div>
          </div>
          <div className="text-center">
            <div className="text-xl font-bold text-white">{insights.interventionsCount}</div>
            <div className="text-[10px] text-zinc-500 uppercase tracking-wide">Interventions</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
