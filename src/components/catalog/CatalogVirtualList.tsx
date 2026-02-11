import { useRef, useCallback, useState, useMemo } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { ComEntry } from "@/types/catalog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Save,
  ShieldCheck,
  Wrench,
  History,
  Info,
  ChevronDown,
} from "lucide-react";

// --- Types ---

type BrandHeaderRow = {
  type: "brand-header";
  brand: string;
  count: number;
};

type ModelGroupRow = {
  type: "model-group";
  baseModel: string;
  yearStart: number;
  count: number;
};

type EntryRow = {
  type: "entry";
  entry: ComEntry;
};

type CatalogRow = BrandHeaderRow | ModelGroupRow | EntryRow;

// --- Helpers ---

/**
 * Extrait le nom de base d'un modele pour regrouper les generations/phases.
 * "206 Phase 1 (Non MUX)" → "206"
 * "206+" → "206"
 * "308 Gen 2" → "308"
 * "C4 Picasso Gen 1" → "C4 Picasso"
 * "Expert Gen 3 / Traveller" → "Expert"
 * "Berlingo Gen 2" → "Berlingo"
 */
function extractBaseModel(model: string): string {
  let base = model
    .replace(/\s*(Gen\s*\d+|Phase\s*\d+|Ph\s*\d+)\b.*/i, "")
    .replace(/\s*\(.*\)/, "")
    .replace(/\s*\/.*/, "")
    .replace(/\+$/, "")
    .trim();
  return base || model;
}

// --- Props ---

interface CatalogVirtualListProps {
  entries: ComEntry[];
  searchTerm: string;
  isEditMode: boolean;
  onQuickFix: (id: string, suggestedCom: string) => void;
  onSave: (id: string, newData: Partial<ComEntry>) => void;
}

// --- Composant principal ---

export function CatalogVirtualList({
  entries,
  searchTerm,
  isEditMode,
  onQuickFix,
  onSave,
}: CatalogVirtualListProps) {
  const parentRef = useRef<HTMLDivElement>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Filtrer les entries
  const filteredEntries = useMemo(() => {
    if (!searchTerm.trim()) return entries;
    const term = searchTerm.toLowerCase();
    return entries.filter(
      (entry) =>
        entry.brand.toLowerCase().includes(term) ||
        entry.model.toLowerCase().includes(term) ||
        entry.comType.toLowerCase().includes(term) ||
        entry.protocol.toLowerCase().includes(term) ||
        (entry.notes && entry.notes.toLowerCase().includes(term))
    );
  }, [entries, searchTerm]);

  // Construire la liste plate : Marque > Famille modele (tri par annee) > Generations
  const rows: CatalogRow[] = useMemo(() => {
    const result: CatalogRow[] = [];
    const brands = Array.from(new Set(filteredEntries.map((e) => e.brand)));

    for (const brand of brands) {
      const brandEntries = filteredEntries.filter((e) => e.brand === brand);
      result.push({ type: "brand-header", brand, count: brandEntries.length });

      // Regrouper par famille de modele (ex: "206 Phase 1", "206 Phase 2", "206+" → famille "206")
      const familyMap = new Map<string, ComEntry[]>();
      for (const entry of brandEntries) {
        const base = extractBaseModel(entry.model);
        const existing = familyMap.get(base) || [];
        existing.push(entry);
        familyMap.set(base, existing);
      }

      // Trier les familles par annee de debut de la 1ere generation
      const sortedFamilies = Array.from(familyMap.entries()).sort(
        ([, a], [, b]) => Math.min(...a.map((e) => e.yearStart)) - Math.min(...b.map((e) => e.yearStart))
      );

      for (const [baseModel, familyEntries] of sortedFamilies) {
        // Trier les generations par annee au sein de la famille
        const sorted = familyEntries.sort((a, b) => a.yearStart - b.yearStart);

        // Header famille si plusieurs generations
        if (sorted.length > 1) {
          result.push({
            type: "model-group",
            baseModel,
            yearStart: sorted[0].yearStart,
            count: sorted.length,
          });
        }

        for (const entry of sorted) {
          result.push({ type: "entry", entry });
        }
      }
    }
    console.log("[CatalogVirtualList] Rows built:", result.length, "rows,", filteredEntries.length, "entries");
    return result;
  }, [filteredEntries]);

  // Estimation taille des lignes
  const estimateSize = useCallback(
    (index: number) => {
      const row = rows[index];
      if (row.type === "brand-header") return 52;
      if (row.type === "model-group") return 36;
      if (row.type === "entry" && expandedId === row.entry.id) return 220;
      return 64;
    },
    [rows, expandedId]
  );

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize,
    overscan: 10,
  });

  const toggleExpand = useCallback((id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
    setEditingId(null);
  }, []);

  // Pas de resultats
  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-slate-400">
        <Info className="h-12 w-12 mb-4 text-slate-600" />
        <p className="text-lg font-medium">Aucun resultat</p>
        <p className="text-sm">Essayez un autre terme de recherche</p>
      </div>
    );
  }

  return (
    <div
      ref={parentRef}
      className="overflow-auto rounded-lg"
      style={{
        height: "calc(100dvh - 280px)",
        minHeight: "400px",
        contain: "layout size",
      }}
    >
      <div
        style={{
          height: `${virtualizer.getTotalSize()}px`,
          width: "100%",
          position: "relative",
        }}
      >
        {virtualizer.getVirtualItems().map((virtualRow) => {
          const row = rows[virtualRow.index];

          return (
            <div
              key={virtualRow.key}
              data-index={virtualRow.index}
              ref={virtualizer.measureElement}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                transform: `translateY(${virtualRow.start}px)`,
              }}
            >
              {row.type === "brand-header" ? (
                <BrandHeader brand={row.brand} count={row.count} />
              ) : row.type === "model-group" ? (
                <ModelGroupHeader
                  baseModel={row.baseModel}
                  yearStart={row.yearStart}
                  count={row.count}
                />
              ) : (
                <EntryItem
                  entry={row.entry}
                  isExpanded={expandedId === row.entry.id}
                  isEditMode={isEditMode}
                  isEditing={editingId === row.entry.id}
                  onToggle={() => toggleExpand(row.entry.id)}
                  onEdit={() => setEditingId(row.entry.id)}
                  onCancelEdit={() => setEditingId(null)}
                  onQuickFix={onQuickFix}
                  onSave={onSave}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// --- Sous-composants ---

function BrandHeader({ brand, count }: { brand: string; count: number }) {
  return (
    <div className="flex items-center justify-between px-4 py-3 bg-slate-800/50 border-b border-slate-700 sticky top-0 z-10">
      <h3 className="text-lg font-bold text-blue-300">{brand}</h3>
      <Badge variant="outline" className="text-slate-400 border-slate-700">
        {count} modeles
      </Badge>
    </div>
  );
}

function ModelGroupHeader({
  baseModel,
  yearStart,
  count,
}: {
  baseModel: string;
  yearStart: number;
  count: number;
}) {
  return (
    <div className="flex items-center gap-2 px-4 py-1.5 bg-slate-800/20 border-l-2 border-blue-500/40">
      <span className="text-sm font-semibold text-slate-300">{baseModel}</span>
      <span className="text-xs text-slate-500">depuis {yearStart}</span>
      <Badge variant="outline" className="text-[10px] py-0 text-slate-500 border-slate-700">
        {count} gen.
      </Badge>
    </div>
  );
}

interface EntryItemProps {
  entry: ComEntry;
  isExpanded: boolean;
  isEditMode: boolean;
  isEditing: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onCancelEdit: () => void;
  onQuickFix: (id: string, suggestedCom: string) => void;
  onSave: (id: string, newData: Partial<ComEntry>) => void;
}

function EntryItem({
  entry,
  isExpanded,
  isEditMode,
  isEditing,
  onToggle,
  onEdit,
  onCancelEdit,
  onQuickFix,
  onSave,
}: EntryItemProps) {
  return (
    <div
      className={cn(
        "border-b border-slate-800/50 transition-colors",
        !entry.isMultiplexed ? "bg-slate-900/30" : "bg-transparent",
        isExpanded && "bg-slate-800/20"
      )}
    >
      {/* Ligne resume cliquable */}
      <button
        type="button"
        onClick={onToggle}
        className="flex items-center justify-between w-full px-4 py-3 hover:bg-slate-800/30 transition-colors text-left"
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <span
            className={cn(
              "font-bold truncate",
              !entry.isMultiplexed ? "text-slate-400" : "text-white"
            )}
          >
            {entry.model}
          </span>
          <span className="text-slate-500 text-sm shrink-0">{entry.phase}</span>
          <Badge
            variant="secondary"
            className={cn(
              "shrink-0",
              !entry.isMultiplexed
                ? "bg-slate-800/50 text-slate-500"
                : "bg-slate-800 text-slate-300"
            )}
          >
            {entry.yearStart} - {entry.yearEnd === "Present" ? "Auj." : entry.yearEnd}
          </Badge>
        </div>
        <div className="flex items-center gap-2 shrink-0 ml-2">
          {!entry.isMultiplexed && (
            <Badge
              variant="outline"
              className="text-amber-500/70 border-amber-500/20 bg-amber-500/5 hidden sm:flex"
            >
              Non Multiplexe
            </Badge>
          )}
          {entry.suspicious && (
            <Badge variant="destructive" className="animate-pulse flex gap-1">
              <AlertTriangle className="h-3 w-3" /> Incoherence
            </Badge>
          )}
          <Badge
            className={cn(
              "font-mono",
              !entry.isMultiplexed
                ? "bg-slate-800 text-slate-600"
                : entry.comType.includes("2008")
                  ? "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                  : entry.comType.includes("2005")
                    ? "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                    : "bg-slate-700 text-slate-300"
            )}
          >
            {entry.comType}
          </Badge>
          <ChevronDown
            className={cn(
              "h-4 w-4 text-slate-500 transition-transform",
              isExpanded && "rotate-180"
            )}
          />
        </div>
      </button>

      {/* Detail expandable */}
      {isExpanded && (
        <div className="px-4 pb-4 space-y-3">
          <div
            className={cn(
              "grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-lg",
              !entry.isMultiplexed
                ? "bg-slate-900/40 border border-slate-800"
                : "bg-slate-800/30"
            )}
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-slate-400">
                <ShieldCheck className="h-4 w-4 text-green-400" />
                <span className="font-semibold">Protocole :</span>
                <span className="text-white">{entry.protocol}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-400">
                <Wrench className="h-4 w-4 text-purple-400" />
                <span className="font-semibold">Fabricants :</span>
                <div className="flex gap-1 flex-wrap">
                  {entry.manufacturer?.map((m) => (
                    <Badge
                      key={m}
                      variant="outline"
                      className="text-[10px] py-0 border-slate-700 bg-slate-800 text-slate-300"
                    >
                      {m}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-400">
                <History className="h-4 w-4 text-blue-400" />
                <span className="font-semibold">Generation :</span>
                <span className="text-white">{entry.generation}</span>
              </div>
              {entry.notes && (
                <div className="flex items-start gap-2 text-sm text-slate-400 mt-2">
                  <Info className="h-4 w-4 text-amber-400 mt-0.5" />
                  <p>
                    <span className="font-semibold italic">Note:</span> {entry.notes}
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-col justify-center items-end gap-2">
              {entry.suspicious && entry.suggestedCom && (
                <Button
                  size="sm"
                  variant="outline"
                  className="border-amber-500/50 text-amber-400 hover:bg-amber-500/10"
                  onClick={() => onQuickFix(entry.id, entry.suggestedCom!)}
                >
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Fixer en {entry.suggestedCom}
                </Button>
              )}
              {isEditMode && (
                <Button
                  size="sm"
                  className="bg-slate-700 hover:bg-slate-600"
                  onClick={onEdit}
                >
                  <Edit3 className="mr-2 h-4 w-4" />
                  Modifier manuellement
                </Button>
              )}
            </div>
          </div>

          {/* Formulaire d'edition rapide */}
          {isEditing && (
            <div className="p-4 bg-slate-900/80 rounded-lg border border-blue-500/30 space-y-3">
              <h4 className="text-blue-400 font-bold text-sm">Edition Rapide</h4>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase text-slate-500">Modele</label>
                  <Input defaultValue={entry.model} className="h-8 bg-slate-800" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase text-slate-500">Type COM</label>
                  <Input defaultValue={entry.comType} className="h-8 bg-slate-800" />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={onCancelEdit}>
                  Annuler
                </Button>
                <Button
                  size="sm"
                  className="bg-blue-600"
                  onClick={() => onSave(entry.id, {})}
                >
                  <Save className="h-3 w-3 mr-1" /> Sauvegarder
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
