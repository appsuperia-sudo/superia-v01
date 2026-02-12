import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Calendar, Clock } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import type { Client } from "@/services/clientService";

interface AppointmentModalProps {
  client: Client;
  open: boolean;
  onClose: () => void;
}

export const AppointmentModal = ({ client, open, onClose }: AppointmentModalProps) => {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState("");
  const { toast } = useToast();

  const handleSave = () => {
    if (!date || !time) {
      toast({
        title: "⚠️ Informations manquantes",
        description: "Veuillez renseigner la date et l'heure du rendez-vous",
        variant: "destructive"
      });
      return;
    }

    // Simulation sauvegarde (à remplacer par vraie API)
    console.log('📅 Rendez-vous créé:', { client: client.nom, date, time, notes });

    toast({
      title: "✅ Rendez-vous créé !",
      description: `Rendez-vous avec ${client.nom} le ${new Date(date).toLocaleDateString('fr-FR')} à ${time}`,
    });

    // Reset et fermeture
    setDate("");
    setTime("");
    setNotes("");
    onClose();
  };

  if (!client) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md bg-gradient-to-br from-slate-900 to-slate-800 border-slate-600">
        <DialogHeader>
          <DialogTitle className="text-xl text-white flex items-center gap-2">
            📅 Planifier un rendez-vous
          </DialogTitle>
          <p className="text-sm text-slate-400 mt-1">
            Client: <span className="text-white font-medium">{client.nom}</span>
          </p>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          {/* Date */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
              <Calendar size={14} />
              Date du rendez-vous
            </label>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="bg-slate-700/50 border-slate-600 text-white"
            />
          </div>

          {/* Heure */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
              <Clock size={14} />
              Heure
            </label>
            <Input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="bg-slate-700/50 border-slate-600 text-white"
            />
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300">
              Notes (optionnel)
            </label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Objet du rendez-vous, rappels..."
              className="bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-400 resize-none"
              rows={3}
            />
          </div>

          {/* Info contact */}
          <div className="bg-slate-700/30 rounded-lg p-3 border border-slate-600">
            <p className="text-xs text-slate-400 mb-1">Contact client</p>
            <p className="text-sm text-white">📞 {client.telephone}</p>
            {client.email && (
              <p className="text-sm text-white">📧 {client.email}</p>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-4">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-700"
            >
              Annuler
            </Button>
            <Button
              onClick={handleSave}
              className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white"
            >
              Créer le rendez-vous
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
