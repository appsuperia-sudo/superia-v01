import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Clock } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils";

const regions = [
  "Bretagne", "Normandie", "Île-de-France", "Hauts-de-France", "Grand Est", 
  "Bourgogne-Franche-Comté", "Centre-Val de Loire", "Pays de la Loire", 
  "Nouvelle-Aquitaine", "Occitanie", "Auvergne-Rhône-Alpes", "Provence-Alpes-Côte d'Azur"
];

export interface AnnonceData {
  id?: number;
  title: string;
  price: number;
  region: string;
  dateCreated: Date;
  timeCreated: string;
  description: string;
  category: string;
  photos: number;
}

interface AnnonceFormProps {
  annonce?: AnnonceData;
  onSubmit: (data: AnnonceData) => void;
  onCancel: () => void;
}

export function AnnonceForm({ annonce, onSubmit, onCancel }: AnnonceFormProps) {
  const [formData, setFormData] = useState<AnnonceData>({
    title: annonce?.title || "✅ Commodo COM2000 Reconditionné et Garantie👍",
    price: annonce?.price || 170,
    region: annonce?.region || "",
    dateCreated: annonce?.dateCreated || new Date(),
    timeCreated: annonce?.timeCreated || "09:00",
    description: annonce?.description || "ÉLECTRO SERVICES 35 - Spécialiste en réparation et vente de commandes au volant PSA/Stellantis. Large stock disponible + de 200 références. Réparation en 1-2h, garantie 6 mois. Jusqu'à 80% d'économie vs neuf.",
    category: annonce?.category || "Auto/Moto",
    photos: annonce?.photos || 8,
    ...annonce
  });

  const calculateExpirationDate = (creationDate: Date) => {
    const expiration = new Date(creationDate);
    expiration.setDate(expiration.getDate() + 60);
    return expiration;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const handleInputChange = (field: keyof AnnonceData, value: AnnonceData[keyof AnnonceData]) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const expirationDate = calculateExpirationDate(formData.dateCreated);
  const daysRemaining = Math.ceil((expirationDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));

  return (
    <Card className="card-gradient">
      <CardHeader>
        <CardTitle className="text-xl">
          {annonce ? "Modifier l'annonce" : "Nouvelle annonce Leboncoin"}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="title">Titre de l'annonce</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => handleInputChange("title", e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="price">Prix (€)</Label>
              <Input
                id="price"
                type="number"
                value={formData.price}
                onChange={(e) => handleInputChange("price", Number(e.target.value))}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="region">Région</Label>
              <Select 
                value={formData.region} 
                onValueChange={(value) => handleInputChange("region", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner une région" />
                </SelectTrigger>
                <SelectContent>
                  {regions.map((region) => (
                    <SelectItem key={region} value={region}>
                      {region}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">Catégorie</Label>
              <Select 
                value={formData.category} 
                onValueChange={(value) => handleInputChange("category", value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Auto/Moto">Auto/Moto</SelectItem>
                  <SelectItem value="Électronique">Électronique</SelectItem>
                  <SelectItem value="Services">Services</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Date de création</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !formData.dateCreated && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {formData.dateCreated ? (
                      format(formData.dateCreated, "PPP", { locale: fr })
                    ) : (
                      <span>Sélectionner une date</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={formData.dateCreated}
                    onSelect={(date) => date && handleInputChange("dateCreated", date)}
                    initialFocus
                    className="p-3 pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label htmlFor="time">Heure de création</Label>
              <div className="relative">
                <Clock className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="time"
                  type="time"
                  value={formData.timeCreated}
                  onChange={(e) => handleInputChange("timeCreated", e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="photos">Nombre de photos</Label>
            <Input
              id="photos"
              type="number"
              min="1"
              max="20"
              value={formData.photos}
              onChange={(e) => handleInputChange("photos", Number(e.target.value))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleInputChange("description", e.target.value)}
              rows={4}
              className="resize-none"
            />
          </div>

          {/* Informations sur l'expiration */}
          <div className="bg-muted/30 rounded-lg p-4 space-y-2">
            <h4 className="font-medium text-sm">Informations de durée</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-muted-foreground">
              <div>
                <span className="font-medium">Date d'expiration:</span>
                <p>{format(expirationDate, "PPP", { locale: fr })}</p>
              </div>
              <div>
                <span className="font-medium">Jours restants:</span>
                <p className={daysRemaining < 7 ? "text-warning" : daysRemaining < 0 ? "text-destructive" : "text-success"}>
                  {daysRemaining > 0 ? `${daysRemaining} jours` : "Expirée"}
                </p>
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button type="submit" className="bg-gradient-primary hover:opacity-90">
              {annonce ? "Mettre à jour" : "Créer l'annonce"}
            </Button>
            <Button type="button" variant="outline" onClick={onCancel}>
              Annuler
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}