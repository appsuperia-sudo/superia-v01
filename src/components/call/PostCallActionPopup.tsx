/**
 * 📞 POST-CALL ACTION POPUP - Actions rapides après appel
 *
 * Popup simple avec boutons d'action basés sur transcription :
 * - Créer nouveau client
 * - Créer rendez-vous
 * - Préparer facture
 * - Envoyer SMS
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import type { CallTranscription } from '@/services/callTranscriptionService';
import { UserPlus, Calendar, FileText, MessageCircle, X } from 'lucide-react';

interface PostCallActionPopupProps {
  open: boolean;
  onClose: () => void;
  transcription: CallTranscription;
  clientId?: string;
  isNewClient: boolean;
}

export function PostCallActionPopup({
  open,
  onClose,
  transcription,
  clientId,
  isNewClient,
}: PostCallActionPopupProps) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [selectedActions, setSelectedActions] = useState<string[]>([]);

  const handleCreateClient = () => {
    // Naviguer vers création client avec numéro pré-rempli
    navigate('/clients?action=create&phone=' + encodeURIComponent(transcription.phoneNumber));
    onClose();
  };

  const handleCreateAppointment = () => {
    // Naviguer vers planning avec client pré-sélectionné
    const params = new URLSearchParams({
      action: 'create',
      phone: transcription.phoneNumber,
    });

    if (clientId) {
      params.append('clientId', clientId);
    }

    navigate('/planning?' + params.toString());
    onClose();
  };

  const handlePrepareInvoice = () => {
    // Naviguer vers factures avec client pré-sélectionné
    const params = new URLSearchParams({
      action: 'create',
      phone: transcription.phoneNumber,
    });

    if (clientId) {
      params.append('clientId', clientId);
    }

    navigate('/factures?' + params.toString());
    onClose();
  };

  const handleSendSMS = () => {
    // Naviguer vers SMS avec numéro pré-rempli
    navigate('/sms?phone=' + encodeURIComponent(transcription.phoneNumber));
    onClose();
  };

  const handleClose = () => {
    toast({
      title: '✅ Appel enregistré',
      description: 'Transcription sauvegardée. Vous pouvez la retrouver dans l\'historique client.',
    });
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-gradient-to-b from-slate-900 to-slate-800 border-slate-700">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-2xl font-bold text-white">
                📞 Appel terminé
              </DialogTitle>
              <DialogDescription className="text-slate-300 mt-2">
                {transcription.phoneNumber}
                {isNewClient && (
                  <Badge variant="outline" className="ml-3 border-green-500/30 text-green-400">
                    🆕 Nouveau client
                  </Badge>
                )}
              </DialogDescription>
            </div>
            <Button
              onClick={handleClose}
              variant="ghost"
              size="sm"
              className="text-slate-400 hover:text-slate-200"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </DialogHeader>

        <Separator className="bg-slate-700 my-4" />

        {/* Transcription */}
        <Card className="bg-slate-800/50 border-slate-600">
          <CardContent className="p-4">
            <h3 className="text-sm font-medium text-slate-400 mb-2">
              📝 Transcription de l'appel
            </h3>
            <div className="max-h-40 overflow-y-auto">
              <p className="text-slate-200 text-sm leading-relaxed">
                {transcription.fullTranscription || '(Aucune transcription disponible)'}
              </p>
            </div>
          </CardContent>
        </Card>

        <Separator className="bg-slate-700 my-4" />

        {/* Actions rapides */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-slate-400 mb-3">
            ⚡ Actions rapides
          </h3>

          {/* Nouveau client (si pas existant) */}
          {isNewClient && (
            <Button
              onClick={handleCreateClient}
              className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white h-16"
            >
              <UserPlus className="mr-3 h-5 w-5" />
              <div className="flex flex-col items-start">
                <span className="font-medium">Créer fiche client</span>
                <span className="text-xs opacity-80">Enregistrer les informations du nouveau client</span>
              </div>
            </Button>
          )}

          {/* Créer RDV */}
          <Button
            onClick={handleCreateAppointment}
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white h-16"
          >
            <Calendar className="mr-3 h-5 w-5" />
            <div className="flex flex-col items-start">
              <span className="font-medium">Créer rendez-vous</span>
              <span className="text-xs opacity-80">Planifier intervention ou diagnostic</span>
            </div>
          </Button>

          {/* Préparer facture */}
          <Button
            onClick={handlePrepareInvoice}
            className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white h-16"
          >
            <FileText className="mr-3 h-5 w-5" />
            <div className="flex flex-col items-start">
              <span className="font-medium">Préparer facture</span>
              <span className="text-xs opacity-80">Créer devis ou facture pour cette intervention</span>
            </div>
          </Button>

          {/* Envoyer SMS */}
          <Button
            onClick={handleSendSMS}
            className="w-full bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white h-16"
          >
            <MessageCircle className="mr-3 h-5 w-5" />
            <div className="flex flex-col items-start">
              <span className="font-medium">Envoyer SMS</span>
              <span className="text-xs opacity-80">Confirmer ou envoyer informations au client</span>
            </div>
          </Button>
        </div>

        <Separator className="bg-slate-700 my-4" />

        {/* Bouton Fermer */}
        <Button
          onClick={handleClose}
          variant="outline"
          className="w-full border-slate-600 text-slate-300 hover:bg-slate-700"
        >
          Fermer (sans action)
        </Button>
      </DialogContent>
    </Dialog>
  );
}
