/**
 * VUE AUJOURD'HUI - OPTIMISÉE
 * Interface simplifiée et performante
 */

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, Package, AlertTriangle, Clock, Wrench, DollarSign, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { dashboardInsights, type TodayInsights } from '@/services/dashboardInsights';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export function TodayOverview() {
  const [insights, setInsights] = useState<TodayInsights | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  const loadInsights = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await dashboardInsights.getTodayInsights();
      setInsights(data);
      setLastUpdate(new Date());
    } catch (error) {
      console.error('❌ Erreur chargement insights aujourd\'hui:', error);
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

  if (isLoading) {
    return (
      <Card className="bg-zinc-900 border-zinc-800">
        <CardContent className="pt-6">
          <div className="flex items-center justify-center h-48">
            <div className="flex flex-col items-center gap-3">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
              <p className="text-sm text-zinc-500">Chargement...</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!insights) return null;

  const hasActivity = insights.rdvCount > 0 ||
                      insights.commodosPendingCount > 0 ||
                      insights.commodosReadyCount > 0 ||
                      insights.expectedPackagesCount > 0 ||
                      insights.urgentInterventionsCount > 0 ||
                      insights.unpaidInvoicesCount > 0;

  return (
    <Card className="bg-zinc-900 border-zinc-800 hover:border-zinc-700 transition-colors">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Calendar className="w-5 h-5 text-blue-500" />
            Aujourd'hui
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs text-zinc-500">
              {format(new Date(), 'EEEE d MMM', { locale: fr })}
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

      <CardContent className="space-y-4">
        {!hasActivity ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 rounded-full bg-zinc-800/50 flex items-center justify-center mx-auto mb-3">
              <Calendar className="w-8 h-8 text-zinc-600" />
            </div>
            <p className="text-zinc-500 text-sm">Aucune activité prévue aujourd'hui</p>
            <p className="text-zinc-600 text-xs mt-1">Profitez de cette journée calme ! ☕</p>
          </div>
        ) : (
          <>
            {/* RDV aujourd'hui */}
            {insights.rdvCount > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-purple-400" />
                    <span className="font-medium text-white text-sm">Rendez-vous</span>
                  </div>
                  <Badge variant="outline" className="bg-purple-500/10 text-purple-400 border-purple-500/30">
                    {insights.rdvCount}
                  </Badge>
                </div>

                <div className="space-y-1.5 ml-6">
                  {insights.rdvList.slice(0, 5).map((rdv) => (
                    <div key={rdv.id} className="flex items-center justify-between text-sm bg-zinc-800/30 rounded p-2 hover:bg-zinc-800/50 transition-colors">
                      <div className="flex items-center gap-2">
                        <span className="text-purple-400 font-mono text-xs font-semibold">{rdv.time}</span>
                        <span className="text-white">{rdv.clientName}</span>
                      </div>
                      <span className="text-zinc-500 text-xs">{rdv.type}</span>
                    </div>
                  ))}
                  {insights.rdvList.length > 5 && (
                    <p className="text-xs text-zinc-500 ml-2">+{insights.rdvList.length - 5} autres</p>
                  )}
                </div>
              </div>
            )}

            {/* Commodos */}
            <div className="grid grid-cols-2 gap-3">
              {insights.commodosPendingCount > 0 && (
                <div className="bg-orange-500/5 border border-orange-500/20 rounded-lg p-2.5 hover:bg-orange-500/10 transition-colors">
                  <div className="flex items-center gap-2 mb-1">
                    <Wrench className="w-3.5 h-3.5 text-orange-400" />
                    <span className="text-xs text-zinc-400">En attente</span>
                  </div>
                  <div className="text-lg font-bold text-orange-400">{insights.commodosPendingCount}</div>
                </div>
              )}

              {insights.commodosReadyCount > 0 && (
                <div className="bg-green-500/5 border border-green-500/20 rounded-lg p-2.5 hover:bg-green-500/10 transition-colors">
                  <div className="flex items-center gap-2 mb-1">
                    <Wrench className="w-3.5 h-3.5 text-green-400" />
                    <span className="text-xs text-zinc-400">Prêts</span>
                  </div>
                  <div className="text-lg font-bold text-green-400">{insights.commodosReadyCount}</div>
                </div>
              )}
            </div>

            {/* Colis attendus */}
            {insights.expectedPackagesCount > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-blue-400" />
                    <span className="font-medium text-white text-sm">Colis attendus</span>
                  </div>
                  <Badge variant="outline" className="bg-blue-500/10 text-blue-400 border-blue-500/30">
                    {insights.expectedPackagesCount}
                  </Badge>
                </div>

                <div className="space-y-1.5 ml-6">
                  {insights.expectedPackages.slice(0, 3).map((pkg) => (
                    <div key={pkg.id} className="flex items-center justify-between text-sm bg-blue-900/10 border border-blue-500/20 rounded p-2">
                      <span className="text-white font-medium">{pkg.reference}</span>
                      <span className="text-zinc-500 text-xs">{pkg.supplier}</span>
                    </div>
                  ))}
                  {insights.expectedPackages.length > 3 && (
                    <p className="text-xs text-zinc-500 ml-2">+{insights.expectedPackages.length - 3} autres</p>
                  )}
                </div>
              </div>
            )}

            {/* Interventions urgentes */}
            {insights.urgentInterventionsCount > 0 && (
              <div className="bg-red-900/20 border border-red-500/40 rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-400" />
                    <span className="font-semibold text-red-400 text-sm">Urgences</span>
                  </div>
                  <Badge className="bg-red-500 text-white">
                    {insights.urgentInterventionsCount}
                  </Badge>
                </div>

                <div className="space-y-1.5">
                  {insights.urgentInterventions.map((urgent) => (
                    <div key={urgent.id} className="flex items-center justify-between text-sm bg-red-900/20 rounded p-2">
                      <span className="text-white font-medium">{urgent.clientName}</span>
                      <span className="text-red-400 text-xs uppercase">{urgent.type}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Factures impayées */}
            {insights.unpaidInvoicesCount > 0 && (
              <div className="bg-yellow-900/10 border border-yellow-500/30 rounded-lg p-3 hover:bg-yellow-900/20 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-yellow-400" />
                    <div>
                      <div className="text-sm font-semibold text-yellow-400">
                        {insights.unpaidAmount.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })}
                      </div>
                      <div className="text-xs text-zinc-500">
                        {insights.unpaidInvoicesCount} facture{insights.unpaidInvoicesCount > 1 ? 's' : ''} impayée{insights.unpaidInvoicesCount > 1 ? 's' : ''}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
