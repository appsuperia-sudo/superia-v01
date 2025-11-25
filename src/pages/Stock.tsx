import { useState, useMemo, lazy, Suspense, memo } from "react";
import { Package, Plus, Search, AlertTriangle, Loader2, Filter, X, History, ChevronDown, ScanLine, ScanText } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/ui/stat-card";
import { useToast } from "@/hooks/use-toast";
import { useStock, useStockStats } from "@/hooks/useStock";
import { cameraService } from "@/services/cameraService";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { StockHistoryModal } from "@/components/StockHistoryModal";
import { OCRScanModal } from "@/components/OCRScanModal";
import { OCRScanResult } from "@/services/ocrService";

const StockAIOptimizer = lazy(() => import("@/components/StockAIOptimizer"));

type StockStatusFilter = "all" | "rupture" | "faible" | "ok";
type CategoryFilter = "all" | string;
type SortBy = "nom" | "quantite" | "valeur" | "statut";

const Stock = memo(() => {
  const [searchTerm, setSearchTerm] = useState("");
  const [showAIOptimizer, setShowAIOptimizer] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StockStatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [sortBy, setSortBy] = useState<SortBy>("nom");
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [selectedPiece, setSelectedPiece] = useState<{ id: string; nom: string } | null>(null);
  const [ocrModalOpen, setOcrModalOpen] = useState(false);
  const { toast } = useToast();

  const { data: stockItems = [], isLoading, error } = useStock();
  const { data: stats } = useStockStats();

  const categories = useMemo(() => {
    const safeItems = Array.isArray(stockItems) ? stockItems : [];
    const cats = new Set(safeItems.map(item => item.categorie).filter(Boolean));
    return Array.from(cats).sort();
  }, [stockItems]);

  const handleScanBarcode = async () => {
    const result = await cameraService.scanBarcode();
    if (result && result.barcode) {
      toast({
        title: "Code-barres scanné",
        description: result.barcode,
      });
      setSearchTerm(result.barcode);
    } else {
      toast({
        title: "Aucun code-barres détecté",
        variant: "destructive",
      });
    }
  };

  const handleOCRTextDetected = (text: string, scanResult: OCRScanResult) => {
    console.log('[Stock] OCR détecté:', text);
    // Extraire le premier mot ou la première ligne pour la recherche
    const firstLine = text.split('\n')[0].trim();
    setSearchTerm(firstLine);
    toast({
      title: "✅ Texte extrait",
      description: `Recherche: "${firstLine}"`,
    });
  };

  const filteredStock = useMemo(() => {
    let filtered = Array.isArray(stockItems) ? stockItems : [];

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(item =>
        item.nom.toLowerCase().includes(term) ||
        item.categorie?.toLowerCase().includes(term) ||
        item.reference.toLowerCase().includes(term) ||
        item.fournisseur?.toLowerCase().includes(term)
      );
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter(item => {
        if (statusFilter === "rupture") return item.stock_actuel === 0;
        if (statusFilter === "faible") return item.stock_actuel > 0 && item.stock_actuel <= item.stock_minimum;
        if (statusFilter === "ok") return item.stock_actuel > item.stock_minimum;
        return true;
      });
    }

    if (categoryFilter !== "all") {
      filtered = filtered.filter(item => item.categorie === categoryFilter);
    }

    const sorted = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case "nom":
          return a.nom.localeCompare(b.nom);
        case "quantite":
          return b.stock_actuel - a.stock_actuel;
        case "valeur":
          return (b.stock_actuel * b.prix_vente) - (a.stock_actuel * a.prix_vente);
        case "statut":
          const getStatusPriority = (item: typeof a) => {
            if (item.stock_actuel === 0) return 0;
            if (item.stock_actuel <= item.stock_minimum) return 1;
            return 2;
          };
          return getStatusPriority(a) - getStatusPriority(b);
        default:
          return 0;
      }
    });

    return sorted;
  }, [stockItems, searchTerm, statusFilter, categoryFilter, sortBy]);

  const totalItems = stats?.total_quantite ?? stockItems.reduce((sum, item) => sum + item.stock_actuel, 0);
  const lowStockItems = stats?.pieces_alerte ?? stockItems.filter(item => item.stock_actuel <= item.stock_minimum).length;
  const totalValue = stats?.valeur_stock_vente ?? stockItems.reduce((sum, item) => sum + (item.stock_actuel * item.prix_vente), 0);

  const getStockStatus = (quantity: number, minStock: number) => {
    if (quantity === 0) return { status: "Rupture", variant: "destructive" as const };
    if (quantity <= minStock) return { status: "Faible", variant: "secondary" as const };
    return { status: "OK", variant: "default" as const };
  };

  if (error) {
    return (
      <div className="p-4">
        <Card className="bg-red-500/10 border-red-500/50">
          <CardContent className="p-6 text-center">
            <AlertTriangle className="mx-auto text-red-500 mb-4" size={48} />
            <p className="text-red-400">Erreur chargement stock</p>
            <p className="text-sm text-muted-foreground mt-2">{error.message}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Package className="text-primary" />
            📦 Gestion Stock
          </h1>
          <p className="text-muted-foreground">
            Suivi des pièces et composants COM2000 {stats && `• ${stats.total_pieces} références`}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => setShowAIOptimizer(!showAIOptimizer)}
            variant="outline"
            className={`${showAIOptimizer ? 'bg-purple-600/20 border-purple-500' : ''}`}
          >
            🤖 AI Optimizer
          </Button>
          <Button
            onClick={handleScanBarcode}
            variant="outline"
          >
            <ScanLine size={16} className="mr-2" />
            Code-barres
          </Button>
          <Button
            onClick={() => setOcrModalOpen(true)}
            variant="outline"
          >
            <ScanText size={16} className="mr-2" />
            Scanner texte (OCR)
          </Button>
          <Button
            onClick={() => {
              console.log('➕ OUVERTURE formulaire ajout article');
              toast({
                title: "📦 Formulaire ajout",
                description: "Création d'un dialog formulaire dans la prochaine étape. Actuellement vous pouvez ajouter via console SQL ou script.",
              });
            }}
            className="bg-gradient-primary hover:opacity-90"
          >
            <Plus size={16} />
            Ajouter article
          </Button>
        </div>
      </div>

      {showAIOptimizer && stockItems.length > 0 && (
        <Suspense fallback={
          <Card className="bg-gradient-to-br from-purple-900/20 to-blue-900/20 border-purple-500/50">
            <CardContent className="p-8 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
              <p className="text-slate-400">Analyse IA du stock en cours...</p>
            </CardContent>
          </Card>
        }>
          <StockAIOptimizer stockData={stockItems} />
        </Suspense>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          title="📊 Total Articles"
          value={isLoading ? "..." : totalItems.toString()}
          icon={<Package size={20} />}
          trend={{ value: `${stats?.total_pieces || 0} références`, isPositive: true }}
        />
        <StatCard
          title="⚠️ Stock Faible"
          value={isLoading ? "..." : lowStockItems.toString()}
          icon={<AlertTriangle size={20} />}
          trend={{ value: `${stats?.pieces_rupture || 0} en rupture`, isPositive: false }}
        />
        <StatCard
          title="💰 Valeur Stock"
          value={isLoading ? "..." : `${totalValue.toFixed(0)}€`}
          icon={<div className="text-lg">💰</div>}
          trend={{ value: stats ? `${(stats.valeur_stock_vente - stats.valeur_stock_achat).toFixed(0)}€ marge` : "", isPositive: true }}
        />
      </div>

      <Card className="bg-card/50 backdrop-blur-sm border-primary/20">
        <CardContent className="p-4 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={16} />
            <Input
              placeholder="Rechercher par nom, référence, fournisseur..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-background/50"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as StockStatusFilter)}>
              <SelectTrigger className="bg-background/50">
                <SelectValue placeholder="Filtrer par statut" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">📊 Tous les statuts</SelectItem>
                <SelectItem value="rupture">🔴 En rupture</SelectItem>
                <SelectItem value="faible">⚠️ Stock faible</SelectItem>
                <SelectItem value="ok">✅ Stock OK</SelectItem>
              </SelectContent>
            </Select>

            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="bg-background/50">
                <SelectValue placeholder="Filtrer par catégorie" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">📁 Toutes les catégories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={(value) => setSortBy(value as SortBy)}>
              <SelectTrigger className="bg-background/50">
                <SelectValue placeholder="Trier par" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="nom">🔤 Nom (A-Z)</SelectItem>
                <SelectItem value="quantite">📊 Quantité (Haut-Bas)</SelectItem>
                <SelectItem value="valeur">💰 Valeur (Haut-Bas)</SelectItem>
                <SelectItem value="statut">⚠️ Statut (Urgence)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {(searchTerm || statusFilter !== "all" || categoryFilter !== "all" || sortBy !== "nom") && (
            <div className="flex justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("all");
                  setCategoryFilter("all");
                  setSortBy("nom");
                }}
                className="whitespace-nowrap"
              >
                <X size={14} className="mr-1" />
                Réinitialiser
              </Button>
            </div>
          )}

          {(statusFilter !== "all" || categoryFilter !== "all") && (
            <div className="flex flex-wrap gap-2 pt-2 border-t border-border/50">
              <span className="text-xs text-muted-foreground">Filtres actifs:</span>
              {statusFilter !== "all" && (
                <Badge variant="secondary" className="text-xs">
                  Statut: {statusFilter === "rupture" ? "Rupture" : statusFilter === "faible" ? "Faible" : "OK"}
                </Badge>
              )}
              {categoryFilter !== "all" && (
                <Badge variant="secondary" className="text-xs">
                  Catégorie: {categoryFilter}
                </Badge>
              )}
              <span className="text-xs text-muted-foreground ml-auto">
                {filteredStock.length} résultat{filteredStock.length > 1 ? 's' : ''}
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {isLoading && (
        <Card className="bg-card/50 backdrop-blur-sm border-primary/20">
          <CardContent className="p-8 text-center">
            <Loader2 className="mx-auto animate-spin text-primary mb-4" size={48} />
            <p className="text-muted-foreground">Chargement stock...</p>
          </CardContent>
        </Card>
      )}

      {!isLoading && filteredStock.length > 0 && (
        <Accordion type="multiple" className="space-y-2">
          {filteredStock.map((item) => {
            const stockStatus = getStockStatus(item.stock_actuel, item.stock_minimum);

            return (
              <AccordionItem
                key={item.id}
                value={item.id}
                className="bg-card/50 backdrop-blur-sm border border-primary/20 rounded-lg overflow-hidden data-[state=open]:bg-card/70 transition-all duration-200"
              >
                <AccordionTrigger className="px-4 py-3 hover:no-underline hover:bg-card/40 transition-colors">
                  <div className="flex items-center justify-between w-full pr-4">
                    <div className="flex items-center gap-3 flex-1">
                      <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${
                        item.stock_actuel <= item.stock_minimum
                          ? 'bg-red-500/20 text-red-400'
                          : item.stock_actuel <= item.stock_minimum * 2
                          ? 'bg-yellow-500/20 text-yellow-400'
                          : 'bg-green-500/20 text-green-400'
                      }`}>
                        <Package size={20} />
                      </div>

                      <div className="flex-1 text-left">
                        <h3 className="font-semibold text-white text-sm">{item.nom}</h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {item.stock_actuel} pcs • {item.prix_vente.toFixed(2)}€
                          {item.categorie && ` • ${item.categorie}`}
                        </p>
                      </div>
                    </div>

                    <Badge variant={stockStatus.variant} className="flex items-center gap-1 ml-2">
                      {item.stock_actuel <= item.stock_minimum && <AlertTriangle size={12} />}
                      {stockStatus.status}
                    </Badge>
                  </div>
                </AccordionTrigger>

                <AccordionContent className="px-4 pb-4 pt-2">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-4">
                    <div className="p-3 bg-slate-800/50 rounded-lg">
                      <p className="text-slate-400 text-xs mb-1">Quantité</p>
                      <p className="font-bold text-white text-lg">
                        {item.stock_actuel} <span className="text-xs font-normal text-slate-400">pcs</span>
                      </p>
                    </div>
                    <div className="p-3 bg-slate-800/50 rounded-lg">
                      <p className="text-slate-400 text-xs mb-1">Stock min</p>
                      <p className="font-bold text-white text-lg">
                        {item.stock_minimum} <span className="text-xs font-normal text-slate-400">pcs</span>
                      </p>
                    </div>
                    <div className="p-3 bg-slate-800/50 rounded-lg">
                      <p className="text-slate-400 text-xs mb-1">Prix vente</p>
                      <p className="font-bold text-green-400 text-lg">
                        {item.prix_vente.toFixed(2)}€
                      </p>
                    </div>
                    <div className="p-3 bg-slate-800/50 rounded-lg">
                      <p className="text-slate-400 text-xs mb-1">Valeur totale</p>
                      <p className="font-bold text-purple-400 text-lg">
                        {(item.stock_actuel * item.prix_vente).toFixed(2)}€
                      </p>
                    </div>
                  </div>

                  {(item.fournisseur || item.reference || item.emplacement) && (
                    <div className="space-y-2 text-sm mb-4">
                      {item.fournisseur && (
                        <div className="flex items-center gap-2 text-slate-300">
                          <span className="text-slate-500">Fournisseur:</span>
                          <span className="font-medium">{item.fournisseur}</span>
                        </div>
                      )}
                      {item.reference && (
                        <div className="flex items-center gap-2 text-slate-300">
                          <span className="text-slate-500">Référence:</span>
                          <span className="font-mono text-xs bg-slate-800 px-2 py-1 rounded">{item.reference}</span>
                        </div>
                      )}
                      {item.emplacement && (
                        <div className="flex items-center gap-2 text-slate-300">
                          <span className="text-slate-500">📍 Emplacement:</span>
                          <span className="font-medium">{item.emplacement}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {item.description && (
                    <div className="p-3 bg-slate-800/30 rounded-lg border border-slate-700/50 mb-4">
                      <p className="text-xs text-slate-400 mb-1">Description</p>
                      <p className="text-sm text-slate-300">{item.description}</p>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-3 border-t border-slate-700/50">
                    <p className="text-xs text-slate-500">
                      Mis à jour le {new Date(item.updated_at).toLocaleDateString('fr-FR', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedPiece({ id: item.id, nom: item.nom });
                        setHistoryModalOpen(true);
                      }}
                      className="border-slate-600 text-slate-300 hover:bg-slate-700"
                    >
                      <History size={14} className="mr-1" />
                      Historique
                    </Button>
                  </div>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      )}

      {!isLoading && filteredStock.length === 0 && (
        <Card className="bg-card/50 backdrop-blur-sm border-primary/20">
          <CardContent className="p-8 text-center">
            <Package className="mx-auto text-muted-foreground mb-4" size={48} />
            <p className="text-muted-foreground">
              {searchTerm
                ? `Aucun article trouvé pour "${searchTerm}"`
                : "Aucun article en stock"
              }
            </p>
          </CardContent>
        </Card>
      )}

      <StockHistoryModal
        open={historyModalOpen}
        onOpenChange={setHistoryModalOpen}
        pieceId={selectedPiece?.id || null}
        pieceNom={selectedPiece?.nom || ''}
      />

      <OCRScanModal
        open={ocrModalOpen}
        onOpenChange={setOcrModalOpen}
        onTextDetected={handleOCRTextDetected}
        metadata={{
          documentType: 'autre',
          description: 'Scan stock - recherche référence pièce'
        }}
      />
    </div>
  );
});

Stock.displayName = 'Stock';

export default Stock;