import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCreateClient, useUpdateClient } from "@/hooks/useClients";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import type { Client } from "@/services/clientService";

const clientSchema = z.object({
  nom: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),
  prenom: z.string().optional(),
  telephone: z.string().min(10, "Téléphone invalide"),
  email: z.string().email("Email invalide").optional().or(z.literal("")),
  statut: z.enum(["commun", "interessant", "vip", "negatif"]),
  adresse_rue: z.string().optional(),
  adresse_ville: z.string().optional(),
  adresse_code_postal: z.string().optional(),
  vehicule_marque: z.string().optional(),
  vehicule_modele: z.string().optional(),
  vehicule_annee: z.number().int().min(1900).max(2100).optional().nullable(),
  notes: z.string().optional()
});

type ClientFormData = z.infer<typeof clientSchema>;

interface ClientFormModalProps {
  open: boolean;
  onClose: () => void;
  client?: Partial<Client> | null;
  mode?: "create" | "edit";
}

export const ClientFormModal = ({ open, onClose, client, mode = "create" }: ClientFormModalProps) => {
  const { toast } = useToast();
  const createMutation = useCreateClient();
  const updateMutation = useUpdateClient();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting }
  } = useForm<ClientFormData>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      nom: "",
      prenom: "",
      telephone: "",
      email: "",
      statut: "commun",
      adresse_rue: "",
      adresse_ville: "",
      adresse_code_postal: "",
      vehicule_marque: "",
      vehicule_modele: "",
      vehicule_annee: null,
      notes: ""
    }
  });

  // Remplir le formulaire en mode édition
  useEffect(() => {
    if (mode === "edit" && client) {
      console.log('🔄 ClientFormModal - Mode édition, chargement données:', client);
      setValue("nom", client.nom || "");
      setValue("prenom", client.prenom || "");
      setValue("telephone", client.telephone || "");
      setValue("email", client.email || "");
      setValue("statut", client.statut || "commun");
      setValue("adresse_rue", client.adresse_rue || "");
      setValue("adresse_ville", client.adresse_ville || "");
      setValue("adresse_code_postal", client.adresse_code_postal || "");
      setValue("vehicule_marque", client.vehicule_marque || "");
      setValue("vehicule_modele", client.vehicule_modele || "");
      setValue("vehicule_annee", client.vehicule_annee || null);
      setValue("notes", client.notes || "");
    }
  }, [mode, client, setValue]);

  const onSubmit = async (data: ClientFormData) => {
    console.log('📝 ClientFormModal - Soumission formulaire:', { mode, data });

    try {
      if (mode === "edit" && client?.id) {
        // Mode édition
        await updateMutation.mutateAsync({
          id: client.id,
          data: {
            ...data,
            email: data.email || undefined,
            vehicule_annee: data.vehicule_annee || undefined
          }
        });

        toast({
          title: "✅ Client modifié",
          description: `${data.nom} a été mis à jour avec succès`,
        });
      } else {
        // Mode création
        await createMutation.mutateAsync({
          ...data,
          email: data.email || undefined,
          vehicule_annee: data.vehicule_annee || undefined
        });

        toast({
          title: "✅ Client créé",
          description: `${data.nom} a été ajouté avec succès`,
        });
      }

      reset();
      onClose();
    } catch (error) {
      console.error('❌ Erreur sauvegarde client:', error);
      toast({
        title: "❌ Erreur",
        description: `Impossible de ${mode === "edit" ? "modifier" : "créer"} le client`,
        variant: "destructive"
      });
    }
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-gradient-to-br from-slate-900 to-slate-800 border-slate-600">
        <DialogHeader>
          <DialogTitle className="text-2xl text-white">
            {mode === "edit" ? "✏️ Modifier le client" : "➕ Nouveau client"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Informations personnelles */}
          <div className="space-y-4 bg-slate-800/50 p-4 rounded-xl border border-slate-600">
            <h3 className="text-lg font-semibold text-white">👤 Informations personnelles</h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="prenom" className="text-slate-300">Prénom</Label>
                <Input
                  id="prenom"
                  {...register("prenom")}
                  className="bg-slate-700 border-slate-600 text-white"
                  placeholder="Jean"
                />
                {errors.prenom && (
                  <p className="text-red-400 text-xs">{errors.prenom.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="nom" className="text-slate-300">Nom *</Label>
                <Input
                  id="nom"
                  {...register("nom")}
                  className="bg-slate-700 border-slate-600 text-white"
                  placeholder="Dupont"
                />
                {errors.nom && (
                  <p className="text-red-400 text-xs">{errors.nom.message}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="telephone" className="text-slate-300">Téléphone *</Label>
                <Input
                  id="telephone"
                  {...register("telephone")}
                  className="bg-slate-700 border-slate-600 text-white"
                  placeholder="0612345678"
                />
                {errors.telephone && (
                  <p className="text-red-400 text-xs">{errors.telephone.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-slate-300">Email</Label>
                <Input
                  id="email"
                  type="email"
                  {...register("email")}
                  className="bg-slate-700 border-slate-600 text-white"
                  placeholder="jean.dupont@email.com"
                />
                {errors.email && (
                  <p className="text-red-400 text-xs">{errors.email.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="statut" className="text-slate-300">Statut</Label>
              <Select
                defaultValue="commun"
                onValueChange={(value) => setValue("statut", value as any)}
              >
                <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                  <SelectValue placeholder="Sélectionner un statut" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-600">
                  <SelectItem value="commun">👤 Commun</SelectItem>
                  <SelectItem value="interessant">⭐ Intéressant</SelectItem>
                  <SelectItem value="vip">👑 VIP</SelectItem>
                  <SelectItem value="negatif">⛔ Négatif</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Adresse */}
          <div className="space-y-4 bg-slate-800/50 p-4 rounded-xl border border-slate-600">
            <h3 className="text-lg font-semibold text-white">📍 Adresse</h3>

            <div className="space-y-2">
              <Label htmlFor="adresse_rue" className="text-slate-300">Rue</Label>
              <Input
                id="adresse_rue"
                {...register("adresse_rue")}
                className="bg-slate-700 border-slate-600 text-white"
                placeholder="123 Rue de la Paix"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="adresse_code_postal" className="text-slate-300">Code postal</Label>
                <Input
                  id="adresse_code_postal"
                  {...register("adresse_code_postal")}
                  className="bg-slate-700 border-slate-600 text-white"
                  placeholder="75001"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="adresse_ville" className="text-slate-300">Ville</Label>
                <Input
                  id="adresse_ville"
                  {...register("adresse_ville")}
                  className="bg-slate-700 border-slate-600 text-white"
                  placeholder="Paris"
                />
              </div>
            </div>
          </div>

          {/* Véhicule */}
          <div className="space-y-4 bg-slate-800/50 p-4 rounded-xl border border-slate-600">
            <h3 className="text-lg font-semibold text-white">🚗 Véhicule</h3>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="vehicule_marque" className="text-slate-300">Marque</Label>
                <Input
                  id="vehicule_marque"
                  {...register("vehicule_marque")}
                  className="bg-slate-700 border-slate-600 text-white"
                  placeholder="Peugeot"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="vehicule_modele" className="text-slate-300">Modèle</Label>
                <Input
                  id="vehicule_modele"
                  {...register("vehicule_modele")}
                  className="bg-slate-700 border-slate-600 text-white"
                  placeholder="308"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="vehicule_annee" className="text-slate-300">Année</Label>
                <Input
                  id="vehicule_annee"
                  type="number"
                  {...register("vehicule_annee", {
                    setValueAs: (v) => v === "" ? null : parseInt(v, 10)
                  })}
                  className="bg-slate-700 border-slate-600 text-white"
                  placeholder="2020"
                />
                {errors.vehicule_annee && (
                  <p className="text-red-400 text-xs">{errors.vehicule_annee.message}</p>
                )}
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-4 bg-slate-800/50 p-4 rounded-xl border border-slate-600">
            <h3 className="text-lg font-semibold text-white">📝 Notes</h3>
            <Textarea
              id="notes"
              {...register("notes")}
              className="bg-slate-700 border-slate-600 text-white min-h-[100px]"
              placeholder="Notes complémentaires sur le client..."
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              className="border-slate-600 text-slate-300 hover:bg-slate-700"
            >
              Annuler
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Enregistrement...
                </>
              ) : (
                mode === "edit" ? "💾 Enregistrer" : "➕ Créer"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
