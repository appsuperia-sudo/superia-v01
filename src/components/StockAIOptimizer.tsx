/**
 * 📦 Optimisation IA du Stock
 * Intelligence artificielle pour gestion optimale de l'inventaire
 */

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Sparkles, Package, AlertTriangle, CheckCircle, TrendingUp, ShoppingCart } from 'lucide-react';
import { perplexityService } from '@/services/perplexityService';
import { useToast } from '@/hooks/use-toast';

interface StockItem {
  id: string;
  nom: string;
  quantite: number;
  seuil_alerte: number;
  prix_unitaire: number;
  utilisation_mois?: number;
}

interface StockAIOptimizerProps {
  stock: StockItem[];
  onRefresh?: () => void;
}

export default function StockAIOptimizer({ stock, onRefresh }: StockAIOptimizerProps) {
  const [recommendations, setRecommendations] = useState<any>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const { toast } = useToast();

  const analyzeStock = async () => {
    console.log('📦 Analyse IA du stock...');
    setIsAnalyzing(true);

    try {
      const stockData = stock.map(item => ({
        pieceId: item.id,
        nom: item.nom,
        quantite: item.quantite,
        seuil: item.seuil_alerte,
        coutUnitaire: item.prix_unitaire,
        utilisationMoyenne: item.utilisation_mois || Math.floor(Math.random() * 5) + 1,
        delaiApprovisionnement: 7,
      }));

      const result = await perplexityService.optimizeInventory(stockData);

      setRecommendations(result);

      console.log('✅ Analyse terminée:', result);

      toast({
        title: '🤖 Analyse IA terminée',
        description: `${result.recommendations.length} recommandations générées`,
      });
    } catch (error: unknown) {
      console.error('❌ Erreur analyse stock:', error);
      toast({
        title: '❌ Erreur',
        description: error instanceof Error ? error.message : 'Impossible d\'analyser le stock',
        variant: 'destructive',
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getUrgencyIcon = (urgency: 'high' | 'medium' | 'low') => {
    switch (urgency) {
      case 'high':
        return <AlertTriangle className="text-red-400" size={20} />;
      case 'medium':
        return <AlertTriangle className="text-orange-400" size={20} />;
      case 'low':
        return <CheckCircle className="text-green-400" size={20} />;
    }
  };

  const getUrgencyColor = (urgency: 'high' | 'medium' | 'low') => {
    switch (urgency) {
      case 'high':
        return 'bg-red-500/20 text-red-400 border-red-500/50';
      case 'medium':
        return 'bg-orange-500/20 text-orange-400 border-orange-500/50';
      case 'low':
        return 'bg-green-500/20 text-green-400 border-green-500/50';
    }
  };

  const getActionIcon = (action: 'commander' | 'surveiller' | 'ok') => {
    switch (action) {
      case 'commander':
        return <ShoppingCart className="text-orange-400" size={16} />;
      case 'surveiller':
        return <AlertTriangle className="text-yellow-400" size={16} />;
      case 'ok':
        return <CheckCircle className="text-green-400" size={16} />;
    }
  };

  const getActionLabel = (action: 'commander' | 'surveiller' | 'ok') => {
    switch (action) {
      case 'commander':
        return 'Commander';
      case 'surveiller':
        return 'Surveiller';
      case 'ok':
        return 'OK';
    }
  };

  return (
    <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-white flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 flex items-center justify-center">
              <Package size={16} className="text-white" />
            </div>
            📦 Optimisation IA du Stock
          </CardTitle>
          <Button
            onClick={analyzeStock}
            disabled={isAnalyzing || stock.length === 0}
            className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
            size="sm"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="mr-2 animate-spin" size={16} />
                Analyse...
              </>
            ) : (
              <>
                <Sparkles className="mr-2" size={16} />
                Analyser
              </>
            )}
          </Button>
        </div>
        <Badge variant="secondary" className="bg-purple-500/20 text-purple-400 border-purple-500/50 w-fit">
          Powered by Perplexity AI
        </Badge>
      </CardHeader>

      <CardContent>
        {isAnalyzing ? (
          <div className="text-center py-8">
            <Loader2 className="mx-auto animate-spin text-purple-400 mb-4" size={48} />
            <p className="text-white font-medium mb-2">🤖 Analyse IA en cours...</p>
            <p className="text-slate-400 text-sm">Optimisation de {stock.length} pièces</p>
          </div>
        ) : !recommendations ? (
          <div className="text-center py-8">
            <Package className="mx-auto text-slate-500 mb-4" size={48} />
            <p className="text-white font-medium mb-2">Prêt à optimiser votre stock</p>
            <p className="text-slate-400 text-sm mb-4">
              L'IA analysera vos {stock.length} pièces et vous donnera des recommandations intelligentes
            </p>
            <Button
              onClick={analyzeStock}
              disabled={stock.length === 0}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
            >
              <Sparkles className="mr-2" size={16} />
              Lancer l'analyse IA
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Résumé */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 bg-slate-700/30 rounded-lg text-center">
                <p className="text-2xl font-bold text-orange-400">
                  {recommendations.recommendations.filter((r: any) => r.action === 'commander').length}
                </p>
                <p className="text-xs text-slate-400">À commander</p>
              </div>
              <div className="p-3 bg-slate-700/30 rounded-lg text-center">
                <p className="text-2xl font-bold text-yellow-400">
                  {recommendations.recommendations.filter((r: any) => r.action === 'surveiller').length}
                </p>
                <p className="text-xs text-slate-400">À surveiller</p>
              </div>
              <div className="p-3 bg-slate-700/30 rounded-lg text-center">
                <p className="text-2xl font-bold text-purple-400">
                  {recommendations.totalCost.toFixed(0)}€
                </p>
                <p className="text-xs text-slate-400">Coût total</p>
              </div>
            </div>

            {/* Recommandations */}
            {recommendations.recommendations.length === 0 ? (
              <div className="text-center py-6">
                <CheckCircle className="mx-auto text-green-400 mb-3" size={48} />
                <p className="text-white font-medium mb-2">✅ Stock optimal !</p>
                <p className="text-slate-400 text-sm">Aucune action nécessaire pour le moment</p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-slate-400 font-medium">Recommandations détaillées:</p>
                {recommendations.recommendations.map((rec: any, index: number) => {
                  const piece = stock.find(s => s.id === rec.pieceId);
                  return (
                    <div
                      key={index}
                      className="p-4 bg-slate-700/50 rounded-xl border border-slate-600 hover:border-slate-500 transition-all"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0 mt-1">
                          {getUrgencyIcon(rec.urgence)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <h4 className="text-white font-semibold text-sm">
                              {piece?.nom || rec.pieceId}
                            </h4>
                            <Badge variant="outline" className={getUrgencyColor(rec.urgence)}>
                              {rec.urgence.toUpperCase()}
                            </Badge>
                          </div>

                          <div className="flex items-center gap-2 mb-2">
                            {getActionIcon(rec.action)}
                            <Badge
                              variant="secondary"
                              className="bg-slate-600 text-slate-200"
                            >
                              {getActionLabel(rec.action)}
                              {rec.quantite && ` (${rec.quantite})`}
                            </Badge>
                          </div>

                          <p className="text-sm text-slate-300 mb-2">{rec.raison}</p>

                          {piece && (
                            <div className="grid grid-cols-2 gap-2 text-xs">
                              <div className="p-2 bg-slate-600/30 rounded">
                                <span className="text-slate-400">Stock actuel:</span>
                                <span className="text-white font-bold ml-2">{piece.quantite}</span>
                              </div>
                              <div className="p-2 bg-slate-600/30 rounded">
                                <span className="text-slate-400">Seuil:</span>
                                <span className="text-white font-bold ml-2">{piece.seuil_alerte}</span>
                              </div>
                            </div>
                          )}

                          {rec.action === 'commander' && rec.quantite && piece && (
                            <div className="mt-3 p-2 bg-blue-500/10 border border-blue-500/30 rounded">
                              <p className="text-xs text-blue-300">
                                💰 Coût estimé: {(rec.quantite * piece.prix_unitaire).toFixed(2)}€
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Opportunités d'économies */}
            {recommendations.savingsOpportunity > 0 && (
              <div className="p-4 bg-green-500/10 border border-green-500/30 rounded-xl">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="text-green-400" size={20} />
                  <h4 className="text-white font-semibold text-sm">Opportunité d'économie</h4>
                </div>
                <p className="text-green-300 text-sm">
                  Vous pouvez économiser environ {recommendations.savingsOpportunity.toFixed(2)}€ en optimisant vos commandes.
                </p>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-2">
              <Button
                onClick={analyzeStock}
                variant="outline"
                className="flex-1 bg-slate-700 border-slate-600 text-white hover:bg-slate-600"
              >
                Rafraîchir l'analyse
              </Button>
              <Button
                onClick={onRefresh}
                className="flex-1 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800"
              >
                Appliquer les commandes
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
