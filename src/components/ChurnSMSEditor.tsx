/**
 * 📝 Churn SMS Editor - Édition SMS personnalisés avant envoi
 * Permet de modifier le message généré par l'IA
 */

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MessageSquare, Send, X, Sparkles } from 'lucide-react';
import { ChurnPrediction } from '@/types/churn';
import { Badge } from '@/components/ui/badge';

interface ChurnSMSEditorProps {
  prediction: ChurnPrediction | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSendSMS: (clientId: string, clientName: string, phoneNumber: string, message: string) => Promise<void>;
}

export function ChurnSMSEditor({
  prediction,
  open,
  onOpenChange,
  onSendSMS,
}: ChurnSMSEditorProps) {
  const [message, setMessage] = useState('');
  const [clientName, setClientName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isSending, setIsSending] = useState(false);

  // Initialiser les valeurs quand prediction change
  React.useEffect(() => {
    if (prediction && open) {
      setMessage(prediction.personalized_message || '');
      setClientName(prediction.client?.nom || '');
      setPhoneNumber(prediction.client?.telephone || '');
    }
  }, [prediction, open]);

  const handleSend = async () => {
    if (!prediction || !message.trim()) return;

    setIsSending(true);
    try {
      await onSendSMS(
        prediction.client_id,
        clientName,
        phoneNumber,
        message
      );
      onOpenChange(false);
    } catch (error) {
      console.error('Erreur envoi SMS:', error);
    } finally {
      setIsSending(false);
    }
  };

  const characterCount = message.length;
  const smsCount = Math.ceil(characterCount / 160);

  if (!prediction) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] bg-slate-800 border-slate-700">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-purple-400" />
            Éditer & Envoyer SMS
          </DialogTitle>
          <DialogDescription className="text-slate-300">
            Message personnalisé pour {prediction.client?.nom}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Infos client */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="clientName" className="text-slate-300">
                Nom du client
              </Label>
              <Input
                id="clientName"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="bg-slate-700 border-slate-600 text-white"
                placeholder="Nom complet"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phoneNumber" className="text-slate-300">
                Téléphone
              </Label>
              <Input
                id="phoneNumber"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="bg-slate-700 border-slate-600 text-white"
                placeholder="+33612345678"
              />
            </div>
          </div>

          {/* Niveau de risque */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-400">Niveau de risque:</span>
            <Badge
              className={
                prediction.risk_level === 'critical'
                  ? 'bg-red-500 animate-pulse'
                  : prediction.risk_level === 'high'
                  ? 'bg-orange-500'
                  : 'bg-yellow-500'
              }
            >
              {prediction.risk_level === 'critical'
                ? 'Critique'
                : prediction.risk_level === 'high'
                ? 'Élevé'
                : 'Moyen'}{' '}
              {prediction.churn_risk}%
            </Badge>
            <span className="text-xs text-slate-400">
              • {prediction.days_since_last_intervention}j sans intervention
            </span>
          </div>

          {/* Message IA généré */}
          {prediction.personalized_message && (
            <div className="p-3 bg-purple-500/10 border border-purple-500/30 rounded-lg">
              <p className="text-xs text-purple-400 mb-1 flex items-center gap-1">
                <Sparkles className="h-3 w-3" />
                Message généré par IA (modifiable)
              </p>
              <p className="text-sm text-slate-300 italic">
                "{prediction.personalized_message}"
              </p>
            </div>
          )}

          {/* Éditeur message */}
          <div className="space-y-2">
            <Label htmlFor="message" className="text-slate-300">
              Message SMS personnalisé
            </Label>
            <Textarea
              id="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="bg-slate-700 border-slate-600 text-white min-h-[150px]"
              placeholder="Rédigez votre message personnalisé..."
            />
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>
                {characterCount} caractères • {smsCount} SMS
              </span>
              {characterCount > 160 && (
                <span className="text-orange-400">
                  ⚠️ Plus de 160 caractères = multi-SMS
                </span>
              )}
            </div>
          </div>

          {/* Variables disponibles */}
          <div className="p-3 bg-slate-700/50 border border-slate-600 rounded-lg">
            <p className="text-xs text-slate-400 mb-2">💡 Variables disponibles:</p>
            <div className="grid grid-cols-2 gap-2 text-xs text-slate-300">
              <code>{'{nom}'} → {clientName}</code>
              <code>{'{telephone}'} → {phoneNumber}</code>
              <code>
                {'{ca_total}'} → {prediction.lifetime_value}€
              </code>
              <code>
                {'{interventions}'} → {prediction.client?.nombre_interventions || 0}
              </code>
            </div>
          </div>

          {/* Actions recommandées context */}
          {prediction.recommended_actions && prediction.recommended_actions.length > 0 && (
            <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
              <p className="text-xs text-blue-400 mb-1">⚡ Actions recommandées:</p>
              <ul className="text-xs text-slate-300 space-y-1">
                {prediction.recommended_actions.slice(0, 3).map((action, idx) => (
                  <li key={idx}>• {action}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <DialogFooter className="flex gap-2">
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="text-slate-300 hover:text-white"
            disabled={isSending}
          >
            <X className="h-4 w-4 mr-2" />
            Annuler
          </Button>
          <Button
            onClick={handleSend}
            disabled={!message.trim() || !phoneNumber || isSending}
            className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
          >
            {isSending ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                Envoi...
              </>
            ) : (
              <>
                <Send className="h-4 w-4 mr-2" />
                Envoyer SMS
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Export pour utilisation
import React from 'react';
export default ChurnSMSEditor;
