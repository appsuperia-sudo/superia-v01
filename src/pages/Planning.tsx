import { useState, memo } from "react";
import { Calendar, Clock, Plus, MapPin, User, Phone, Settings2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/ui/stat-card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useClients } from "@/hooks/useClients";

const Planning = memo(() => {
  const { toast } = useToast();
  const { data: clientsData } = useClients();

  // Protection array
  const clients = (() => {
    if (!clientsData?.pages) return [];
    const flattened = clientsData.pages.flatMap(page => page.data || []);
    return Array.isArray(flattened) ? flattened : [];
  })();

  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newRdv, setNewRdv] = useState({
    client_id: "",
    date: new Date().toISOString().split('T')[0],
    heure: "09:00",
    service: "",
    adresse: "",
    notes: ""
  });

  // Données de démonstration
  const appointmentsToday = [
    {
      id: 1,
      time: "09:00",
      client: "Jean Martin",
      phone: "06 12 34 56 78",
      address: "15 rue des Oliviers, Toulouse",
      service: "Réparation COM2000",
      status: "confirmé",
      priority: "normal"
    },
    {
      id: 2,
      time: "14:30",
      client: "Sophie Dubois",
      phone: "06 98 76 54 32",
      address: "8 avenue Victor Hugo, Blagnac",
      service: "Diagnostic commodo",
      status: "en-attente",
      priority: "urgent"
    },
    {
      id: 3,
      time: "16:00",
      client: "Pierre Leclerc",
      phone: "06 45 67 89 12",
      address: "22 impasse des Roses, Colomiers",
      service: "Installation nouvelle pièce",
      status: "confirmé",
      priority: "normal"
    }
  ];

  const weekStats = {
    totalRdv: 12,
    rdvConfirmes: 9,
    rdvEnAttente: 3,
    caEstime: 1850
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "confirmé": return "bg-success text-success-foreground";
      case "en-attente": return "bg-warning text-warning-foreground";
      case "annulé": return "bg-destructive text-destructive-foreground";
      default: return "bg-secondary text-secondary-foreground";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "urgent": return "border-l-destructive";
      case "normal": return "border-l-primary";
      default: return "border-l-muted";
    }
  };

  const handleCreateRdv = () => {
    console.log('📅 Création RDV:', newRdv);

    if (!newRdv.client_id) {
      toast({
        title: "⚠️ Client requis",
        description: "Sélectionnez un client",
        variant: "destructive"
      });
      return;
    }

    if (!newRdv.service.trim()) {
      toast({
        title: "⚠️ Service requis",
        description: "Indiquez le type de service",
        variant: "destructive"
      });
      return;
    }

    // Simulation création (en production : API Supabase)
    toast({
      title: "✅ RDV créé !",
      description: `Rendez-vous le ${new Date(newRdv.date).toLocaleDateString('fr-FR')} à ${newRdv.heure}`
    });

    // Reset form
    setNewRdv({
      client_id: "",
      date: new Date().toISOString().split('T')[0],
      heure: "09:00",
      service: "",
      adresse: "",
      notes: ""
    });
    setIsModalOpen(false);
  };

  return (
    <div className="container mx-auto p-4 space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Calendar className="h-6 w-6 text-primary" />
            📅 Planning
          </h1>
          <p className="text-muted-foreground">
            Gestion des rendez-vous et planification
          </p>
        </div>
        <Button
          className="glow-primary"
          onClick={() => {
            console.log('🔘 Bouton Nouveau RDV cliqué');
            setIsModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4 mr-2" />
          Nouveau RDV
        </Button>
      </div>

      {/* Statistiques hebdomadaires */}
      <div className="grid grid-cols-2 gap-4">
        <StatCard
          title="RDV cette semaine"
          value={`${weekStats.totalRdv}`}
          icon="📅"
          trend={{ value: "+15%", isPositive: true }}
        />
        <StatCard
          title="CA estimé"
          value={`${weekStats.caEstime}€`}
          icon="💰"
          trend={{ value: "+8%", isPositive: true }}
        />
      </div>

      {/* Sélecteur de date */}
      <Card className="card-elegant">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            Planning du {new Date(selectedDate).toLocaleDateString('fr-FR', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-full p-2 rounded-lg border border-border bg-background text-foreground"
          />
        </CardContent>
      </Card>

      {/* Liste des rendez-vous */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">
            Rendez-vous du jour ({appointmentsToday.length})
          </h2>
          <Button variant="outline" size="sm">
            <Settings2 className="h-4 w-4 mr-2" />
            Filtrer
          </Button>
        </div>

        {appointmentsToday.map((appointment) => (
          <Card key={appointment.id} className={`card-elegant border-l-4 ${getPriorityColor(appointment.priority)}`}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="text-lg font-bold text-primary">
                    {appointment.time}
                  </div>
                  <Badge className={getStatusColor(appointment.status)}>
                    {appointment.status}
                  </Badge>
                  {appointment.priority === "urgent" && (
                    <Badge variant="destructive">🚨 Urgent</Badge>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-foreground font-medium">
                  <User className="h-4 w-4 text-primary" />
                  {appointment.client}
                </div>

                <div className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="h-4 w-4" />
                  {appointment.phone}
                </div>

                <div className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="h-4 w-4" />
                  {appointment.address}
                </div>

                <div className="bg-muted/50 rounded-lg p-2 mt-3">
                  <span className="text-sm text-muted-foreground">Service: </span>
                  <span className="text-sm font-medium text-foreground">
                    {appointment.service}
                  </span>
                </div>
              </div>

              <div className="flex gap-2 mt-4">
                <Button size="sm" className="flex-1">
                  ✅ Confirmer
                </Button>
                <Button size="sm" variant="outline" className="flex-1">
                  📞 Appeler
                </Button>
                <Button size="sm" variant="outline" className="flex-1">
                  🗺️ Itinéraire
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Actions rapides */}
      <Card className="card-elegant">
        <CardHeader>
          <CardTitle className="text-lg">⚡ Actions rapides</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" className="h-12">
              📋 Voir semaine
            </Button>
            <Button variant="outline" className="h-12">
              📊 Statistiques
            </Button>
            <Button variant="outline" className="h-12">
              🔄 Synchroniser
            </Button>
            <Button variant="outline" className="h-12">
              ⚙️ Paramètres
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Modal Nouveau RDV */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[9999] bg-black/80 flex items-center justify-center p-4">
          <Card className="w-full max-w-lg bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600 max-h-[90vh] overflow-y-auto">
            <CardHeader className="border-b border-slate-600">
              <div className="flex items-center justify-between">
                <CardTitle className="text-white flex items-center gap-2">
                  <Calendar size={20} className="text-blue-400" />
                  Nouveau rendez-vous
                </CardTitle>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsModalOpen(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X size={20} />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-6">
              {/* Client */}
              <div className="space-y-2">
                <Label className="text-slate-300">Client *</Label>
                <Select
                  value={newRdv.client_id}
                  onValueChange={(value) => {
                    console.log('📋 Client RDV sélectionné:', value);
                    const client = clients.find(c => c.id === value);
                    setNewRdv({
                      ...newRdv,
                      client_id: value,
                      adresse: client?.adresse || ""
                    });
                  }}
                >
                  <SelectTrigger className="bg-slate-700/50 border-slate-600 text-white">
                    <SelectValue placeholder="Sélectionner un client" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-600 max-h-64 overflow-y-auto">
                    {clients.length === 0 ? (
                      <div className="p-4 text-center text-slate-400">
                        Aucun client trouvé
                      </div>
                    ) : (
                      clients.map((client) => (
                        <SelectItem
                          key={client.id}
                          value={client.id}
                          className="text-white hover:bg-slate-700 cursor-pointer"
                        >
                          {client.nom} {client.prenom} - {client.telephone}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>

              {/* Date et Heure */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-slate-300">Date *</Label>
                  <Input
                    type="date"
                    value={newRdv.date}
                    onChange={(e) => setNewRdv({ ...newRdv, date: e.target.value })}
                    className="bg-slate-700/50 border-slate-600 text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-300">Heure *</Label>
                  <Input
                    type="time"
                    value={newRdv.heure}
                    onChange={(e) => setNewRdv({ ...newRdv, heure: e.target.value })}
                    className="bg-slate-700/50 border-slate-600 text-white"
                  />
                </div>
              </div>

              {/* Service */}
              <div className="space-y-2">
                <Label className="text-slate-300">Service *</Label>
                <Select
                  value={newRdv.service}
                  onValueChange={(value) => setNewRdv({ ...newRdv, service: value })}
                >
                  <SelectTrigger className="bg-slate-700/50 border-slate-600 text-white">
                    <SelectValue placeholder="Type de service" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-600">
                    <SelectItem value="diagnostic" className="text-white">Diagnostic commodo</SelectItem>
                    <SelectItem value="reparation" className="text-white">Réparation COM2000</SelectItem>
                    <SelectItem value="installation" className="text-white">Installation pièce</SelectItem>
                    <SelectItem value="suivi" className="text-white">Suivi client</SelectItem>
                    <SelectItem value="autre" className="text-white">Autre</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Adresse */}
              <div className="space-y-2">
                <Label className="text-slate-300">Adresse</Label>
                <Input
                  value={newRdv.adresse}
                  onChange={(e) => setNewRdv({ ...newRdv, adresse: e.target.value })}
                  placeholder="Adresse du rendez-vous"
                  className="bg-slate-700/50 border-slate-600 text-white"
                />
              </div>

              {/* Notes */}
              <div className="space-y-2">
                <Label className="text-slate-300">Notes</Label>
                <Textarea
                  value={newRdv.notes}
                  onChange={(e) => setNewRdv({ ...newRdv, notes: e.target.value })}
                  placeholder="Notes additionnelles..."
                  className="bg-slate-700/50 border-slate-600 text-white resize-none"
                  rows={3}
                />
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-4">
                <Button
                  variant="outline"
                  className="flex-1 border-slate-600 text-slate-300"
                  onClick={() => setIsModalOpen(false)}
                >
                  Annuler
                </Button>
                <Button
                  className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                  onClick={handleCreateRdv}
                >
                  <Plus size={16} className="mr-2" />
                  Créer RDV
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
});

Planning.displayName = 'Planning';

export default Planning;