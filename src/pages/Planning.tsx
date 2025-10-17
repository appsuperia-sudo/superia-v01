import { useState } from "react";
import { Calendar, Clock, Plus, MapPin, User, Phone, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/ui/stat-card";
import { useToast } from "@/hooks/use-toast";

const Planning = () => {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const { toast } = useToast();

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
            console.log('📅 Nouveau RDV - Feature à venir');
            toast({
              title: "📅 Nouveau rendez-vous",
              description: "Fonctionnalité en cours de développement. Bientôt disponible !",
            });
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
    </div>
  );
};

export default Planning;