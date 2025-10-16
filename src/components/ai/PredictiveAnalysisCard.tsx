/**
 * CARTE ANALYSE PRÉDICTIVE
 * ========================
 * Affiche l'analyse prédictive maintenance pour un client
 * - Risque panne future
 * - Recommandations
 * - Durée vie pièce
 */

import React, { useState, useEffect } from 'react';
import { TrendingUp, AlertTriangle, Calendar, Wrench, DollarSign, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { aiPredictiveService, PredictiveAnalysis } from '@/services/ai/aiPredictiveService';

interface PredictiveAnalysisCardProps {
  clientId: string;
}

export const PredictiveAnalysisCard: React.FC<PredictiveAnalysisCardProps> = ({ clientId }) => {
  const [analysis, setAnalysis] = useState<PredictiveAnalysis | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    loadAnalysis();
  }, [clientId]);

  const loadAnalysis = async () => {
    try {
      setIsLoading(true);

      // Essayer de récupérer dernière analyse
      let result = await aiPredictiveService.getLatestAnalysis(clientId);

      // Si pas d'analyse ou ancienne (>7 jours), en générer une nouvelle
      if (!result || isAnalysisOld(result.analyzedAt)) {
        console.log('🔮 Génération nouvelle analyse prédictive...');
        result = await aiPredictiveService.analyzePanneRisk(clientId);
      }

      setAnalysis(result);
    } catch (error) {
      console.error('Erreur chargement analyse:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = async () => {
    try {
      setIsRefreshing(true);
      const result = await aiPredictiveService.analyzePanneRisk(clientId);
      setAnalysis(result);
    } catch (error) {
      console.error('Erreur refresh analyse:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  const isAnalysisOld = (date: Date): boolean => {
    const daysSince = (Date.now() - date.getTime()) / (1000 * 60 * 60 * 24);
    return daysSince > 7;
  };

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'critical': return 'destructive';
      case 'high': return 'default';
      case 'medium': return 'secondary';
      case 'low': return 'outline';
      default: return 'outline';
    }
  };

  const getRiskIcon = (level: string) => {
    switch (level) {
      case 'critical': return '🚨';
      case 'high': return '⚠️';
      case 'medium': return '⚡';
      case 'low': return '✅';
      default: return '🔍';
    }
  };

  if (isLoading) {
    return (
      <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
        <CardContent className="p-6 text-center">
          <Loader2 className="mx-auto mb-2 animate-spin text-blue-400" size={32} />
          <p className="text-sm text-slate-400">Analyse prédictive en cours...</p>
        </CardContent>
      </Card>
    );
  }

  if (!analysis) {
    return (
      <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
        <CardContent className="p-6 text-center">
          <TrendingUp className="mx-auto mb-2 text-slate-500" size={32} />
          <p className="text-sm text-slate-400">Pas d'historique suffisant pour analyse prédictive</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-gradient-to-br from-blue-900/30 to-purple-900/30 border-blue-500/50">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-white flex items-center gap-2">
            <TrendingUp size={20} className="text-blue-400" />
            Analyse Prédictive IA
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="text-blue-400"
          >
            {isRefreshing ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <>🔄</>
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Risque panne */}
        <div className="rounded-lg bg-slate-900/50 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-400">Risque panne future</span>
            <Badge variant={getRiskColor(analysis.prediction.riskLevel)} className="text-base">
              {getRiskIcon(analysis.prediction.riskLevel)} {analysis.prediction.riskLevel.toUpperCase()}
            </Badge>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-400">Probabilité</span>
              <span className="text-white font-bold">
                {Math.round(analysis.prediction.probabilityPanne * 100)}%
              </span>
            </div>
            <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
              <div
                className={`h-full ${
                  analysis.prediction.riskLevel === 'critical'
                    ? 'bg-red-500'
                    : analysis.prediction.riskLevel === 'high'
                    ? 'bg-orange-500'
                    : analysis.prediction.riskLevel === 'medium'
                    ? 'bg-yellow-500'
                    : 'bg-green-500'
                }`}
                style={{ width: `${analysis.prediction.probabilityPanne * 100}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-400">Timeframe</span>
            <Badge variant="outline">{analysis.prediction.timeframe}</Badge>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-400">Confiance analyse</span>
            <span className="text-slate-300">{Math.round(analysis.prediction.confidence * 100)}%</span>
          </div>
        </div>

        {/* Patterns détectés */}
        {analysis.patterns.hasRecurringIssue && (
          <div className="rounded-lg bg-orange-900/20 p-4">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="text-orange-400" size={16} />
              <span className="text-sm font-medium text-white">Problèmes récurrents détectés</span>
            </div>
            {analysis.patterns.recurringSymptoms && (
              <div className="flex flex-wrap gap-1 mt-2">
                {analysis.patterns.recurringSymptoms.map((symptom, index) => (
                  <Badge key={index} variant="outline" className="text-xs">
                    {symptom}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg bg-slate-900/30 p-3 text-center">
            <Calendar className="mx-auto mb-1 text-blue-400" size={16} />
            <p className="text-xs text-slate-400">Durée réparation moy.</p>
            <p className="text-lg font-bold text-white">
              {analysis.patterns.averageRepairDuration} jours
            </p>
          </div>

          <div className="rounded-lg bg-slate-900/30 p-3 text-center">
            <Wrench className="mx-auto mb-1 text-purple-400" size={16} />
            <p className="text-xs text-slate-400">Fréquence/an</p>
            <p className="text-lg font-bold text-white">
              {analysis.patterns.repairFrequency}x
            </p>
          </div>
        </div>

        {/* Recommandations */}
        {analysis.recommendations.preventiveMaintenance && (
          <div className="rounded-lg bg-green-900/20 border border-green-500/30 p-4 space-y-2">
            <div className="flex items-center gap-2 mb-2">
              <Wrench className="text-green-400" size={16} />
              <span className="text-sm font-medium text-white">Maintenance préventive recommandée</span>
            </div>

            <ul className="space-y-1">
              {analysis.recommendations.suggestedActions.map((action, index) => (
                <li key={index} className="text-xs text-slate-300 flex items-start gap-2">
                  <span className="text-green-400 mt-0.5">→</span>
                  <span>{action}</span>
                </li>
              ))}
            </ul>

            {analysis.recommendations.estimatedCost && (
              <div className="flex items-center justify-between pt-2 border-t border-green-500/20">
                <span className="text-xs text-slate-400">Coût estimé</span>
                <div className="flex items-center gap-1">
                  <DollarSign className="text-green-400" size={12} />
                  <span className="text-sm font-bold text-white">
                    {analysis.recommendations.estimatedCost}€
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Durée vie pièce */}
        {analysis.pieceLifespan && (
          <div className="rounded-lg bg-blue-900/20 p-3">
            <p className="text-xs text-slate-400 mb-1">Durée vie estimée pièce actuelle</p>
            <p className="text-lg font-bold text-white mb-2">
              ~{analysis.pieceLifespan.estimatedMonths} mois
            </p>
            {analysis.pieceLifespan.factorsConsidered.length > 0 && (
              <div className="text-xs text-slate-500">
                Facteurs: {analysis.pieceLifespan.factorsConsidered.join(', ')}
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <p className="text-xs text-slate-500 text-center">
          Dernière analyse: {new Date(analysis.analyzedAt).toLocaleDateString('fr-FR')}
        </p>
      </CardContent>
    </Card>
  );
};
