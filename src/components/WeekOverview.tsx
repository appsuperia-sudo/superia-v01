/**
 * VUE CETTE SEMAINE - OPTIMISÉE
 * Calendrier visuel et alertes simplifiées
 */

import { useEffect, useState, useCallback, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CalendarDays, Megaphone, Package, Wrench, AlertCircle, RefreshCw } from 'lucide-react';
import { dashboardInsights, type WeekInsights } from '@/services/dashboardInsights';
import { differenceInDays, format } from 'date-fns';
import { fr } from 'date-fns/locale';

export function WeekOverview() {
  const [insights, setInsights] = useState<WeekInsights | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  const loadInsights = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await dashboardInsights.getWeekInsights();
      setInsights(data);
      setLastUpdate(new Date());
    } catch (error) {
      console.error('❌ Erreur chargement insights semaine:', error);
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

  const weekDays = useMemo(() => ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'], []);

  const maxRdvCount = useMemo(() => {
    if (!insights?.rdvByDay) return 0;
    return Math.max(...Object.values(insights.rdvByDay), 1);
  }, [insights]);

  if (isLoading) {
    return (
      <Card className="bg-zinc-900 border-zinc-800">
        <CardContent className="pt-6">
          <div className="flex items-center justify-center h-48">
            <div className="flex flex-col items-center gap-3">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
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
            <CalendarDays className="w-5 h-5 text-purple-500" />
            Cette semaine
          </CardTitle>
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
        <p className="text-xs text-zinc-500 mt-1">
          Mis à jour {format(lastUpdate, 'HH:mm')}
        </p>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Calendrier visuel RDV */}
        {insights.rdvCount > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-purple-400" />
                <span className="font-medium text-white text-sm">Rendez-vous</span>
              </div>
              <Badge variant="outline" className="bg-purple-500/10 text-purple-400 border-purple-500/30">
                {insights.rdvCount}
              </Badge>
            </div>

            {/* Mini calendrier semaine */}
            <div className="grid grid-cols-7 gap-1.5">
              {weekDays.map((day, index) => {
                const dayKey = day.toLowerCase().substring(0, 3);
                const count = insights.rdvByDay[dayKey] || 0;
                const intensity = count > 0 ? Math.ceil((count / maxRdvCount) * 3) : 0;

                return (
                  <div key={day} className="text-center">
                    <div className="text-[10px] text-zinc-500 mb-1.5 font-medium">{day}</div>
                    <div className={`
                      relative rounded-lg h-12 flex items-center justify-center
                      transition-all duration-200 cursor-default
                      ${count === 0 && 'bg-zinc-800/30 border border-zinc-800'}
                      ${count > 0 && intensity === 1 && 'bg-purple-500/20 border border-purple-500/40'}
                      ${count > 0 && intensity === 2 && 'bg-purple-500/40 border border-purple-500/60'}
                      ${count > 0 && intensity === 3 && 'bg-purple-500/60 border border-purple-500/80'}
                    `}>
                      {count > 0 ? (
                        <div className="text-lg font-bold text-white">{count}</div>
                      ) : (
                        <div className="text-xs text-zinc-600">—</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Annonces à renouveler */}
        {insights.annoncesToRenewCount > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-yellow-400" />
                <span className="font-medium text-white text-sm">À renouveler</span>
              </div>
              <Badge variant="outline" className="bg-yellow-500/10 text-yellow-400 border-yellow-500/30">
                {insights.annoncesToRenewCount}
              </Badge>
            </div>

            <div className="space-y-1.5">
              {insights.annoncesToRenew.slice(0, 3).map((annonce) => {
                const daysLeft = differenceInDays(annonce.expiresAt, new Date());
                const isUrgent = daysLeft <= 2;

                return (
                  <div
                    key={annonce.id}
                    className={`
                      flex items-center justify-between text-sm rounded-lg p-2.5
                      ${isUrgent
                        ? 'bg-red-900/20 border border-red-500/40'
                        : 'bg-yellow-900/10 border border-yellow-500/30'}
                      hover:opacity-80 transition-opacity
                    `}
                  >
                    <div className="flex-1 min-w-0">
                      <div className={`font-medium truncate ${isUrgent ? 'text-red-400' : 'text-white'}`}>
                        {annonce.title}
                      </div>
                      <div className="text-xs text-zinc-500 capitalize">{annonce.platform}</div>
                    </div>
                    <Badge
                      variant="outline"
                      className={`ml-2 ${isUrgent
                        ? 'border-red-500/50 text-red-400 bg-red-500/10'
                        : 'border-yellow-500/50 text-yellow-400'}`}
                    >
                      {daysLeft}j
                    </Badge>
                  </div>
                );
              })}
              {insights.annoncesToRenew.length > 3 && (
                <p className="text-xs text-zinc-500 ml-2">+{insights.annoncesToRenew.length - 3} autres</p>
              )}
            </div>
          </div>
        )}

        {/* Métriques rapides */}
        <div className="grid grid-cols-2 gap-3">
          {/* Livraisons */}
          {insights.expectedDeliveriesCount > 0 && (
            <div className="bg-blue-500/5 border border-blue-500/20 rounded-lg p-2.5 hover:bg-blue-500/10 transition-colors">
              <div className="flex items-center gap-2 mb-1">
                <Package className="w-3.5 h-3.5 text-blue-400" />
                <span className="text-xs text-zinc-400">Livraisons</span>
              </div>
              <div className="text-lg font-bold text-blue-400">{insights.expectedDeliveriesCount}</div>
            </div>
          )}

          {/* Interventions */}
          {insights.scheduledInterventionsCount > 0 && (
            <div className="bg-green-500/5 border border-green-500/20 rounded-lg p-2.5 hover:bg-green-500/10 transition-colors">
              <div className="flex items-center gap-2 mb-1">
                <Wrench className="w-3.5 h-3.5 text-green-400" />
                <span className="text-xs text-zinc-400">Interventions</span>
              </div>
              <div className="text-lg font-bold text-green-400">{insights.scheduledInterventionsCount}</div>
            </div>
          )}
        </div>

        {/* Alertes stock */}
        {insights.stockAlertsCount > 0 && (
          <div className="bg-orange-900/10 border border-orange-500/30 rounded-lg p-3 hover:bg-orange-900/20 transition-colors">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-orange-400" />
                <div>
                  <div className="text-sm font-semibold text-orange-400">Articles à commander</div>
                  <div className="text-xs text-zinc-500">Stock bas détecté</div>
                </div>
              </div>
              <Badge className="bg-orange-500/20 text-orange-400 border-orange-500/30">
                {insights.stockAlertsCount}
              </Badge>
            </div>
          </div>
        )}

        {/* État vide */}
        {insights.rdvCount === 0 &&
         insights.annoncesToRenewCount === 0 &&
         insights.expectedDeliveriesCount === 0 &&
         insights.scheduledInterventionsCount === 0 &&
         insights.stockAlertsCount === 0 && (
          <div className="text-center py-8">
            <div className="w-16 h-16 rounded-full bg-zinc-800/50 flex items-center justify-center mx-auto mb-3">
              <CalendarDays className="w-8 h-8 text-zinc-600" />
            </div>
            <p className="text-zinc-500 text-sm">Semaine tranquille à venir</p>
            <p className="text-zinc-600 text-xs mt-1">Profitez-en pour planifier ! 📅</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
