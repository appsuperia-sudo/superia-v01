import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/ui/stat-card";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { AnnonceForm, AnnonceData } from "@/components/annonces/AnnonceForm";
import { Plus, Eye, Edit, Trash2, BarChart3, MessageSquare, Calendar, Star, Clock } from "lucide-react";
import { useState } from "react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

const regions = [
  "Bretagne", "Normandie", "Île-de-France", "Hauts-de-France", "Grand Est", 
  "Bourgogne-Franche-Comté", "Centre-Val de Loire", "Pays de la Loire", 
  "Nouvelle-Aquitaine", "Occitanie", "Auvergne-Rhône-Alpes", "Provence-Alpes-Côte d'Azur"
];

const getRandomDateTime = () => {
  const date = new Date(2024, 0, Math.floor(Math.random() * 30) + 1);
  const hours = Math.floor(Math.random() * 12) + 8; // 8h-19h
  const minutes = Math.floor(Math.random() * 60);
  date.setHours(hours, minutes);
  return date;
};

const calculateExpirationDate = (creationDate: Date) => {
  const expiration = new Date(creationDate);
  expiration.setDate(expiration.getDate() + 60);
  return expiration;
};

const getAnnonceStatus = (creationDate: Date) => {
  const expiration = calculateExpirationDate(creationDate);
  const now = new Date();
  const daysRemaining = Math.ceil((expiration.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  
  if (daysRemaining < 0) return "expired";
  if (daysRemaining < 7) return "expiring";
  return "active";
};

const initialAnnonces = regions.map((region, index) => {
  const dateCreated = getRandomDateTime();
  return {
    id: index + 1,
    title: "✅ Commodo COM2000 Reconditionné et Garantie👍",
    price: 170,
    category: "Auto/Moto",
    status: getAnnonceStatus(dateCreated),
    views: Math.floor(Math.random() * 100) + 20,
    messages: Math.floor(Math.random() * 15) + 2,
    dateCreated,
    timeCreated: format(dateCreated, "HH:mm"),
    description: "ÉLECTRO SERVICES 35 - Spécialiste en réparation et vente de commandes au volant PSA/Stellantis. Large stock disponible + de 200 références. Réparation en 1-2h, garantie 6 mois. Jusqu'à 80% d'économie vs neuf.",
    photos: 8,
    region: region
  };
});

const getStatusBadge = (status: string) => {
  switch (status) {
    case "active":
      return <Badge className="bg-success/20 text-success border-success/30">Actif</Badge>;
    case "expiring":
      return <Badge className="bg-warning/20 text-warning border-warning/30">Expire bientôt</Badge>;
    case "expired":
      return <Badge className="bg-destructive/20 text-destructive border-destructive/30">Expirée</Badge>;
    case "vendu":
      return <Badge className="bg-primary/20 text-primary border-primary/30">Vendu</Badge>;
    case "pause":
      return <Badge className="bg-muted/20 text-muted-foreground border-muted/30">En pause</Badge>;
    default:
      return <Badge variant="secondary">Inconnu</Badge>;
  }
};

export default function Annonces() {
  const [selectedFilter, setSelectedFilter] = useState("all");
  const [annonces, setAnnonces] = useState(initialAnnonces);
  const [editingAnnonce, setEditingAnnonce] = useState<typeof initialAnnonces[0] | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const stats = [
    {
      title: "Annonces actives",
      value: annonces.filter(a => a.status === "active").length.toString(),
      icon: <Eye className="h-6 w-6" />,
      trend: { value: "Toutes les régions", isPositive: true }
    },
    {
      title: "Vues totales",
      value: annonces.reduce((sum, annonce) => sum + annonce.views, 0).toLocaleString(),
      icon: <BarChart3 className="h-6 w-6" />,
      trend: { value: "+15% ce mois", isPositive: true }
    },
    {
      title: "Messages reçus",
      value: annonces.reduce((sum, annonce) => sum + annonce.messages, 0).toString(),
      icon: <MessageSquare className="h-6 w-6" />,
      trend: { value: "+8 cette semaine", isPositive: true }
    },
    {
      title: "Taux de conversion",
      value: "23%",
      icon: <Star className="h-6 w-6" />,
      trend: { value: "+3% ce mois", isPositive: true }
    }
  ];

  const handleCreateAnnonce = (data: AnnonceData) => {
    const newAnnonce = {
      ...data,
      id: annonces.length + 1,
      status: getAnnonceStatus(data.dateCreated),
      views: 0,
      messages: 0
    };
    setAnnonces([...annonces, newAnnonce]);
    setIsFormOpen(false);
  };

  const handleEditAnnonce = (data: AnnonceData) => {
    setAnnonces(prev => prev.map(annonce => 
      annonce.id === editingAnnonce?.id 
        ? { ...data, id: annonce.id, status: getAnnonceStatus(data.dateCreated), views: annonce.views, messages: annonce.messages }
        : annonce
    ));
    setEditingAnnonce(null);
    setIsFormOpen(false);
  };

  const handleDeleteAnnonce = (id: number) => {
    setAnnonces(prev => prev.filter(annonce => annonce.id !== id));
  };

  const filteredAnnonces = annonces.filter(annonce => {
    if (selectedFilter === "all") return true;
    return annonce.status === selectedFilter;
  });

  return (
    <div className="p-4 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Gestion Annonces Leboncoin</h1>
          <p className="text-muted-foreground">Gérez vos annonces de réparation en ligne</p>
        </div>
        <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
          <DialogTrigger asChild>
            <Button 
              className="bg-gradient-primary hover:opacity-90 transition-opacity"
              onClick={() => {
                setEditingAnnonce(null);
                setIsFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4 mr-2" />
              Nouvelle annonce
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <AnnonceForm
              annonce={editingAnnonce || undefined}
              onSubmit={editingAnnonce ? handleEditAnnonce : handleCreateAnnonce}
              onCancel={() => {
                setIsFormOpen(false);
                setEditingAnnonce(null);
              }}
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, index) => (
          <StatCard key={index} {...stat} />
        ))}
      </div>

      {/* Filters */}
      <Card className="card-gradient">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Filtres</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            <Button
              variant={selectedFilter === "all" ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedFilter("all")}
            >
              Toutes ({annonces.length})
            </Button>
            <Button
              variant={selectedFilter === "active" ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedFilter("active")}
            >
              Actives ({annonces.filter(a => a.status === "active").length})
            </Button>
            <Button
              variant={selectedFilter === "expiring" ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedFilter("expiring")}
            >
              Expirent bientôt ({annonces.filter(a => a.status === "expiring").length})
            </Button>
            <Button
              variant={selectedFilter === "expired" ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedFilter("expired")}
            >
              Expirées ({annonces.filter(a => a.status === "expired").length})
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Annonces List */}
      <div className="space-y-4">
        {filteredAnnonces.map((annonce) => (
          <Card key={annonce.id} className="card-gradient animate-fade-in">
            <CardContent className="p-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="text-lg font-semibold text-foreground">{annonce.title}</h3>
                    {getStatusBadge(annonce.status)}
                  </div>
                  
                  <p className="text-muted-foreground text-sm mb-3 line-clamp-2">
                    {annonce.description}
                  </p>
                  
                  <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Eye className="h-4 w-4" />
                      {annonce.views} vues
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageSquare className="h-4 w-4" />
                      {annonce.messages} messages
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      {format(annonce.dateCreated, "dd/MM/yyyy", { locale: fr })}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      {annonce.timeCreated}
                    </span>
                    <Badge variant="secondary">{annonce.category}</Badge>
                    <Badge variant="outline">{annonce.region}</Badge>
                    <span className="text-xs">
                      Expire: {format(calculateExpirationDate(annonce.dateCreated), "dd/MM/yyyy", { locale: fr })}
                    </span>
                  </div>
                </div>
                
                <div className="flex flex-col lg:items-end gap-3">
                  <div className="text-2xl font-bold text-primary">
                    {annonce.price}€
                  </div>
                  
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" title="Voir l'annonce">
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Dialog open={isFormOpen && editingAnnonce?.id === annonce.id} onOpenChange={(open) => {
                      if (!open) {
                        setEditingAnnonce(null);
                        setIsFormOpen(false);
                      }
                    }}>
                      <DialogTrigger asChild>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          title="Modifier l'annonce"
                          onClick={() => {
                            setEditingAnnonce(annonce);
                            setIsFormOpen(true);
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                        <AnnonceForm
                          annonce={editingAnnonce || undefined}
                          onSubmit={handleEditAnnonce}
                          onCancel={() => {
                            setIsFormOpen(false);
                            setEditingAnnonce(null);
                          }}
                        />
                      </DialogContent>
                    </Dialog>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="text-destructive hover:text-destructive"
                      title="Supprimer l'annonce"
                      onClick={() => handleDeleteAnnonce(annonce.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <Card className="card-gradient">
        <CardHeader>
          <CardTitle className="text-lg">Actions rapides</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Button variant="outline" className="h-auto py-4 flex-col gap-2">
              <Plus className="h-5 w-5" />
              <span className="text-sm">Dupliquer une annonce</span>
            </Button>
            <Button variant="outline" className="h-auto py-4 flex-col gap-2">
              <BarChart3 className="h-5 w-5" />
              <span className="text-sm">Statistiques détaillées</span>
            </Button>
            <Button variant="outline" className="h-auto py-4 flex-col gap-2">
              <MessageSquare className="h-5 w-5" />
              <span className="text-sm">Messages en attente</span>
            </Button>
            <Button variant="outline" className="h-auto py-4 flex-col gap-2">
              <Edit className="h-5 w-5" />
              <span className="text-sm">Modifier en lot</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}