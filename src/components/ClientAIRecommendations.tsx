/**
 * 🎯 Recommandations IA pour Client
 * Smart recommendations powered by Perplexity AI
 */

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, Sparkles, TrendingDown, TrendingUp, Heart, AlertCircle, Gift, MessageSquare } from 'lucide-react';
import { aiPredictiveService, ClientHealthScore } from '@/services/aiPredictiveService';
import { useToast } from '@/hooks/use-toast';

interface ClientAIRecommendationsProps {
  client: {
    id: string;
    nom: string;
    derniere_intervention?: Date;
    interventions?: any[];
    paiements?: any[];
    interactions?: any[];
  };
}

export default function ClientAIRecommendations({ client }: ClientAIRecommendationsProps) {
  const [healthScore, setHealthScore] = useState<ClientHealthScore | null>(null);
  const [recommendations, setRecommendations] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    loadAIData();
  }, [client.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadAIData = async () => {
    console.log('🤖 Analyse IA client:', client.nom);
    setIsLoading(true);

    try {
      // Évaluer la santé du client
      const health = await aiPredictiveService.evaluateClientHealth({
        id: client.id,
        nom: client.nom,
        derniereIntervention: client.derniere_intervention || new Date(Date.now() - 180 * 24 * 60 * 60 * 1000),
        interventions: client.interventions || [],
        paiements: client.paiements || [],
        interactions: client.interactions || [],
      });

      setHealthScore(health);

      // Obtenir des recommandations intelligentes
      const recs = await aiPredictiveService.getSmartClientRecommendations({
        id: client.id,
        nom: client.nom,
        historique: client.interventions || [],
        derniereIntervention: client.derniere_intervention || new Date(Date.now() - 180 * 24 * 60 * 60 * 1000),
      });

      setRecommendations(recs);

      console.log('✅ Analyse IA terminée:', { health, recs });
    } catch (error: unknown) {
      console.error('❌ Erreur analyse IA client:', error);
      toast({
        title: '❌ Erreur IA',
        description: error instanceof Error ? error.message : 'Impossible d\'analyser le client',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusIcon = (status: ClientHealthScore['status']) => {
    switch (status) {
      case 'excellent':
        return <Heart className="text-green-400" />;
      case 'good':
        return <TrendingUp className="text-blue-400" />;
      case 'at-risk':
        return <AlertCircle className="text-orange-400" />;
      case 'critical':
        return <TrendingDown className="text-red-400" />;
    }
  };

  const getStatusColor = (status: ClientHealthScore['status']) => {
    switch (status) {
      case 'excellent':
        return 'bg-green-500/20 text-green-400 border-green-500/50';
      case 'good':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/50';
      case 'at-risk':
        return 'bg-orange-500/20 text-orange-400 border-orange-500/50';
      case 'critical':
        return 'bg-red-500/20 text-red-400 border-red-500/50';
    }
  };

  const getStatusLabel = (status: ClientHealthScore['status']) => {
    switch (status) {
      case 'excellent':
        return '💚 Excellent';
      case 'good':
        return '💙 Bon';
      case 'at-risk':
        return '⚠️ À risque';
      case 'critical':
        return '🚨 Critique';
    }
  };

  const getTimingColor = (timing: 'immediate' | 'this_week' | 'this_month') => {
    switch (timing) {
      case 'immediate':
        return 'bg-red-500/20 text-red-400 border-red-500/50';
      case 'this_week':
        return 'bg-orange-500/20 text-orange-400 border-orange-500/50';
      case 'this_month':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/50';
    }
  };

  const getTimingLabel = (timing: 'immediate' | 'this_week' | 'this_month') => {
    switch (timing) {
      case 'immediate':
        return '🚨 Immédiat';
      case 'this_week':
        return '⏰ Cette semaine';
      case 'this_month':
        return '📅 Ce mois';
    }
  };

  if (isLoading) {
    return (
      <Card className="bg-slate-800 border-slate-700">
        <CardContent className="p-6 text-center">
          <Loader2 className="mx-auto animate-spin text-purple-400 mb-3" size={32} />
          <p className="text-white text-sm font-medium">🤖 Analyse IA en cours...</p>
          <p className="text-slate-400 text-xs mt-1">Évaluation du client</p>
        </CardContent>
      </Card>
    );
  }

  if (!healthScore || !recommendations) {
    return null;
  }

  return (
    <div className="space-y-4">
      {/* Score de santé client */}
      <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 flex items-center justify-center">
              <Sparkles size={16} className="text-white" />
            </div>
            🎯 Score Santé Client
          </CardTitle>
          <Badge variant="secondary" className="bg-purple-500/20 text-purple-400 border-purple-500/50 w-fit">
            Powered by AI
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Score global */}
          <div className="flex items-center justify-between p-4 bg-slate-700/50 rounded-xl border border-slate-600">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 flex items-center justify-center">
                {getStatusIcon(healthScore.status)}
              </div>
              <div>
                <Badge variant="outline" className={getStatusColor(healthScore.status)}>
                  {getStatusLabel(healthScore.status)}
                </Badge>
                <p className="text-slate-400 text-xs mt-1">État général du client</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold text-white">{healthScore.score}</p>
              <p className="text-xs text-slate-400">/100</p>
            </div>
          </div>

          {/* Indicateurs détaillés */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-slate-700/30 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-slate-400">Fréquence</span>
                <span className="text-sm font-bold text-white">{healthScore.indicators.frequence}</span>
              </div>
              <div className="h-2 bg-slate-600 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-blue-400 transition-all"
                  style={{ width: `${healthScore.indicators.frequence}%` }}
                />
              </div>
            </div>

            <div className="p-3 bg-slate-700/30 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-slate-400">Paiement</span>
                <span className="text-sm font-bold text-white">{healthScore.indicators.paiement}</span>
              </div>
              <div className="h-2 bg-slate-600 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-green-500 to-green-400 transition-all"
                  style={{ width: `${healthScore.indicators.paiement}%` }}
                />
              </div>
            </div>

            <div className="p-3 bg-slate-700/30 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-slate-400">Satisfaction</span>
                <span className="text-sm font-bold text-white">{healthScore.indicators.satisfaction}</span>
              </div>
              <div className="h-2 bg-slate-600 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-purple-500 to-purple-400 transition-all"
                  style={{ width: `${healthScore.indicators.satisfaction}%` }}
                />
              </div>
            </div>

            <div className="p-3 bg-slate-700/30 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-slate-400">Engagement</span>
                <span className="text-sm font-bold text-white">{healthScore.indicators.engagement}</span>
              </div>
              <div className="h-2 bg-slate-600 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-orange-500 to-orange-400 transition-all"
                  style={{ width: `${healthScore.indicators.engagement}%` }}
                />
              </div>
            </div>
          </div>

          {/* Actions recommandées */}
          {healthScore.nextActions && healthScore.nextActions.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm text-slate-400 font-medium">Actions recommandées:</p>
              {healthScore.nextActions.map((action, index) => (
                <div
                  key={index}
                  className="flex items-center gap-2 p-2 bg-slate-700/30 rounded-lg border border-slate-600"
                >
                  <span className="text-green-400">→</span>
                  <span className="text-sm text-slate-200">{action}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recommandations intelligentes */}
      {recommendations && (
        <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-white flex items-center gap-2">
                <Gift className="text-purple-400" size={20} />
                💡 Recommandations IA
              </CardTitle>
              <Badge variant="outline" className={getTimingColor(recommendations.timing)}>
                {getTimingLabel(recommendations.timing)}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Messages */}
            {recommendations.messages && recommendations.messages.length > 0 && (
              <div className="space-y-2">
                {recommendations.messages.map((message: string, index: number) => (
                  <div
                    key={index}
                    className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg"
                  >
                    <p className="text-sm text-blue-300">{message}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Offres suggérées */}
            {recommendations.offres && recommendations.offres.length > 0 && (
              <div className="space-y-3">
                <p className="text-sm text-slate-400 font-medium">Offres suggérées:</p>
                {recommendations.offres.map((offre: any, index: number) => (
                  <div
                    key={index}
                    className="p-4 bg-slate-700/50 rounded-xl border border-slate-600"
                  >
                    <div className="flex items-start gap-3 mb-2">
                      <Gift className="text-purple-400 flex-shrink-0" size={20} />
                      <div className="flex-1">
                        <h4 className="text-white font-semibold text-sm mb-1">{offre.titre}</h4>
                        <p className="text-slate-300 text-sm mb-2">{offre.description}</p>
                        <Badge
                          variant="secondary"
                          className="bg-purple-500/20 text-purple-400 border-purple-500/50"
                        >
                          <MessageSquare size={12} className="mr-1" />
                          {offre.action}
                        </Badge>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Bouton d'action */}
            <Button
              className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
              onClick={() => {
                toast({
                  title: '💌 Action planifiée',
                  description: 'Les recommandations ont été enregistrées',
                });
              }}
            >
              <Sparkles className="mr-2" size={16} />
              Appliquer les recommandations
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
