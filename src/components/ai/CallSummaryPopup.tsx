/**
 * POPUP RÉSUMÉ APPEL POST-CONVERSATION
 * =====================================
 * Affiche résumé conversation avec:
 * - Référence intervention auto-générée (com XXXX)
 * - Infos extraites (véhicule, panne, préférence)
 * - Tarification calculée
 * - SMS proposé (modifiable)
 * - Boutons: Valider / Modifier / Annuler
 */

import React, { useState, useEffect } from 'react';
import { X, Edit2, Check, Phone, MessageSquare, MapPin, Wrench, Calendar, DollarSign } from 'lucide-react';
import { ConversationSummary } from '@/services/ai/aiConversationSummaryService';
import { CallerIdentification } from '@/services/ai/aiCallAnalysisService';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

interface CallSummaryPopupProps {
  caller: CallerIdentification;
  summary: ConversationSummary;
  onValidate: (summary: ConversationSummary) => Promise<void>;
  onCancel: () => void;
  isOpen: boolean;
}

export const CallSummaryPopup: React.FC<CallSummaryPopupProps> = ({
  caller,
  summary: initialSummary,
  onValidate,
  onCancel,
  isOpen
}) => {
  const [summary, setSummary] = useState<ConversationSummary>(initialSummary);
  const [isEditing, setIsEditing] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [editedSMS, setEditedSMS] = useState(summary.smsToSend.message);

  useEffect(() => {
    setSummary(initialSummary);
    setEditedSMS(initialSummary.smsToSend.message);
  }, [initialSummary]);

  if (!isOpen) return null;

  const handleValidate = async () => {
    setIsValidating(true);

    try {
      // Mettre à jour SMS si modifié
      const finalSummary = {
        ...summary,
        smsToSend: {
          ...summary.smsToSend,
          message: editedSMS
        }
      };

      await onValidate(finalSummary);

    } catch (error) {
      console.error('Erreur validation:', error);
    } finally {
      setIsValidating(false);
    }
  };

  const callerName = caller.type === 'client' || caller.type === 'prospect'
    ? caller.name
    : caller.phoneNumber;

  const urgencyColor = summary.isUrgent ? 'destructive' : 'default';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-auto rounded-lg bg-white p-6 shadow-xl">

        {/* Header */}
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-bold">📞 Résumé de l'appel</h2>
            <p className="text-sm text-gray-600">
              Avec {callerName} - {new Date(summary.callDate).toLocaleString('fr-FR')}
            </p>
          </div>
          <button
            onClick={onCancel}
            className="rounded-full p-1 hover:bg-gray-100"
            disabled={isValidating}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Référence intervention */}
        <div className="mb-4 rounded-lg bg-blue-50 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Référence intervention</p>
              <p className="text-3xl font-bold text-blue-600">{summary.reference}</p>
            </div>
            {summary.isUrgent && (
              <Badge variant={urgencyColor} className="h-fit">
                🚨 URGENT
              </Badge>
            )}
          </div>
        </div>

        {/* Informations extraites */}
        <div className="mb-4 space-y-3">
          <h3 className="font-semibold">📋 Informations extraites</h3>

          {/* Véhicule */}
          {summary.vehiculeInfo && (
            <div className="flex items-start gap-2">
              <Wrench className="mt-1 h-4 w-4 text-gray-500" />
              <div>
                <p className="text-sm font-medium">Véhicule</p>
                <p className="text-sm text-gray-700">
                  {summary.vehiculeInfo.marque} {summary.vehiculeInfo.modele}
                  {summary.vehiculeInfo.annee && ` (${summary.vehiculeInfo.annee})`}
                </p>
                {summary.vehiculeInfo.reference && (
                  <p className="text-xs text-gray-500">Réf: {summary.vehiculeInfo.reference}</p>
                )}
              </div>
            </div>
          )}

          {/* Pannes */}
          {summary.pannes && summary.pannes.length > 0 && (
            <div className="flex items-start gap-2">
              <MessageSquare className="mt-1 h-4 w-4 text-gray-500" />
              <div>
                <p className="text-sm font-medium">Symptômes</p>
                <p className="text-sm text-gray-700">{summary.pannes.join(', ')}</p>
              </div>
            </div>
          )}

          {/* Localité */}
          {summary.localite && (
            <div className="flex items-start gap-2">
              <MapPin className="mt-1 h-4 w-4 text-gray-500" />
              <div>
                <p className="text-sm font-medium">Localisation</p>
                <p className="text-sm text-gray-700">{summary.localite}</p>
              </div>
            </div>
          )}

          {/* Préférence */}
          <div className="flex items-start gap-2">
            <Calendar className="mt-1 h-4 w-4 text-gray-500" />
            <div>
              <p className="text-sm font-medium">Préférence client</p>
              <Badge variant="outline">
                {summary.preference === 'sur-place' && '🏠 Intervention sur place'}
                {summary.preference === 'piece-seule' && '📦 Pièce seule'}
                {summary.preference === 'envoi-postal' && '📮 Envoi postal'}
                {summary.preference === 'urgence-deplacement' && '🚨 Déplacement urgent'}
              </Badge>
            </div>
          </div>

          {/* RDV */}
          {summary.rdv && (
            <div className="rounded-lg bg-green-50 p-3">
              <p className="text-sm font-medium text-green-800">📅 Rendez-vous programmé</p>
              <p className="text-sm text-green-700">
                {new Date(summary.rdv.date).toLocaleDateString('fr-FR')} à {summary.rdv.heure}
              </p>
            </div>
          )}
        </div>

        {/* Tarification */}
        <div className="mb-4 rounded-lg bg-gray-50 p-4">
          <h3 className="mb-2 flex items-center gap-2 font-semibold">
            <DollarSign className="h-4 w-4" />
            Tarification
          </h3>

          <div className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span>Réparation de base</span>
              <span className="font-medium">{summary.tarification.reparationBase}€</span>
            </div>

            {summary.tarification.intervention > 0 && (
              <div className="flex justify-between text-gray-600">
                <span>+ Intervention véhicule</span>
                <span>{summary.tarification.intervention}€</span>
              </div>
            )}

            {summary.tarification.deplacement > 0 && (
              <div className="flex justify-between text-gray-600">
                <span>+ Déplacement</span>
                <span>{summary.tarification.deplacement}€</span>
              </div>
            )}

            {summary.tarification.livraison > 0 && (
              <div className="flex justify-between text-gray-600">
                <span>+ Livraison postale</span>
                <span>{summary.tarification.livraison}€</span>
              </div>
            )}

            <div className="border-t pt-1">
              <div className="flex justify-between text-base font-bold">
                <span>TOTAL</span>
                <span className="text-blue-600">{summary.tarification.total}€</span>
              </div>
            </div>
          </div>
        </div>

        {/* SMS proposé */}
        <div className="mb-6">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-semibold">💬 SMS à envoyer</h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsEditing(!isEditing)}
              disabled={isValidating}
            >
              <Edit2 className="mr-1 h-3 w-3" />
              {isEditing ? 'Aperçu' : 'Modifier'}
            </Button>
          </div>

          {isEditing ? (
            <Textarea
              value={editedSMS}
              onChange={(e) => setEditedSMS(e.target.value)}
              rows={6}
              className="w-full"
              placeholder="Message SMS..."
            />
          ) : (
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
              <p className="whitespace-pre-wrap text-sm">{editedSMS}</p>
              <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
                <span>Type: {summary.smsToSend.type}</span>
                <span>{editedSMS.length} caractères</span>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={onCancel}
            disabled={isValidating}
            className="flex-1"
          >
            Annuler
          </Button>

          <Button
            onClick={handleValidate}
            disabled={isValidating}
            className="flex-1"
          >
            {isValidating ? (
              <>
                <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Validation...
              </>
            ) : (
              <>
                <Check className="mr-2 h-4 w-4" />
                Valider & Envoyer SMS
              </>
            )}
          </Button>
        </div>

        {/* Note validation */}
        <p className="mt-3 text-center text-xs text-gray-500">
          La validation créera l'intervention en base et enverra le SMS au client
        </p>
      </div>
    </div>
  );
};
