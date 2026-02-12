/**
 * 🤖 Panneau d'Insights IA - Intelligence Prédictive en temps réel
 * Powered by Perplexity AI
 */

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, Sparkles, TrendingUp, AlertTriangle, Lightbulb, Target, RefreshCw } from 'lucide-react';
import { aiPredictiveService, BusinessInsight } from '@/services/aiPredictiveService';
import { useToast } from '@/hooks/use-toast';

interface AIInsightsPanelProps {
  data: {
    clients: any[];
    interventions: any[];
    stock: any[];
    factures: any[];
  };
  autoRefresh?: boolean;
  refreshInterval?: number; // minutes
}

export default function AIInsightsPanel({
  data,
  autoRefresh = false,
  refreshInterval = 30,
}: AIInsightsPanelProps) {
  const [insights, setInsights] = useState<BusinessInsight[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const { toast } = useToast();

  const loadInsights = async () => {
    console.log('🤖 Chargement insights IA...');
    setIsLoading(true);

    try {
      const generatedInsights = await aiPredictiveService.generateBusinessInsights({
        ...data,
        periode: 'week',
      });

      // Protection: s'assurer que c'est un array
      const safeInsights = Array.isArray(generatedInsights) ? generatedInsights : [];
      setInsights(safeInsights);
      setLastUpdate(new Date());
      console.log('✅ Insights IA chargés:', safeInsights.length);

      if (safeInsights.length === 0) {
        toast({
          title: '🤖 Analyse IA terminée',
          description: 'Aucune anomalie détectée. Tout va bien !',
        });
      }
    } catch (error: unknown) {
      console.error('❌ Erreur chargement insights IA:', error);
      toast({
        title: '❌ Erreur IA',
        description: error instanceof Error ? error.message : 'Impossible de charger les insights',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Chargement initial
  useEffect(() => {
    if (data.clients.length > 0 || data.interventions.length > 0) {
      loadInsights();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-refresh
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      console.log('🔄 Auto-refresh insights IA...');
      loadInsights();
    }, refreshInterval * 60 * 1000);

    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval]); // eslint-disable-line react-hooks/exhaustive-deps

  const getInsightIcon = (type: BusinessInsight['type']) => {
    switch (type) {
      case 'opportunity':
        return <Target className="h-5 w-5 text-green-400" />;
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-orange-400" />;
      case 'trend':
        return <TrendingUp className="h-5 w-5 text-blue-400" />;
      case 'anomaly':
        return <Sparkles className="h-5 w-5 text-purple-400" />;
      default:
        return <Lightbulb className="h-5 w-5 text-yellow-400" />;
    }
  };

  const getPriorityColor = (priority: BusinessInsight['priority']) => {
    switch (priority) {
      case 'high':
        return 'bg-red-500/20 text-red-400 border-red-500/50';
      case 'medium':
        return 'bg-orange-500/20 text-orange-400 border-orange-500/50';
      case 'low':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/50';
      default:
        return 'bg-slate-500/20 text-slate-400 border-slate-500/50';
    }
  };

  const getTypeLabel = (type: BusinessInsight['type']) => {
    switch (type) {
      case 'opportunity':
        return '💡 Opportunité';
      case 'warning':
        return '⚠️ Alerte';
      case 'trend':
        return '📈 Tendance';
      case 'anomaly':
        return '🔍 Anomalie';
      default:
        return '💭 Insight';
    }
  };

  if (isLoading) {
    return (
      <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
        <CardContent className="p-8 text-center">
          <Loader2 className="mx-auto animate-spin text-purple-400 mb-4" size={48} />
          <p className="text-white font-medium mb-2">🤖 L'IA analyse vos données...</p>
          <p className="text-slate-400 text-sm">Génération d'insights personnalisés</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-white flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 flex items-center justify-center">
              <Sparkles size={16} className="text-white" />
            </div>
            🤖 Insights IA Prédictifs
          </CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={loadInsights}
            disabled={isLoading}
            className="bg-slate-700 border-slate-600 text-white hover:bg-slate-600"
          >
            <RefreshCw size={14} className="mr-2" />
            Actualiser
          </Button>
        </div>
        <div className="flex items-center gap-2 mt-2">
          <Badge variant="secondary" className="bg-purple-500/20 text-purple-400 border-purple-500/50">
            Powered by Perplexity Pro
          </Badge>
          {lastUpdate && (
            <span className="text-xs text-slate-400">
              Mis à jour: {lastUpdate.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {insights.length === 0 ? (
          <div className="text-center py-8">
            <Sparkles className="mx-auto text-green-400 mb-4" size={48} />
            <p className="text-white font-medium mb-2">✨ Tout va bien !</p>
            <p className="text-slate-400 text-sm">
              Aucune alerte ou anomalie détectée. Votre activité est optimale.
            </p>
          </div>
        ) : (
          insights.map((insight, index) => (
            <div
              key={index}
              className="p-4 bg-slate-700/50 rounded-xl border border-slate-600 hover:border-slate-500 transition-all"
            >
              {/* Header */}
              <div className="flex items-start gap-3 mb-3">
                <div className="flex-shrink-0 mt-1">{getInsightIcon(insight.type)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="outline" className={getPriorityColor(insight.priority)}>
                      {insight.priority.toUpperCase()}
                    </Badge>
                    <span className="text-xs text-slate-400">{getTypeLabel(insight.type)}</span>
                  </div>
                  <h4 className="text-white font-semibold text-sm">{insight.title}</h4>
                </div>
              </div>

              {/* Description */}
              <p className="text-slate-300 text-sm mb-3 ml-8">{insight.description}</p>

              {/* Impact */}
              {insight.impact && (
                <div className="ml-8 mb-3 p-2 bg-slate-800/50 rounded-lg border border-slate-600">
                  <p className="text-xs text-slate-400 mb-1">Impact:</p>
                  <p className="text-sm text-orange-400">{insight.impact}</p>
                </div>
              )}

              {/* Métriques affectées */}
              {insight.affectedMetrics && insight.affectedMetrics.length > 0 && (
                <div className="ml-8 mb-3 flex flex-wrap gap-2">
                  {insight.affectedMetrics.map((metric, i) => (
                    <Badge
                      key={i}
                      variant="secondary"
                      className="text-xs bg-slate-600 text-slate-200"
                    >
                      📊 {metric}
                    </Badge>
                  ))}
                </div>
              )}

              {/* Actions recommandées */}
              {insight.actions && insight.actions.length > 0 && (
                <div className="ml-8 mt-3 space-y-2">
                  <p className="text-xs text-slate-400 font-medium">Actions recommandées:</p>
                  <ul className="space-y-1">
                    {insight.actions.map((action, i) => (
                      <li key={i} className="text-sm text-slate-300 flex items-start gap-2">
                        <span className="text-green-400 flex-shrink-0">→</span>
                        <span>{action}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))
        )}

        {/* Résumé statistiques */}
        {Array.isArray(insights) && insights.length > 0 && (
          <div className="pt-4 border-t border-slate-600">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 bg-slate-700/30 rounded-lg">
                <p className="text-2xl font-bold text-red-400">
                  {insights.filter(i => i.priority === 'high').length}
                </p>
                <p className="text-xs text-slate-400">Haute priorité</p>
              </div>
              <div className="p-3 bg-slate-700/30 rounded-lg">
                <p className="text-2xl font-bold text-orange-400">
                  {insights.filter(i => i.priority === 'medium').length}
                </p>
                <p className="text-xs text-slate-400">Moyenne priorité</p>
              </div>
              <div className="p-3 bg-slate-700/30 rounded-lg">
                <p className="text-2xl font-bold text-green-400">
                  {insights.filter(i => i.type === 'opportunity').length}
                </p>
                <p className="text-xs text-slate-400">Opportunités</p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
