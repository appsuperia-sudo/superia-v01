import { useState, useMemo, lazy, Suspense } from "react";
import { Package, Plus, Search, AlertTriangle, Loader2, Filter, X, History } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/ui/stat-card";
import { useToast } from "@/hooks/use-toast";
import { useStock, useStockStats } from "@/hooks/useStock";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StockHistoryModal } from "@/components/StockHistoryModal";

const StockAIOptimizer = lazy(() => import("@/components/StockAIOptimizer"));

type StockStatusFilter = "all" | "rupture" | "faible" | "ok";
type CategoryFilter = "all" | string;
type SortBy = "nom" | "quantite" | "valeur" | "statut";

export default function Stock() {
  const [searchTerm, setSearchTerm] = useState("");
  const [showAIOptimizer, setShowAIOptimizer] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StockStatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [sortBy, setSortBy] = useState<SortBy>("nom");
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [selectedPiece, setSelectedPiece] = useState<{ id: string; nom: string } | null>(null);
  const { toast } = useToast();

  // Récupération données Supabase
  const { data: stockItems = [], isLoading, error } = useStock();
  const { data: stats } = useStockStats();

  // Extraire catégories uniques
  const categories = useMemo(() => {
    const safeItems = Array.isArray(stockItems) ? stockItems : [];
    const cats = new Set(safeItems.map(item => item.categorie).filter(Boolean));
    return Array.from(cats).sort();
  }, [stockItems]);

  // Filtrage et tri côté client
  const filteredStock = useMemo(() => {
    // Protection: stockItems doit être un array
    let filtered = Array.isArray(stockItems) ? stockItems : [];

    // Filtre recherche texte
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(item =>
        item.nom.toLowerCase().includes(term) ||
        item.categorie?.toLowerCase().includes(term) ||
        item.reference.toLowerCase().includes(term) ||
        item.fournisseur?.toLowerCase().includes(term)
      );
    }

    // Filtre statut stock
    if (statusFilter !== "all") {
      filtered = filtered.filter(item => {
        if (statusFilter === "rupture") return item.stock_actuel === 0;
        if (statusFilter === "faible") return item.stock_actuel > 0 && item.stock_actuel <= item.stock_minimum;
        if (statusFilter === "ok") return item.stock_actuel > item.stock_minimum;
        return true;
      });
    }

    // Filtre catégorie
    if (categoryFilter !== "all") {
      filtered = filtered.filter(item => item.categorie === categoryFilter);
    }

    // Tri
    const sorted = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case "nom":
          return a.nom.localeCompare(b.nom);
        case "quantite":
          return b.stock_actuel - a.stock_actuel; // Descendant
        case "valeur":
          return (b.stock_actuel * b.prix_vente) - (a.stock_actuel * a.prix_vente); // Descendant
        case "statut":
          // Priorité: rupture > faible > ok
          const getStatusPriority = (item: typeof a) => {
            if (item.stock_actuel === 0) return 0; // Rupture
            if (item.stock_actuel <= item.stock_minimum) return 1; // Faible
            return 2; // OK
          };
          return getStatusPriority(a) - getStatusPriority(b);
        default:
          return 0;
      }
    });

    return sorted;
  }, [stockItems, searchTerm, statusFilter, categoryFilter, sortBy]);

  // Stats calculées localement si pas de stats serveur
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
      {/* Header */}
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
            onClick={() => {
              console.log('➕ OUVERTURE formulaire ajout article');
              // TODO: Ouvrir dialog formulaire ajout pièce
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

      {/* 🤖 AI Stock Optimizer */}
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

      {/* Stats Cards */}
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

      {/* Search & Filters */}
      <Card className="bg-card/50 backdrop-blur-sm border-primary/20">
        <CardContent className="p-4 space-y-4">
          {/* Recherche */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={16} />
            <Input
              placeholder="Rechercher par nom, référence, fournisseur..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-background/50"
            />
          </div>

          {/* Filtres */}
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

          {/* Bouton reset filtres */}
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

          {/* Indicateur filtres actifs */}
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

      {/* Loading State */}
      {isLoading && (
        <Card className="bg-card/50 backdrop-blur-sm border-primary/20">
          <CardContent className="p-8 text-center">
            <Loader2 className="mx-auto animate-spin text-primary mb-4" size={48} />
            <p className="text-muted-foreground">Chargement stock...</p>
          </CardContent>
        </Card>
      )}

      {/* Stock List */}
      {!isLoading && (
        <div className="space-y-4">
          {filteredStock.map((item) => {
            const stockStatus = getStockStatus(item.stock_actuel, item.stock_minimum);

            return (
              <Card key={item.id} className="bg-card/50 backdrop-blur-sm border-primary/20 hover:bg-card/70 transition-all duration-200">
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <CardTitle className="text-lg">{item.nom}</CardTitle>
                      <CardDescription className="flex items-center gap-2">
                        {item.categorie && `${item.categorie} • `}
                        {item.fournisseur || 'Fournisseur non spécifié'}
                        {item.reference && ` • Réf: ${item.reference}`}
                      </CardDescription>
                    </div>
                    <Badge variant={stockStatus.variant} className="flex items-center gap-1">
                      {item.stock_actuel <= item.stock_minimum && <AlertTriangle size={12} />}
                      {stockStatus.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Quantité</p>
                      <p className="font-semibold text-foreground">
                        {item.stock_actuel} pcs
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Stock min</p>
                      <p className="font-semibold text-foreground">
                        {item.stock_minimum} pcs
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Prix vente</p>
                      <p className="font-semibold text-foreground">
                        {item.prix_vente.toFixed(2)}€
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Valeur totale</p>
                      <p className="font-semibold text-primary">
                        {(item.stock_actuel * item.prix_vente).toFixed(2)}€
                      </p>
                    </div>
                  </div>

                  {item.description && (
                    <div className="mt-3 pt-3 border-t border-border/50">
                      <p className="text-sm text-muted-foreground">{item.description}</p>
                    </div>
                  )}

                  <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">
                      {item.emplacement && `📍 ${item.emplacement} • `}
                      Mis à jour le {new Date(item.updated_at).toLocaleDateString('fr-FR')}
                    </p>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedPiece({ id: item.id, nom: item.nom });
                        setHistoryModalOpen(true);
                      }}
                      className="text-slate-400 hover:text-white"
                    >
                      <History size={14} className="mr-1" />
                      Historique
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Empty State */}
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

      {/* Modal historique stock */}
      <StockHistoryModal
        open={historyModalOpen}
        onOpenChange={setHistoryModalOpen}
        pieceId={selectedPiece?.id || null}
        pieceNom={selectedPiece?.nom || ''}
      />
    </div>
  );
}
