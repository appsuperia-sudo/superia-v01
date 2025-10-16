/**
 * BOUTON "VÉRIFIER NOUVEAUX SMS"
 * ==============================
 * Lance analyse des SMS reçus depuis dernière vérification
 * Affiche résultats importants en modal
 */

import React, { useState } from 'react';
import { MessageSquare, AlertCircle, CheckCircle, Loader } from 'lucide-react';
import { aiSmsContextService, NewSmsCheckResult } from '@/services/ai/aiSmsContextService';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';

interface CheckNewSMSButtonProps {
  onNewSMSFound?: (result: NewSmsCheckResult) => void;
  className?: string;
}

export const CheckNewSMSButton: React.FC<CheckNewSMSButtonProps> = ({
  onNewSMSFound,
  className
}) => {
  const [isChecking, setIsChecking] = useState(false);
  const [result, setResult] = useState<NewSmsCheckResult | null>(null);
  const [showModal, setShowModal] = useState(false);
  const { toast } = useToast();

  const handleCheck = async () => {
    setIsChecking(true);

    try {
      console.log('🔍 Vérification nouveaux SMS...');

      const checkResult = await aiSmsContextService.checkNewSMS();

      setResult(checkResult);

      if (checkResult.newCount === 0) {
        toast({
          title: '✅ Aucun nouveau SMS',
          description: 'Vous êtes à jour',
          duration: 3000
        });
        return;
      }

      // Afficher modal avec résultats
      setShowModal(true);

      // Notifier parent si callback
      if (onNewSMSFound) {
        onNewSMSFound(checkResult);
      }

      // Toast pour infos rapides
      if (checkResult.importantSMS.length > 0) {
        toast({
          title: `📬 ${checkResult.newCount} nouveaux SMS`,
          description: `${checkResult.importantSMS.length} SMS importants nécessitent votre attention`,
          variant: 'default',
          duration: 5000
        });
      } else {
        toast({
          title: `📬 ${checkResult.newCount} nouveaux SMS`,
          description: 'Aucun SMS urgent',
          duration: 3000
        });
      }

    } catch (error) {
      console.error('Erreur vérification SMS:', error);
      toast({
        title: '❌ Erreur',
        description: 'Impossible de vérifier les nouveaux SMS',
        variant: 'destructive',
        duration: 4000
      });
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <>
      {/* Bouton principal */}
      <Button
        onClick={handleCheck}
        disabled={isChecking}
        variant="outline"
        className={className}
      >
        {isChecking ? (
          <>
            <Loader className="mr-2 h-4 w-4 animate-spin" />
            Vérification...
          </>
        ) : (
          <>
            <MessageSquare className="mr-2 h-4 w-4" />
            Vérifier nouveaux SMS
          </>
        )}
      </Button>

      {/* Modal résultats */}
      {showModal && result && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="relative max-h-[80vh] w-full max-w-2xl overflow-auto rounded-lg bg-white p-6 shadow-xl">

            {/* Header */}
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold">📬 Nouveaux SMS</h2>
                <p className="text-sm text-gray-600">
                  {result.newCount} SMS depuis{' '}
                  {new Date(result.lastCheckDate).toLocaleString('fr-FR')}
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="rounded-full p-1 hover:bg-gray-100"
              >
                <span className="text-xl">×</span>
              </button>
            </div>

            {/* Statistiques */}
            <div className="mb-4 grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-blue-50 p-3">
                <p className="text-sm text-gray-600">Total SMS</p>
                <p className="text-2xl font-bold text-blue-600">{result.newCount}</p>
              </div>

              <div className="rounded-lg bg-orange-50 p-3">
                <p className="text-sm text-gray-600">SMS importants</p>
                <p className="text-2xl font-bold text-orange-600">
                  {result.importantSMS.length}
                </p>
              </div>
            </div>

            {/* Liste SMS importants */}
            {result.importantSMS.length > 0 ? (
              <div className="space-y-3">
                <h3 className="font-semibold">🚨 SMS nécessitant attention</h3>

                {result.importantSMS.map((sms, index) => {
                  const analysis = result.analyses.find(a => a.smsId === sms.id);
                  if (!analysis) return null;

                  return (
                    <div
                      key={sms.id}
                      className="rounded-lg border border-gray-200 bg-gray-50 p-4"
                    >
                      {/* En-tête SMS */}
                      <div className="mb-2 flex items-start justify-between">
                        <div>
                          <p className="font-medium">{sms.phoneNumber}</p>
                          <p className="text-xs text-gray-500">
                            {new Date(sms.timestamp).toLocaleString('fr-FR')}
                          </p>
                        </div>

                        <div className="flex gap-1">
                          {/* Badge urgence */}
                          {analysis.urgency.level === 'critical' && (
                            <Badge variant="destructive">🚨 Critique</Badge>
                          )}
                          {analysis.urgency.level === 'high' && (
                            <Badge variant="default">⚠️ Urgent</Badge>
                          )}

                          {/* Badge intent */}
                          <Badge variant="outline">
                            {analysis.intent === 'urgence' && '🚨'}
                            {analysis.intent === 'reclamation' && '😡'}
                            {analysis.intent === 'suivi_commodo' && '📦'}
                            {analysis.intent === 'question_technique' && '❓'}
                            {analysis.intent}
                          </Badge>
                        </div>
                      </div>

                      {/* Message */}
                      <p className="mb-2 text-sm text-gray-700">"{sms.message}"</p>

                      {/* Analyse */}
                      {analysis.commodoStatus?.detected && (
                        <div className="mb-2 rounded bg-blue-50 p-2 text-xs">
                          <p className="font-medium">Statut commodo détecté:</p>
                          <p>
                            {analysis.commodoStatus.status} (
                            {Math.round(analysis.commodoStatus.confidence * 100)}% confiance)
                          </p>
                        </div>
                      )}

                      {/* Action suggérée */}
                      {analysis.suggestedAction && (
                        <div className="flex items-start gap-2 rounded bg-yellow-50 p-2 text-xs">
                          <AlertCircle className="mt-0.5 h-3 w-3 text-yellow-600" />
                          <div>
                            <p className="font-medium text-yellow-800">Action recommandée:</p>
                            <p className="text-yellow-700">{analysis.suggestedAction}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-lg bg-green-50 p-4 text-center">
                <CheckCircle className="mx-auto mb-2 h-8 w-8 text-green-600" />
                <p className="font-medium text-green-800">Aucun SMS urgent</p>
                <p className="text-sm text-green-600">
                  Tous les SMS ont été analysés, aucune action immédiate requise
                </p>
              </div>
            )}

            {/* Actions */}
            <div className="mt-4 flex justify-end">
              <Button onClick={() => setShowModal(false)}>Fermer</Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
