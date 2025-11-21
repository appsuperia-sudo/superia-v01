/**
 * Page de test automatique de l'application
 * Permet de lancer des tests complets ou partiels et voir les résultats
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { autoTestService, type TestReport, type TestResult } from '@/services/autoTestService';
import {
  Play,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  TrendingUp,
  FileText,
  RefreshCw,
  Zap,
  Bug,
  MousePointerClick,
} from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const AutoTest = () => {
  const { toast } = useToast();
  const [isRunning, setIsRunning] = useState(false);
  const [currentReport, setCurrentReport] = useState<TestReport | null>(null);
  const [history, setHistory] = useState<TestReport[]>([]);
  const [selectedResult, setSelectedResult] = useState<TestResult | null>(null);

  useEffect(() => {
    loadHistory();
  }, []);

  // Charger l'historique des tests
  const loadHistory = async () => {
    try {
      const reports = await autoTestService.getTestHistory(10);
      setHistory(reports);
      console.log('📊 Historique chargé:', reports.length, 'rapports');
    } catch (error) {
      console.error('❌ Erreur chargement historique:', error);
    }
  };

  // Lancer les tests
  const runTests = async () => {
    setIsRunning(true);
    setCurrentReport(null);
    setSelectedResult(null);

    toast({
      title: '🚀 Tests en cours...',
      description: 'Les tests automatiques sont en cours d\'exécution.',
    });

    try {
      const report = await autoTestService.runAllTests();
      setCurrentReport(report);

      // Recharger l'historique
      await loadHistory();

      // Afficher le résultat
      const criticalIssues = report.summary.criticalIssues;
      if (criticalIssues === 0) {
        toast({
          title: '✅ Tests terminés',
          description: report.summary.recommendation,
        });
      } else {
        toast({
          title: '⚠️ Tests terminés',
          description: `${criticalIssues} problème(s) détecté(s). ${report.summary.recommendation}`,
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('❌ Erreur lors des tests:', error);
      toast({
        title: '❌ Erreur',
        description: 'Une erreur est survenue lors des tests.',
        variant: 'destructive',
      });
    } finally {
      setIsRunning(false);
    }
  };

  // Sélectionner un rapport de l'historique
  const selectHistoryReport = (report: TestReport) => {
    setCurrentReport(report);
    setSelectedResult(null);
  };

  // Obtenir la couleur du badge selon le statut
  const getStatusBadge = (status: 'success' | 'error' | 'warning') => {
    switch (status) {
      case 'success':
        return <Badge className="bg-green-500"><CheckCircle2 className="w-3 h-3 mr-1" /> Succès</Badge>;
      case 'error':
        return <Badge className="bg-red-500"><XCircle className="w-3 h-3 mr-1" /> Erreur</Badge>;
      case 'warning':
        return <Badge className="bg-yellow-500"><AlertTriangle className="w-3 h-3 mr-1" /> Warning</Badge>;
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Zap className="w-8 h-8 text-primary" />
            Tests Automatiques
          </h1>
          <p className="text-muted-foreground mt-1">
            Testez toutes les pages, détectez les boutons sans action et les erreurs
          </p>
        </div>

        <Button
          onClick={runTests}
          disabled={isRunning}
          size="lg"
          className="gap-2"
        >
          {isRunning ? (
            <>
              <RefreshCw className="w-5 h-5 animate-spin" />
              Tests en cours...
            </>
          ) : (
            <>
              <Play className="w-5 h-5" />
              Lancer les tests
            </>
          )}
        </Button>
      </div>

      {/* Résultats du test actuel */}
      {currentReport && (
        <div className="grid gap-6 md:grid-cols-4">
          {/* Statistiques globales */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Pages testées
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{currentReport.totalPages}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {Math.round((currentReport.endTime.getTime() - currentReport.startTime.getTime()) / 1000)}s
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Bug className="w-4 h-4 text-red-500" />
                Erreurs
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-500">{currentReport.totalErrors}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {currentReport.summary.pagesWithErrors} page(s) affectée(s)
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-yellow-500" />
                Warnings
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-yellow-500">{currentReport.totalWarnings}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {currentReport.summary.pagesWithWarnings} page(s) affectée(s)
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <MousePointerClick className="w-4 h-4 text-orange-500" />
                Boutons sans action
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-orange-500">
                {currentReport.totalButtonsWithoutAction}
              </div>
              <p className="text-xs text-muted-foreground mt-1">À corriger</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Recommandation */}
      {currentReport && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Recommandation
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg">{currentReport.summary.recommendation}</p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {/* Résultats détaillés */}
        {currentReport && (
          <Card>
            <CardHeader>
              <CardTitle>Résultats par page</CardTitle>
              <CardDescription>
                Cliquez sur une page pour voir les détails
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[500px] pr-4">
                <div className="space-y-2">
                  {currentReport.results.map((result, index) => (
                    <div
                      key={index}
                      className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                        selectedResult === result
                          ? 'bg-primary/10 border-primary'
                          : 'hover:bg-muted'
                      }`}
                      onClick={() => setSelectedResult(result)}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="font-medium">{result.page}</div>
                        {getStatusBadge(result.status)}
                      </div>

                      <div className="text-sm text-muted-foreground space-y-1">
                        <div className="flex items-center gap-2">
                          <Clock className="w-3 h-3" />
                          {result.loadTime}ms
                        </div>

                        {result.errors.length > 0 && (
                          <div className="flex items-center gap-2 text-red-500">
                            <Bug className="w-3 h-3" />
                            {result.errors.length} erreur(s)
                          </div>
                        )}

                        {result.warnings.length > 0 && (
                          <div className="flex items-center gap-2 text-yellow-500">
                            <AlertTriangle className="w-3 h-3" />
                            {result.warnings.length} warning(s)
                          </div>
                        )}

                        {result.buttons.filter(b => !b.hasAction && !b.hasHref).length > 0 && (
                          <div className="flex items-center gap-2 text-orange-500">
                            <MousePointerClick className="w-3 h-3" />
                            {result.buttons.filter(b => !b.hasAction && !b.hasHref).length} bouton(s) sans action
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        )}

        {/* Détails du résultat sélectionné */}
        {selectedResult && (
          <Card>
            <CardHeader>
              <CardTitle>{selectedResult.page}</CardTitle>
              <CardDescription>{selectedResult.path}</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[500px] pr-4">
                <div className="space-y-4">
                  {/* Erreurs */}
                  {selectedResult.errors.length > 0 && (
                    <div>
                      <h3 className="font-semibold flex items-center gap-2 mb-2 text-red-500">
                        <Bug className="w-4 h-4" />
                        Erreurs ({selectedResult.errors.length})
                      </h3>
                      <div className="space-y-2">
                        {selectedResult.errors.map((error, index) => (
                          <div key={index} className="p-2 bg-red-500/10 rounded border border-red-500/20">
                            <div className="text-sm font-medium">{error.type}</div>
                            <div className="text-xs text-muted-foreground mt-1">{error.message}</div>
                            {error.stack && (
                              <pre className="text-xs mt-2 overflow-x-auto">{error.stack}</pre>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Warnings */}
                  {selectedResult.warnings.length > 0 && (
                    <div>
                      <h3 className="font-semibold flex items-center gap-2 mb-2 text-yellow-500">
                        <AlertTriangle className="w-4 h-4" />
                        Warnings ({selectedResult.warnings.length})
                      </h3>
                      <div className="space-y-2">
                        {selectedResult.warnings.map((warning, index) => (
                          <div key={index} className="p-2 bg-yellow-500/10 rounded border border-yellow-500/20">
                            <div className="text-sm font-medium">{warning.type}</div>
                            <div className="text-xs text-muted-foreground mt-1">{warning.message}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Boutons sans action */}
                  {selectedResult.buttons.filter(b => !b.hasAction && !b.hasHref).length > 0 && (
                    <div>
                      <h3 className="font-semibold flex items-center gap-2 mb-2 text-orange-500">
                        <MousePointerClick className="w-4 h-4" />
                        Boutons sans action ({selectedResult.buttons.filter(b => !b.hasAction && !b.hasHref).length})
                      </h3>
                      <div className="space-y-2">
                        {selectedResult.buttons
                          .filter(b => !b.hasAction && !b.hasHref)
                          .map((button, index) => (
                            <div key={index} className="p-2 bg-orange-500/10 rounded border border-orange-500/20">
                              <div className="text-sm font-medium">"{button.text}"</div>
                              <div className="text-xs text-muted-foreground mt-1">
                                Type: {button.type}
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* Erreurs console */}
                  {selectedResult.consoleErrors.length > 0 && (
                    <div>
                      <h3 className="font-semibold flex items-center gap-2 mb-2">
                        <Bug className="w-4 h-4" />
                        Erreurs Console ({selectedResult.consoleErrors.length})
                      </h3>
                      <div className="space-y-2">
                        {selectedResult.consoleErrors.map((error, index) => (
                          <div key={index} className="p-2 bg-muted rounded">
                            <div className="text-xs">
                              <Badge variant={error.type === 'error' ? 'destructive' : 'secondary'}>
                                {error.type}
                              </Badge>
                              <span className="ml-2">{error.message}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        )}

        {/* Historique */}
        {history.length > 0 && !selectedResult && (
          <Card>
            <CardHeader>
              <CardTitle>Historique des tests</CardTitle>
              <CardDescription>10 derniers rapports de test</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[500px] pr-4">
                <div className="space-y-2">
                  {history.map((report, index) => (
                    <div
                      key={index}
                      className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                        currentReport?.runId === report.runId
                          ? 'bg-primary/10 border-primary'
                          : 'hover:bg-muted'
                      }`}
                      onClick={() => selectHistoryReport(report)}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-sm font-medium">
                          {format(report.startTime, 'dd MMM yyyy HH:mm', { locale: fr })}
                        </div>
                        <Badge variant={report.summary.criticalIssues === 0 ? 'default' : 'destructive'}>
                          {report.summary.criticalIssues === 0 ? '✅ OK' : `⚠️ ${report.summary.criticalIssues} problème(s)`}
                        </Badge>
                      </div>

                      <div className="text-xs text-muted-foreground space-y-1">
                        <div>{report.totalPages} pages testées</div>
                        {report.totalErrors > 0 && (
                          <div className="text-red-500">{report.totalErrors} erreur(s)</div>
                        )}
                        {report.totalButtonsWithoutAction > 0 && (
                          <div className="text-orange-500">
                            {report.totalButtonsWithoutAction} bouton(s) sans action
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default AutoTest;
