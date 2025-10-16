/**
 * POPUP ENREGISTREMENT APPEL (1-CLIC)
 * Apparaît automatiquement lors d'un appel
 * Mode haut-parleur prioritaire
 */

import { useState, useEffect } from 'react';
import { Phone, Mic, MicOff, Volume2, VolumeX, Loader2 } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { callRecordingService, CallDetection, RecordingMode } from '@/services/callRecordingService';
import { toast } from 'sonner';

export function CallRecordingPopup() {
  const [callDetected, setCallDetected] = useState<CallDetection | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingMode, setRecordingMode] = useState<RecordingMode>(null);
  const [duration, setDuration] = useState(0);
  const [showPopup, setShowPopup] = useState(false);

  useEffect(() => {
    // Initialiser service avec callbacks
    callRecordingService.initialize({
      onCallDetected: handleCallDetected,
      onRecordingStarted: () => {
        setIsRecording(true);
        toast.success('🎙️ Enregistrement démarré');
      },
      onRecordingStopped: async (recording) => {
        setIsRecording(false);
        setShowPopup(false);
        setDuration(0);

        if (recording.isNewClient) {
          toast.success(`🆕 Nouveau client créé (${recording.phoneNumber})`);
        } else {
          toast.success('💾 Appel enregistré');
        }

        // Notifier transcription en cours
        setTimeout(() => {
          toast.info('🎙️ Transcription en cours...');
        }, 1000);
      },
    });
  }, []);

  // Update durée temps réel
  useEffect(() => {
    if (!isRecording) return;

    const interval = setInterval(() => {
      const state = callRecordingService.getRecordingState();
      setDuration(state.duration);
    }, 1000);

    return () => clearInterval(interval);
  }, [isRecording]);

  const handleCallDetected = (call: CallDetection) => {
    if (call.state === 'offhook') {
      // Appel décroché → Afficher popup
      setCallDetected(call);
      setShowPopup(true);
    } else if (call.state === 'idle') {
      // Appel terminé → Fermer popup
      setShowPopup(false);
      setCallDetected(null);
    }
  };

  const handleStartRecording = async (useSpeaker: boolean) => {
    try {
      const mode = await callRecordingService.startRecording(useSpeaker);
      setRecordingMode(mode);
    } catch (error: any) {
      console.error('Erreur démarrage enregistrement:', error);
      toast.error(error.message || 'Erreur enregistrement');
    }
  };

  const handleStopRecording = async () => {
    try {
      await callRecordingService.stopRecording();
    } catch (error) {
      console.error('Erreur arrêt enregistrement:', error);
      toast.error('Erreur arrêt enregistrement');
    }
  };

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (!showPopup || !callDetected) return null;

  return (
    <Dialog open={showPopup} onOpenChange={setShowPopup}>
      <DialogContent className="bg-slate-900 border-slate-700 max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-blue-600/20 flex items-center justify-center">
              <Phone className="w-6 h-6 text-blue-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">
                {callDetected.direction === 'incoming' ? 'Appel entrant' : 'Appel sortant'}
              </h3>
              <p className="text-sm text-slate-400">{callDetected.phoneNumber}</p>
            </div>
          </div>
          {isRecording && (
            <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
          )}
        </div>

        {/* État */}
        {isRecording && (
          <div className="bg-slate-800 rounded-lg p-4 mb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Mic className="w-5 h-5 text-red-400" />
                <span className="text-white font-medium">Enregistrement en cours</span>
              </div>
              <span className="text-slate-300 font-mono text-lg">
                {formatDuration(duration)}
              </span>
            </div>

            {/* Mode */}
            <div className="mt-2">
              <Badge variant="outline" className="text-xs">
                {recordingMode === 'speaker' && (
                  <>
                    <Volume2 className="w-3 h-3 mr-1" />
                    Mode haut-parleur
                  </>
                )}
                {recordingMode === 'accessibility' && (
                  <>
                    <Mic className="w-3 h-3 mr-1" />
                    Mode accessibilité
                  </>
                )}
              </Badge>
            </div>
          </div>
        )}

        {/* Actions */}
        {!isRecording ? (
          <div className="space-y-3">
            <p className="text-sm text-slate-400 text-center mb-4">
              Enregistrer cette conversation ?
            </p>

            {/* Mode 1: Haut-parleur (recommandé) */}
            <Button
              onClick={() => handleStartRecording(true)}
              className="w-full bg-blue-600 hover:bg-blue-700 h-14"
            >
              <Volume2 className="w-5 h-5 mr-2" />
              <div className="text-left flex-1">
                <div className="font-semibold">Haut-parleur + Enregistrer</div>
                <div className="text-xs opacity-80">Meilleure qualité (recommandé)</div>
              </div>
            </Button>

            {/* Mode 2: Micro uniquement */}
            <Button
              onClick={() => handleStartRecording(false)}
              variant="outline"
              className="w-full h-14"
            >
              <Mic className="w-5 h-5 mr-2" />
              <div className="text-left flex-1">
                <div className="font-semibold">Micro uniquement</div>
                <div className="text-xs opacity-80">Si haut-parleur impossible</div>
              </div>
            </Button>

            {/* Ne pas enregistrer */}
            <Button
              onClick={() => setShowPopup(false)}
              variant="ghost"
              className="w-full text-slate-400"
            >
              Ne pas enregistrer
            </Button>
          </div>
        ) : (
          <Button
            onClick={handleStopRecording}
            variant="destructive"
            className="w-full"
          >
            <MicOff className="w-5 h-5 mr-2" />
            Arrêter l'enregistrement
          </Button>
        )}

        {/* Info */}
        <div className="mt-4 p-3 bg-slate-800/50 rounded text-xs text-slate-400">
          <p>
            <strong className="text-white">Mode haut-parleur :</strong> Active automatiquement
            le haut-parleur et enregistre les 2 voix (toi + client)
          </p>
          <p className="mt-2">
            <strong className="text-white">Après l'appel :</strong> Transcription automatique
            + identification client + création fiche si nouveau
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
