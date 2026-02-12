/**
 * POPUP ENREGISTREMENT APPEL - OPTIMISÉ
 * Interface simplifiée et intuitive
 */

import { useState, useEffect, useCallback } from 'react';
import { Phone, Mic, Volume2, Loader2, X, Timer } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { callRecordingService, CallDetection, RecordingMode } from '@/services/callRecordingService';
import { notificationService } from '@/services/notificationService';

export function CallRecordingPopup() {
  const [callDetected, setCallDetected] = useState<CallDetection | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingMode, setRecordingMode] = useState<RecordingMode>(null);
  const [duration, setDuration] = useState(0);
  const [showPopup, setShowPopup] = useState(false);

  useEffect(() => {
    callRecordingService.initialize({
      onCallDetected: handleCallDetected,
      onRecordingStarted: () => {
        setIsRecording(true);
        notificationService.success('🎙️ Enregistrement démarré');
      },
      onRecordingStopped: async (recording) => {
        setIsRecording(false);
        setShowPopup(false);
        setDuration(0);

        if (recording.isNewClient) {
          notificationService.success(`🆕 Nouveau client créé`, {
            description: recording.phoneNumber,
          });
        } else {
          notificationService.success('💾 Appel enregistré et sauvegardé');
        }

        setTimeout(() => {
          notificationService.info('🎙️ Transcription en cours...', {
            description: 'Le résumé sera disponible dans quelques instants',
          });
        }, 1000);
      },
    });
  }, []);

  useEffect(() => {
    if (!isRecording) return;

    const interval = setInterval(() => {
      const state = callRecordingService.getRecordingState();
      setDuration(state.duration);
    }, 1000);

    return () => clearInterval(interval);
  }, [isRecording]);

  const handleCallDetected = useCallback((call: CallDetection) => {
    if (call.state === 'offhook') {
      setCallDetected(call);
      setShowPopup(true);
    } else if (call.state === 'idle') {
      setShowPopup(false);
      setCallDetected(null);
    }
  }, []);

  const handleStartRecording = useCallback(async (useSpeaker: boolean) => {
    try {
      const mode = await callRecordingService.startRecording(useSpeaker);
      setRecordingMode(mode);
    } catch (error: unknown) {
      console.error('❌ Erreur démarrage enregistrement:', error);
      notificationService.error(error instanceof Error ? error.message : 'Erreur enregistrement');
    }
  }, []);

  const handleStopRecording = useCallback(async () => {
    try {
      await callRecordingService.stopRecording();
    } catch (error) {
      console.error('❌ Erreur arrêt enregistrement:', error);
      notificationService.error('Erreur arrêt enregistrement');
    }
  }, []);

  const formatDuration = useCallback((seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }, []);

  if (!showPopup || !callDetected) return null;

  return (
    <Dialog open={showPopup} onOpenChange={setShowPopup}>
      <DialogContent className="bg-zinc-900 border-zinc-700 max-w-md p-0 gap-0">
        {/* Header compact */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-600/20 flex items-center justify-center">
              <Phone className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">
                {callDetected.direction === 'incoming' ? 'Appel entrant' : 'Appel sortant'}
              </h3>
              <p className="text-xs text-zinc-400 font-mono">{callDetected.phoneNumber}</p>
            </div>
          </div>
          {isRecording && (
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="text-xs text-red-400 font-medium">REC</span>
            </div>
          )}
        </div>

        {/* Contenu */}
        <div className="px-5 py-4 space-y-4">
          {/* État enregistrement */}
          {isRecording ? (
            <div className="bg-red-950/30 border border-red-500/30 rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Mic className="w-4 h-4 text-red-400" />
                  <span className="text-white font-medium text-sm">En cours</span>
                </div>
                <div className="flex items-center gap-2 text-white font-mono text-lg">
                  <Timer className="w-4 h-4 text-zinc-400" />
                  {formatDuration(duration)}
                </div>
              </div>

              {recordingMode && (
                <Badge variant="outline" className="text-xs border-zinc-700">
                  {recordingMode === 'speaker' ? (
                    <>
                      <Volume2 className="w-3 h-3 mr-1" />
                      Haut-parleur actif
                    </>
                  ) : (
                    <>
                      <Mic className="w-3 h-3 mr-1" />
                      Micro uniquement
                    </>
                  )}
                </Badge>
              )}
            </div>
          ) : (
            <p className="text-sm text-zinc-400 text-center py-2">
              Enregistrer cette conversation ?
            </p>
          )}

          {/* Actions */}
          {!isRecording ? (
            <div className="space-y-2">
              {/* Option 1: Haut-parleur (recommandé) */}
              <Button
                onClick={() => handleStartRecording(true)}
                className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 h-12 justify-start"
              >
                <Volume2 className="w-4 h-4 mr-3" />
                <div className="flex-1 text-left">
                  <div className="font-semibold text-sm">Haut-parleur</div>
                  <div className="text-xs opacity-80">Recommandé - Meilleure qualité</div>
                </div>
              </Button>

              {/* Option 2: Micro uniquement */}
              <Button
                onClick={() => handleStartRecording(false)}
                variant="outline"
                className="w-full border-zinc-700 hover:bg-zinc-800 h-12 justify-start"
              >
                <Mic className="w-4 h-4 mr-3" />
                <div className="flex-1 text-left">
                  <div className="font-semibold text-sm">Micro seul</div>
                  <div className="text-xs opacity-60">Si haut-parleur impossible</div>
                </div>
              </Button>

              {/* Ignorer */}
              <Button
                onClick={() => setShowPopup(false)}
                variant="ghost"
                className="w-full text-zinc-500 hover:text-zinc-400 h-9"
                size="sm"
              >
                <X className="w-3 h-3 mr-1" />
                Pas maintenant
              </Button>
            </div>
          ) : (
            <Button
              onClick={handleStopRecording}
              variant="destructive"
              className="w-full bg-red-600 hover:bg-red-700"
            >
              <Mic className="w-4 h-4 mr-2 rotate-180" />
              Arrêter l'enregistrement
            </Button>
          )}
        </div>

        {/* Footer info */}
        {!isRecording && (
          <div className="px-5 py-3 bg-zinc-800/30 border-t border-zinc-800">
            <p className="text-[10px] text-zinc-500 leading-relaxed">
              <strong className="text-zinc-400">Haut-parleur:</strong> Active automatiquement le HP et enregistre les 2 voix.
              <br />
              <strong className="text-zinc-400">Après l'appel:</strong> Transcription auto + identification client.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
