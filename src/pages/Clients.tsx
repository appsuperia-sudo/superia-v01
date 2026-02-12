import { useState, useMemo, useCallback, memo, useRef } from "react";
import { Plus, Search, Phone, Mail, Car, Calendar, Star, Crown, User, Users, Filter, MapPin, Loader2, ChevronLeft, ChevronRight, Download, Smartphone, UserX } from "lucide-react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useDebounce } from "@/hooks/useDebounce";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ClientStatut } from "@/types/superia";
import { ClientDetailModal } from "@/components/ClientDetailModal";
import { ClientFormModal } from "@/components/ClientFormModal";
import { ContactsImportModal } from "@/components/ContactsImportModal";
import { useClientsPaginated, useCreateClient, useUpdateClient, useDeleteClient, useClients } from "@/hooks/useClients";
import { useInterventions } from "@/hooks/useInterventions";
import type { Client as SupabaseClient } from "@/services/clientService";
import { useToast } from "@/hooks/use-toast";
import { aiPredictiveService } from "@/services/aiPredictiveService";
import { useNativeIntegration } from "@/services/nativeIntegrationService";
import { useBiometricGuard } from "@/hooks/useBiometricGuard";
import RiskBadge from "@/components/RiskBadge";
import { localStorageService } from "@/services/localStorageService";

// ✅ CONNECTÉ SUPABASE - Données réelles depuis base de données avec PAGINATION

const PAGE_SIZE = 50;

const Clients = memo(() => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatut, setSelectedStatut] = useState<ClientStatut | "all">("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedClient, setSelectedClient] = useState<SupabaseClient | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [showAIInsights, setShowAIInsights] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [hideWithoutInterventions, setHideWithoutInterventions] = useState(() => {
    return localStorageService.get<string>('superia_hide_personal_contacts') === 'true';
  });
  const debouncedSearchTerm = useDebounce(searchTerm, 300);
  const { toast } = useToast();
  const { syncContactsWithClients } = useNativeIntegration();
  const { executeWithBiometric, isAuthenticating } = useBiometricGuard();

  // Ref pour container virtualisation
  const parentRef = useRef<HTMLDivElement>(null);

  // 🤖 Données pour AI analytics
  const { data: allClientsData } = useClients();
  const { data: allInterventions } = useInterventions();

  // 🔥 Récupération paginée depuis Supabase (50 clients max)
  const { data: paginatedData, isLoading, error } = useClientsPaginated(
    currentPage,
    PAGE_SIZE,
    debouncedSearchTerm || undefined,
    selectedStatut === "all" ? undefined : selectedStatut
  );
  const createClientMutation = useCreateClient();
  const updateClientMutation = useUpdateClient();
  const deleteClientMutation = useDeleteClient();

  const supabaseClients = paginatedData?.data || [];
  const totalCount = paginatedData?.count || 0;
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  // Adapter format Supabase vers format UI existant
  const allClients = useMemo(() => {
    if (!supabaseClients) return [];

    return supabaseClients.map((c: SupabaseClient) => ({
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
      telephone_pays: c.telephone_pays,
      telephone_est_francophone: c.telephone_est_francophone,
      telephone_continent: c.telephone_continent,
    }));
  }, [supabaseClients]);

  // Filtrer clients sans intervention si activé
  const clients = useMemo(() => {
    if (!hideWithoutInterventions) return allClients;

    const filtered = allClients.filter(c => (c.nombre_interventions || 0) > 0);
    console.log(`🔍 Filtre contacts perso: ${allClients.length} → ${filtered.length} clients`);
    return filtered;
  }, [allClients, hideWithoutInterventions]);

  // Reset page quand on change filtres
  const handleSearchChange = useCallback((value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  }, []);

  const handleStatutChange = useCallback((statut: ClientStatut | "all") => {
    setSelectedStatut(statut);
    setCurrentPage(1);
  }, []);

  // Ouvrir détail client
  const handleClientClick = useCallback((client: SupabaseClient) => {
    setSelectedClient(client);
    setDetailModalOpen(true);
  }, []);

  // Ouvrir formulaire création
  const handleCreateClient = useCallback(() => {
    console.log('➕ Ouverture formulaire création client');
    setSelectedClient(null);
    setFormMode("create");
    setFormModalOpen(true);
  }, []);

  // Ouvrir formulaire édition
  const handleEditClient = useCallback(() => {
    console.log('✏️ Ouverture formulaire édition client:', selectedClient);
    setFormMode("edit");
    setDetailModalOpen(false);
    setFormModalOpen(true);
  }, [selectedClient]);

  // Supprimer client (protégé par auth biométrique)
  const handleDeleteClient = useCallback(async () => {
    if (!selectedClient) return;

    console.log('🗑️ Tentative suppression client:', selectedClient.id);

    // 🔐 Protection biométrique pour action critique
    const result = await executeWithBiometric(
      () => {
        // Action critique: suppression client
        return new Promise<void>((resolve, reject) => {
          deleteClientMutation.mutate(selectedClient.id, {
            onSuccess: () => {
              toast({
                title: "✅ Client supprimé",
                description: `${selectedClient.nom} a été supprimé avec succès`,
              });
              setDetailModalOpen(false);
              setSelectedClient(null);
              resolve();
            },
            onError: (error) => {
              console.error('❌ Erreur suppression:', error);
              toast({
                title: "❌ Erreur de suppression",
                description: "Impossible de supprimer le client. Vérifiez qu'il n'a pas d'interventions en cours.",
                variant: "destructive"
              });
              reject(error);
            }
          });
        });
      },
      {
        title: 'Suppression client',
        description: `Suppression définitive de ${selectedClient.nom} ${selectedClient.prenom}`,
        showToast: true,
      }
    );

    if (result === null) {
      console.log('⏸️ Suppression annulée par l\'utilisateur');
    }
  }, [selectedClient, deleteClientMutation, toast, executeWithBiometric]);

  // 📞 Handler Appeler
  const handleCall = useCallback((e: React.MouseEvent, phone: string, clientName: string) => {
    e.stopPropagation(); // Empêche l'ouverture du modal
    console.log('📞 Appel vers:', phone, 'pour', clientName);
    toast({
      title: "📞 Appel en cours...",
      description: `Appel vers ${clientName}`,
    });
    window.location.href = `tel:${phone}`;
  }, [toast]);

  // 📱 Open import contacts modal
  const handleOpenImportModal = useCallback(() => {
    console.log('📱 Ouverture modal import contacts...');
    setImportModalOpen(true);
  }, []);

  // Handle import complete
  const handleImportComplete = useCallback(() => {
    console.log('✅ Import complet - Rechargement clients...');
    // Reload page to show new clients
    window.location.reload();
  }, []);

  // 💬 Handler SMS
  const handleSendSMS = useCallback((e: React.MouseEvent, phone: string, clientName: string) => {
    e.stopPropagation(); // Empêche l'ouverture du modal
    console.log('💬 SMS vers:', phone, 'pour', clientName);
    toast({
      title: "💬 Ouverture SMS...",
      description: `Message vers ${clientName}`,
    });
    window.location.href = `sms:${phone}`;
  }, [toast]);

  // Export Excel (lazy load xlsx pour optimiser bundle)
  const handleExportExcel = useCallback(async () => {
    try {
      // Import dynamique de xlsx uniquement au moment de l'export
      const XLSX = await import('xlsx');

      const exportData = clients.map(c => ({
        Nom: c.nom,
        Téléphone: c.telephone,
        Email: c.email || '',
        Statut: c.statut,
        Véhicule: c.vehicule ? `${c.vehicule.marque} ${c.vehicule.modele}` : '',
        'CA Total': c.ca_total,
        Interventions: c.nombre_interventions,
        Ville: c.adresse?.ville || '',
        'Risque Arnaque': c.telephone_risque_arnaque || '',
        'Action Recommandée': c.telephone_action_recommandee || '',
        'Pays Téléphone': c.telephone_pays || '',
        'Est Francophone': c.telephone_est_francophone ? 'Oui' : 'Non',
        'Continent Téléphone': c.telephone_continent || '',
      }));

      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Clients");

      XLSX.writeFile(workbook, `clients_superia_${new Date().toISOString().split('T')[0]}.xlsx`);

      toast({
        title: "✅ Export Excel réussi",
        description: `${clients.length} clients exportés au format Excel`,
      });
    } catch (error) {
      console.error('❌ Erreur export Excel:', error);
      toast({
        title: "❌ Erreur export",
        description: "Impossible d'exporter les clients au format Excel",
        variant: "destructive"
      });
    }
  }, [clients, toast]);

  const getStatusBadge = useCallback((statut: ClientStatut) => {
    const variants = {
      vip: "bg-gradient-to-r from-yellow-500/20 to-orange-500/20 text-yellow-400 border-yellow-500/50",
      intéressant: "bg-gradient-to-r from-blue-500/20 to-purple-500/20 text-blue-400 border-blue-500/50",
      commun: "bg-slate-700/50 text-slate-300 border-slate-600"
    };

    const labels = {
      vip: "👑 VIP",
      intéressant: "⭐ Intéressant",
      commun: "👤 Commun"
    };

    const icons = {
      vip: <Crown size={12} className="mr-1" />,
      intéressant: <Star size={12} className="mr-1" />,
      commun: <User size={12} className="mr-1" />
    };

    return (
      <Badge className={`${variants[statut]} flex items-center gap-1`}>
        {icons[statut]}
        {labels[statut]}
      </Badge>
    );
  }, []);

  // Stats basées sur le total (pas que la page courante)
  const clientStats = useMemo(() => ({
    caTotal: clients.reduce((sum, c) => sum + c.ca_total, 0),
  }), [clients]);

  // 🔥 VIRTUALISATION - Rendre seulement éléments visibles
  const rowVirtualizer = useVirtualizer({
    count: clients.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 180, // Hauteur estimée d'une card client (120px card + 12px gap)
    overscan: 5, // Nombre d'éléments à pré-rendre hors vue (buffer)
  });

  // Pagination info
  const startIndex = (currentPage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(currentPage * PAGE_SIZE, totalCount);

  // États de chargement et erreur (APRÈS tous les hooks)
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2">Chargement clients...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <p className="text-red-500 mb-2">❌ Erreur chargement clients</p>
          <p className="text-sm text-muted-foreground">{(error as Error).message}</p>
          <p className="text-xs text-muted-foreground mt-2">Vérifie que le schéma SQL est appliqué dans Supabase</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6 min-h-screen" role="main" aria-label="Gestion des clients">
      {/* Header SUPERIA */}
      <div className="flex items-center justify-between bg-gradient-to-r from-slate-800/50 to-slate-700/50 rounded-2xl p-4 border border-slate-600">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-full bg-gradient-to-r from-green-500 to-emerald-500 flex items-center justify-center">
            <Users size={24} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-green-400 to-emerald-400 bg-clip-text text-transparent">
              👥 Gestion Clients
            </h1>
            <p className="text-slate-400 text-sm">
              {totalCount} clients • Page {currentPage}/{totalPages}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => setShowAIInsights(!showAIInsights)}
            variant="outline"
            className={`hidden md:flex border-slate-600 text-slate-300 hover:bg-slate-700 ${showAIInsights ? 'bg-purple-600/20 border-purple-500' : ''}`}
          >
            🤖 AI
          </Button>
          <Button
            onClick={handleOpenImportModal}
            variant="outline"
            size="sm"
            disabled={isImporting}
            className="border-slate-600 text-slate-300 hover:bg-slate-700 disabled:opacity-50"
          >
            {isImporting ? <Loader2 className="animate-spin md:mr-2" size={16} /> : <Smartphone size={16} className="md:mr-2" />}
            <span className="hidden md:inline">Import</span>
          </Button>
          <Button
            onClick={handleExportExcel}
            variant="outline"
            size="sm"
            disabled={clients.length === 0}
            className="hidden sm:flex border-slate-600 text-slate-300 hover:bg-slate-700 disabled:opacity-50"
          >
            <Download size={16} className="md:mr-2" />
            <span className="hidden md:inline">Export ({clients.length})</span>
          </Button>
          <Button
            onClick={handleCreateClient}
            size="sm"
            className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white shadow-lg"
          >
            <Plus size={16} className="md:mr-2" />
            <span className="hidden sm:inline">Nouveau</span>
          </Button>
        </div>
      </div>

      {/* 🤖 AI Insights Panel */}
      {showAIInsights && allClientsData && allClientsData.length > 0 && (
        <Card className="bg-gradient-to-br from-purple-900/20 to-blue-900/20 border-purple-500/50">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              🤖 Intelligence Artificielle - Analyse Clients
              <Badge className="bg-purple-500/20 text-purple-300">Perplexity Pro</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-600">
                <p className="text-slate-400 text-sm mb-2">📊 Clients à risque</p>
                <p className="text-3xl font-bold text-red-400">
                  {(Array.isArray(allClientsData) ? allClientsData : []).filter(c => {
                    const daysSinceLast = c.derniere_intervention
                      ? Math.floor((Date.now() - new Date(c.derniere_intervention).getTime()) / (1000 * 60 * 60 * 24))
                      : 999;
                    return daysSinceLast > 90;
                  }).length}
                </p>
                <p className="text-xs text-slate-500 mt-1">Sans intervention &gt; 90j</p>
              </div>
              <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-600">
                <p className="text-slate-400 text-sm mb-2">⭐ Clients VIP actifs</p>
                <p className="text-3xl font-bold text-yellow-400">
                  {(Array.isArray(allClientsData) ? allClientsData : []).filter(c => c.statut === 'vip').length}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {(Array.isArray(allClientsData) && allClientsData.length > 0) ? (((allClientsData.filter(c => c.statut === 'vip').length / allClientsData.length) * 100).toFixed(1)) : '0'}% du total
                </p>
              </div>
              <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-600">
                <p className="text-slate-400 text-sm mb-2">💰 CA moyen/client</p>
                <p className="text-3xl font-bold text-green-400">
                  {(Array.isArray(allClientsData) && allClientsData.length > 0) ? (allClientsData.reduce((sum, c) => sum + (c.ca_total || 0), 0) / allClientsData.length).toFixed(0) : '0'}€
                </p>
                <p className="text-xs text-slate-500 mt-1">Sur {(Array.isArray(allClientsData) ? allClientsData : []).length} clients</p>
              </div>
              <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-600">
                <p className="text-slate-400 text-sm mb-2">🎯 Top performers</p>
                <p className="text-3xl font-bold text-blue-400">
                  {(Array.isArray(allClientsData) ? allClientsData : []).filter(c => (c.ca_total || 0) > 500).length}
                </p>
                <p className="text-xs text-slate-500 mt-1">CA &gt; 500€</p>
              </div>
            </div>
            <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-600">
              <p className="text-sm font-semibold text-white mb-2">💡 Recommandations IA</p>
              <ul className="text-sm text-slate-300 space-y-1">
                <li>• {(Array.isArray(allClientsData) ? allClientsData : []).filter(c => {
                  const daysSinceLast = c.derniere_intervention
                    ? Math.floor((Date.now() - new Date(c.derniere_intervention).getTime()) / (1000 * 60 * 60 * 24))
                    : 999;
                  return daysSinceLast > 90;
                }).length} clients à contacter pour réengagement</li>
                <li>• Potentiel de conversion "commun" vers "intéressant": {
                  (Array.isArray(allClientsData) ? allClientsData : []).filter(c => c.statut === 'commun' && (c.ca_total || 0) > 200).length
                } clients</li>
                <li>• Opportunité VIP: {
                  (Array.isArray(allClientsData) ? allClientsData : []).filter(c => c.statut === 'intéressant' && (c.ca_total || 0) > 500).length
                } clients "intéressants" avec CA &gt; 500€</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recherche et filtres */}
      <div className="space-y-4">
        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="🔍 Rechercher un client, véhicule ou ville..."
            className="pl-10 bg-slate-700/50 border-slate-600 text-slate-100 placeholder:text-slate-400 focus:border-green-500 focus:ring-green-500/20"
            value={searchTerm}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        
        {/* Filtres statuts */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          <Button
            variant={selectedStatut === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => handleStatutChange("all")}
            className={selectedStatut === "all"
              ? "bg-slate-600 text-white"
              : "bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600"
            }
          >
            <Filter size={14} className="mr-1" />
            Tous {selectedStatut === "all" && `(${totalCount})`}
          </Button>
          <Button
            variant={selectedStatut === "vip" ? "default" : "outline"}
            size="sm"
            onClick={() => handleStatutChange("vip")}
            className={selectedStatut === "vip"
              ? "bg-gradient-to-r from-yellow-600 to-orange-600 text-white"
              : "bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600"
            }
          >
            <Crown size={14} className="mr-1" />
            VIP {selectedStatut === "vip" && `(${totalCount})`}
          </Button>
          <Button
            variant={selectedStatut === "intéressant" ? "default" : "outline"}
            size="sm"
            onClick={() => handleStatutChange("intéressant")}
            className={selectedStatut === "intéressant"
              ? "bg-gradient-to-r from-blue-600 to-purple-600 text-white"
              : "bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600"
            }
          >
            <Star size={14} className="mr-1" />
            Intéressants {selectedStatut === "intéressant" && `(${totalCount})`}
          </Button>
          <Button
            variant={selectedStatut === "commun" ? "default" : "outline"}
            size="sm"
            onClick={() => handleStatutChange("commun")}
            className={selectedStatut === "commun"
              ? "bg-slate-600 text-white"
              : "bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600"
            }
          >
            <User size={14} className="mr-1" />
            Communs {selectedStatut === "commun" && `(${totalCount})`}
          </Button>
        </div>

        {/* Toggle masquer contacts perso */}
        <div className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-lg border border-slate-600">
          <UserX size={16} className="text-slate-400" />
          <div className="flex-1">
            <Label htmlFor="hide-personal" className="text-sm text-slate-300 cursor-pointer">
              Masquer contacts sans intervention
            </Label>
            <p className="text-xs text-slate-500 mt-0.5">
              Cache les contacts perso (0 intervention)
            </p>
          </div>
          <Switch
            id="hide-personal"
            checked={hideWithoutInterventions}
            onCheckedChange={(checked) => {
              console.log('🔄 Toggle masquer contacts perso:', checked);
              setHideWithoutInterventions(checked);
              localStorageService.set('superia_hide_personal_contacts', checked.toString());
              toast({
                title: checked ? "✅ Contacts perso masqués" : "👁️ Tous les contacts affichés",
                description: checked
                  ? "Seuls les clients avec interventions sont affichés"
                  : "Tous les contacts sont maintenant visibles",
              });
            }}
            className="data-[state=checked]:bg-green-600"
          />
        </div>
      </div>

      {/* Info pagination */}
      {totalCount > 0 && (
        <div className="text-center text-sm text-slate-400">
          Affichage {startIndex} - {endIndex} sur {totalCount} clients
        </div>
      )}

      {/* Liste clients moderne SUPERIA - VIRTUALISÉE */}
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
                  className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600 hover:border-slate-500 hover:border-green-500/50 transition-all cursor-pointer mb-3"
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-gradient-to-r from-slate-600 to-slate-500 flex items-center justify-center">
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
                      <div className="flex flex-col gap-2 items-end">
                        {getStatusBadge(client.statut)}
                        <RiskBadge
                          riskLevel={client.telephone_risque_arnaque}
                          actionRecommended={client.telephone_action_recommandee}
                          variant="default"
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
                        className="flex-1 bg-green-600 hover:bg-green-700 text-white transition-all duration-200 hover:scale-105 hover:shadow-lg hover:shadow-green-500/50"
                      >
                        📞 Appeler
                      </Button>
                      <Button
                        size="sm"
                        onClick={(e) => handleSendSMS(e, client.telephone, client.nom)}
                        variant="outline"
                        className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-600 transition-all duration-200 hover:scale-105"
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
          <Users size={48} className="mx-auto mb-4 text-slate-500" />
          <p className="text-slate-400">Aucun client trouvé</p>
          <p className="text-xs text-slate-500 mt-1">Modifiez vos critères de recherche</p>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-4 mt-6">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1 || isLoading}
            className="bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600 disabled:opacity-50"
          >
            {isLoading ? <Loader2 className="animate-spin mr-1" size={16} /> : <ChevronLeft size={16} className="mr-1" />}
            Précédent
          </Button>

          <span className="text-sm text-slate-400">
            Page {currentPage} / {totalPages}
          </span>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages || isLoading}
            className="bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600 disabled:opacity-50"
          >
            Suivant
            {isLoading ? <Loader2 className="animate-spin ml-1" size={16} /> : <ChevronRight size={16} className="ml-1" />}
          </Button>
        </div>
      )}

      {/* Modal détail client */}
      <ClientDetailModal
        client={selectedClient}
        open={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        onEdit={handleEditClient}
        onDelete={handleDeleteClient}
      />

      {/* Modal formulaire client */}
      <ClientFormModal
        open={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        client={selectedClient}
        mode={formMode}
      />

      {/* Modal import contacts */}
      <ContactsImportModal
        open={importModalOpen}
        onOpenChange={setImportModalOpen}
        onImportComplete={handleImportComplete}
      />
    </div>
  );
});

Clients.displayName = 'Clients';
export default Clients;