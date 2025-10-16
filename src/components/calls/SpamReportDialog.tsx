import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface SpamReportDialogProps {
  callId: string;
  telephone: string;
  clientName: string;
  transcription?: string;
  spamDetected?: boolean;
  spamType?: string;
  spamConfidence?: number;
  onClose: () => void;
  onReported: () => void;
}

interface SpamCategory {
  value: string;
  label: string;
  emoji: string;
}

const SPAM_CATEGORIES: SpamCategory[] = [
  { value: 'panneaux_solaires', label: 'Panneaux solaires', emoji: '☀️' },
  { value: 'energie', label: 'Énergie / Isolation', emoji: '⚡' },
  { value: 'renovation', label: 'Rénovation / Travaux', emoji: '🏗️' },
  { value: 'assurance', label: 'Assurance / Mutuelle', emoji: '🏥' },
  { value: 'credit', label: 'Crédit / Finance', emoji: '💰' },
  { value: 'telephonie', label: 'Téléphonie / Internet', emoji: '📞' },
  { value: 'marketing_agressif', label: 'Marketing agressif', emoji: '📢' },
  { value: 'autre', label: 'Autre spam', emoji: '🚫' },
];

export function SpamReportDialog({
  callId,
  telephone,
  clientName,
  transcription,
  spamDetected,
  spamType,
  spamConfidence,
  onClose,
  onReported,
}: SpamReportDialogProps) {
  const [selectedType, setSelectedType] = useState<string>(spamType || 'panneaux_solaires');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const handleReport = useCallback(async () => {
    setLoading(true);

    try {
      // Appeler fonction SQL signaler_spam
      const { data, error } = await supabase.rpc('signaler_spam', {
        p_telephone: telephone,
        p_source: 'manuel_utilisateur',
        p_spam_type: selectedType,
        p_confidence: 100, // Signalement manuel = 100% confiance
        p_keywords: null,
        p_transcription: transcription,
        p_call_id: callId,
        p_notes: notes || 'Signalement manuel utilisateur',
      });

      if (error) throw error;

      // Marquer l'appel comme signalé manuellement
      await supabase
        .from('call_recordings')
        .update({
          spam_signale_par_user: true,
          spam_detected: true,
          spam_type: selectedType,
        })
        .eq('id', callId);

      onReported();
      onClose();
    } catch (error) {
      console.error('Erreur signalement spam:', error);
      alert('Erreur lors du signalement');
    } finally {
      setLoading(false);
    }
  }, [callId, telephone, selectedType, notes, transcription, onReported, onClose]);

  const handleIgnore = useCallback(() => {
    onClose();
  }, [onClose]);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-lg w-full p-6 space-y-6">
        {/* Header */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">
              {spamDetected ? '🚨 Spam détecté automatiquement' : '📢 Signaler comme spam'}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
            >
              ×
            </button>
          </div>

          <p className="text-sm text-gray-600">
            <span className="font-semibold">{clientName || telephone}</span>
          </p>

          {spamDetected && spamConfidence && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-sm text-red-800">
                <strong>Confiance IA:</strong> {spamConfidence}%
              </p>
              {spamType && (
                <p className="text-sm text-red-700 mt-1">
                  Type détecté: {SPAM_CATEGORIES.find(c => c.value === spamType)?.label || spamType}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Type spam */}
        <div className="space-y-3">
          <label className="block text-sm font-medium text-gray-700">
            Type de spam
          </label>
          <div className="grid grid-cols-2 gap-2">
            {SPAM_CATEGORIES.map((category) => (
              <button
                key={category.value}
                onClick={() => setSelectedType(category.value)}
                className={`
                  p-3 rounded-lg border-2 transition-all text-left
                  ${
                    selectedType === category.value
                      ? 'border-red-500 bg-red-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }
                `}
              >
                <div className="text-lg mb-1">{category.emoji}</div>
                <div className="text-sm font-medium">{category.label}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Notes */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">
            Notes (optionnel)
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
            rows={3}
            placeholder="Ex: Démarchage insistant, proposait panneaux solaires gratuits..."
          />
        </div>

        {/* Info blocage auto */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <p className="text-xs text-yellow-800">
            ⚠️ <strong>Blocage automatique:</strong> Ce numéro sera bloqué automatiquement après 3 signalements.
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={handleIgnore}
            disabled={loading}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            {spamDetected ? 'Non, faux positif' : 'Annuler'}
          </button>
          <button
            onClick={handleReport}
            disabled={loading}
            className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 font-medium"
          >
            {loading ? 'Signalement...' : '🚫 Signaler'}
          </button>
        </div>
      </div>
    </div>
  );
}
