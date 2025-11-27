/**
 * POPUP SMS INTELLIGENT - OPTIMISÉ
 * Interface simplifiée et réactive
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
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
  ThumbsUp,
} from 'lucide-react';
import { smartSMSService, type IncomingSMS, type SMSAnalysis } from '@/services/smartSMSService';
import { notificationService } from '@/services/notificationService';
import { format } from 'date-fns';

export function SmartSMSPopup() {
  const [isVisible, setIsVisible] = useState(false);
  const [currentSMS, setCurrentSMS] = useState<IncomingSMS | null>(null);
  const [analysis, setAnalysis] = useState<SMSAnalysis | null>(null);
  const [responseText, setResponseText] = useState('');
  const [isModified, setIsModified] = useState(false);
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    smartSMSService.initialize({
      onSMSReceived: handleSMSReceived,
    });
  }, []);

  const handleSMSReceived = useCallback((sms: IncomingSMS, smsAnalysis: SMSAnalysis) => {
    console.log('📩 Popup SMS - nouveau message:', sms);

    setCurrentSMS(sms);
    setAnalysis(smsAnalysis);
    setResponseText(smsAnalysis.suggestedResponse);
    setIsModified(false);
    setIsVisible(true);

    if (smsAnalysis.urgency === 'critical') {
      notificationService.error('🚨 SMS URGENT', {
        description: `${sms.clientName || sms.phoneNumber}`,
      });
    }
  }, []);

  const handleResponseChange = useCallback((value: string) => {
    setResponseText(value);
    setIsModified(value !== analysis?.suggestedResponse);
  }, [analysis]);

  const handleSend = useCallback(async () => {
    if (!currentSMS || !analysis) return;

    try {
      setIsSending(true);

      if (isModified) {
        await smartSMSService.recordUserModification(
          currentSMS.id,
          analysis.suggestedResponse,
          responseText,
          analysis.intent,
          currentSMS.phoneNumber,
          true
        );

        notificationService.success('📚 Modification enregistrée', {
          description: 'L\'IA apprendra de cette modification',
        });
      }

      const success = await smartSMSService.sendSMS(currentSMS.phoneNumber, responseText);

      if (success) {
        notificationService.success('✅ SMS envoyé');
        setIsVisible(false);
      } else {
        notificationService.error('❌ Erreur envoi SMS');
      }

    } catch (error) {
      console.error('❌ Erreur envoi:', error);
      notificationService.error('Erreur lors de l\'envoi');
    } finally {
      setIsSending(false);
    }
  }, [currentSMS, analysis, responseText, isModified]);

  const handleIgnore = useCallback(async () => {
    if (!currentSMS || !analysis) return;

    await smartSMSService.recordUserModification(
      currentSMS.id,
      analysis.suggestedResponse,
      '',
      analysis.intent,
      currentSMS.phoneNumber,
      false
    );

    notificationService.info('Réponse ignorée');
    setIsVisible(false);
  }, [currentSMS, analysis]);

  const urgencyConfig = useMemo(() => ({
    critical: { color: 'bg-red-500', textColor: 'text-red-400', borderColor: 'border-red-500/30', label: 'URGENT' },
    high: { color: 'bg-orange-500', textColor: 'text-orange-400', borderColor: 'border-orange-500/30', label: 'IMPORTANT' },
    medium: { color: 'bg-yellow-500', textColor: 'text-yellow-400', borderColor: 'border-yellow-500/30', label: 'NORMAL' },
    low: { color: 'bg-green-500', textColor: 'text-green-400', borderColor: 'border-green-500/30', label: 'INFO' },
  }), []);

  const intentLabels: Record<string, string> = useMemo(() => ({
    demande_devis: 'Devis',
    urgence: 'URGENCE',
    rdv: 'RDV',
    question_technique: 'Question',
    annulation: 'Annulation',
    autre: 'Autre',
  }), []);

  const charCount = responseText.length;
  const charLimit = 160;
  const isOverLimit = charCount > charLimit;

  if (!isVisible || !currentSMS || !analysis) return null;

  const urgency = urgencyConfig[analysis.urgency];

  return (
    <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <Card className="w-full max-w-xl bg-zinc-900 border-zinc-700 shadow-2xl animate-in slide-in-from-bottom-4 duration-300">
        <CardHeader className="pb-3 border-b border-zinc-800">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <MessageSquare className="w-5 h-5 text-blue-400" />
                <h3 className="text-lg font-semibold text-white">SMS Intelligent</h3>
                <Sparkles className="w-4 h-4 text-yellow-400" />
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <Badge className={`${urgency.color} text-white border-0 text-xs`}>
                  {analysis.urgency === 'critical' && <AlertTriangle className="w-3 h-3 mr-1" />}
                  {urgency.label}
                </Badge>

                <Badge variant="outline" className="border-blue-500/50 text-blue-400 text-xs">
                  {intentLabels[analysis.intent]}
                </Badge>

                {analysis.context.isNewClient && (
                  <Badge variant="outline" className="border-green-500/50 text-green-400 text-xs">
                    🆕 Nouveau
                  </Badge>
                )}

                {analysis.context.hasActiveIntervention && (
                  <Badge variant="outline" className="border-purple-500/50 text-purple-400 text-xs">
                    En cours
                  </Badge>
                )}
              </div>
            </div>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsVisible(false)}
              className="h-8 w-8 -mt-1 -mr-1"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 pt-4">
          {/* Message reçu */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-zinc-500">
              <User className="w-3 h-3" />
              <span className="font-medium text-white">
                {currentSMS.clientName || currentSMS.phoneNumber}
              </span>
              <Clock className="w-3 h-3 ml-auto" />
              <span>{format(currentSMS.timestamp, 'HH:mm')}</span>
            </div>

            <div className={`rounded-lg p-3 border ${urgency.borderColor} bg-zinc-800/50`}>
              <p className="text-white text-sm whitespace-pre-wrap leading-relaxed">
                {currentSMS.message}
              </p>
            </div>
          </div>

          {/* Réponse suggérée */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-zinc-300 flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-yellow-400" />
                Réponse suggérée
                {isModified && (
                  <Badge variant="outline" className="border-purple-500/50 text-purple-400 text-[10px] px-1">
                    <Edit3 className="w-2 h-2 mr-0.5" />
                    Modifiée
                  </Badge>
                )}
              </label>

              <span className={`text-xs ${isOverLimit ? 'text-red-400' : 'text-zinc-500'}`}>
                {charCount} / {charLimit}
              </span>
            </div>

            <Textarea
              value={responseText}
              onChange={(e) => handleResponseChange(e.target.value)}
              className="min-h-[100px] bg-zinc-800/50 border-zinc-700 text-white resize-none text-sm"
              placeholder="Modifier la réponse si nécessaire..."
              maxLength={200}
            />

            {isModified && (
              <p className="text-[10px] text-purple-400 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                Cette modification sera enregistrée pour améliorer les futures réponses
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 pt-2">
            <Button
              onClick={handleSend}
              disabled={isSending || !responseText.trim() || isOverLimit}
              className="flex-1 bg-green-600 hover:bg-green-700 disabled:opacity-50"
            >
              {isSending ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Envoi...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Envoyer
                </>
              )}
            </Button>

            <Button
              variant="outline"
              onClick={handleIgnore}
              disabled={isSending}
              className="border-zinc-700 hover:bg-zinc-800"
            >
              <X className="w-4 h-4 mr-1" />
              Ignorer
            </Button>

            <Button
              variant="ghost"
              onClick={() => setIsVisible(false)}
              disabled={isSending}
              className="text-zinc-500 hover:text-zinc-400"
              size="sm"
            >
              Plus tard
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
