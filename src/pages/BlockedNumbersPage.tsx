import { useState, useMemo, useCallback, memo } from "react";
import { Search, Ban, Trash2, Eye, ShieldX, AlertTriangle, Loader2, Plus, Download, Phone } from "lucide-react";
import { useDebounce } from "@/hooks/useDebounce";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useBlockedNumbers } from "@/hooks/useBlockedNumbers";
import { useToast } from "@/hooks/use-toast";
import type { BlockedNumber, BlockedCallLog } from "@/services/blockedNumbersService";

const BlockedNumbersPage = memo(() => {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterSource, setFilterSource] = useState<string>("all");
  const [blockDialogOpen, setBlockDialogOpen] = useState(false);
  const [unblockDialogOpen, setUnblockDialogOpen] = useState(false);
  const [historyDialogOpen, setHistoryDialogOpen] = useState(false);
  const [selectedNumber, setSelectedNumber] = useState<BlockedNumber | null>(null);
  const [callHistory, setCallHistory] = useState<BlockedCallLog[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  // Form state
  const [formTelephone, setFormTelephone] = useState("");
  const [formRaison, setFormRaison] = useState("");
  const [formTypeMenace, setFormTypeMenace] = useState<"spam" | "arnaque" | "harcelement" | "autre">("spam");

  const debouncedSearchTerm = useDebounce(searchTerm, 300);
  const { toast } = useToast();

  const {
    blockedNumbers,
    isLoading,
    error,
    blockNumber,
    unblockNumber,
    isBlockingNumber,
    isUnblockingNumber,
    getBlockedCallsHistory,
  } = useBlockedNumbers();

  // Filtres
  const filteredNumbers = useMemo(() => {
    let filtered = blockedNumbers || [];

    // Recherche
    if (debouncedSearchTerm) {
      const term = debouncedSearchTerm.toLowerCase();
      filtered = filtered.filter(n =>
        n.telephone.toLowerCase().includes(term) ||
        n.raison.toLowerCase().includes(term)
      );
    }

    // Filtre type menace
    if (filterType !== "all") {
      filtered = filtered.filter(n => n.type_menace === filterType);
    }

    // Filtre source
    if (filterSource !== "all") {
      filtered = filtered.filter(n => n.source === filterSource);
    }

    return filtered;
  }, [blockedNumbers, debouncedSearchTerm, filterType, filterSource]);

  // Stats
  const stats = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const blockedToday = (blockedNumbers || []).filter(n =>
      n.blocked_at.startsWith(today)
    ).length;

    const byType = (blockedNumbers || []).reduce((acc, n) => {
      const type = n.type_menace || 'autre';
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      total: blockedNumbers?.length || 0,
      today: blockedToday,
      byType,
    };
  }, [blockedNumbers]);

  // Computed: validation formulaire blocage
  const isBlockFormInvalid = useMemo(() => {
    return !formTelephone.trim() || !formRaison.trim();
  }, [formTelephone, formRaison]);

  // Handlers
  const handleBlockNumber = useCallback(() => {
    if (!formTelephone || !formRaison) {
      toast({
        variant: "destructive",
        title: "Champs requis",
        description: "Le téléphone et la raison sont obligatoires",
      });
      return;
    }

    blockNumber({
      telephone: formTelephone,
      raison: formRaison,
      type_menace: formTypeMenace,
      source: 'manual',
    });

    // Reset form
    setFormTelephone("");
    setFormRaison("");
    setFormTypeMenace("spam");
    setBlockDialogOpen(false);
  }, [formTelephone, formRaison, formTypeMenace, blockNumber, toast]);

  const handleUnblockNumber = useCallback(() => {
    if (!selectedNumber) return;
    unblockNumber(selectedNumber.id);
    setUnblockDialogOpen(false);
    setSelectedNumber(null);
  }, [selectedNumber, unblockNumber]);

  const handleViewHistory = useCallback(async (number: BlockedNumber) => {
    try {
      setIsLoadingHistory(true);
      setSelectedNumber(number);
      const history = await getBlockedCallsHistory(number.telephone);
      setCallHistory(history);
      setHistoryDialogOpen(true);
    } catch (error) {
      console.error('❌ Erreur chargement historique:', error);
      toast({
        title: "❌ Erreur",
        description: "Impossible de charger l'historique des appels",
        variant: "destructive"
      });
    } finally {
      setIsLoadingHistory(false);
    }
  }, [getBlockedCallsHistory, toast]);

  const handleExportCSV = useCallback(() => {
    const csv = [
      ['Téléphone', 'Raison', 'Type menace', 'Source', 'Date blocage'].join(','),
      ...filteredNumbers.map(n => [
        n.telephone,
        `"${n.raison}"`,
        n.type_menace || '',
        n.source,
        new Date(n.blocked_at).toLocaleDateString('fr-FR')
      ].join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `numeros-bloques-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    toast({
      title: "✅ Export réussi",
      description: `${filteredNumbers.length} numéros exportés`,
    });
  }, [filteredNumbers, toast]);

  // Loading
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2">Chargement numéros bloqués...</span>
      </div>
    );
  }

  // Error
  if (error) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <p className="text-red-500 mb-2">❌ Erreur chargement numéros bloqués</p>
          <p className="text-sm text-muted-foreground">{(error as Error).message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6 min-h-screen" role="main" aria-label="Numéros bloqués">
      {/* Header */}
      <div className="flex items-center justify-between bg-gradient-to-r from-red-800/50 to-slate-800/50 rounded-2xl p-4 border border-red-600">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-full bg-gradient-to-r from-red-500 to-red-700 flex items-center justify-center">
            <Ban size={24} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-red-400 to-red-600 bg-clip-text text-transparent">
              🚫 Numéros Bloqués
            </h1>
            <p className="text-slate-400 text-sm">
              {stats.total} numéros • {stats.today} aujourd'hui
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            disabled={filteredNumbers.length === 0}
            className="bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600 disabled:opacity-50"
          >
            <Download size={16} className="mr-1" />
            Export CSV ({filteredNumbers.length})
          </Button>
          <Button
            onClick={() => setBlockDialogOpen(true)}
            className="bg-gradient-to-r from-red-500 to-red-700 hover:from-red-600 hover:to-red-800"
          >
            <Plus size={16} className="mr-1" />
            Bloquer
          </Button>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Object.entries(stats.byType).map(([type, count]) => (
          <Card key={type} className="bg-slate-800/50 border-slate-600">
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-white">{count}</div>
              <div className="text-sm text-slate-400 capitalize">{type}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recherche et filtres */}
      <div className="space-y-4">
        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="🔍 Rechercher un numéro ou une raison..."
            className="pl-10 bg-slate-700/50 border-slate-600 text-slate-100 placeholder:text-slate-400 focus:border-red-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex gap-2">
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-[180px] bg-slate-700/50 border-slate-600">
              <SelectValue placeholder="Type menace" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les types</SelectItem>
              <SelectItem value="spam">Spam</SelectItem>
              <SelectItem value="arnaque">Arnaque</SelectItem>
              <SelectItem value="harcelement">Harcèlement</SelectItem>
              <SelectItem value="autre">Autre</SelectItem>
            </SelectContent>
          </Select>

          <Select value={filterSource} onValueChange={setFilterSource}>
            <SelectTrigger className="w-[180px] bg-slate-700/50 border-slate-600">
              <SelectValue placeholder="Source" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes sources</SelectItem>
              <SelectItem value="manual">Manuel</SelectItem>
              <SelectItem value="auto">Auto</SelectItem>
              <SelectItem value="risk-based">Risk-based</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Liste numéros bloqués */}
      {filteredNumbers.length === 0 ? (
        <Card className="bg-slate-800/50 border-slate-600">
          <CardContent className="p-12 text-center">
            <Ban size={48} className="mx-auto text-slate-600 mb-4" />
            <p className="text-slate-400">Aucun numéro bloqué</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredNumbers.map((number) => (
            <Card key={number.id} className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600 hover:border-red-500 transition-all">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Phone size={16} className="text-red-400" />
                      <span className="text-lg font-semibold text-white">{number.telephone}</span>
                      <Badge variant="destructive" className="bg-red-600">
                        {number.type_menace || 'autre'}
                      </Badge>
                      <Badge variant="outline" className="border-slate-500 text-slate-300">
                        {number.source}
                      </Badge>
                    </div>
                    <p className="text-slate-300 text-sm mb-2">{number.raison}</p>
                    <p className="text-slate-500 text-xs">
                      Bloqué le {new Date(number.blocked_at).toLocaleDateString('fr-FR')} à {new Date(number.blocked_at).toLocaleTimeString('fr-FR')}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleViewHistory(number)}
                      disabled={isLoadingHistory}
                      className="bg-slate-700 border-slate-600 hover:bg-slate-600 disabled:opacity-50"
                    >
                      {isLoadingHistory ? <Loader2 className="animate-spin" size={16} /> : <Eye size={16} />}
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => {
                        setSelectedNumber(number);
                        setUnblockDialogOpen(true);
                      }}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Dialog: Bloquer un numéro */}
      <Dialog open={blockDialogOpen} onOpenChange={setBlockDialogOpen}>
        <DialogContent className="bg-slate-800 border-slate-600">
          <DialogHeader>
            <DialogTitle className="text-white">Bloquer un numéro</DialogTitle>
            <DialogDescription>
              Ajoutez un numéro à la liste des numéros bloqués
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="telephone">Numéro de téléphone *</Label>
              <Input
                id="telephone"
                value={formTelephone}
                onChange={(e) => setFormTelephone(e.target.value)}
                placeholder="0612345678"
                className="bg-slate-700 border-slate-600"
              />
            </div>
            <div>
              <Label htmlFor="raison">Raison *</Label>
              <Textarea
                id="raison"
                value={formRaison}
                onChange={(e) => setFormRaison(e.target.value)}
                placeholder="Appels répétés, arnaque présumée..."
                className="bg-slate-700 border-slate-600"
              />
            </div>
            <div>
              <Label htmlFor="type">Type de menace</Label>
              <Select value={formTypeMenace} onValueChange={(v: string) => setFormTypeMenace(v)}>
                <SelectTrigger className="bg-slate-700 border-slate-600">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="spam">Spam</SelectItem>
                  <SelectItem value="arnaque">Arnaque</SelectItem>
                  <SelectItem value="harcelement">Harcèlement</SelectItem>
                  <SelectItem value="autre">Autre</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBlockDialogOpen(false)}>
              Annuler
            </Button>
            <Button
              onClick={handleBlockNumber}
              disabled={isBlockingNumber || isBlockFormInvalid}
              className="bg-red-600 hover:bg-red-700 disabled:opacity-50"
            >
              {isBlockingNumber ? <Loader2 className="animate-spin" /> : "Bloquer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: Débloquer confirmation */}
      <Dialog open={unblockDialogOpen} onOpenChange={setUnblockDialogOpen}>
        <DialogContent className="bg-slate-800 border-slate-600">
          <DialogHeader>
            <DialogTitle className="text-white">Débloquer ce numéro ?</DialogTitle>
            <DialogDescription>
              Le numéro {selectedNumber?.telephone} sera retiré de la liste des numéros bloqués
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUnblockDialogOpen(false)}>
              Annuler
            </Button>
            <Button
              variant="destructive"
              onClick={handleUnblockNumber}
              disabled={isUnblockingNumber}
            >
              {isUnblockingNumber ? <Loader2 className="animate-spin" /> : "Débloquer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: Historique appels bloqués */}
      <Dialog open={historyDialogOpen} onOpenChange={setHistoryDialogOpen}>
        <DialogContent className="bg-slate-800 border-slate-600 max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white">Historique appels bloqués</DialogTitle>
            <DialogDescription>
              Numéro: {selectedNumber?.telephone}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {callHistory.length === 0 ? (
              <p className="text-slate-400 text-center py-8">Aucun appel bloqué enregistré</p>
            ) : (
              callHistory.map((call) => (
                <div key={call.id} className="bg-slate-700 p-3 rounded border border-slate-600">
                  <div className="flex items-center justify-between">
                    <span className="text-white">{call.telephone}</span>
                    <Badge variant="outline">{call.call_direction}</Badge>
                  </div>
                  <p className="text-slate-400 text-xs mt-1">
                    {new Date(call.blocked_at).toLocaleString('fr-FR')}
                  </p>
                </div>
              ))
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setHistoryDialogOpen(false)}>
              Fermer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
});

BlockedNumbersPage.displayName = 'BlockedNumbersPage';

export default BlockedNumbersPage;
