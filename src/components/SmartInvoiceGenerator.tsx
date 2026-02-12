/**
 * 💰 Génération Intelligente de Factures avec IA
 * Auto-completion, suggestions de prix, optimisation
 */

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Sparkles, FileText, Calculator } from 'lucide-react';
import { perplexityService } from '@/services/perplexityService';
import { useToast } from '@/hooks/use-toast';

interface SmartInvoiceGeneratorProps {
  intervention: {
    probleme: string;
    duree?: number;
    pieces_utilisees?: Array<{ nom: string; quantite: number; prix_unitaire: number }>;
  };
  onSuggest?: (suggestion: any) => void;
}

export default function SmartInvoiceGenerator({
  intervention,
  onSuggest,
}: SmartInvoiceGeneratorProps) {
  const [suggestion, setSuggestion] = useState<any>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const { toast } = useToast();

  const generateInvoiceSuggestion = async () => {
    console.log('💰 Génération suggestion facture IA...');
    setIsGenerating(true);

    try {
      // Calculer les coûts de base
      const coutPieces = intervention.pieces_utilisees?.reduce(
        (sum, p) => sum + p.quantite * p.prix_unitaire,
        0
      ) || 0;

      const dureeEstimee = intervention.duree || 2;

      // Demander à l'IA de suggérer un prix optimal
      const pricingSuggestion = await perplexityService.suggestPricing({
        type: intervention.probleme,
        dureeEstimee,
        piecesCout: coutPieces,
        difficulte: dureeEstimee > 3 ? 'complexe' : dureeEstimee > 1.5 ? 'moyen' : 'simple',
      });

      const suggestionData = {
        prixRecommande: pricingSuggestion.prixRecommande,
        fourchette: pricingSuggestion.fourchette,
        details: {
          mainDoeuvre: dureeEstimee * 50, // 50€/h
          pieces: coutPieces,
          total: pricingSuggestion.prixRecommande,
        },
        justification: pricingSuggestion.justification,
        marge: pricingSuggestion.margeEstimee,
      };

      setSuggestion(suggestionData);

      console.log('✅ Suggestion générée:', suggestionData);

      toast({
        title: '🤖 Tarif suggéré par l\'IA',
        description: `${pricingSuggestion.prixRecommande}€ recommandé`,
      });

      if (onSuggest) {
        onSuggest(suggestionData);
      }
    } catch (error: unknown) {
      console.error('❌ Erreur génération tarif:', error);
      toast({
        title: '❌ Erreur',
        description: error instanceof Error ? error.message : 'Impossible de générer la suggestion',
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <div className="h-8 w-8 rounded-full bg-gradient-to-r from-green-600 to-emerald-600 flex items-center justify-center">
            <Calculator size={16} className="text-white" />
          </div>
          💰 Tarification Intelligente IA
        </CardTitle>
        <Badge variant="secondary" className="bg-purple-500/20 text-purple-400 border-purple-500/50 w-fit">
          Perplexity Pro
        </Badge>
      </CardHeader>

      <CardContent className="space-y-4">
        {!suggestion ? (
          <div className="text-center py-6">
            <FileText className="mx-auto text-slate-500 mb-4" size={48} />
            <p className="text-white font-medium mb-2">Laissez l'IA calculer le prix optimal</p>
            <p className="text-slate-400 text-sm mb-4">
              L'IA analysera la complexité, le temps et les pièces pour suggérer un prix juste et compétitif
            </p>
            <Button
              onClick={generateInvoiceSuggestion}
              disabled={isGenerating}
              className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="mr-2 animate-spin" size={16} />
                  Calcul en cours...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2" size={16} />
                  Suggérer un prix IA
                </>
              )}
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Prix recommandé */}
            <div className="p-6 bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/50 rounded-xl text-center">
              <p className="text-sm text-slate-300 mb-2">Prix recommandé par l'IA</p>
              <p className="text-5xl font-bold text-green-400 mb-2">
                {suggestion.prixRecommande}€
              </p>
              <Badge variant="outline" className="bg-green-500/20 text-green-400 border-green-500/50">
                Marge: {suggestion.marge}%
              </Badge>
            </div>

            {/* Fourchette de prix */}
            <div className="p-4 bg-slate-700/50 rounded-xl border border-slate-600">
              <p className="text-xs text-slate-400 mb-3">Fourchette acceptable:</p>
              <div className="flex items-center gap-2">
                <div className="flex-1 text-center p-2 bg-slate-600/30 rounded">
                  <p className="text-xs text-slate-400">Min</p>
                  <p className="text-lg font-bold text-white">{suggestion.fourchette.min}€</p>
                </div>
                <div className="text-slate-400">→</div>
                <div className="flex-1 text-center p-2 bg-slate-600/30 rounded">
                  <p className="text-xs text-slate-400">Max</p>
                  <p className="text-lg font-bold text-white">{suggestion.fourchette.max}€</p>
                </div>
              </div>
            </div>

            {/* Détails */}
            <div className="space-y-2">
              <p className="text-xs text-slate-400 font-medium">Détail du calcul:</p>

              <div className="p-3 bg-slate-700/30 rounded-lg flex items-center justify-between">
                <span className="text-sm text-slate-300">Main d'œuvre</span>
                <span className="text-sm font-bold text-white">
                  {suggestion.details.mainDoeuvre.toFixed(2)}€
                </span>
              </div>

              <div className="p-3 bg-slate-700/30 rounded-lg flex items-center justify-between">
                <span className="text-sm text-slate-300">Pièces</span>
                <span className="text-sm font-bold text-white">
                  {suggestion.details.pieces.toFixed(2)}€
                </span>
              </div>

              <div className="p-3 bg-green-500/10 border border-green-500/30 rounded-lg flex items-center justify-between">
                <span className="text-sm font-bold text-green-300">Total HT</span>
                <span className="text-lg font-bold text-green-400">
                  {suggestion.details.total}€
                </span>
              </div>
            </div>

            {/* Justification IA */}
            <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-xl">
              <div className="flex items-start gap-2 mb-2">
                <Sparkles className="text-blue-400 flex-shrink-0 mt-1" size={16} />
                <div>
                  <p className="text-sm font-semibold text-blue-300 mb-1">Analyse de l'IA</p>
                  <p className="text-sm text-blue-200">{suggestion.justification}</p>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <Button
                onClick={generateInvoiceSuggestion}
                variant="outline"
                className="flex-1 bg-slate-700 border-slate-600 text-white hover:bg-slate-600"
              >
                Recalculer
              </Button>
              <Button
                onClick={() => {
                  toast({
                    title: '✅ Prix appliqué',
                    description: `${suggestion.prixRecommande}€ ajouté à la facture`,
                  });
                }}
                className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
              >
                Appliquer ce prix
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
