import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { FileText, User, Euro, Calendar, CreditCard, Loader2 } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { useToast } from "@/hooks/use-toast";
import { useClients } from "@/hooks/useClients";
import { useCreateFacture } from "@/hooks/useFactures";
import type { FactureStatut } from "@/types/superia";
import { ClientCombobox } from "@/components/ClientCombobox";

interface FactureFormModalProps {
  open: boolean;
  onClose: () => void;
  clientId?: string; // Si on veut pré-sélectionner un client
  reparationId?: string; // Si lié à une réparation
}

export const FactureFormModal = ({ open, onClose, clientId, reparationId }: FactureFormModalProps) => {
  console.log('🔵 FactureFormModal rendu - open:', open);

  const { toast } = useToast();
  const { data: clientsData, isLoading: isLoadingClients } = useClients();
  const clients = clientsData || [];
  const { mutate: createFacture, isPending: isSaving } = useCreateFacture();

  console.log('📊 Clients chargés:', clients.length, 'isLoading:', isLoadingClients);

  const [formData, setFormData] = useState({
    client_id: clientId || "",
    montant_ht: "",
    taux_tva: "0", // 0% par défaut (auto-entrepreneur)
    statut: "brouillon" as FactureStatut,
    date_emission: new Date().toISOString().split('T')[0],
    date_echeance: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // +30 jours
    mode_paiement: "" as "especes" | "cheque" | "virement" | "carte" | "autre" | "",
    notes: "",
  });

  useEffect(() => {
    if (clientId) {
      setFormData(prev => ({ ...prev, client_id: clientId }));
    }
  }, [clientId]);

  // Calcul auto TTC
  const montantTTC = useMemo(() => {
    const ht = parseFloat(formData.montant_ht) || 0;
    const tva = parseFloat(formData.taux_tva) || 0;
    return (ht * (1 + tva / 100)).toFixed(2);
  }, [formData.montant_ht, formData.taux_tva]);

  const montantTVA = useMemo(() => {
    const ht = parseFloat(formData.montant_ht) || 0;
    const tva = parseFloat(formData.taux_tva) || 0;
    return (ht * tva / 100).toFixed(2);
  }, [formData.montant_ht, formData.taux_tva]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.client_id) {
      toast({
        title: "⚠️ Client requis",
        description: "Veuillez sélectionner un client",
        variant: "destructive"
      });
      return;
    }

    if (!formData.montant_ht || parseFloat(formData.montant_ht) <= 0) {
      toast({
        title: "⚠️ Montant requis",
        description: "Veuillez saisir un montant HT valide",
        variant: "destructive"
      });
      return;
    }

    // Validation dates
    if (new Date(formData.date_echeance) < new Date(formData.date_emission)) {
      toast({
        title: "⚠️ Dates invalides",
        description: "La date d'échéance doit être après la date d'émission",
        variant: "destructive"
      });
      return;
    }

    // Préparation données
    const selectedClient = clients.find(c => c.id === formData.client_id);
    const factureData = {
      client_id: formData.client_id,
      montant_ht: parseFloat(formData.montant_ht),
      montant_ttc: parseFloat(montantTTC),
      taux_tva: parseFloat(formData.taux_tva),
      statut: formData.statut,
      date_emission: formData.date_emission,
      date_echeance: formData.date_echeance,
      mode_paiement: formData.mode_paiement || undefined,
      notes: formData.notes || undefined,
      reparation_id: reparationId || undefined,
    };

    console.log('💰 Création facture:', factureData);

    // Sauvegarde en base de données
    createFacture(factureData, {
      onSuccess: (data) => {
        toast({
          title: "✅ Facture créée !",
          description: `${data.numero_facture} - ${selectedClient?.nom || 'Client'} - ${montantTTC}€`,
        });

        // Reset et fermeture
        setFormData({
          client_id: "",
          montant_ht: "",
          taux_tva: "0",
          statut: "brouillon",
          date_emission: new Date().toISOString().split('T')[0],
          date_echeance: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          mode_paiement: "",
          notes: "",
        });
        onClose();
      },
      onError: (error: unknown) => {
        console.error('❌ Erreur création facture:', error);
        toast({
          title: "❌ Erreur",
          description: error instanceof Error ? error.message : "Impossible de créer la facture",
          variant: "destructive"
        });
      }
    });
  };

  const selectedClient = clients.find(c => c.id === formData.client_id);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto bg-gradient-to-br from-slate-900 to-slate-800 border-slate-600">
        <DialogHeader>
          <DialogTitle className="text-2xl text-white flex items-center gap-2">
            <FileText className="text-green-400" />
            💰 Nouvelle Facture
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">
          {/* Client */}
          <div className="space-y-2">
            <Label className="text-slate-300 flex items-center gap-2">
              <User size={14} />
              Client *
            </Label>
            <ClientCombobox
              clients={clients}
              value={formData.client_id}
              onValueChange={(value) => setFormData(prev => ({ ...prev, client_id: value }))}
              placeholder={isLoadingClients ? "Chargement clients..." : "Rechercher un client..."}
              disabled={isLoadingClients}
            />
            {selectedClient && (
              <div className="flex gap-2 mt-2">
                <Badge className="bg-slate-700 text-slate-200">
                  📞 {selectedClient.telephone}
                </Badge>
                {selectedClient.email && (
                  <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/50">
                    📧 {selectedClient.email}
                  </Badge>
                )}
              </div>
            )}
          </div>

          {/* Montants */}
          <div className="bg-slate-700/30 rounded-lg p-4 space-y-4">
            <div className="space-y-2">
              <Label className="text-slate-300 flex items-center gap-2">
                <Euro size={14} />
                Montant TTC *
              </Label>
              <Input
                type="number"
                value={formData.montant_ht}
                onChange={(e) => setFormData(prev => ({ ...prev, montant_ht: e.target.value }))}
                placeholder="Ex: 250.00"
                className="bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-400"
                min="0"
                step="0.01"
                required
              />
              <p className="text-xs text-slate-400">
                💼 Auto-entrepreneur - TVA non applicable (article 293 B du CGI)
              </p>
            </div>

            {/* Récapitulatif */}
            <div className="border-t border-slate-600 pt-3">
              <div className="flex justify-between text-lg font-bold text-green-400">
                <span>Montant Total :</span>
                <span>{parseFloat(formData.montant_ht || "0").toFixed(2)} €</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Date émission */}
            <div className="space-y-2">
              <Label className="text-slate-300 flex items-center gap-2">
                <Calendar size={14} />
                Date d'émission
              </Label>
              <Input
                type="date"
                value={formData.date_emission}
                onChange={(e) => setFormData(prev => ({ ...prev, date_emission: e.target.value }))}
                className="bg-slate-700/50 border-slate-600 text-white"
              />
            </div>

            {/* Date échéance */}
            <div className="space-y-2">
              <Label className="text-slate-300 flex items-center gap-2">
                <Calendar size={14} />
                Date d'échéance
              </Label>
              <Input
                type="date"
                value={formData.date_echeance}
                onChange={(e) => setFormData(prev => ({ ...prev, date_echeance: e.target.value }))}
                className="bg-slate-700/50 border-slate-600 text-white"
              />
            </div>
          </div>

          {/* Mode de paiement */}
          <div className="space-y-2">
            <Label className="text-slate-300 flex items-center gap-2">
              <CreditCard size={14} />
              Mode de paiement (optionnel)
            </Label>
            <Select
              value={formData.mode_paiement}
              onValueChange={(value: string) => setFormData(prev => ({ ...prev, mode_paiement: value }))}
            >
              <SelectTrigger className="bg-slate-700/50 border-slate-600 text-white">
                <SelectValue placeholder="Sélectionner un mode de paiement" />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-slate-600">
                <SelectItem value="especes" className="text-white">💵 Espèces</SelectItem>
                <SelectItem value="cheque" className="text-white">📝 Chèque</SelectItem>
                <SelectItem value="virement" className="text-white">🏦 Virement</SelectItem>
                <SelectItem value="carte" className="text-white">💳 Carte bancaire</SelectItem>
                <SelectItem value="autre" className="text-white">🔄 Autre</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label className="text-slate-300">Notes (optionnel)</Label>
            <Textarea
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Ex: Détail des prestations, conditions particulières..."
              className="bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-400 resize-none"
              rows={3}
            />
          </div>

          {/* Statut */}
          <div className="space-y-2">
            <Label className="text-slate-300">Statut initial</Label>
            <Select
              value={formData.statut}
              onValueChange={(value: FactureStatut) => setFormData(prev => ({ ...prev, statut: value }))}
            >
              <SelectTrigger className="bg-slate-700/50 border-slate-600 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-slate-600">
                <SelectItem value="brouillon" className="text-white">📄 Brouillon</SelectItem>
                <SelectItem value="envoyee" className="text-white">📧 Envoyée</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Info */}
          <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3">
            <p className="text-sm text-green-300">
              💡 Le numéro de facture sera généré automatiquement lors de la création
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-700"
            >
              Annuler
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
              className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Création...
                </>
              ) : (
                '💰 Créer la facture'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
