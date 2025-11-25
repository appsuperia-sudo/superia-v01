import { useState, useMemo, memo } from "react";
import { Plus, Search, Clock, CheckCircle, AlertTriangle, Wrench, Package, Calendar, Euro, Loader2, Camera } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { ReparationFormModal } from "@/components/ReparationFormModal";
import { RepairPhotosModal } from "@/components/RepairPhotosModal";
import { useInterventions, useInterventionStats } from "@/hooks/useInterventions";
import type { Intervention } from "@/services/interventionService";

const Reparations = memo(() => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatut, setSelectedStatut] = useState<Intervention['statut'] | "all">("all");
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [photosModalOpen, setPhotosModalOpen] = useState(false);
  const [selectedIntervention, setSelectedIntervention] = useState<Intervention | null>(null);
  const { toast } = useToast();

  console.log('🔧 Reparations - Chargement...');

  // Récupération données Supabase
  const { data: interventions = [], isLoading, error } = useInterventions();
  const { data: stats } = useInterventionStats();

  console.log('📊 Reparations - Interventions:', interventions.length, 'Stats:', stats);

  // Filtrage
  const filteredInterventions = useMemo(() => {
    // Protection: interventions doit être un array
    let filtered = Array.isArray(interventions) ? interventions : [];

    if (selectedStatut !== "all") {
      filtered = filtered.filter((i: Intervention) => i.statut === selectedStatut);
    }

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter((i: Intervention) =>
        i.numero_intervention?.toLowerCase().includes(term) ||
        i.reference_commodo?.toLowerCase().includes(term) ||
        i.probleme_reporte?.toLowerCase().includes(term) ||
        i.diagnostic?.toLowerCase().includes(term)
      );
    }

    return filtered;
  }, [interventions, selectedStatut, searchTerm]);

  const getStatusBadge = (statut: Intervention['statut']) => {
    const config = {
      recu: { className: "bg-blue-500/20 text-blue-400 border-blue-500/50", label: "📦 Reçu" },
      diagnostic: { className: "bg-yellow-500/20 text-yellow-400 border-yellow-500/50", label: "🔍 Diagnostic" },
      commande_pieces: { className: "bg-purple-500/20 text-purple-400 border-purple-500/50", label: "🛒 Commande pièces" },
      en_cours: { className: "bg-orange-500/20 text-orange-400 border-orange-500/50", label: "🔧 En cours" },
      termine: { className: "bg-green-500/20 text-green-400 border-green-500/50", label: "✅ Terminé" },
      livre: { className: "bg-emerald-500/20 text-emerald-400 border-emerald-500/50", label: "🚚 Livré" },
      facture: { className: "bg-slate-500/20 text-slate-400 border-slate-500/50", label: "💰 Facturé" }
    };

    const { className, label } = config[statut];
    return <Badge className={className}>{label}</Badge>;
  };

  const getPriorityBadge = (priorite: Intervention['priorite']) => {
    const config = {
      normale: { className: "bg-slate-700/50 text-slate-300", label: "📋 Normal" },
      urgente: { className: "bg-orange-500/20 text-orange-400", label: "⚠️ Urgent" },
      express: { className: "bg-red-500/20 text-red-400", label: "🚨 Express" }
    };

    const { className, label } = config[priorite];
    return <Badge className={className}>{label}</Badge>;
  };

  if (error) {
    console.error('❌ Erreur chargement interventions:', error);
    return (
      <div className="p-4">
        <Card className="bg-red-500/10 border-red-500/50">
          <CardContent className="p-6 text-center">
            <AlertTriangle className="mx-auto text-red-500 mb-4" size={48} />
            <p className="text-red-400">Erreur chargement interventions</p>
            <p className="text-sm text-muted-foreground mt-2">{error.message}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6 min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between bg-gradient-to-r from-slate-800/50 to-slate-700/50 rounded-2xl p-4 border border-slate-600">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-full bg-gradient-to-r from-orange-500 to-red-500 flex items-center justify-center">
            <Wrench size={24} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-orange-400 to-red-400 bg-clip-text text-transparent">
              🔧 Réparations COM2000
            </h1>
            <p className="text-slate-400 text-sm">
              {stats?.en_cours || 0} en cours • {stats?.terminees || 0} terminées
            </p>
          </div>
        </div>
        <Button
          onClick={() => {
            console.log('➕ Nouvelle intervention - ouverture modal');
            setFormModalOpen(true);
          }}
          className="bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-700 hover:to-red-700 text-white shadow-lg transition-all duration-200 hover:scale-105"
        >
          <Plus size={18} className="mr-2" />
          Nouvelle réparation
        </Button>
      </div>

      {/* Recherche et filtres */}
      <div className="space-y-4">
        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="🔍 Rechercher par numéro, référence, problème..."
            className="pl-10 bg-slate-700/50 border-slate-600 text-slate-100 placeholder:text-slate-400 focus:border-orange-500 focus:ring-orange-500/20"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Filtres statuts */}
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-2 px-2">
          <Button
            variant={selectedStatut === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedStatut("all")}
            className={`flex-shrink-0 ${selectedStatut === "all"
              ? "bg-slate-600 text-white"
              : "bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600"
            }`}
          >
            Tous ({interventions.length})
          </Button>
          {(['recu', 'diagnostic', 'en_cours', 'termine'] as const).map(statut => (
            <Button
              key={statut}
              variant={selectedStatut === statut ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedStatut(statut)}
              className="bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600 text-xs whitespace-nowrap flex-shrink-0"
            >
              {getStatusBadge(statut).props.children}
            </Button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
          <CardContent className="p-4 text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Clock size={18} className="text-orange-400" />
              <p className="text-xl font-bold text-orange-400">
                {isLoading ? "..." : stats?.en_cours || 0}
              </p>
            </div>
            <p className="text-xs text-slate-400">En cours</p>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
          <CardContent className="p-4 text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <AlertTriangle size={18} className="text-red-400" />
              <p className="text-xl font-bold text-red-400">
                {isLoading ? "..." : stats?.urgentes || 0}
              </p>
            </div>
            <p className="text-xs text-slate-400">Urgentes</p>
          </CardContent>
        </Card>
      </div>

      {/* Loading */}
      {isLoading && (
        <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
          <CardContent className="p-8 text-center">
            <Loader2 className="mx-auto animate-spin text-primary mb-4" size={48} />
            <p className="text-muted-foreground">Chargement interventions...</p>
          </CardContent>
        </Card>
      )}

      {/* Liste interventions */}
      {!isLoading && (
        <div className="space-y-3">
          {filteredInterventions.map((intervention: Intervention) => (
            <Card key={intervention.id} className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600 hover:border-slate-500 transition-all cursor-pointer">
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-white text-sm">
                      {intervention.numero_intervention}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      {intervention.reference_commodo || 'Réf. non spécifiée'}
                    </p>
                    {intervention.client && (
                      <p className="text-xs text-slate-500 mt-1">
                        👤 {intervention.client.nom} {intervention.client.prenom}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    {getStatusBadge(intervention.statut)}
                    {getPriorityBadge(intervention.priorite)}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-sm text-slate-300">
                    <strong>Problème:</strong> {intervention.probleme_reporte}
                  </p>
                  {intervention.diagnostic && (
                    <p className="text-sm text-slate-400">
                      <strong>Diagnostic:</strong> {intervention.diagnostic}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
                  <div className="flex items-center gap-2 text-slate-400">
                    <Calendar size={12} />
                    Reçu le {new Date(intervention.date_reception).toLocaleDateString('fr-FR')}
                  </div>
                  <div className="flex items-center gap-2 text-slate-400">
                    <Euro size={12} />
                    {intervention.prix_final || intervention.prix_estime || 0}€
                  </div>
                  {intervention.duree_reelle && (
                    <div className="flex items-center gap-2 text-slate-400">
                      <Clock size={12} />
                      {intervention.duree_reelle}h travail
                    </div>
                  )}
                  {intervention.cout_pieces > 0 && (
                    <div className="flex items-center gap-2 text-slate-400">
                      <Package size={12} />
                      {intervention.cout_pieces}€ pièces
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 mt-4">
                  <Button
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      console.log('📸 Photos intervention:', intervention.numero_intervention);
                      setSelectedIntervention(intervention);
                      setPhotosModalOpen(true);
                    }}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <Camera size={14} className="mr-1" />
                    Photos
                  </Button>
                  <Button
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      console.log('✏️ Modifier intervention:', intervention.numero_intervention);
                      toast({
                        title: "✏️ Modifier intervention",
                        description: `${intervention.numero_intervention} - Édition bientôt disponible !`,
                      });
                    }}
                    className="bg-orange-600 hover:bg-orange-700 text-white"
                  >
                    🔧
                  </Button>
                  <Button
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      console.log('📋 Détails intervention:', intervention.numero_intervention);
                      toast({
                        title: "📋 Détails intervention",
                        description: `${intervention.numero_intervention}`,
                      });
                    }}
                    variant="outline"
                    className="border-slate-600 text-slate-300 hover:bg-slate-600"
                  >
                    📋
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!isLoading && filteredInterventions.length === 0 && (
        <div className="text-center py-8 bg-slate-800/50 rounded-xl border border-slate-600">
          <Wrench size={48} className="mx-auto mb-4 text-slate-500" />
          <p className="text-slate-400">
            {searchTerm
              ? `Aucune intervention trouvée pour "${searchTerm}"`
              : "Aucune intervention"
            }
          </p>
        </div>
      )}

      {/* Modals */}
      <ReparationFormModal
        open={formModalOpen}
        onClose={() => setFormModalOpen(false)}
      />

      {selectedIntervention && (
        <RepairPhotosModal
          open={photosModalOpen}
          onOpenChange={setPhotosModalOpen}
          interventionId={selectedIntervention.id}
          interventionNumero={selectedIntervention.numero_intervention}
          clientId={selectedIntervention.client_id}
        />
      )}
    </div>
  );
});

Reparations.displayName = 'Reparations';

export default Reparations;
