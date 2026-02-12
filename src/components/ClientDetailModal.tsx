import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Phone, Mail, MapPin, Car, Calendar, Euro, FileText, MessageSquare, Crown, Star, User, Edit, Trash2, X, CheckCircle, Clock, Wrench, Copy } from "lucide-react";
import { memo, useState, lazy, Suspense } from "react";
import { useInterventionsByClient } from "@/hooks/useInterventions";
import { useToast } from "@/hooks/use-toast";
import { AppointmentModal } from "./AppointmentModal";
import { PredictiveAnalysisCard } from "./ai/PredictiveAnalysisCard";
import type { Client } from "@/services/clientService";

const ClientAIRecommendations = lazy(() => import("./ClientAIRecommendations"));

interface ClientDetailModalProps {
  client: Client | null;
  open: boolean;
  onClose: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

export const ClientDetailModal = memo(({ client, open, onClose, onEdit, onDelete }: ClientDetailModalProps) => {
  const { toast } = useToast();
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);

  // 🔥 Récupérer interventions du client (TOUJOURS appeler les hooks avant tout return)
  const { data: interventions, isLoading: interventionsLoading } = useInterventionsByClient(client?.id || '');

  // Early return APRÈS tous les hooks
  if (!client) return null;

  console.log('📋 ClientDetailModal - Interventions:', interventions);

  // 📞 Handler Appeler
  const handleCall = (phone: string) => {
    console.log('📞 Appel vers:', phone);
    toast({
      title: "📞 Appel en cours...",
      description: `Appel vers ${client.nom}`,
    });
    window.location.href = `tel:${phone}`;
  };

  // 💬 Handler SMS
  const handleSMS = (phone: string) => {
    console.log('💬 SMS vers:', phone);
    toast({
      title: "💬 Ouverture SMS...",
      description: `Message vers ${client.nom}`,
    });
    window.location.href = `sms:${phone}`;
  };

  // 📧 Handler Email
  const handleEmail = (email: string) => {
    console.log('📧 Email vers:', email);
    toast({
      title: "📧 Ouverture email...",
      description: `Email vers ${email}`,
    });
    window.location.href = `mailto:${email}`;
  };

  // 📋 Handler Copy to Clipboard
  const handleCopyToClipboard = (text: string, type: string) => {
    navigator.clipboard.writeText(text).then(() => {
      toast({
        title: "📋 Copié !",
        description: `${type} copié dans le presse-papier`,
      });
    }).catch(() => {
      toast({
        title: "❌ Erreur",
        description: "Impossible de copier",
        variant: "destructive"
      });
    });
  };

  const getStatusBadge = (statut: string) => {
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
      vip: <Crown size={16} className="mr-1" />,
      intéressant: <Star size={16} className="mr-1" />,
      commun: <User size={16} className="mr-1" />
    };

    return (
      <Badge className={`${variants[statut as keyof typeof variants]} flex items-center gap-1`}>
        {icons[statut as keyof typeof icons]}
        {labels[statut as keyof typeof labels]}
      </Badge>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-gradient-to-br from-slate-900 to-slate-800 border-slate-600">
        <DialogHeader>
          <div className="flex items-start justify-between">
            <div>
              <DialogTitle className="text-2xl text-white flex items-center gap-3">
                <div className="h-12 w-12 rounded-full bg-gradient-to-r from-green-500 to-emerald-500 flex items-center justify-center">
                  <span className="text-white font-bold text-lg">
                    {client.nom?.charAt(0) || '?'}
                  </span>
                </div>
                {client.nom}
              </DialogTitle>
              <div className="mt-2">{getStatusBadge(client.statut)}</div>
            </div>
            <div className="flex gap-2">
              {onEdit && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onEdit}
                  className="border-blue-500/50 text-blue-400 hover:bg-blue-500/10"
                >
                  <Edit size={16} className="mr-1" />
                  Modifier
                </Button>
              )}
              {onDelete && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onDelete}
                  className="border-red-500/50 text-red-400 hover:bg-red-500/10"
                >
                  <Trash2 size={16} className="mr-1" />
                  Supprimer
                </Button>
              )}
            </div>
          </div>
        </DialogHeader>

        <Tabs defaultValue="infos" className="mt-4">
          <TabsList className="bg-slate-800 border border-slate-600">
            <TabsTrigger value="infos">📋 Informations</TabsTrigger>
            <TabsTrigger value="interventions">🔧 Interventions</TabsTrigger>
            <TabsTrigger value="ai">🤖 AI Insights</TabsTrigger>
            <TabsTrigger value="notes">📝 Notes</TabsTrigger>
          </TabsList>

          {/* TAB INFOS */}
          <TabsContent value="infos" className="space-y-4 mt-4">
            {/* Contact */}
            <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-600">
              <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                <Phone size={18} className="text-green-400" />
                Contact
              </h3>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-slate-300">
                  <Phone size={14} className="text-slate-400" />
                  <a href={`tel:${client.telephone}`} className="hover:text-green-400 flex-1">
                    {client.telephone}
                  </a>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCopyToClipboard(client.telephone, "Téléphone");
                    }}
                    className="h-8 w-8 p-0"
                  >
                    <Copy size={14} />
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleCall(client.telephone)}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    📞 Appeler
                  </Button>
                </div>
                {client.email && (
                  <div className="flex items-center gap-2 text-slate-300">
                    <Mail size={14} className="text-slate-400" />
                    <a href={`mailto:${client.email}`} className="hover:text-blue-400 flex-1">
                      {client.email}
                    </a>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopyToClipboard(client.email, "Email");
                      }}
                      className="h-8 w-8 p-0"
                    >
                      <Copy size={14} />
                    </Button>
                  </div>
                )}
                {client.adresse?.ville && (
                  <div className="flex items-center gap-2 text-slate-300">
                    <MapPin size={14} className="text-slate-400" />
                    {client.adresse.rue && `${client.adresse.rue}, `}
                    {client.adresse.code_postal} {client.adresse.ville}
                  </div>
                )}
              </div>
            </div>

            {/* Véhicule */}
            {client.vehicule?.marque && (
              <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-600">
                <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                  <Car size={18} className="text-blue-400" />
                  Véhicule
                </h3>
                <div className="space-y-2">
                  <div className="text-slate-300">
                    <span className="font-semibold">{client.vehicule.marque}</span>
                    {' '}
                    {client.vehicule.modele}
                    {client.vehicule.annee && (
                      <span className="text-slate-400"> ({client.vehicule.annee})</span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Activité */}
            <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-600">
              <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                <Euro size={18} className="text-yellow-400" />
                Activité
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-slate-400 text-sm">CA Total</p>
                  <p className="text-2xl font-bold text-green-400">{client.ca_total}€</p>
                </div>
                <div>
                  <p className="text-slate-400 text-sm">Interventions</p>
                  <p className="text-2xl font-bold text-blue-400">{client.nombre_interventions}</p>
                </div>
                {client.derniere_intervention && (
                  <div className="col-span-2">
                    <p className="text-slate-400 text-sm flex items-center gap-1">
                      <Calendar size={14} />
                      Dernière intervention
                    </p>
                    <p className="text-slate-300">
                      {new Date(client.derniere_intervention).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Références COM */}
            {client.references_com && client.references_com.length > 0 && (
              <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-600">
                <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                  <FileText size={18} className="text-purple-400" />
                  Références COM
                </h3>
                <div className="flex flex-wrap gap-2">
                  {client.references_com.map((ref: string, idx: number) => (
                    <Badge key={idx} className="bg-purple-500/20 text-purple-300 border-purple-500/50">
                      COM {ref}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Pannes fréquentes */}
            {client.pannes_frequentes && client.pannes_frequentes.length > 0 && (
              <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-600">
                <h3 className="text-lg font-semibold text-white mb-3">⚠️ Pannes fréquentes</h3>
                <div className="flex flex-wrap gap-2">
                  {client.pannes_frequentes.map((panne: string, idx: number) => (
                    <Badge key={idx} className="bg-orange-500/20 text-orange-300 border-orange-500/50">
                      {panne}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>

          {/* TAB INTERVENTIONS */}
          <TabsContent value="interventions" className="mt-4">
            {interventionsLoading ? (
              <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-600 text-center">
                <p className="text-slate-400">Chargement...</p>
              </div>
            ) : interventions && interventions.length > 0 ? (
              <div className="space-y-3">
                {interventions.map((intervention, idx) => (
                  <div
                    key={intervention.id}
                    className="bg-slate-800/50 rounded-xl p-4 border border-slate-600 hover:border-slate-500 transition-all"
                  >
                    <div className="flex items-start gap-3">
                      {/* Timeline dot */}
                      <div className="relative mt-1">
                        <div className={`h-10 w-10 rounded-full flex items-center justify-center ${
                          intervention.statut === 'terminee' ? 'bg-green-500/20' :
                          intervention.statut === 'en_cours' ? 'bg-blue-500/20' :
                          'bg-slate-500/20'
                        }`}>
                          {intervention.statut === 'terminee' ? (
                            <CheckCircle size={20} className="text-green-400" />
                          ) : intervention.statut === 'en_cours' ? (
                            <Wrench size={20} className="text-blue-400" />
                          ) : (
                            <Clock size={20} className="text-slate-400" />
                          )}
                        </div>
                        {idx < interventions.length - 1 && (
                          <div className="absolute top-10 left-1/2 transform -translate-x-1/2 w-0.5 h-8 bg-slate-600"></div>
                        )}
                      </div>

                      {/* Intervention details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-semibold text-white">
                            {intervention.reference_com || 'Sans référence'}
                          </span>
                          <Badge className={`${
                            intervention.statut === 'terminee' ? 'bg-green-500/20 text-green-400 border-green-500/50' :
                            intervention.statut === 'en_cours' ? 'bg-blue-500/20 text-blue-400 border-blue-500/50' :
                            intervention.statut === 'en_attente' ? 'bg-orange-500/20 text-orange-400 border-orange-500/50' :
                            'bg-slate-500/20 text-slate-400 border-slate-500/50'
                          }`}>
                            {intervention.statut === 'terminee' ? '✅ Terminée' :
                             intervention.statut === 'en_cours' ? '🔧 En cours' :
                             intervention.statut === 'en_attente' ? '⏳ En attente' :
                             intervention.statut}
                          </Badge>
                        </div>

                        {intervention.description && (
                          <p className="text-sm text-slate-300 mb-2">
                            {intervention.description}
                          </p>
                        )}

                        <div className="flex items-center gap-4 text-xs text-slate-400">
                          {intervention.date_intervention && (
                            <span className="flex items-center gap-1">
                              <Calendar size={12} />
                              {new Date(intervention.date_intervention).toLocaleDateString('fr-FR')}
                            </span>
                          )}
                          {intervention.prix_estime && (
                            <span className="text-green-400 font-medium">
                              {intervention.prix_estime}€
                            </span>
                          )}
                        </div>

                        {intervention.diagnostic && (
                          <div className="mt-2 p-2 bg-slate-700/50 rounded text-xs text-slate-300">
                            <span className="font-semibold">Diagnostic:</span> {intervention.diagnostic}
                          </div>
                        )}

                        {intervention.solution && (
                          <div className="mt-2 p-2 bg-green-500/10 rounded text-xs text-green-300">
                            <span className="font-semibold">Solution:</span> {intervention.solution}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-600 text-center">
                <Wrench size={48} className="mx-auto mb-4 text-slate-500" />
                <p className="text-slate-400">Aucune intervention enregistrée</p>
                <p className="text-sm text-slate-500 mt-2">
                  Les interventions apparaîtront ici
                </p>
              </div>
            )}
          </TabsContent>

          {/* TAB AI INSIGHTS */}
          <TabsContent value="ai" className="mt-4 space-y-4">
            <Suspense fallback={
              <div className="bg-slate-800/50 rounded-xl p-8 border border-slate-600 text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
                <p className="text-slate-400">Analyse IA en cours...</p>
              </div>
            }>
              <ClientAIRecommendations client={client} />
            </Suspense>

            {/* Analyse prédictive maintenance */}
            <PredictiveAnalysisCard clientId={client.id} />
          </TabsContent>

          {/* TAB NOTES */}
          <TabsContent value="notes" className="mt-4">
            <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-600">
              {client.notes ? (
                <div className="text-slate-300 whitespace-pre-wrap">
                  {client.notes}
                </div>
              ) : (
                <p className="text-slate-400 text-center py-8">Aucune note</p>
              )}
            </div>
          </TabsContent>
        </Tabs>

        {/* Actions rapides */}
        <div className="flex gap-2 mt-4 pt-4 border-t border-slate-600">
          <Button
            onClick={() => handleCall(client.telephone)}
            className="flex-1 bg-green-600 hover:bg-green-700 transition-all duration-200 hover:scale-105 hover:shadow-lg hover:shadow-green-500/50"
          >
            📞 Appeler
          </Button>
          <Button
            onClick={() => handleSMS(client.telephone)}
            className="flex-1 bg-blue-600 hover:bg-blue-700 transition-all duration-200 hover:scale-105 hover:shadow-lg hover:shadow-blue-500/50"
          >
            💬 Envoyer SMS
          </Button>
          <Button
            onClick={() => {
              console.log('📅 Planification RDV pour:', client.nom);
              setAppointmentModalOpen(true);
            }}
            className="flex-1 bg-purple-600 hover:bg-purple-700 transition-all duration-200 hover:scale-105 hover:shadow-lg hover:shadow-purple-500/50"
          >
            📅 Rendez-vous
          </Button>
        </div>
      </DialogContent>

      {/* Modal Rendez-vous */}
      <AppointmentModal
        client={client}
        open={appointmentModalOpen}
        onClose={() => setAppointmentModalOpen(false)}
      />
    </Dialog>
  );
});

ClientDetailModal.displayName = "ClientDetailModal";
