/**
 * POPUP SMS INTELLIGENT
 * - Affiche SMS reçu + analyse IA
 * - Proposition de réponse éditable
 * - Envoi avec apprentissage
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  MessageSquare,
  Send,
  X,
  AlertTriangle,
  Clock,
  User,
  Sparkles,
  Edit3,
} from 'lucide-react';
import { smartSMSService, type IncomingSMS, type SMSAnalysis } from '@/services/smartSMSService';
import { toast } from 'sonner';

export function SmartSMSPopup() {
  const [isVisible, setIsVisible] = useState(false);
  const [currentSMS, setCurrentSMS] = useState<IncomingSMS | null>(null);
  const [analysis, setAnalysis] = useState<SMSAnalysis | null>(null);
  const [responseText, setResponseText] = useState('');
  const [isModified, setIsModified] = useState(false);
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    // Initialiser service
    smartSMSService.initialize({
      onSMSReceived: handleSMSReceived,
    });
  }, []);

  const handleSMSReceived = (sms: IncomingSMS, smsAnalysis: SMSAnalysis) => {
    console.log('📩 Popup SMS - nouveau message:', sms);

    setCurrentSMS(sms);
    setAnalysis(smsAnalysis);
    setResponseText(smsAnalysis.suggestedResponse);
    setIsModified(false);
    setIsVisible(true);

    // Notification sonore si urgence
    if (smsAnalysis.urgency === 'critical') {
      toast.error('🚨 SMS URGENT reçu !', {
        description: `${sms.clientName || sms.phoneNumber}`,
      });
    }
  };

  const handleResponseChange = (value: string) => {
    setResponseText(value);
    setIsModified(value !== analysis?.suggestedResponse);
  };

  const handleSend = async () => {
    if (!currentSMS || !analysis) return;

    try {
      setIsSending(true);

      // Enregistrer modification si utilisateur a changé la réponse
      if (isModified) {
        await smartSMSService.recordUserModification(
          currentSMS.id,
          analysis.suggestedResponse,
          responseText,
          analysis.intent,
          currentSMS.phoneNumber,
          true // accepté
        );

        toast.success('📚 Réponse modifiée enregistrée pour apprentissage');
      }

      // Envoyer SMS
      const success = await smartSMSService.sendSMS(currentSMS.phoneNumber, responseText);

      if (success) {
        toast.success('✅ SMS envoyé');
        setIsVisible(false);
      } else {
        toast.error('❌ Erreur envoi SMS');
      }

    } catch (error) {
      console.error('Erreur envoi:', error);
      toast.error('Erreur lors de l\'envoi');
    } finally {
      setIsSending(false);
    }
  };

  const handleReject = async () => {
    if (!currentSMS || !analysis) return;

    // Enregistrer rejet pour apprentissage
    await smartSMSService.recordUserModification(
      currentSMS.id,
      analysis.suggestedResponse,
      '',
      analysis.intent,
      currentSMS.phoneNumber,
      false // rejeté
    );

    toast.info('Réponse ignorée');
    setIsVisible(false);
  };

  const handleDismiss = () => {
    setIsVisible(false);
  };

  if (!isVisible || !currentSMS || !analysis) return null;

  const urgencyColors = {
    critical: 'bg-red-500 text-white',
    high: 'bg-orange-500 text-white',
    medium: 'bg-yellow-500 text-black',
    low: 'bg-green-500 text-white',
  };

  const intentLabels: Record<string, string> = {
    demande_devis: 'Demande devis',
    urgence: 'URGENCE',
    rdv: 'Rendez-vous',
    question_technique: 'Question technique',
    annulation: 'Annulation',
    autre: 'Autre',
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl bg-zinc-900 border-zinc-800 shadow-2xl">
        <CardHeader className="border-b border-zinc-800">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <CardTitle className="text-2xl flex items-center gap-3">
                <MessageSquare className="w-6 h-6 text-blue-500" />
                SMS Intelligent Reçu
                <Sparkles className="w-5 h-5 text-yellow-500" />
              </CardTitle>

              <div className="flex items-center gap-2 mt-3">
                <Badge className={urgencyColors[analysis.urgency]}>
                  {analysis.urgency === 'critical' && <AlertTriangle className="w-4 h-4 mr-1" />}
                  {analysis.urgency.toUpperCase()}
                </Badge>

                <Badge variant="outline" className="border-blue-500 text-blue-400">
                  {intentLabels[analysis.intent]}
                </Badge>

                {analysis.context.isNewClient && (
                  <Badge variant="outline" className="border-green-500 text-green-400">
                    🆕 Nouveau client
                  </Badge>
                )}

                {analysis.context.hasActiveIntervention && (
                  <Badge variant="outline" className="border-purple-500 text-purple-400">
                    Intervention en cours
                  </Badge>
                )}
              </div>
            </div>

            <Button variant="ghost" size="icon" onClick={handleDismiss}>
              <X className="w-5 h-5" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 pt-6">
          {/* Message reçu */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-zinc-400">
              <User className="w-4 h-4" />
              <span className="font-semibold text-white">
                {currentSMS.clientName || currentSMS.phoneNumber}
              </span>
              <Clock className="w-3 h-3 ml-2" />
              <span>{currentSMS.timestamp.toLocaleTimeString('fr-FR')}</span>
            </div>

            <div className="bg-zinc-800 rounded-lg p-4 border border-zinc-700">
              <p className="text-white whitespace-pre-wrap">{currentSMS.message}</p>
            </div>
          </div>

          {/* Réponse suggérée */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-zinc-300 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-yellow-500" />
                Réponse suggérée par IA
                {isModified && (
                  <Badge variant="outline" className="border-purple-500 text-purple-400">
                    <Edit3 className="w-3 h-3 mr-1" />
                    Modifiée
                  </Badge>
                )}
              </label>

              <span className="text-xs text-zinc-500">
                {responseText.length} / 160 caractères
              </span>
            </div>

            <Textarea
              value={responseText}
              onChange={(e) => handleResponseChange(e.target.value)}
              className="min-h-[120px] bg-zinc-800 border-zinc-700 text-white resize-none"
              placeholder="Modifier la réponse si nécessaire..."
              maxLength={160}
            />

            {isModified && (
              <p className="text-xs text-purple-400 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                Cette modification sera enregistrée pour améliorer les futures réponses
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3">
            <Button
              onClick={handleSend}
              disabled={isSending || !responseText.trim()}
              className="flex-1 bg-green-600 hover:bg-green-700"
            >
              <Send className="w-4 h-4 mr-2" />
              {isSending ? 'Envoi...' : 'Envoyer SMS'}
            </Button>

            <Button
              variant="outline"
              onClick={handleReject}
              className="border-zinc-700 hover:bg-zinc-800"
            >
              Ignorer
            </Button>

            <Button
              variant="ghost"
              onClick={handleDismiss}
              className="text-zinc-400 hover:text-white"
            >
              Plus tard
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
