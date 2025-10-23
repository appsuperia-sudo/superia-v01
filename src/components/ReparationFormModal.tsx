import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Wrench, User, Package, Calendar, AlertTriangle, Sparkles, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useClients } from "@/hooks/useClients";
import { perplexityService } from "@/services/perplexityService";
import { calculerTarifIntervention } from "@/utils/tarifCalculator";
import type { ReparationStatut, PrioriteReparation } from "@/types/superia";
import { ClientCombobox } from "@/components/ClientCombobox";

interface ReparationFormModalProps {
  open: boolean;
  onClose: () => void;
  clientId?: string; // Si on veut pré-sélectionner un client
}

export const ReparationFormModal = ({ open, onClose, clientId }: ReparationFormModalProps) => {
  const { toast } = useToast();
  const { data: clientsData } = useClients();
  const clients = clientsData?.pages?.flatMap(page => page.data) || [];

  const [formData, setFormData] = useState({
    client_id: clientId || "",
    reference_commodo: "",
    numero_serie: "",
    probleme_reporte: "",
    diagnostic: "",
    statut: "recu" as ReparationStatut,
    priorite: "normale" as PrioriteReparation,
    prix_estime: "",
    date_reception: new Date().toISOString().split('T')[0],
  });

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<{
    diagnostic: string;
    gravite: 'simple' | 'complexe';
    piecesProbables: string[];
    dureeEstimee: number;
    conseils: string[];
  } | null>(null);

  useEffect(() => {
    if (clientId) {
      setFormData(prev => ({ ...prev, client_id: clientId }));
    }
  }, [clientId]);

  const handleAIAnalyze = async () => {
    if (!formData.probleme_reporte.trim()) {
      toast({
        title: "⚠️ Problème requis",
        description: "Décrivez le problème pour obtenir une analyse IA",
        variant: "destructive"
      });
      return;
    }

    if (!formData.client_id) {
      toast({
        title: "⚠️ Client requis",
        description: "Sélectionnez un client pour l'analyse (véhicule nécessaire)",
        variant: "destructive"
      });
      return;
    }

    setIsAnalyzing(true);
    console.log('🤖 Analyse IA problème:', formData.probleme_reporte);

    try {
      const selectedClient = clients.find(c => c.id === formData.client_id);
      const vehiculeInfo = selectedClient?.vehicule;

      if (!vehiculeInfo || !vehiculeInfo.marque || !vehiculeInfo.modele || !vehiculeInfo.annee) {
        toast({
          title: "⚠️ Informations véhicule manquantes",
          description: "Veuillez renseigner la marque, le modèle et l'année du véhicule du client.",
          variant: "destructive"
        });
        setIsAnalyzing(false);
        return;
      }

      const analysis = await perplexityService.analyzerProbleme(
        formData.probleme_reporte,
        vehiculeInfo
      );

      console.log('✅ Analyse IA reçue:', analysis);
      setAiSuggestions(analysis);

      // Auto-remplir diagnostic
      setFormData(prev => ({
        ...prev,
        diagnostic: analysis.diagnostic
      }));

      // Calculer tarif automatique basé sur gravité et année
      const tarif = calculerTarifIntervention({
        anneeVehicule: vehiculeInfo.annee,
        typeProbleme: formData.probleme_reporte,
        avecIntervention: true,
        avecEnvoi: false
      });

      setFormData(prev => ({
        ...prev,
        prix_estime: tarif.total.toString()
      }));

      toast({
        title: "✨ Analyse IA terminée !",
        description: `Diagnostic: ${analysis.gravite.toUpperCase()} • Tarif: ${tarif.total}€`,
      });
    } catch (error: any) {
      console.error('❌ Erreur analyse IA:', error);
      toast({
        title: "❌ Erreur analyse IA",
        description: error.message || "Impossible d'analyser le problème",
        variant: "destructive"
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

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

    if (!formData.probleme_reporte.trim()) {
      toast({
        title: "⚠️ Problème requis",
        description: "Veuillez décrire le problème reporté",
        variant: "destructive"
      });
      return;
    }

    // Génération référence COM2000 auto
    const selectedClient = clients.find(c => c.id === formData.client_id);
    const refCOM = `COM2000-${new Date().getFullYear()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

    // Simulation création (à remplacer par vraie API)
    console.log('🔧 Nouvelle réparation:', {
      ...formData,
      reference_commodo: refCOM,
      client: selectedClient?.nom
    });

    toast({
      title: "✅ Réparation créée !",
      description: `${refCOM} - ${selectedClient?.nom}`,
    });

    // Reset et fermeture
    setFormData({
      client_id: "",
      reference_commodo: "",
      numero_serie: "",
      probleme_reporte: "",
      diagnostic: "",
      statut: "recu",
      priorite: "normale",
      prix_estime: "",
      date_reception: new Date().toISOString().split('T')[0],
    });
    onClose();
  };

  const selectedClient = clients.find(c => c.id === formData.client_id);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto bg-gradient-to-br from-slate-900 to-slate-800 border-slate-600">
        <DialogHeader>
          <DialogTitle className="text-2xl text-white flex items-center gap-2">
            <Wrench className="text-orange-400" />
            🔧 Nouvelle Réparation COM2000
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
              placeholder="Rechercher un client..."
            />
            {selectedClient && (
              <div className="flex gap-2 mt-2">
                <Badge className="bg-slate-700 text-slate-200">
                  📞 {selectedClient.telephone}
                </Badge>
                {selectedClient.vehicule && (
                  <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/50">
                    🚗 {selectedClient.vehicule.marque} {selectedClient.vehicule.modele}
                  </Badge>
                )}
              </div>
            )}
          </div>

          {/* Problème reporté */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-slate-300">Problème reporté *</Label>
              <Button
                type="button"
                size="sm"
                onClick={handleAIAnalyze}
                disabled={isAnalyzing || !formData.probleme_reporte.trim() || !formData.client_id}
                className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white text-xs"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 size={12} className="mr-1 animate-spin" />
                    Analyse en cours...
                  </>
                ) : (
                  <>
                    <Sparkles size={12} className="mr-1" />
                    Analyser avec IA
                  </>
                )}
              </Button>
            </div>
            <Textarea
              value={formData.probleme_reporte}
              onChange={(e) => setFormData(prev => ({ ...prev, probleme_reporte: e.target.value }))}
              placeholder="Ex: Commodos qui ne fonctionnent plus après lavage..."
              className="bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-400 resize-none"
              rows={3}
              required
            />
          </div>

          {/* Suggestions IA */}
          {aiSuggestions && (
            <div className="bg-gradient-to-br from-purple-900/30 to-blue-900/30 border border-purple-500/30 rounded-lg p-4 space-y-3">
              <div className="flex items-center gap-2 text-purple-300 font-semibold">
                <Sparkles size={16} />
                Analyse IA - Perplexity Pro
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-slate-400 text-xs mb-1">Gravité</p>
                  <Badge className={aiSuggestions.gravite === 'complexe'
                    ? 'bg-red-500/20 text-red-300 border-red-500/50'
                    : 'bg-green-500/20 text-green-300 border-green-500/50'
                  }>
                    {aiSuggestions.gravite === 'complexe' ? '🔴 Complexe' : '🟢 Simple'}
                  </Badge>
                </div>
                <div>
                  <p className="text-slate-400 text-xs mb-1">Durée estimée</p>
                  <p className="text-white font-semibold">⏱️ {aiSuggestions.dureeEstimee}h</p>
                </div>
              </div>

              {aiSuggestions.piecesProbables.length > 0 && (
                <div>
                  <p className="text-slate-400 text-xs mb-2">Pièces probables</p>
                  <div className="flex flex-wrap gap-1">
                    {aiSuggestions.piecesProbables.map((piece, idx) => (
                      <Badge key={idx} className="bg-slate-700 text-slate-200 text-xs">
                        {piece}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {aiSuggestions.conseils.length > 0 && (
                <div>
                  <p className="text-slate-400 text-xs mb-2">Conseils techniques</p>
                  <ul className="text-xs text-slate-300 space-y-1">
                    {aiSuggestions.conseils.map((conseil, idx) => (
                      <li key={idx}>💡 {conseil}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Numéro de série */}
          <div className="space-y-2">
            <Label className="text-slate-300 flex items-center gap-2">
              <Package size={14} />
              Numéro de série COM2000
            </Label>
            <Input
              value={formData.numero_serie}
              onChange={(e) => setFormData(prev => ({ ...prev, numero_serie: e.target.value }))}
              placeholder="Ex: PSA2024001234"
              className="bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Priorité */}
            <div className="space-y-2">
              <Label className="text-slate-300 flex items-center gap-2">
                <AlertTriangle size={14} />
                Priorité
              </Label>
              <Select
                value={formData.priorite}
                onValueChange={(value: PrioriteReparation) => setFormData(prev => ({ ...prev, priorite: value }))}
              >
                <SelectTrigger className="bg-slate-700/50 border-slate-600 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-600">
                  <SelectItem value="normale" className="text-white">📋 Normale</SelectItem>
                  <SelectItem value="urgente" className="text-white">⚠️ Urgente</SelectItem>
                  <SelectItem value="express" className="text-white">🚨 Express</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Date réception */}
            <div className="space-y-2">
              <Label className="text-slate-300 flex items-center gap-2">
                <Calendar size={14} />
                Date de réception
              </Label>
              <Input
                type="date"
                value={formData.date_reception}
                onChange={(e) => setFormData(prev => ({ ...prev, date_reception: e.target.value }))}
                className="bg-slate-700/50 border-slate-600 text-white"
              />
            </div>
          </div>

          {/* Prix estimé */}
          <div className="space-y-2">
            <Label className="text-slate-300">Prix estimé (€)</Label>
            <Input
              type="number"
              value={formData.prix_estime}
              onChange={(e) => setFormData(prev => ({ ...prev, prix_estime: e.target.value }))}
              placeholder="Ex: 280"
              className="bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-400"
              min="0"
              step="0.01"
            />
          </div>

          {/* Diagnostic initial (optionnel) */}
          <div className="space-y-2">
            <Label className="text-slate-300">Diagnostic initial (optionnel)</Label>
            <Textarea
              value={formData.diagnostic}
              onChange={(e) => setFormData(prev => ({ ...prev, diagnostic: e.target.value }))}
              placeholder="Ex: Infiltration d'eau dans le connecteur principal..."
              className="bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-400 resize-none"
              rows={3}
            />
          </div>

          {/* Info */}
          <div className="bg-orange-500/10 border border-orange-500/30 rounded-lg p-3">
            <p className="text-sm text-orange-300">
              💡 La référence COM2000 sera générée automatiquement lors de la création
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
              className="flex-1 bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-700 hover:to-red-700 text-white"
            >
              🔧 Créer la réparation
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
