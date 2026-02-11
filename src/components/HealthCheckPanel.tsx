/**
 * 🩺 Panel Diagnostic Santé Système
 * SUPERIA V1.1.150 - Interface vérification complète
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import {
  healthCheckService,
  type HealthCheckReport,
  type HealthCheckResult,
} from '@/services/healthCheckService';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  HelpCircle,
  RefreshCw,
  Settings,
  Smartphone,
  Wifi,
  Shield,
  Cog,
} from 'lucide-react';

const categoryIcons: Record<string, React.ReactNode> = {
  permissions: <Shield className="w-4 h-4" />,
  network: <Wifi className="w-4 h-4" />,
  services: <Cog className="w-4 h-4" />,
  xiaomi: <Smartphone className="w-4 h-4" />,
  storage: <HelpCircle className="w-4 h-4" />,
};

const categoryLabels: Record<string, string> = {
  permissions: 'Permissions Android',
  network: 'Réseau & Cloud',
  services: 'Services Internes',
  xiaomi: 'Paramètres Xiaomi/MIUI',
  storage: 'Stockage',
};

const statusIcons: Record<string, React.ReactNode> = {
  ok: <CheckCircle2 className="w-4 h-4 text-green-500" />,
  warning: <AlertTriangle className="w-4 h-4 text-amber-500" />,
  error: <XCircle className="w-4 h-4 text-red-500" />,
  unknown: <HelpCircle className="w-4 h-4 text-slate-400" />,
};

const statusColors: Record<string, string> = {
  ok: 'bg-green-500/10 border-green-500/30 text-green-400',
  warning: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
  error: 'bg-red-500/10 border-red-500/30 text-red-400',
  unknown: 'bg-slate-500/10 border-slate-500/30 text-slate-400',
};

export function HealthCheckPanel() {
  const [report, setReport] = useState<HealthCheckReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const runDiagnostic = async () => {
    setIsLoading(true);
    try {
      const result = await healthCheckService.runFullDiagnostic();
      setReport(result);
    } catch (error) {
      console.error('❌ Erreur diagnostic:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    runDiagnostic();
  }, []);

  const groupedChecks = report?.checks.reduce((acc, check) => {
    if (!acc[check.category]) {
      acc[check.category] = [];
    }
    acc[check.category].push(check);
    return acc;
  }, {} as Record<string, HealthCheckResult[]>) || {};

  const getOverallStatusColor = () => {
    switch (report?.overallStatus) {
      case 'healthy': return 'text-green-500';
      case 'degraded': return 'text-amber-500';
      case 'critical': return 'text-red-500';
      default: return 'text-slate-400';
    }
  };

  const getOverallStatusLabel = () => {
    switch (report?.overallStatus) {
      case 'healthy': return '✅ Système Sain';
      case 'degraded': return '⚠️ Dégradé';
      case 'critical': return '❌ Critique';
      default: return '🔄 Analyse...';
    }
  };

  return (
    <div className="space-y-6">
      {/* En-tête avec score global */}
      <Card className="bg-gradient-to-br from-slate-800 to-slate-900 border-slate-700">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-xl text-white flex items-center gap-2">
              🩺 Diagnostic Système
            </CardTitle>
            <Button
              onClick={runDiagnostic}
              disabled={isLoading}
              variant="outline"
              size="sm"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              Actualiser
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {report && (
            <div className="space-y-4">
              {/* Score */}
              <div className="flex items-center justify-between">
                <span className={`text-2xl font-bold ${getOverallStatusColor()}`}>
                  {getOverallStatusLabel()}
                </span>
                <span className="text-3xl font-bold text-white">
                  {report.score}%
                </span>
              </div>
              <Progress value={report.score} className="h-3" />
              <p className="text-sm text-slate-400">
                Plateforme: {report.platform} • {report.timestamp.toLocaleString()}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Résultats par catégorie */}
      <Accordion type="multiple" defaultValue={Object.keys(groupedChecks)} className="space-y-3">
        {Object.entries(groupedChecks).map(([category, checks]) => {
          const errorCount = checks.filter(c => c.status === 'error').length;
          const warningCount = checks.filter(c => c.status === 'warning').length;

          return (
            <AccordionItem
              key={category}
              value={category}
              className="bg-slate-800/50 border border-slate-700 rounded-lg overflow-hidden"
            >
              <AccordionTrigger className="px-4 py-3 hover:no-underline">
                <div className="flex items-center justify-between w-full pr-4">
                  <div className="flex items-center gap-3">
                    {categoryIcons[category]}
                    <span className="font-medium text-white">
                      {categoryLabels[category] || category}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {errorCount > 0 && (
                      <Badge variant="destructive" className="text-xs">
                        {errorCount} erreur{errorCount > 1 ? 's' : ''}
                      </Badge>
                    )}
                    {warningCount > 0 && (
                      <Badge className="bg-amber-500/20 text-amber-400 text-xs">
                        {warningCount} avertissement{warningCount > 1 ? 's' : ''}
                      </Badge>
                    )}
                    {errorCount === 0 && warningCount === 0 && (
                      <Badge className="bg-green-500/20 text-green-400 text-xs">
                        OK
                      </Badge>
                    )}
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-4 pb-4">
                <div className="space-y-2">
                  {checks.map((check) => (
                    <div
                      key={check.id}
                      className={`flex items-center justify-between p-3 rounded-lg border ${statusColors[check.status]}`}
                    >
                      <div className="flex items-center gap-3">
                        {statusIcons[check.status]}
                        <div>
                          <p className="font-medium">{check.name}</p>
                          <p className="text-sm opacity-80">{check.message}</p>
                        </div>
                      </div>
                      {check.action && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-xs"
                          onClick={() => healthCheckService.openMIUISettings()}
                        >
                          <Settings className="w-3 h-3 mr-1" />
                          Configurer
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>

      {/* Instructions Xiaomi */}
      {groupedChecks.xiaomi && (
        <Card className="bg-blue-900/20 border-blue-900/50">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <Smartphone className="w-5 h-5 text-blue-400 mt-0.5" />
              <div>
                <p className="font-medium text-blue-300 mb-2">
                  Configuration Xiaomi/MIUI requise
                </p>
                <p className="text-sm text-slate-400">
                  Pour que Superia fonctionne correctement sur Xiaomi, vous devez
                  configurer manuellement les paramètres ci-dessus. Ces permissions
                  spéciales ne peuvent pas être activées automatiquement.
                </p>
                <Button
                  onClick={() => healthCheckService.openMIUISettings()}
                  className="mt-3 bg-blue-600 hover:bg-blue-700"
                  size="sm"
                >
                  <Settings className="w-4 h-4 mr-2" />
                  Ouvrir Paramètres
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
