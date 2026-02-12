/**
 * 📊 Dashboard Analytique Prédictif IA
 * Prévisions, tendances et insights avancés
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, TrendingUp, DollarSign, Users, AlertCircle, Sparkles, Calendar } from 'lucide-react';
import { perplexityService } from '@/services/perplexityService';
import { useToast } from '@/hooks/use-toast';

interface HistoricalData {
  month: string;
  revenue: number;
  interventions: number;
  clients: number;
}

interface PredictiveAnalyticsDashboardProps {
  historicalData?: HistoricalData[];
  autoLoad?: boolean;
}

export default function PredictiveAnalyticsDashboard({
  historicalData = [],
  autoLoad = false,
}: PredictiveAnalyticsDashboardProps) {
  const [forecast, setForecast] = useState<any>(null);
  const [marketTrends, setMarketTrends] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (autoLoad && historicalData.length > 0) {
      loadPredictions();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadPredictions = async () => {
    console.log('📊 Chargement prévisions IA...');
    setIsLoading(true);

    try {
      // Générer des données historiques si aucune n'est fournie
      const dataToUse =
        historicalData.length > 0
          ? historicalData
          : generateMockHistoricalData();

      // Prévisions de CA
      const revenueForecast = await perplexityService.forecastRevenue(dataToUse);
      setForecast(revenueForecast);

      // Tendances du marché
      const trends = await perplexityService.analyzeMarketTrends('réparation automobile commodo COM2000');
      setMarketTrends(trends);

      console.log('✅ Prévisions chargées:', { revenueForecast, trends });

      toast({
        title: '🤖 Analyse prédictive terminée',
        description: 'Prévisions et tendances générées',
      });
    } catch (error: unknown) {
      console.error('❌ Erreur prévisions:', error);
      toast({
        title: '❌ Erreur',
        description: error instanceof Error ? error.message : 'Impossible de charger les prévisions',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const generateMockHistoricalData = (): HistoricalData[] => {
    const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin'];
    return months.map(month => ({
      month,
      revenue: Math.floor(Math.random() * 5000) + 3000,
      interventions: Math.floor(Math.random() * 30) + 15,
      clients: Math.floor(Math.random() * 50) + 20,
    }));
  };

  if (isLoading) {
    return (
      <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
        <CardContent className="p-12 text-center">
          <Loader2 className="mx-auto animate-spin text-purple-400 mb-4" size={64} />
          <p className="text-white font-medium mb-2 text-lg">🤖 Analyse prédictive en cours...</p>
          <p className="text-slate-400">L'IA analyse les tendances et génère les prévisions</p>
        </CardContent>
      </Card>
    );
  }

  if (!forecast && !marketTrends) {
    return (
      <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 flex items-center justify-center">
              <TrendingUp size={16} className="text-white" />
            </div>
            📊 Analytics Prédictifs IA
          </CardTitle>
          <Badge variant="secondary" className="bg-purple-500/20 text-purple-400 border-purple-500/50 w-fit">
            Powered by Perplexity Pro
          </Badge>
        </CardHeader>
        <CardContent className="text-center py-8">
          <TrendingUp className="mx-auto text-slate-500 mb-4" size={48} />
          <p className="text-white font-medium mb-2">Prévisions intelligentes</p>
          <p className="text-slate-400 text-sm mb-4">
            Découvrez vos prévisions de CA, tendances du marché et opportunités de croissance
          </p>
          <Button
            onClick={loadPredictions}
            className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
          >
            <Sparkles className="mr-2" size={16} />
            Générer les prévisions
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Prévisions de CA */}
      {forecast && (
        <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <DollarSign className="text-green-400" size={20} />
              💰 Prévisions de Chiffre d'Affaires
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {/* Mois prochain */}
              <div className="p-6 bg-gradient-to-br from-green-500/20 to-emerald-500/20 border border-green-500/50 rounded-xl">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="text-green-400" size={16} />
                  <p className="text-xs text-slate-300">Mois prochain</p>
                </div>
                <p className="text-3xl font-bold text-green-400 mb-1">
                  {forecast.nextMonth.revenue.toFixed(0)}€
                </p>
                <Badge variant="outline" className="bg-green-500/20 text-green-400 border-green-500/50">
                  Confiance: {forecast.nextMonth.confidence}%
                </Badge>
              </div>

              {/* 3 prochains mois */}
              <div className="p-6 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 border border-blue-500/50 rounded-xl">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="text-blue-400" size={16} />
                  <p className="text-xs text-slate-300">3 prochains mois</p>
                </div>
                <p className="text-3xl font-bold text-blue-400 mb-1">
                  {forecast.next3Months.revenue.toFixed(0)}€
                </p>
                <Badge variant="outline" className="bg-blue-500/20 text-blue-400 border-blue-500/50">
                  Confiance: {forecast.next3Months.confidence}%
                </Badge>
              </div>
            </div>

            {/* Tendances détectées */}
            {forecast.trends && forecast.trends.length > 0 && (
              <div className="p-4 bg-slate-700/50 rounded-xl border border-slate-600">
                <p className="text-sm font-medium text-slate-300 mb-3">📈 Tendances détectées:</p>
                <div className="space-y-2">
                  {forecast.trends.map((trend: string, index: number) => (
                    <div key={index} className="flex items-start gap-2">
                      <span className="text-blue-400 mt-0.5">→</span>
                      <span className="text-sm text-slate-200">{trend}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Tendances du marché */}
      {marketTrends && (
        <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Sparkles className="text-purple-400" size={20} />
              🌍 Tendances du Marché
            </CardTitle>
            <Badge variant="secondary" className="bg-purple-500/20 text-purple-400 border-purple-500/50 w-fit">
              Recherche web en temps réel
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Tendances globales */}
            {marketTrends.tendances && marketTrends.tendances.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <TrendingUp className="text-blue-400" size={16} />
                  <p className="text-sm font-medium text-slate-300">Tendances actuelles</p>
                </div>
                <div className="space-y-2">
                  {marketTrends.tendances.map((trend: string, index: number) => (
                    <div key={index} className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                      <p className="text-sm text-blue-200">{trend}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Opportunités */}
            {marketTrends.opportunites && marketTrends.opportunites.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Users className="text-green-400" size={16} />
                  <p className="text-sm font-medium text-slate-300">Opportunités identifiées</p>
                </div>
                <div className="space-y-2">
                  {marketTrends.opportunites.map((opp: string, index: number) => (
                    <div key={index} className="p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
                      <p className="text-sm text-green-200">{opp}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Menaces */}
            {marketTrends.menaces && marketTrends.menaces.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <AlertCircle className="text-orange-400" size={16} />
                  <p className="text-sm font-medium text-slate-300">Défis à anticiper</p>
                </div>
                <div className="space-y-2">
                  {marketTrends.menaces.map((threat: string, index: number) => (
                    <div key={index} className="p-3 bg-orange-500/10 border border-orange-500/30 rounded-lg">
                      <p className="text-sm text-orange-200">{threat}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recommandations */}
            {marketTrends.recommendations && marketTrends.recommendations.length > 0 && (
              <div className="p-4 bg-purple-500/10 border border-purple-500/30 rounded-xl">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="text-purple-400" size={16} />
                  <p className="text-sm font-semibold text-purple-300">Recommandations IA</p>
                </div>
                <div className="space-y-2">
                  {marketTrends.recommendations.map((rec: string, index: number) => (
                    <div key={index} className="flex items-start gap-2">
                      <span className="text-purple-400 mt-0.5">✓</span>
                      <span className="text-sm text-purple-200">{rec}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Action */}
      <div className="flex justify-center">
        <Button
          onClick={loadPredictions}
          variant="outline"
          className="bg-slate-700 border-slate-600 text-white hover:bg-slate-600"
        >
          <TrendingUp className="mr-2" size={16} />
          Actualiser les prévisions
        </Button>
      </div>
    </div>
  );
}
