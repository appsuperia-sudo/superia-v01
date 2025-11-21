/**
 * Bouton flottant pour lancer rapidement les tests automatiques
 * Affiche un bouton en bas à droite avec résultat rapide
 */

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { autoTestService, type TestReport } from '@/services/autoTestService';
import { Zap, CheckCircle2, XCircle, AlertTriangle, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const QuickTestButton = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [isRunning, setIsRunning] = useState(false);
  const [lastResult, setLastResult] = useState<TestReport | null>(null);

  // Lancer les tests rapides
  const runQuickTest = async () => {
    setIsRunning(true);

    toast({
      title: '⚡ Test rapide en cours...',
      description: 'Analyse de toutes les pages...',
    });

    try {
      const report = await autoTestService.runAllTests();
      setLastResult(report);

      // Afficher le résultat
      const criticalIssues = report.summary.criticalIssues;
      if (criticalIssues === 0) {
        toast({
          title: '✅ Tests OK',
          description: 'Aucun problème détecté !',
        });
      } else {
        toast({
          title: '⚠️ Problèmes détectés',
          description: `${criticalIssues} problème(s) trouvé(s). Cliquez pour voir les détails.`,
          variant: 'destructive',
          action: (
            <Button
              size="sm"
              onClick={() => navigate('/auto-test')}
            >
              Voir détails
            </Button>
          ),
        });
      }
    } catch (error) {
      console.error('❌ Erreur tests rapides:', error);
      toast({
        title: '❌ Erreur',
        description: 'Impossible de lancer les tests.',
        variant: 'destructive',
      });
    } finally {
      setIsRunning(false);
    }
  };

  // Obtenir la couleur du badge selon les résultats
  const getResultBadge = () => {
    if (!lastResult) return null;

    const criticalIssues = lastResult.summary.criticalIssues;
    if (criticalIssues === 0) {
      return (
        <Badge className="bg-green-500 absolute -top-2 -right-2">
          <CheckCircle2 className="w-3 h-3" />
        </Badge>
      );
    } else if (criticalIssues < 5) {
      return (
        <Badge className="bg-yellow-500 absolute -top-2 -right-2">
          <AlertTriangle className="w-3 h-3" />
        </Badge>
      );
    } else {
      return (
        <Badge className="bg-red-500 absolute -top-2 -right-2">
          <XCircle className="w-3 h-3" />
        </Badge>
      );
    }
  };

  return (
    <div className="fixed bottom-20 md:bottom-6 right-6 z-50">
      <div className="relative">
        <Button
          onClick={runQuickTest}
          disabled={isRunning}
          size="lg"
          className="rounded-full w-14 h-14 shadow-2xl bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 border-2 border-yellow-400"
          title="Lancer test rapide"
        >
          {isRunning ? (
            <Loader2 className="w-6 h-6 animate-spin" />
          ) : (
            <Zap className="w-6 h-6" />
          )}
        </Button>

        {/* Badge résultat */}
        {getResultBadge()}
      </div>

      {/* Tooltip avec résumé */}
      {lastResult && !isRunning && (
        <div className="absolute bottom-16 right-0 bg-slate-800 text-white p-3 rounded-lg shadow-xl min-w-[200px] border border-slate-600">
          <div className="text-xs font-medium mb-2">Dernier test :</div>
          <div className="space-y-1 text-xs">
            <div>📄 {lastResult.totalPages} pages</div>
            {lastResult.totalErrors > 0 && (
              <div className="text-red-400">❌ {lastResult.totalErrors} erreurs</div>
            )}
            {lastResult.totalWarnings > 0 && (
              <div className="text-yellow-400">⚠️ {lastResult.totalWarnings} warnings</div>
            )}
            {lastResult.totalButtonsWithoutAction > 0 && (
              <div className="text-orange-400">
                🔘 {lastResult.totalButtonsWithoutAction} boutons sans action
              </div>
            )}
          </div>

          <Button
            size="sm"
            className="w-full mt-2"
            onClick={() => navigate('/auto-test')}
          >
            Voir détails
          </Button>
        </div>
      )}
    </div>
  );
};
