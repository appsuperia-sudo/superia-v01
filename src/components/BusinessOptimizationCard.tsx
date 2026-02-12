import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Sparkles, Loader2, TrendingUp, Lightbulb } from 'lucide-react';
import { perplexityService } from '@/services/perplexityService';
import { useToast } from '@/hooks/use-toast';

interface BusinessOptimizationCardProps {
  stats: {
    nbClients: number;
    nbInterventions: number;
    caTotal: number;
    stockFaible: number;
    facturesEnRetard: number;
  };
}

export default function BusinessOptimizationCard({ stats }: BusinessOptimizationCardProps) {
  const { toast } = useToast();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [optimizations, setOptimizations] = useState<string[]>([]);

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    console.log('🤖 Analyse optimisations business IA - Stats:', stats);

    try {
      const suggestions = await perplexityService.suggererOptimisations(stats);
      console.log('✅ Optimisations IA reçues:', suggestions);
      setOptimizations(suggestions);

      toast({
        title: "✨ Analyse IA terminée !",
        description: `${suggestions.length} optimisations suggérées par Perplexity Pro`,
      });
    } catch (error: unknown) {
      console.error('❌ Erreur analyse optimisations:', error);
      toast({
        title: "❌ Erreur analyse IA",
        description: error instanceof Error ? error.message : "Impossible d'analyser les optimisations",
        variant: "destructive"
      });

      // Fallback avec suggestions basiques
      setOptimizations([
        `Vous avez ${stats.nbClients} clients. Pensez à relancer les anciens clients pour de nouvelles interventions.`,
        `${stats.nbInterventions} interventions réalisées. Analysez les types de pannes récurrents pour anticiper les pièces.`,
        `CA actuel: ${stats.caTotal}€. Fixez-vous un objectif mensuel pour mesurer votre croissance.`,
        stats.stockFaible > 0
          ? `${stats.stockFaible} pièces en stock faible. Commandez avant rupture pour éviter les délais.`
          : "Stock bien géré ! Continuez à anticiper les besoins.",
        stats.facturesEnRetard > 0
          ? `${stats.facturesEnRetard} factures en retard. Relancez vos clients pour améliorer votre trésorerie.`
          : "Aucune facture en retard. Excellente gestion financière !"
      ]);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <Card className="bg-gradient-to-br from-purple-900/30 to-blue-900/30 border-purple-500/30">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <TrendingUp size={20} className="text-purple-400" />
          Optimisations Business IA
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {optimizations.length === 0 ? (
          <div className="text-center py-6">
            <div className="h-16 w-16 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 flex items-center justify-center mx-auto mb-4">
              <Sparkles size={32} className="text-white" />
            </div>
            <p className="text-slate-300 mb-4">
              Obtenez des suggestions personnalisées pour optimiser votre activité COM2000
            </p>
            <Button
              onClick={handleAnalyze}
              disabled={isAnalyzing}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 size={16} className="mr-2 animate-spin" />
                  Analyse en cours...
                </>
              ) : (
                <>
                  <Sparkles size={16} className="mr-2" />
                  Analyser avec Perplexity Pro
                </>
              )}
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {optimizations.map((optimization, index) => (
              <div
                key={index}
                className="bg-slate-800/50 border border-purple-500/20 rounded-lg p-3 hover:border-purple-500/40 transition-all"
              >
                <div className="flex items-start gap-3">
                  <div className="h-6 w-6 rounded-full bg-purple-600/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Lightbulb size={14} className="text-purple-400" />
                  </div>
                  <p className="text-sm text-slate-200 flex-1">{optimization}</p>
                </div>
              </div>
            ))}

            <div className="pt-3 border-t border-purple-500/20">
              <Button
                onClick={handleAnalyze}
                disabled={isAnalyzing}
                size="sm"
                variant="outline"
                className="w-full border-purple-500/50 text-purple-300 hover:bg-purple-500/10"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 size={14} className="mr-2 animate-spin" />
                    Réanalyse...
                  </>
                ) : (
                  <>
                    <Sparkles size={14} className="mr-2" />
                    Réanalyser
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        <div className="text-xs text-slate-400 text-center pt-2 border-t border-purple-500/20">
          Propulsé par Perplexity Pro AI
        </div>
      </CardContent>
    </Card>
  );
}
