/**
 * 💰 Dashboard Monitoring API Perplexity
 * Affichage consommation budget 5€/mois
 */

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { apiMonitoring, BudgetStats, BudgetAlert } from "@/services/apiMonitoringService";
import { useEffect, useState } from "react";
import {
  DollarSign,
  TrendingUp,
  Database,
  Zap,
  AlertTriangle,
  CheckCircle,
  Download,
  RefreshCw
} from "lucide-react";

export default function ApiMonitoringDashboard() {
  const [stats, setStats] = useState<BudgetStats | null>(null);
  const [alerts, setAlerts] = useState<BudgetAlert[]>([]);

  const loadData = () => {
    setStats(apiMonitoring.getStats());
    setAlerts(apiMonitoring.getAlerts());
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000); // Refresh toutes les 5s
    return () => clearInterval(interval);
  }, []);

  if (!stats) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <RefreshCw className="animate-spin mr-2" />
            Chargement monitoring...
          </div>
        </CardContent>
      </Card>
    );
  }

  const getBudgetColor = (percent: number) => {
    if (percent >= 90) return 'text-red-500';
    if (percent >= 75) return 'text-orange-500';
    if (percent >= 50) return 'text-yellow-500';
    return 'text-green-500';
  };

  const getProgressColor = (percent: number) => {
    if (percent >= 90) return 'bg-red-500';
    if (percent >= 75) return 'bg-orange-500';
    if (percent >= 50) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  const exportData = () => {
    const data = apiMonitoring.exportData();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `perplexity-monitoring-${new Date().toISOString()}.json`;
    a.click();
  };

  return (
    <div className="space-y-4">
      {/* Alertes */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((alert, i) => (
            <Alert
              key={i}
              variant={alert.type === 'critical' ? 'destructive' : 'default'}
              className={alert.type === 'danger' ? 'border-orange-500' : ''}
            >
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{alert.message}</AlertDescription>
            </Alert>
          ))}
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              apiMonitoring.clearAlerts();
              loadData();
            }}
          >
            Effacer alertes
          </Button>
        </div>
      )}

      {/* Budget principal */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <DollarSign className="h-5 w-5" />
              Budget Mensuel Perplexity
            </span>
            <Badge variant={stats.budgetUsagePercent >= 90 ? 'destructive' : 'default'}>
              {stats.monthlyCost.toFixed(2)}€ / 5.00€
            </Badge>
          </CardTitle>
          <CardDescription>
            Budget restant: {stats.remainingBudget.toFixed(2)}€
            {stats.projectedMonthlyCost > 5 && (
              <span className="text-orange-500 ml-2">
                (Projection: {stats.projectedMonthlyCost.toFixed(2)}€)
              </span>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Utilisation</span>
              <span className={`text-2xl font-bold ${getBudgetColor(stats.budgetUsagePercent)}`}>
                {stats.budgetUsagePercent.toFixed(1)}%
              </span>
            </div>
            <Progress
              value={Math.min(100, stats.budgetUsagePercent)}
              className="h-3"
              indicatorClassName={getProgressColor(stats.budgetUsagePercent)}
            />
          </div>

          {stats.budgetUsagePercent >= 95 && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                🚫 Budget presque épuisé! Les appels API sont bloqués à 95%.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Stats grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Zap className="h-4 w-4 text-blue-500" />
              Appels API
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalCalls}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Ce mois
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Database className="h-4 w-4 text-green-500" />
              Cache Hit Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.cacheHitRate.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.cacheHitRate >= 50 ? '✅ Excellent' : '⚠️ Peut mieux faire'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-purple-500" />
              Tokens Totaux
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {(stats.totalTokens / 1000).toFixed(1)}K
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Moy: {(stats.averageTokensPerCall).toFixed(0)} tokens/call
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Coûts par modèle */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Coûts par Modèle</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {Object.entries(stats.costByModel).length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucun appel ce mois</p>
            ) : (
              Object.entries(stats.costByModel).map(([model, cost]) => (
                <div key={model} className="flex items-center justify-between text-sm">
                  <span className="truncate max-w-[200px]" title={model}>
                    {model.includes('sonar-large') ? '🔵 Sonar Large' :
                     model.includes('sonar-small') ? '🟢 Sonar Small' :
                     model.includes('sonar-huge') ? '🔴 Sonar Huge' :
                     model.includes('70b') ? '🟡 Llama 70B' :
                     model.includes('8b') ? '🟠 Llama 8B' : model}
                  </span>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{stats.callsByModel[model]} calls</Badge>
                    <span className="font-medium">{cost.toFixed(4)}€</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex gap-2">
        <Button variant="outline" onClick={exportData} className="flex items-center gap-2">
          <Download className="h-4 w-4" />
          Exporter données
        </Button>
        <Button
          variant="outline"
          onClick={loadData}
          className="flex items-center gap-2"
        >
          <RefreshCw className="h-4 w-4" />
          Rafraîchir
        </Button>
      </div>

      {/* Recommandations */}
      <Card className="border-blue-200 dark:border-blue-800">
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            <CheckCircle className="h-4 w-4 text-blue-500" />
            Recommandations Économies
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-2">
          <p>✅ Cache 24h activé - Réutilise les réponses similaires</p>
          <p>✅ Monitoring budget - Alertes automatiques à 50%, 75%, 90%</p>
          <p>✅ Rate limiting - Maximum 10 requêtes/seconde</p>
          {stats.cacheHitRate < 30 && (
            <p className="text-orange-500">
              ⚠️ Cache hit rate faible - Essayez de poser des questions similaires
            </p>
          )}
          {stats.budgetUsagePercent > 70 && (
            <p className="text-orange-500">
              ⚠️ Budget élevé - Privilégiez les modèles Llama 8B (offline, économique)
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
