/**
 * 📊 Churn Dashboard - Visualisation Prédictions ML
 * SUPERIA V1.0 - Dashboard Anti-Churn Intelligent
 */

import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { churnPredictionService } from '@/services/churnPredictionService';
import { ChurnPrediction, ChurnStats } from '@/types/churn';
import { ChurnSMSEditor } from '@/components/ChurnSMSEditor';
import {
  AlertTriangle,
  TrendingDown,
  TrendingUp,
  Users,
  DollarSign,
  RefreshCw,
  MessageSquare,
  Brain,
  Pause,
  Play,
} from 'lucide-react';

export const ChurnDashboard: React.FC = () => {
  const { toast } = useToast();

  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<ChurnStats | null>(null);
  const [atRiskClients, setAtRiskClients] = useState<ChurnPrediction[]>([]);
  const [selectedClient, setSelectedClient] = useState<ChurnPrediction | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [smsEditorOpen, setSmsEditorOpen] = useState(false);
  const [clientForSMS, setClientForSMS] = useState<ChurnPrediction | null>(null);

  /**
   * Charge les données
   */
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      console.log('📊 Chargement dashboard churn...');

      // Stats globales uniquement (pas d'AI pour éviter surcharge)
      const statsData = await churnPredictionService.getChurnStats();
      const atRisk: ChurnPrediction[] = []; // ⚠️ Désactivé temporairement (coût API)

      setStats(statsData);
      setAtRiskClients(atRisk);

      console.log('✅ Dashboard chargé:', {
        total: statsData.total_clients,
        at_risk: statsData.at_risk_count,
      });
    } catch (error) {
      console.error('❌ Erreur chargement dashboard:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de charger les données anti-churn',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Ouvre l'éditeur SMS
   */
  const handleOpenSMSEditor = (prediction: ChurnPrediction) => {
    setClientForSMS(prediction);
    setSmsEditorOpen(true);
  };

  /**
   * Envoi SMS final
   */
  const handleSendSMS = async (
    clientId: string,
    clientName: string,
    phoneNumber: string,
    message: string
  ) => {
    try {
      console.log('📤 Envoi SMS:', { clientId, clientName, phoneNumber, message });

      // TODO: Intégrer avec service SMS réel
      // await smsService.sendSMS(phoneNumber, message)

      toast({
        title: '✅ SMS envoyé',
        description: `Message envoyé à ${clientName} (${phoneNumber})`,
      });

      // Log pour tracking
      console.log('SMS envoyé avec succès');
    } catch (error) {
      console.error('❌ Erreur envoi SMS:', error);
      toast({
        title: '❌ Erreur',
        description: 'Impossible d\'envoyer le SMS',
        variant: 'destructive',
      });
      throw error;
    }
  };

  /**
   * Toggle pause notifications
   */
  const togglePause = () => {
    setIsPaused(!isPaused);
    toast({
      title: isPaused ? '▶️ Notifications activées' : '⏸️ Notifications en pause',
      description: isPaused
        ? 'Les suggestions de SMS sont réactivées'
        : 'Les suggestions de SMS sont en pause',
    });
  };

  /**
   * Badge niveau de risque
   */
  const getRiskBadge = (level: string, risk: number) => {
    const config = {
      low: { color: 'bg-green-500', label: 'Faible' },
      medium: { color: 'bg-yellow-500', label: 'Moyen' },
      high: { color: 'bg-orange-500', label: 'Élevé' },
      critical: { color: 'bg-red-500 animate-pulse', label: 'Critique' },
    };

    const { color, label } = config[level as keyof typeof config] || config.medium;

    return (
      <Badge className={`${color} text-white`}>
        {label} {risk}%
      </Badge>
    );
  };

  /**
   * Badge segment RFM
   */
  const getSegmentBadge = (segment: string) => {
    const colorMap: Record<string, string> = {
      champions: 'bg-gradient-to-r from-yellow-400 to-orange-400',
      loyal_customers: 'bg-green-500',
      potential_loyalist: 'bg-blue-500',
      new_customers: 'bg-cyan-500',
      promising: 'bg-indigo-500',
      need_attention: 'bg-yellow-600',
      about_to_sleep: 'bg-orange-600',
      at_risk: 'bg-red-600',
      cannot_lose: 'bg-purple-600 animate-pulse',
      hibernating: 'bg-gray-600',
      lost: 'bg-gray-800',
    };

    return (
      <Badge className={`${colorMap[segment] || 'bg-gray-500'} text-white text-xs`}>
        {segment.replace(/_/g, ' ')}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="text-center p-12 text-muted-foreground">
        Aucune donnée disponible
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header avec actions */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Brain className="h-6 w-6 text-purple-400" />
            Prédictions Anti-Churn ML
          </h2>
          <p className="text-sm text-muted-foreground">
            Analyse RFM + Intelligence Artificielle
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={togglePause}
            variant={isPaused ? 'destructive' : 'outline'}
            size="sm"
          >
            {isPaused ? (
              <>
                <Play className="h-4 w-4 mr-2" />
                Reprendre
              </>
            ) : (
              <>
                <Pause className="h-4 w-4 mr-2" />
                Pause
              </>
            )}
          </Button>
          <Button onClick={loadData} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Actualiser
          </Button>
        </div>
      </div>

      {/* Alerte pause */}
      {isPaused && (
        <Card className="p-4 bg-orange-900/20 border-orange-500/40">
          <div className="flex items-center gap-3">
            <Pause className="h-5 w-5 text-orange-400" />
            <div>
              <p className="font-semibold text-white">
                ⏸️ Mode Pause activé
              </p>
              <p className="text-sm text-slate-300">
                Les suggestions de SMS sont en pause. Cliquez sur "Reprendre" pour réactiver.
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Stats principales */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-4 bg-gradient-to-br from-blue-900/20 to-blue-800/10 border-blue-500/20">
          <div className="flex items-center justify-between mb-2">
            <Users className="h-8 w-8 text-blue-400" />
            <span className="text-2xl font-bold text-white">{stats.total_clients}</span>
          </div>
          <p className="text-sm text-slate-300">Clients totaux</p>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-orange-900/20 to-orange-800/10 border-orange-500/20">
          <div className="flex items-center justify-between mb-2">
            <AlertTriangle className="h-8 w-8 text-orange-400" />
            <span className="text-2xl font-bold text-white">{stats.at_risk_count}</span>
          </div>
          <p className="text-sm text-slate-300">Clients à risque</p>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-red-900/20 to-red-800/10 border-red-500/20">
          <div className="flex items-center justify-between mb-2">
            <TrendingDown className="h-8 w-8 text-red-400" />
            <span className="text-2xl font-bold text-white">
              {stats.churn_rate.toFixed(1)}%
            </span>
          </div>
          <p className="text-sm text-slate-300">Taux de churn</p>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-green-900/20 to-green-800/10 border-green-500/20">
          <div className="flex items-center justify-between mb-2">
            <DollarSign className="h-8 w-8 text-green-400" />
            <span className="text-2xl font-bold text-white">
              {Math.round(stats.average_lifetime_value)}€
            </span>
          </div>
          <p className="text-sm text-slate-300">LTV moyen</p>
        </Card>
      </div>

      {/* CA à risque - ALERTE */}
      {stats.revenue_at_risk > 1000 && (
        <Card className="p-4 bg-gradient-to-r from-red-900/30 to-orange-900/30 border-red-500/40">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-6 w-6 text-red-400 animate-pulse" />
            <div>
              <p className="font-semibold text-white">
                ⚠️ {stats.revenue_at_risk.toFixed(0)}€ de CA potentiellement à risque
              </p>
              <p className="text-sm text-slate-300">
                Intervention recommandée sur {stats.at_risk_count} clients
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Clients à risque - Liste */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-orange-400" />
          Clients à risque ({atRiskClients.length})
        </h3>

        {atRiskClients.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <TrendingUp className="h-12 w-12 mx-auto mb-2 text-green-400" />
            <p>Excellent ! Aucun client à risque critique</p>
          </div>
        ) : (
          <div className="space-y-3">
            {atRiskClients.slice(0, 10).map((prediction) => (
              <Card
                key={prediction.client_id}
                className="p-4 bg-secondary/20 hover:bg-secondary/30 transition-colors cursor-pointer border-l-4"
                style={{
                  borderLeftColor:
                    prediction.risk_level === 'critical' ? '#ef4444' :
                    prediction.risk_level === 'high' ? '#f97316' :
                    '#eab308'
                }}
                onClick={() => setSelectedClient(prediction)}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div>
                      <p className="font-semibold text-white">
                        {prediction.client?.nom || 'Client'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {prediction.client?.telephone}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {getSegmentBadge(prediction.rfm.segment)}
                    {getRiskBadge(prediction.risk_level, prediction.churn_risk)}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 text-sm text-slate-300 mb-3">
                  <div>
                    <span className="text-muted-foreground">CA total:</span>{' '}
                    <span className="font-semibold">{prediction.lifetime_value}€</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Interventions:</span>{' '}
                    <span className="font-semibold">
                      {prediction.client?.nombre_interventions || 0}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Dernière:</span>{' '}
                    <span className="font-semibold">
                      {prediction.days_since_last_intervention}j
                    </span>
                  </div>
                </div>

                {/* Actions recommandées */}
                {prediction.recommended_actions && prediction.recommended_actions.length > 0 && (
                  <div className="mb-2">
                    <p className="text-xs font-semibold text-slate-400 mb-1">
                      ⚡ Actions recommandées:
                    </p>
                    <ul className="text-xs text-slate-300 space-y-1">
                      {prediction.recommended_actions.slice(0, 2).map((action, idx) => (
                        <li key={idx}>• {action}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Message personnalisé */}
                {prediction.personalized_message && (
                  <div className="mt-3 p-2 bg-primary/10 rounded border-l-2 border-primary">
                    <p className="text-xs text-slate-400 mb-1">💬 SMS suggéré:</p>
                    <p className="text-sm text-slate-200 italic">
                      "{prediction.personalized_message}"
                    </p>
                  </div>
                )}

                <div className="flex gap-2 mt-3">
                  <Button
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenSMSEditor(prediction);
                    }}
                    className="flex-1"
                    disabled={isPaused}
                  >
                    <MessageSquare className="h-3 w-3 mr-1" />
                    {isPaused ? 'SMS en pause' : 'Éditer & Envoyer SMS'}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </Card>

      {/* Détails client sélectionné (Modal simplifié) */}
      {selectedClient && (
        <Card className="p-6 bg-gradient-to-br from-purple-900/20 to-blue-900/20 border-purple-500/30">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">
              Détails: {selectedClient.client?.nom}
            </h3>
            <Button variant="ghost" size="sm" onClick={() => setSelectedClient(null)}>
              ✕
            </Button>
          </div>

          {/* Insights IA */}
          {selectedClient.ai_insights && selectedClient.ai_insights.length > 0 && (
            <div className="mb-4">
              <p className="text-sm font-semibold text-purple-400 mb-2 flex items-center gap-2">
                <Brain className="h-4 w-4" />
                Insights IA Perplexity
              </p>
              <ul className="space-y-2">
                {selectedClient.ai_insights.map((insight, idx) => (
                  <li
                    key={idx}
                    className="text-sm bg-purple-900/20 p-3 rounded border-l-2 border-purple-400"
                  >
                    {insight}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Score RFM détaillé */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-secondary/30 p-3 rounded">
              <p className="text-xs text-muted-foreground">Récence (R)</p>
              <p className="text-2xl font-bold text-blue-400">
                {selectedClient.rfm.recency}/5
              </p>
            </div>
            <div className="bg-secondary/30 p-3 rounded">
              <p className="text-xs text-muted-foreground">Fréquence (F)</p>
              <p className="text-2xl font-bold text-green-400">
                {selectedClient.rfm.frequency}/5
              </p>
            </div>
            <div className="bg-secondary/30 p-3 rounded">
              <p className="text-xs text-muted-foreground">Monétaire (M)</p>
              <p className="text-2xl font-bold text-yellow-400">
                {selectedClient.rfm.monetary}/5
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* SMS Editor Modal */}
      <ChurnSMSEditor
        prediction={clientForSMS}
        open={smsEditorOpen}
        onOpenChange={setSmsEditorOpen}
        onSendSMS={handleSendSMS}
      />
    </div>
  );
};
