import { useDashboardStats } from '@/hooks/useDashboardStats';
import DashboardFilters from '@/components/DashboardFilters';
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Phone, MessageSquare, User, AlertTriangle } from 'lucide-react';

const DashboardPage = () => {
  const [clientFilters, setClientFilters] = useState<{ continent?: string; isFrancophone?: boolean; riskLevel?: string }>({});
  const { data, isLoading, isError, error } = useDashboardStats(clientFilters);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2">Chargement du tableau de bord...</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <p className="text-red-500 mb-2">❌ Erreur lors du chargement du tableau de bord</p>
          <p className="text-sm text-muted-foreground">{(error as Error)?.message || 'Une erreur inconnue est survenue.'}</p>
        </div>
      </div>
    );
  }

  const { callStats, smsStats, clientRiskStats } = data;

  return (
    <div className="p-4 space-y-6">
      <h1 className="text-3xl font-bold text-white">Tableau de Bord</h1>

      {/* Filtres du Tableau de Bord */}
      <DashboardFilters onFilterChange={setClientFilters} />

      {/* Call Statistics */}
      <Card className="bg-slate-800 border-slate-700 text-white">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Statistiques d'Appels</CardTitle>
          <Phone className="h-4 w-4 text-slate-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{callStats?.total || 0}</div>
          <p className="text-xs text-slate-400">
            {callStats?.incoming || 0} entrants, {callStats?.outgoing || 0} sortants, {callStats?.missed || 0} manqués
          </p>
          <p className="text-xs text-slate-400">
            Durée totale: {callStats?.totalDuration || 0} min, Moyenne: {callStats?.averageDuration || 0} min
          </p>
        </CardContent>
      </Card>

      {/* SMS Statistics */}
      <Card className="bg-slate-800 border-slate-700 text-white">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Statistiques SMS</CardTitle>
          <MessageSquare className="h-4 w-4 text-slate-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{smsStats?.total || 0}</div>
          <p className="text-xs text-slate-400">
            {smsStats?.incoming || 0} entrants, {smsStats?.outgoing || 0} sortants
          </p>
          <div className="mt-2">
            <p className="text-xs text-slate-400 font-semibold">Par Intention (entrants):</p>
            {smsStats?.byIntent && Object.keys(smsStats.byIntent).length > 0 ? (
              Object.entries(smsStats.byIntent).map(([intent, count]) => (
                <p key={intent} className="text-xs text-slate-400 ml-2">{intent}: {count}</p>
              ))
            ) : (
              <p className="text-xs text-slate-400 ml-2">Aucune donnée</p>
            )}
          </div>
          <div className="mt-2">
            <p className="text-xs text-slate-400 font-semibold">Par Urgence (entrants):</p>
            {smsStats?.byUrgency && Object.keys(smsStats.byUrgency).length > 0 ? (
              Object.entries(smsStats.byUrgency).map(([urgency, count]) => (
                <p key={urgency} className="text-xs text-slate-400 ml-2">{urgency}: {count}</p>
              ))
            ) : (
              <p className="text-xs text-slate-400 ml-2">Aucune donnée</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Client Risk Statistics */}
      <Card className="bg-slate-800 border-slate-700 text-white">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Statistiques Clients à Risque</CardTitle>
          <AlertTriangle className="h-4 w-4 text-slate-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{clientRiskStats?.totalClients || 0}</div>
          <div className="mt-2">
            <p className="text-xs text-slate-400 font-semibold">Par Niveau de Risque:</p>
            {clientRiskStats?.byRiskLevel && Object.keys(clientRiskStats.byRiskLevel).length > 0 ? (
              Object.entries(clientRiskStats.byRiskLevel).map(([level, count]) => (
                <p key={level} className="text-xs text-slate-400 ml-2">{level}: {count}</p>
              ))
            ) : (
              <p className="text-xs text-slate-400 ml-2">Aucune donnée</p>
            )}
          </div>
          <div className="mt-2">
            <p className="text-xs text-slate-400 font-semibold">Par Action Recommandée:</p>
            {clientRiskStats?.byRecommendedAction && Object.keys(clientRiskStats.byRecommendedAction).length > 0 ? (
              Object.entries(clientRiskStats.byRecommendedAction).map(([action, count]) => (
                <p key={action} className="text-xs text-slate-400 ml-2">{action}: {count}</p>
              ))
            ) : (
              <p className="text-xs text-slate-400 ml-2">Aucune donnée</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DashboardPage;
