import { useState, useMemo, useCallback, memo, useRef } from "react";
import { Search, Phone, Mail, Car, AlertTriangle, Loader2, ChevronLeft, ChevronRight, UserX, ShieldOff, Ban, CheckCircle } from "lucide-react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useDebounce } from "@/hooks/useDebounce";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { ClientStatut } from "@/types/superia";
import { ClientDetailModal } from "@/components/ClientDetailModal";
import { useClientsPaginated } from "@/hooks/useClients";
import type { Client as SupabaseClient } from "@/services/clientService";
import { useToast } from "@/hooks/use-toast";
import RiskBadge from "@/components/RiskBadge";

const PAGE_SIZE = 50;

const RiskClientsPage = memo(() => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRiskLevel, setSelectedRiskLevel] = useState<string | "all">("all");
  const [selectedAction, setSelectedAction] = useState<string | "all">("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedClient, setSelectedClient] = useState<SupabaseClient | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const debouncedSearchTerm = useDebounce(searchTerm, 300);
  const { toast } = useToast();

  const parentRef = useRef<HTMLDivElement>(null);

  // 🔥 Récupération paginée depuis Supabase
  const { data: paginatedData, isLoading, error } = useClientsPaginated(
    currentPage,
    PAGE_SIZE,
    debouncedSearchTerm || undefined,
    undefined, // Pas de filtre par statut ici
    selectedRiskLevel === "all" ? undefined : selectedRiskLevel,
    selectedAction === "all" ? undefined : selectedAction
  );

  const supabaseClients = paginatedData?.data || [];
  const totalCount = paginatedData?.count || 0;
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  // Adapter format Supabase vers format UI existant et filtrer par risque
  const allRiskClients = useMemo(() => {
    if (!supabaseClients) return [];

    return supabaseClients
      .filter((c: SupabaseClient) => c.telephone_risque_arnaque && c.telephone_risque_arnaque !== 'Faible') // Filtrer les clients avec un risque d'arnaque non faible
      .map((c: SupabaseClient) => ({
        id: c.id,
        nom: `${c.prenom || ''} ${c.nom}`.trim(),
        telephone: c.telephone,
        email: c.email,
        statut: c.statut as ClientStatut,
        vehicule: c.vehicule_marque ? {
          marque: c.vehicule_marque as any,
          modele: c.vehicule_modele || '',
          annee: c.vehicule_annee
        } : undefined,
        adresse: {
          rue: c.adresse_rue,
          ville: c.adresse_ville,
          code_postal: c.adresse_code_postal
        },
        notes: c.notes,
        created_at: new Date(c.created_at),
        updated_at: new Date(c.updated_at),
        derniere_intervention: c.derniere_intervention ? new Date(c.derniere_intervention) : undefined,
        ca_total: c.ca_total,
        nombre_interventions: c.nombre_interventions,
        telephone_risque_arnaque: c.telephone_risque_arnaque,
        telephone_action_recommandee: c.telephone_action_recommandee,
      }));
  }, [supabaseClients]);

  const clients = allRiskClients; // Pour l'instant, pas de filtre supplémentaire côté client

  // Ouvrir détail client
  const handleClientClick = useCallback((client: SupabaseClient) => {
    setSelectedClient(client);
    setDetailModalOpen(true);
  }, []);

  // 📞 Handler Appeler
  const handleCall = useCallback((e: React.MouseEvent, phone: string, clientName: string) => {
    e.stopPropagation();
    toast({
      title: "📞 Appel en cours...",
      description: `Appel vers ${clientName}`,
    });
    window.location.href = `tel:${phone}`;
  }, [toast]);

  // 💬 Handler SMS
  const handleSendSMS = useCallback((e: React.MouseEvent, phone: string, clientName: string) => {
    e.stopPropagation();
    toast({
      title: "💬 Ouverture SMS...",
      description: `Message vers ${clientName}`,
    });
    window.location.href = `sms:${phone}`;
  }, [toast]);


  // 🔥 VIRTUALISATION - Rendre seulement éléments visibles
  const rowVirtualizer = useVirtualizer({
    count: clients.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 180, // Hauteur estimée d'une card client
    overscan: 5,
  });

  // Pagination info
  const startIndex = (currentPage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(currentPage * PAGE_SIZE, totalCount);

  // États de chargement et erreur
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2">Chargement clients à risque...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <p className="text-red-500 mb-2">❌ Erreur chargement clients à risque</p>
          <p className="text-sm text-muted-foreground">{(error as Error).message}</p>
          <p className="text-xs text-muted-foreground mt-2">Vérifiez la connexion à la base de données ou les permissions.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6 min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between bg-gradient-to-r from-red-800/50 to-orange-800/50 rounded-2xl p-4 border border-red-600">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-full bg-gradient-to-r from-red-500 to-orange-500 flex items-center justify-center">
            <ShieldOff size={24} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-red-400 to-orange-400 bg-clip-text text-transparent">
              ⚠️ Clients à Risque
            </h1>
            <p className="text-slate-400 text-sm">
              {totalCount} clients identifiés • Page {currentPage}/{totalPages}
            </p>
          </div>
        </div>
      </div>

      {/* Recherche et filtres */}
      <div className="space-y-4">
        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="🔍 Rechercher un client, téléphone ou action..."
            className="pl-10 bg-slate-700/50 border-slate-600 text-slate-100 placeholder:text-slate-400 focus:border-red-500 focus:ring-red-500/20"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        {/* Filtres niveau de risque et action recommandée */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          <Button
            variant={selectedRiskLevel === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedRiskLevel("all")}
            className={selectedRiskLevel === "all"
              ? "bg-slate-600 text-white"
              : "bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600"
            }
          >
            <AlertTriangle size={14} className="mr-1" />
            Tous les risques
          </Button>
          <Button
            variant={selectedRiskLevel === "TRÈS ÉLEVÉ" ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedRiskLevel("TRÈS ÉLEVÉ")}
            className={selectedRiskLevel === "TRÈS ÉLEVÉ"
              ? "bg-red-600 text-white"
              : "bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600"
            }
          >
            <Ban size={14} className="mr-1" />
            Très Élevé
          </Button>
          <Button
            variant={selectedRiskLevel === "ÉLEVÉ" ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedRiskLevel("ÉLEVÉ")}
            className={selectedRiskLevel === "ÉLEVÉ"
              ? "bg-orange-600 text-white"
              : "bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600"
            }
          >
            <ShieldOff size={14} className="mr-1" />
            Élevé
          </Button>
          <Button
            variant={selectedRiskLevel === "MOYEN" ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedRiskLevel("MOYEN")}
            className={selectedRiskLevel === "MOYEN"
              ? "bg-yellow-600 text-white"
              : "bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600"
            }
          >
            <AlertTriangle size={14} className="mr-1" />
            Moyen
          </Button>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2">
          <Button
            variant={selectedAction === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedAction("all")}
            className={selectedAction === "all"
              ? "bg-slate-600 text-white"
              : "bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600"
            }
          >
            <CheckCircle size={14} className="mr-1" />
            Toutes actions
          </Button>
          <Button
            variant={selectedAction === "BLOQUER" ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedAction("BLOQUER")}
            className={selectedAction === "BLOQUER"
              ? "bg-red-600 text-white"
              : "bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600"
            }
          >
            <Ban size={14} className="mr-1" />
            BLOQUER
          </Button>
          <Button
            variant={selectedAction === "Vérifier" ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedAction("Vérifier")}
            className={selectedAction === "Vérifier"
              ? "bg-orange-600 text-white"
              : "bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600"
            }
          >
            <AlertTriangle size={14} className="mr-1" />
            Vérifier
          </Button>
          <Button
            variant={selectedAction === "Prudence" ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedAction("Prudence")}
            className={selectedAction === "Prudence"
              ? "bg-yellow-600 text-white"
              : "bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600"
            }
          >
            <UserX size={14} className="mr-1" />
            Prudence
          </Button>
        </div>
      </div>

      {/* Info pagination */}
      {totalCount > 0 && (
        <div className="text-center text-sm text-slate-400">
          Affichage {startIndex} - {endIndex} sur {totalCount} clients à risque
        </div>
      )}

      {/* Liste clients à risque - VIRTUALISÉE */}
      <div
        ref={parentRef}
        className="space-y-3 overflow-auto"
        style={{ height: '600px', contain: 'strict' }}
      >
        <div
          style={{
            height: `${rowVirtualizer.getTotalSize()}px`,
            width: '100%',
            position: 'relative',
          }}
        >
          {rowVirtualizer.getVirtualItems().map((virtualItem) => {
            const client = clients[virtualItem.index];

            return (
              <div
                key={client.id}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  transform: `translateY(${virtualItem.start}px)`,
                }}
              >
                <Card
                  onClick={() => handleClientClick(client)}
                  className="bg-gradient-to-br from-slate-800 to-slate-700 border-red-600 hover:border-red-500/50 transition-all cursor-pointer mb-3"
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-gradient-to-r from-red-600 to-orange-600 flex items-center justify-center">
                          <span className="text-sm font-bold text-white">
                            {client.nom.charAt(0)}
                          </span>
                        </div>
                        <div>
                          <h3 className="font-semibold text-white">
                            {client.nom}
                          </h3>
                          {client.vehicule?.marque && (
                            <div className="flex items-center gap-1 text-sm text-slate-400 mt-1">
                              <Car size={12} />
                              {client.vehicule.marque} {client.vehicule.modele} {client.vehicule.annee && `(${client.vehicule.annee})`}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <RiskBadge
                          riskLevel={client.telephone_risque_arnaque}
                          actionRecommended={client.telephone_action_recommandee}
                          variant="detailed"
                          size="sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="flex items-center gap-2 text-slate-400">
                        <Phone size={12} />
                        {client.telephone}
                      </div>
                      {client.adresse?.ville && (
                        <div className="flex items-center gap-2 text-slate-400">
                          <MapPin size={12} />
                          {client.adresse.ville}
                        </div>
                      )}
                      <div className="flex items-center gap-2 text-slate-400">
                        <span className="text-green-400 font-medium">{client.ca_total}€</span>
                        CA total
                      </div>
                      <div className="flex items-center gap-2 text-slate-400">
                        <span className="text-blue-400 font-medium">{client.nombre_interventions}</span>
                        interventions
                      </div>
                    </div>

                    <div className="flex gap-2 mt-4">
                      <Button
                        size="sm"
                        onClick={(e) => handleCall(e, client.telephone, client.nom)}
                        className="flex-1 bg-green-600 hover:bg-green-700 text-white shadow-lg"
                      >
                        📞 Appeler
                      </Button>
                      <Button
                        size="sm"
                        onClick={(e) => handleSendSMS(e, client.telephone, client.nom)}
                        variant="outline"
                        className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-600"
                      >
                        💬 SMS
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            );
          })}
        </div>
      </div>

      {clients.length === 0 && !isLoading && (
        <div className="text-center py-8 bg-slate-800/50 rounded-xl border border-slate-600">
          <UserX size={48} className="mx-auto mb-4 text-slate-500" />
          <p className="text-slate-400">Aucun client à risque trouvé</p>
          <p className="text-xs text-slate-500 mt-1">Modifiez vos critères de recherche ou vérifiez les données de risque.</p>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-4 mt-6">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600 disabled:opacity-50"
          >
            <ChevronLeft size={16} className="mr-1" />
            Précédent
          </Button>

          <span className="text-sm text-slate-400">
            Page {currentPage} / {totalPages}
          </span>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600 disabled:opacity-50"
          >
            Suivant
            <ChevronRight size={16} className="ml-1" />
          </Button>
        </div>
      )}

      {/* Modal détail client */}
      <ClientDetailModal
        client={selectedClient}
        open={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        // Pas d'édition/suppression directe depuis cette vue de risque
        onEdit={() => { /* no-op */ }}
        onDelete={() => { /* no-op */ }}
      />
    </div>
  );
});

RiskClientsPage.displayName = 'RiskClientsPage';
export default RiskClientsPage;