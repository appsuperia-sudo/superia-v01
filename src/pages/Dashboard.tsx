import { Users, FileText, Wrench, Zap, Clock, Mic, AlertTriangle, CheckCircle, DollarSign, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useClientStats, useVIPClients, useClients } from "@/hooks/useClients";
import DashboardFilters from '@/components/DashboardFilters';
import { useState, memo } from 'react';
import { useInterventionStats, useInterventions } from "@/hooks/useInterventions";
import { useNavigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { useToast } from "@/hooks/use-toast";
import { useStock } from "@/hooks/useStock";
import { useFactures } from "@/hooks/useFactures";
import BusinessOptimizationCard from '@/components/BusinessOptimizationCard';
import AIInsightsPanel from '@/components/AIInsightsPanel';
import { TodayOverview } from '@/components/TodayOverview';
import { WeekOverview } from '@/components/WeekOverview';
import { MonthOverview } from '@/components/MonthOverview';

const DashboardCharts = lazy(() => import('@/components/DashboardCharts'));

const Dashboard = memo(() => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [clientFilters, setClientFilters] = useState<{ continent?: string; isFrancophone?: boolean; riskLevel?: string }>({});

  // 🔥 Récupération stats réelles Supabase
  const { data: clientStats, isLoading: clientsLoading } = useClientStats(clientFilters);
  const { data: interventionStats, isLoading: interventionsLoading } = useInterventionStats();
  const { data: vipClients, isLoading: vipLoading } = useVIPClients(10);

  // 🤖 Données complètes pour AI
  const { data: allClients, isLoading: allClientsLoading } = useClients(clientFilters);
  const { data: allInterventions, isLoading: allInterventionsLoading } = useInterventions();
  const { data: stockData, isLoading: stockLoading } = useStock();
  const { data: facturesData, isLoading: facturesLoading } = useFactures();

  const isLoading = clientsLoading || interventionsLoading || vipLoading;

  console.log('📊 Dashboard - Stats:', { clientStats, interventionStats, vipClients });

  // ⚡ Handlers actions rapides
  const handleQuickAction = (actionLabel: string) => {
    console.log('⚡ Action rapide:', actionLabel);

    switch (actionLabel) {
      case "👤 Nouveau client":
        navigate('/clients');
        // Le modal de création s'ouvrira via le bouton "Nouveau client" sur la page
        break;

      case "🔧 Nouvelle réparation":
        toast({
          title: "🔧 Nouvelle réparation",
          description: "Fonctionnalité bientôt disponible ! Redirection...",
        });
        navigate('/interventions');
        break;

      case "💰 Créer facture":
        toast({
          title: "💰 Créer facture",
          description: "Fonctionnalité bientôt disponible ! Redirection...",
        });
        navigate('/factures');
        break;

      case "🤖 Assistant IA":
        toast({
          title: "🤖 Assistant IA",
          description: "L'assistant IA est disponible en bas à droite de l'écran !",
        });
        break;

      default:
        console.log('❓ Action non reconnue');
    }
  };

  // Calcul stats dashboard
  const stats = [
    {
      title: "👥 Clients actifs",
      value: clientStats?.total || 0,
      icon: <Users size={24} className="text-blue-400" />,
      trend: { value: `${clientStats?.vip || 0} VIP`, isPositive: true },
      color: "from-blue-500 to-blue-600"
    },
    {
      title: "🔧 Interventions en cours",
      value: interventionStats?.en_cours || 0,
      icon: <Wrench size={24} className="text-orange-400" />,
      trend: { value: `${interventionStats?.total || 0} total`, isPositive: true },
      color: "from-orange-500 to-orange-600"
    },
    {
      title: "💰 CA Total",
      value: `${clientStats?.ca_total?.toFixed(0) || 0}€`,
      icon: <DollarSign size={24} className="text-green-400" />,
      trend: { value: `${interventionStats?.ca_mois?.toFixed(0) || 0}€ ce mois`, isPositive: true },
      color: "from-green-500 to-green-600"
    },
    {
      title: "✅ Interventions terminées",
      value: interventionStats?.terminees || 0,
      icon: <CheckCircle size={24} className="text-green-400" />,
      trend: { value: `${interventionStats?.en_attente || 0} en attente`, isPositive: false },
      color: "from-emerald-500 to-emerald-600"
    }
  ];


  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2">Chargement statistiques...</span>
      </div>
    );
  }

  const recentActivity = [
    { 
      id: 1, 
      type: "client",
      action: "👤 Nouveau client VIP", 
      name: "Jean Dupont - Peugeot 308", 
      time: "Il y a 2h",
      icon: <Users size={16} className="text-green-400" />
    },
    { 
      id: 2, 
      type: "reparation",
      action: "🔧 Diagnostic terminé", 
      name: "COM2000 Citroën C3 #1234", 
      time: "Il y a 4h",
      icon: <CheckCircle size={16} className="text-blue-400" />
    },
    { 
      id: 3, 
      type: "facture",
      action: "💰 Facture payée", 
      name: "350€ - Marie Martin", 
      time: "Il y a 6h",
      icon: <DollarSign size={16} className="text-green-400" />
    },
    { 
      id: 4, 
      type: "urgent",
      action: "⚠️ Réparation urgente", 
      name: "COM2000 DS3 - Panne complète", 
      time: "Hier",
      icon: <AlertTriangle size={16} className="text-red-400" />
    },
  ];

  const quickActions = [
    { 
      label: "👤 Nouveau client", 
      icon: Users, 
      color: "from-blue-500 to-blue-600",
      description: "Ajouter un client"
    },
    { 
      label: "🔧 Nouvelle réparation", 
      icon: Wrench, 
      color: "from-orange-500 to-orange-600",
      description: "Commodo COM2000"
    },
    { 
      label: "💰 Créer facture", 
      icon: FileText, 
      color: "from-green-500 to-green-600",
      description: "Facturation rapide"
    },
    { 
      label: "🤖 Assistant IA", 
      icon: Mic, 
      color: "from-purple-500 to-purple-600",
      description: "Aide intelligente"
    },
  ];

  return (
    <div className="p-4 space-y-6 min-h-screen">
      {/* Welcome section SUPERIA */}
      <div className="text-center py-6 bg-gradient-to-r from-slate-800/50 to-slate-700/50 rounded-2xl border border-slate-600">
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="h-12 w-12 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center">
            <Zap size={24} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              SUPERIA Dashboard
            </h1>
            <p className="text-slate-400 text-sm">
              🔧 Artisan COM2000 Stellantis
            </p>
          </div>
        </div>
        <Badge variant="secondary" className="bg-green-500/20 text-green-400 border-green-500/50">
          ✨ Tout fonctionne parfaitement
        </Badge>
      </div>

      {/* Filtres du Tableau de Bord */}
      <DashboardFilters onFilterChange={setClientFilters} />

      {/* Stats grid SUPERIA */}
      <div className="grid grid-cols-2 gap-4">
        {stats.map((stat, index) => (
          <Card key={index} className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600 hover:border-slate-500 transition-all duration-300">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div className={`h-10 w-10 rounded-xl bg-gradient-to-r ${stat.color} flex items-center justify-center`}>
                  {stat.icon}
                </div>
                <div className={`text-xs px-2 py-1 rounded-full ${
                  stat.trend.isPositive
                    ? 'bg-green-500/20 text-green-400'
                    : 'bg-orange-500/20 text-orange-400'
                }`}>
                  {stat.trend.value}
                </div>
              </div>
              <div>
                <h3 className="text-xl font-bold text-white mb-1">{stat.value}</h3>
                <p className="text-xs text-slate-400">{stat.title}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* 📅 PRÉVISIONS INTELLIGENTES - Aujourd'hui / Semaine / Mois */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-white flex items-center gap-2">
          <Clock className="w-5 h-5 text-blue-400" />
          Prévisions intelligentes
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Aujourd'hui */}
          <TodayOverview />

          {/* Cette semaine */}
          <WeekOverview />

          {/* Ce mois */}
          <MonthOverview />
        </div>
      </div>

      {/* 📊 GRAPHIQUES SUPERIA - Lazy Loaded */}
      <Suspense fallback={
        <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
          <CardContent className="p-8 text-center">
            <Loader2 className="mx-auto animate-spin text-primary mb-4" size={48} />
            <p className="text-muted-foreground">Chargement graphiques...</p>
          </CardContent>
        </Card>
      }>
        <DashboardCharts
          clientStats={clientStats}
          interventionStats={interventionStats}
          vipClients={vipClients || []}
        />
      </Suspense>

      {/* Actions rapides SUPERIA */}
      <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Zap size={20} className="text-blue-400" />
            ⚡ Actions rapides
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3">
            {quickActions.map((action, index) => {
              const Icon = action.icon;
              return (
                <Button
                  key={index}
                  onClick={() => handleQuickAction(action.label)}
                  variant="outline"
                  className={`flex flex-col h-20 p-3 bg-gradient-to-r ${action.color} border-0 text-white hover:scale-105 transition-all duration-300 shadow-lg`}
                >
                  <Icon size={20} className="mb-2" />
                  <span className="text-xs font-medium text-center">{action.label}</span>
                  <span className="text-xs opacity-80">{action.description}</span>
                </Button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Optimisations Business IA - Perplexity Pro */}
      <BusinessOptimizationCard
        stats={{
          nbClients: clientStats?.total || 0,
          nbInterventions: interventionStats?.total || 0,
          caTotal: clientStats?.ca_total || 0,
          stockFaible: stockData?.filter(s => s.quantite <= s.seuil_alerte).length || 0,
          facturesEnRetard: facturesData?.filter(f => f.statut === 'en_retard').length || 0
        }}
      />

      {/* 🤖 Insights IA Prédictifs - Perplexity Pro - DONNÉES RÉELLES */}
      {!allClientsLoading && !allInterventionsLoading && !stockLoading && !facturesLoading && (
        <AIInsightsPanel
          data={{
            clients: allClients || [],
            interventions: allInterventions || [],
            stock: stockData || [],
            factures: facturesData || [],
          }}
          autoRefresh={true}
        />
      )}

      {/* Activité récente SUPERIA */}
      <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Clock size={20} className="text-blue-400" />
            📈 Activité récente
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {recentActivity.map((activity) => (
              <div key={activity.id} className="flex items-center gap-3 p-3 bg-slate-700/50 rounded-xl border border-slate-600 hover:border-slate-500 transition-all">
                <div className="flex-shrink-0">
                  {activity.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{activity.action}</p>
                  <p className="text-xs text-slate-400 truncate">{activity.name}</p>
                </div>
                <div className="flex-shrink-0">
                  <span className="text-xs text-slate-500 bg-slate-600 px-2 py-1 rounded-lg">
                    {activity.time}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
});

Dashboard.displayName = 'Dashboard';

export default Dashboard;