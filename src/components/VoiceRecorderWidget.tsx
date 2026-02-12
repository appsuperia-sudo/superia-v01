/**
 * WIDGET ENREGISTREMENT VOCAL
 * Interface UI pour notes vocales interventions
 */

import { useState, useEffect } from 'react';
import { Mic, Square, Play, Pause, Trash2, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { voiceRecorderService, VoiceNote } from '@/services/voiceRecorderService';
import { notificationService } from '@/services/notificationService';

interface VoiceRecorderWidgetProps {
  interventionId: string;
  onNoteAdded?: (note: VoiceNote) => void;
}

export function VoiceRecorderWidget({ interventionId, onNoteAdded }: VoiceRecorderWidgetProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [duration, setDuration] = useState(0);
  const [voiceNotes, setVoiceNotes] = useState<VoiceNote[]>([]);
  const [loading, setLoading] = useState(false);

  // Charger notes existantes
  useEffect(() => {
    loadVoiceNotes();
  }, [interventionId]);

  // Update durée temps réel
  useEffect(() => {
    if (!isRecording || isPaused) return;

    const interval = setInterval(() => {
      const state = voiceRecorderService.getRecordingState();
      setDuration(state.duration);
    }, 1000);

    return () => clearInterval(interval);
  }, [isRecording, isPaused]);

  const loadVoiceNotes = async () => {
    const notes = await voiceRecorderService.getVoiceNotes(interventionId);
    setVoiceNotes(notes);
  };

  const handleStartRecording = async () => {
    try {
      setLoading(true);

      const success = await voiceRecorderService.startRecording(interventionId);

      if (success) {
        setIsRecording(true);
        setIsPaused(false);
        setDuration(0);
        notificationService.success('🎤 Enregistrement démarré');
      } else {
        notificationService.error('Impossible de démarrer l\'enregistrement');
      }
    } catch (error: unknown) {
      console.error('Erreur démarrage enregistrement:', error);
      notificationService.error(error instanceof Error ? error.message : 'Erreur enregistrement');
    } finally {
      setLoading(false);
    }
  };

  const handleStopRecording = async () => {
    try {
      setLoading(true);

      const note = await voiceRecorderService.stopRecording();

      if (note) {
        setIsRecording(false);
        setIsPaused(false);
        setDuration(0);
        await loadVoiceNotes();
        notificationService.success('✅ Note vocale enregistrée');

        if (onNoteAdded) {
          onNoteAdded(note);
        }
      }
    } catch (error) {
      console.error('Erreur arrêt enregistrement:', error);
      notificationService.error('Erreur sauvegarde note vocale');
    } finally {
      setLoading(false);
    }
  };

  const handlePauseRecording = async () => {
    try {
      await voiceRecorderService.pauseRecording();
      setIsPaused(true);
      notificationService.info('⏸️ Enregistrement en pause');
    } catch (error) {
      console.error('Erreur pause:', error);
    }
  };

  const handleResumeRecording = async () => {
    try {
      await voiceRecorderService.resumeRecording();
      setIsPaused(false);
      notificationService.info('▶️ Enregistrement repris');
    } catch (error) {
      console.error('Erreur reprise:', error);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!confirm('Supprimer cette note vocale ?')) return;

    try {
      const success = await voiceRecorderService.deleteVoiceNote(noteId);
      if (success) {
        await loadVoiceNotes();
        notificationService.success('Note vocale supprimée');
      }
    } catch (error) {
      console.error('Erreur suppression:', error);
      notificationService.error('Erreur suppression note vocale');
    }
  };

  const formatDuration = (seconds: number): string => {
    return voiceRecorderService.formatDuration(seconds);
  };

  return (
    <div className="space-y-4">
      {/* Enregistreur */}
      <Card className="p-4 bg-gradient-to-br from-slate-900 to-slate-800 border-slate-700">
        <div className="flex items-center justify-between">
          {/* Statut */}
          <div className="flex items-center gap-3">
            {isRecording && (
              <>
                <div className={`w-3 h-3 rounded-full ${isPaused ? 'bg-yellow-500' : 'bg-red-500 animate-pulse'}`} />
                <span className="text-white font-mono text-lg">
                  {formatDuration(duration)}
                </span>
                {isPaused && <span className="text-yellow-500 text-sm">EN PAUSE</span>}
              </>
            )}
            {!isRecording && (
              <span className="text-slate-400 text-sm">Prêt à enregistrer</span>
            )}
          </div>

          {/* Contrôles */}
          <div className="flex gap-2">
            {!isRecording && (
              <Button
                onClick={handleStartRecording}
                disabled={loading}
                className="bg-red-600 hover:bg-red-700"
              >
                <Mic className="w-4 h-4 mr-2" />
                Enregistrer
              </Button>
            )}

            {isRecording && !isPaused && (
              <>
                <Button
                  onClick={handlePauseRecording}
                  variant="outline"
                  size="sm"
                >
                  <Pause className="w-4 h-4" />
                </Button>
                <Button
                  onClick={handleStopRecording}
                  disabled={loading}
                  variant="destructive"
                  size="sm"
                >
                  <Square className="w-4 h-4 mr-2" />
                  Terminer
                </Button>
              </>
            )}

            {isRecording && isPaused && (
              <>
                <Button
                  onClick={handleResumeRecording}
                  variant="outline"
                  size="sm"
                >
                  <Play className="w-4 h-4" />
                </Button>
                <Button
                  onClick={handleStopRecording}
                  disabled={loading}
                  variant="destructive"
                  size="sm"
                >
                  <Square className="w-4 h-4 mr-2" />
                  Terminer
                </Button>
              </>
            )}
          </div>
        </div>
      </Card>

      {/* Liste notes vocales existantes */}
      {voiceNotes.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-slate-300">
            Notes vocales ({voiceNotes.length})
          </h4>

          {voiceNotes.map((note) => (
            <Card key={note.id} className="p-3 bg-slate-800 border-slate-700">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {/* Icône audio */}
                  <div className="w-10 h-10 rounded-lg bg-blue-600/20 flex items-center justify-center">
                    <Mic className="w-5 h-5 text-blue-400" />
                  </div>

                  {/* Infos */}
                  <div>
                    <div className="text-sm text-white font-medium">
                      {formatDuration(note.duration)}
                    </div>
                    <div className="text-xs text-slate-400">
                      {new Date(note.createdAt).toLocaleString('fr-FR', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                      {' · '}
                      {voiceRecorderService.formatFileSize(note.size)}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  {/* Lecteur audio natif */}
                  <audio
                    controls
                    className="h-8"
                    preload="metadata"
                  >
                    <source src={note.url} type="audio/aac" />
                  </audio>

                  {/* Bouton suppression */}
                  <Button
                    onClick={() => handleDeleteNote(note.id)}
                    variant="ghost"
                    size="sm"
                    className="text-red-400 hover:text-red-300 hover:bg-red-950/20"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
