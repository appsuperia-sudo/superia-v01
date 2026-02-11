import { useState, useCallback, useMemo, useTransition } from "react";
import { COM_CATALOG_DATA } from "@/constants/comCatalog";
import { ComEntry } from "@/types/catalog";
import { Search, Edit3, CheckCircle2, Plus, Wrench, Info } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { CatalogVirtualList } from "@/components/catalog/CatalogVirtualList";
import { CatalogEntrySkeleton } from "@/components/catalog/CatalogEntrySkeleton";

const Catalog = () => {
  const [entries, setEntries] = useState<ComEntry[]>(COM_CATALOG_DATA);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [isEditMode, setIsEditMode] = useState(false);
  const [isPending, startTransition] = useTransition();

  // Stats calculees
  const stats = useMemo(() => {
    const brands = new Set(entries.map((e) => e.brand));
    const suspicious = entries.filter((e) => e.suspicious).length;
    return { total: entries.length, brands: brands.size, suspicious };
  }, [entries]);

  // Recherche debouncee via useTransition pour garder l'UI reactive
  const handleSearchChange = useCallback(
    (value: string) => {
      setSearchTerm(value);
      startTransition(() => {
        setDebouncedSearch(value);
      });
    },
    []
  );

  const handleQuickFix = useCallback((id: string, suggestedCom: string) => {
    console.log("[Catalog] QuickFix:", id, "->", suggestedCom);
    setEntries((prev) =>
      prev.map((entry) =>
        entry.id === id
          ? {
              ...entry,
              comType: suggestedCom as ComEntry["comType"],
              suspicious: false,
              isVerified: true,
              notes: (entry.notes || "") + " [Auto-fixe]",
            }
          : entry
      )
    );
    toast.success("Incoherence corrigee !");
  }, []);

  const handleSave = useCallback((id: string, newData: Partial<ComEntry>) => {
    console.log("[Catalog] Save:", id, newData);
    setEntries((prev) =>
      prev.map((entry) =>
        entry.id === id ? { ...entry, ...newData, isVerified: true } : entry
      )
    );
    toast.success("Modifications enregistrees");
  }, []);

  return (
    <div className="container mx-auto p-4 pb-20 space-y-4 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-2">
            <Wrench className="text-blue-400" />
            Catalogue COM200x
          </h1>
          <p className="text-slate-400">
            {stats.total} references | {stats.brands} marques
            {stats.suspicious > 0 && (
              <span className="text-amber-400 ml-2">
                | {stats.suspicious} incoherence{stats.suspicious > 1 ? "s" : ""}
              </span>
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant={isEditMode ? "destructive" : "outline"}
            onClick={() => setIsEditMode(!isEditMode)}
            className="gap-2"
          >
            {isEditMode ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <Edit3 className="h-4 w-4" />
            )}
            {isEditMode ? "Quitter Edition" : "Mode Edition"}
          </Button>
          <Button className="gap-2 bg-blue-600 hover:bg-blue-700">
            <Plus className="h-4 w-4" />
            Ajouter
          </Button>
        </div>
      </div>

      {/* Barre de recherche */}
      <Card className="bg-slate-800/50 border-slate-700 backdrop-blur-sm">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 h-4 w-4" />
            <Input
              placeholder="Rechercher un modele, marque, type COM, protocole..."
              className="pl-10 bg-slate-900/50 border-slate-700 text-white"
              value={searchTerm}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Liste virtualisee */}
      {isPending ? (
        <CatalogEntrySkeleton count={8} />
      ) : (
        <CatalogVirtualList
          entries={entries}
          searchTerm={debouncedSearch}
          isEditMode={isEditMode}
          onQuickFix={handleQuickFix}
          onSave={handleSave}
        />
      )}

      {/* Footer info */}
      <div className="p-4 border border-blue-500/20 bg-blue-500/5 rounded-xl flex items-start gap-3">
        <Info className="text-blue-400 h-5 w-5 mt-0.5" />
        <div className="text-xs text-slate-400 space-y-1">
          <p className="font-bold text-blue-300 uppercase">Aide au diagnostic</p>
          <p>
            Les incoherences sont detectees automatiquement en fonction de l'annee et de
            la plateforme technologique (VAN vs CAN).
          </p>
          <p>
            Le mode edition permet de mettre a jour la base de donnees locale pour vos
            futurs diagnostics.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Catalog;
