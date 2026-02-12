import { useState, useMemo, useEffect, lazy, Suspense, memo } from "react";
import { Plus, Search, Euro, Clock, CheckCircle, AlertCircle, Loader2, FileDown, Mail } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { FactureFormModal } from "@/components/FactureFormModal";
import { useFactures, useFacturesStats, useMarkOverdueFactures } from "@/hooks/useFactures";
import type { Facture } from "@/services/factureService";
import { pdfExportService, type FactureData as FactureExportData } from "@/services/pdfExportService";
import { emailService } from "@/services/emailService";

const SmartInvoiceGenerator = lazy(() => import("@/components/SmartInvoiceGenerator"));

const Factures = memo(() => {
  const [searchTerm, setSearchTerm] = useState("");
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [showAIGenerator, setShowAIGenerator] = useState(false);
  const { toast } = useToast();

  // Récupération données Supabase
  const { data: factures = [], isLoading, error } = useFactures();
  const { data: stats } = useFacturesStats();
  const markOverdue = useMarkOverdueFactures();

  // Marquer factures en retard au chargement
  useEffect(() => {
    if (factures.length > 0) {
      markOverdue.mutate();
    }
  }, [factures.length]);

  // Filtrage
  const filteredFactures = useMemo(() => {
    // Protection: factures doit être un array
    const safeFactures = Array.isArray(factures) ? factures : [];

    if (!searchTerm) return safeFactures;

    const term = searchTerm.toLowerCase();
    return safeFactures.filter((facture: Facture) => {
      const clientName = facture.client ? `${facture.client.nom} ${facture.client.prenom || ''}` : '';
      return (
        facture.numero_facture.toLowerCase().includes(term) ||
        clientName.toLowerCase().includes(term)
      );
    });
  }, [factures, searchTerm]);

  const handleExportPDF = async (facture: Facture) => {
    try {
      const factureData: FactureExportData = {
        numero: facture.numero_facture,
        date_emission: facture.date_emission,
        date_echeance: facture.date_echeance,
        client: {
          nom: facture.client?.nom || '',
          prenom: facture.client?.prenom,
          adresse: facture.client?.adresse,
          ville: facture.client?.ville,
          code_postal: facture.client?.code_postal,
          telephone: facture.client?.telephone || '',
          email: facture.client?.email,
        },
        intervention: {
          numero_reference: facture.intervention?.id || '',
          vehicule_marque: facture.intervention?.vehicule?.marque || '',
          vehicule_modele: facture.intervention?.vehicule?.modele || '',
          immatriculation: facture.intervention?.vehicule?.immatriculation,
          pannes: facture.intervention?.pannes || [],
          date_intervention: facture.intervention?.date_intervention || '',
        },
        items: facture.items,
        totaux: {
          ht: facture.montant_ht,
          tva: facture.montant_ttc - facture.montant_ht,
          tva_taux: facture.taux_tva,
          ttc: facture.montant_ttc,
        },
        paiement: {
          statut: facture.statut,
          montant_regle: facture.montant_paye,
        },
        notes: facture.notes,
      };

      const filePath = await pdfExportService.generateFacture(factureData);
      toast({
        title: '✅ PDF généré avec succès !',
        description: `Le fichier a été sauvegardé ici : ${filePath}`,
      });
    } catch (error: unknown) {
      console.error('❌ Erreur lors de la génération du PDF:', error);
      toast({
        title: '❌ Erreur de génération PDF',
        description: error instanceof Error ? error.message : 'Une erreur est survenue.',
        variant: 'destructive',
      });
    }
  };

  const handleSendEmail = async (facture: Facture) => {
    console.log('📧 Envoi facture par email:', facture.numero_facture);

    // Vérifications préalables
    if (!facture.client?.email) {
      toast({
        title: '❌ Email client manquant',
        description: 'Le client n\'a pas d\'adresse email renseignée.',
        variant: 'destructive',
      });
      return;
    }

    toast({
      title: 'Génération du PDF en cours...',
      description: 'Préparation de l\'email.',
    });

    try {
      // 1. Générer le PDF
      const factureData: FactureExportData = {
        numero: facture.numero_facture,
        date_emission: facture.date_emission,
        date_echeance: facture.date_echeance,
        client: {
          nom: facture.client?.nom || '',
          prenom: facture.client?.prenom,
          adresse: facture.client?.adresse,
          ville: facture.client?.ville,
          code_postal: facture.client?.code_postal,
          telephone: facture.client?.telephone || '',
          email: facture.client?.email,
        },
        intervention: {
          numero_reference: facture.intervention?.id || '',
          vehicule_marque: facture.intervention?.vehicule?.marque || '',
          vehicule_modele: facture.intervention?.vehicule?.modele || '',
          immatriculation: facture.intervention?.vehicule?.immatriculation,
          pannes: facture.intervention?.pannes || [],
          date_intervention: facture.intervention?.date_intervention || '',
        },
        items: facture.items,
        totaux: {
          ht: facture.montant_ht,
          tva: facture.montant_ttc - facture.montant_ht,
          tva_taux: facture.taux_tva,
          ttc: facture.montant_ttc,
        },
        paiement: {
          statut: facture.statut,
          montant_regle: facture.montant_paye,
        },
        notes: facture.notes,
      };

      const pdfPath = await pdfExportService.generateFacture(factureData);
      console.log('✅ PDF généré:', pdfPath);

      // 2. Envoyer par email via le composeur natif
      await emailService.sendInvoice({
        clientEmail: facture.client.email,
        clientNom: facture.client.nom,
        clientPrenom: facture.client.prenom,
        numeroFacture: facture.numero_facture,
        montantTTC: facture.montant_ttc,
        pdfPath,
      });

      console.log('✅ Composeur email ouvert');
      // Note: Le composeur email natif s'ouvre, pas besoin de toast success ici
      // L'utilisateur envoie l'email manuellement depuis l'app email native
    } catch (error: unknown) {
      console.error('❌ Erreur envoi email:', error);
      toast({
        title: '❌ Erreur d\'envoi',
        description: error instanceof Error ? error.message : 'Impossible d\'ouvrir le composeur email.',
        variant: 'destructive',
      });
    }
  };

  const getStatusBadge = (statut: Facture["statut"]) => {
    const config = {
      brouillon: {
        className: "bg-muted/20 text-muted-foreground border-muted/30",
        icon: Clock,
        label: "Brouillon"
      },
      envoyee: {
        className: "bg-primary/20 text-primary border-primary/30",
        icon: Clock,
        label: "Envoyée"
      },
      payee: {
        className: "bg-success/20 text-success border-success/30",
        icon: CheckCircle,
        label: "Payée"
      },
      en_retard: {
        className: "bg-destructive/20 text-destructive border-destructive/30",
        icon: AlertCircle,
        label: "En retard"
      },
      annulee: {
        className: "bg-muted/20 text-muted-foreground border-muted/30",
        icon: AlertCircle,
        label: "Annulée"
      }
    };

    const { className, icon: Icon, label } = config[statut];

    return (
      <Badge className={className}>
        <Icon size={12} className="mr-1" />
        {label}
      </Badge>
    );
  };

  if (error) {
    return (
      <div className="p-4">
        <Card className="bg-red-500/10 border-red-500/50">
          <CardContent className="p-6 text-center">
            <AlertCircle className="mx-auto text-red-500 mb-4" size={48} />
            <p className="text-red-400">Erreur chargement factures</p>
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
          <h1 className="text-2xl font-bold text-foreground">🧾 Factures</h1>
          <p className="text-muted-foreground">
            Suivi de vos facturations {stats && `• ${stats.total} factures`}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => setShowAIGenerator(!showAIGenerator)}
            variant="outline"
            className={`${showAIGenerator ? 'bg-purple-600/20 border-purple-500' : ''}`}
          >
            🤖 AI Generator
          </Button>
          <Button
            onClick={() => {
              console.log('➕ Nouvelle facture - Ouverture modal');
              setFormModalOpen(true);
            }}
            className="bg-gradient-primary hover:opacity-90 transition-all duration-200 hover:scale-105"
          >
            <Plus size={18} className="mr-2" />
            Nouvelle
          </Button>
        </div>
      </div>

      {/* 🤖 AI Smart Invoice Generator */}
      {showAIGenerator && (
        <Suspense fallback={
          <Card className="bg-gradient-to-br from-purple-900/20 to-blue-900/20 border-purple-500/50">
            <CardContent className="p-8 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
              <p className="text-slate-400">Chargement générateur IA...</p>
            </CardContent>
          </Card>
        }>
          <SmartInvoiceGenerator />
        </Suspense>
      )}

      {/* Search */}
      <div className="relative">
        <Search size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Rechercher une facture ou client..."
          className="pl-10 bg-card border-border"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="card-gradient">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">CA mois</p>
                <p className="text-2xl font-bold text-success">
                  {isLoading ? "..." : `€${stats?.ca_mois?.toFixed(0) || 0}`}
                </p>
              </div>
              <Euro className="text-success" size={24} />
            </div>
          </CardContent>
        </Card>
        <Card className="card-gradient">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">En attente</p>
                <p className="text-2xl font-bold text-warning">
                  {isLoading ? "..." : `€${stats?.montant_impaye?.toFixed(0) || 0}`}
                </p>
              </div>
              <Clock className="text-warning" size={24} />
            </div>
          </CardContent>
        </Card>
        <Card className="card-gradient">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Payées</p>
                <p className="text-2xl font-bold text-foreground">
                  {isLoading ? "..." : stats?.payees || 0}
                </p>
              </div>
              <CheckCircle className="text-success" size={24} />
            </div>
          </CardContent>
        </Card>
        <Card className="card-gradient">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">En retard</p>
                <p className="text-2xl font-bold text-destructive">
                  {isLoading ? "..." : stats?.en_retard || 0}
                </p>
              </div>
              <AlertCircle className="text-destructive" size={24} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Loading State */}
      {isLoading && (
        <Card className="card-gradient">
          <CardContent className="p-8 text-center">
            <Loader2 className="mx-auto animate-spin text-primary mb-4" size={48} />
            <p className="text-muted-foreground">Chargement factures...</p>
          </CardContent>
        </Card>
      )}

      {/* Factures list */}
      {!isLoading && (
        <div className="space-y-3">
          {filteredFactures.map((facture: Facture) => (
            <Card key={facture.id} className="card-gradient hover:border-primary/50 transition-all cursor-pointer">
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-foreground">{facture.numero_facture}</h3>
                    <p className="text-sm text-muted-foreground">
                      {facture.client ? `${facture.client.nom} ${facture.client.prenom}` : 'Client inconnu'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-foreground">€{facture.montant_ttc.toFixed(2)}</p>
                    {getStatusBadge(facture.statut)}
                  </div>
                </div>

                {facture.notes && (
                  <p className="text-sm text-muted-foreground mb-3">{facture.notes}</p>
                )}

                <div className="flex justify-between items-center text-xs text-muted-foreground mb-3">
                  <span>Émise le {new Date(facture.date_emission).toLocaleDateString('fr-FR')}</span>
                  <span>Échéance: {new Date(facture.date_echeance).toLocaleDateString('fr-FR')}</span>
                </div>

                <div className="text-xs text-muted-foreground mb-3 space-y-1">
                  <div className="flex justify-between">
                    <span>Montant HT:</span>
                    <span>€{facture.montant_ht.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>TVA ({facture.taux_tva}%):</span>
                    <span>€{(facture.montant_ttc - facture.montant_ht).toFixed(2)}</span>
                  </div>
                  {facture.date_paiement && (
                    <div className="flex justify-between text-success">
                      <span>Payée le:</span>
                      <span>{new Date(facture.date_paiement).toLocaleDateString('fr-FR')}</span>
                    </div>
                  )}
                </div>

                <div className="flex gap-2 mt-4">
                  <Button
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleExportPDF(facture);
                    }}
                    variant="outline"
                    className="flex-1"
                  >
                    <FileDown size={16} className="mr-2" />
                    Exporter PDF
                  </Button>
                  <Button
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSendEmail(facture);
                    }}
                    variant="outline"
                    className="flex-1"
                  >
                    <Mail size={16} className="mr-2" />
                    Envoyer
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && filteredFactures.length === 0 && (
        <div className="text-center py-8">
          <p className="text-muted-foreground">
            {searchTerm
              ? `Aucune facture trouvée pour "${searchTerm}"`
              : "Aucune facture"
            }
          </p>
        </div>
      )}

      {/* Modal formulaire facture */}
      <FactureFormModal
        open={formModalOpen}
        onClose={() => setFormModalOpen(false)}
      />
    </div>
  );
});

Factures.displayName = 'Factures';

export default Factures;