import { useState, useCallback, useMemo } from 'react';
import { SpamReportDialog } from './SpamReportDialog';

interface CallRecordingCardProps {
  call: {
    id: string;
    client_telephone: string;
    client_name?: string;
    call_date: string;
    duration: number;
    recording_url?: string;
    transcription?: string;
    sentiment?: string;
    intention?: string;
    keywords?: string[];
    spam_detected?: boolean;
    spam_type?: string;
    spam_confidence?: number;
    spam_keywords?: string[];
    spam_signale_par_user?: boolean;
  };
  onSpamReported?: () => void;
}

export function CallRecordingCard({ call, onSpamReported }: CallRecordingCardProps) {
  const [showSpamDialog, setShowSpamDialog] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  // Auto-afficher dialog si spam détecté automatiquement (et pas encore signalé manuellement)
  const shouldAutoShowDialog = useMemo(() => {
    return call.spam_detected && !call.spam_signale_par_user;
  }, [call.spam_detected, call.spam_signale_par_user]);

  const handlePlayPause = useCallback(() => {
    setIsPlaying(!isPlaying);
    // TODO: Implémenter player audio
  }, [isPlaying]);

  const formatDuration = useCallback((seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }, []);

  const getSentimentEmoji = useCallback((sentiment?: string) => {
    switch (sentiment) {
      case 'positif': return '😊';
      case 'negatif': return '😠';
      case 'neutre': return '😐';
      default: return '';
    }
  }, []);

  const getIntentionEmoji = useCallback((intention?: string) => {
    switch (intention) {
      case 'vente': return '🛍️';
      case 'support': return '🆘';
      case 'info': return 'ℹ️';
      case 'plainte': return '😡';
      default: return '📞';
    }
  }, []);

  const handleSpamReported = useCallback(() => {
    onSpamReported?.();
    setShowSpamDialog(false);
  }, [onSpamReported]);

  return (
    <>
      <div
        className={`
          border rounded-lg p-4 space-y-4 transition-all
          ${call.spam_detected ? 'bg-red-50 border-red-300' : 'bg-white border-gray-200'}
          ${shouldAutoShowDialog ? 'ring-2 ring-red-400 animate-pulse' : ''}
        `}
      >
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-lg">
                {call.client_name || call.client_telephone}
              </h3>
              {call.spam_detected && (
                <span className="px-2 py-1 bg-red-600 text-white text-xs font-bold rounded">
                  🚨 SPAM
                </span>
              )}
              {call.spam_signale_par_user && (
                <span className="px-2 py-1 bg-gray-600 text-white text-xs rounded">
                  ✓ Signalé
                </span>
              )}
            </div>
            <p className="text-sm text-gray-600 mt-1">
              {new Date(call.call_date).toLocaleString('fr-FR')}
            </p>
          </div>

          <div className="text-right">
            <p className="text-sm font-medium">{formatDuration(call.duration)}</p>
            {call.sentiment && (
              <p className="text-xs text-gray-500 mt-1">
                {getSentimentEmoji(call.sentiment)} {call.sentiment}
              </p>
            )}
          </div>
        </div>

        {/* Alerte spam détecté automatiquement */}
        {shouldAutoShowDialog && (
          <div className="bg-red-100 border-2 border-red-400 rounded-lg p-3 animate-pulse">
            <div className="flex items-start gap-3">
              <div className="text-3xl">🚨</div>
              <div className="flex-1">
                <p className="font-bold text-red-900">Spam détecté automatiquement</p>
                <p className="text-sm text-red-800 mt-1">
                  Notre IA a détecté un appel suspect ({call.spam_confidence}% de confiance).
                  Voulez-vous signaler ce numéro ?
                </p>
                {call.spam_keywords && call.spam_keywords.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {call.spam_keywords.map((keyword, i) => (
                      <span
                        key={i}
                        className="px-2 py-1 bg-red-200 text-red-900 text-xs rounded"
                      >
                        {keyword}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <button
              onClick={() => setShowSpamDialog(true)}
              className="w-full mt-3 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
            >
              🚫 Signaler ce spam
            </button>
          </div>
        )}

        {/* Player audio */}
        {call.recording_url && (
          <div className="flex items-center gap-3 bg-gray-50 rounded-lg p-3">
            <button
              onClick={handlePlayPause}
              className="w-10 h-10 flex items-center justify-center bg-blue-600 text-white rounded-full hover:bg-blue-700 transition-colors"
            >
              {isPlaying ? '⏸' : '▶'}
            </button>
            <div className="flex-1">
              <div className="h-1 bg-gray-300 rounded-full">
                <div className="h-full bg-blue-600 rounded-full" style={{ width: '0%' }} />
              </div>
            </div>
          </div>
        )}

        {/* Transcription */}
        {call.transcription && (
          <div className="space-y-2">
            <p className="text-sm font-medium text-gray-700">📝 Transcription</p>
            <div className="bg-gray-50 rounded-lg p-3 text-sm text-gray-700 max-h-32 overflow-y-auto">
              {call.transcription}
            </div>
          </div>
        )}

        {/* Métadonnées */}
        <div className="flex flex-wrap gap-2">
          {call.intention && (
            <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">
              {getIntentionEmoji(call.intention)} {call.intention}
            </span>
          )}
          {call.keywords?.map((keyword, i) => (
            <span key={i} className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
              {keyword}
            </span>
          ))}
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-2 border-t">
          {!call.spam_signale_par_user && (
            <button
              onClick={() => setShowSpamDialog(true)}
              className={`
                flex-1 px-4 py-2 rounded-lg transition-colors font-medium text-sm
                ${
                  call.spam_detected
                    ? 'bg-red-600 text-white hover:bg-red-700'
                    : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
                }
              `}
            >
              {call.spam_detected ? '🚫 Confirmer spam' : '🚫 Signaler spam'}
            </button>
          )}
          <button className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-sm">
            📋 Détails
          </button>
        </div>
      </div>

      {/* Dialog signalement spam */}
      {showSpamDialog && (
        <SpamReportDialog
          callId={call.id}
          telephone={call.client_telephone}
          clientName={call.client_name || call.client_telephone}
          transcription={call.transcription}
          spamDetected={call.spam_detected}
          spamType={call.spam_type}
          spamConfidence={call.spam_confidence}
          onClose={() => setShowSpamDialog(false)}
          onReported={handleSpamReported}
        />
      )}
    </>
  );
}
