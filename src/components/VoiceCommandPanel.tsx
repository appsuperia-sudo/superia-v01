/**
 * 🎤 Voice Command Panel - Interface Assistant Vocal Mains Libres
 * SUPERIA V1.0 - UI pour contrôle vocal
 */

import React, { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useVoiceCommands } from '@/hooks/useVoiceCommands';
import { voiceCommandExecutor } from '@/services/voiceCommandExecutor';
import { VoiceCommand } from '@/types/voice';
import { Mic, MicOff, Volume2, Radio } from 'lucide-react';

export const VoiceCommandPanel: React.FC = () => {
  const [executionResults, setExecutionResults] = useState<string[]>([]);

  const {
    isListening,
    isAwake,
    feedback,
    lastCommand,
    commands,
    start,
    stop,
    speak,
    clearHistory,
  } = useVoiceCommands({
    enableFeedback: true,
    enableTTS: true,
    onCommand: handleCommand,
  });

  /**
   * Exécute une commande vocale
   */
  async function handleCommand(command: VoiceCommand) {
    console.log('🎯 Exécution commande:', command);

    try {
      const result = await voiceCommandExecutor.execute(command);

      // Ajouter résultat à l'historique
      setExecutionResults(prev => [result.text, ...prev].slice(0, 10));

      // Prononcer le résultat
      await speak(result.text);

      // Exécuter l'action si présente
      if (result.action) {
        result.action();
      }
    } catch (error) {
      console.error('❌ Erreur exécution commande:', error);
      await speak("Une erreur s'est produite lors de l'exécution de la commande");
    }
  }

  /**
   * Status badge
   */
  const getStatusBadge = () => {
    if (!isListening) {
      return <Badge variant="secondary">🔇 Inactif</Badge>;
    }

    if (isAwake) {
      return <Badge variant="default" className="bg-success animate-pulse">🎤 En écoute</Badge>;
    }

    return <Badge variant="outline">👂 Attente wake word</Badge>;
  };

  /**
   * Feedback visuel
   */
  const getFeedbackIcon = () => {
    if (!feedback) return null;

    const icons = {
      listening: '👂',
      processing: '🧠',
      speaking: '🔊',
      idle: '💤',
      error: '❌',
    };

    return icons[feedback.type] || '🤖';
  };

  return (
    <div className="space-y-4">
      {/* Panneau de contrôle */}
      <Card className="p-6 card-gradient">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Radio className={`h-6 w-6 ${isListening ? 'text-success animate-pulse' : 'text-muted-foreground'}`} />
            <div>
              <h2 className="text-xl font-bold">Assistant Vocal Mains Libres</h2>
              <p className="text-sm text-muted-foreground">
                Dites "Hey Superia" puis votre commande
              </p>
            </div>
          </div>
          {getStatusBadge()}
        </div>

        <div className="flex gap-2 mb-4">
          {!isListening ? (
            <Button onClick={start} className="bg-success hover:bg-success/90">
              <Mic className="h-4 w-4 mr-2" />
              Activer l'écoute
            </Button>
          ) : (
            <Button onClick={stop} variant="destructive">
              <MicOff className="h-4 w-4 mr-2" />
              Désactiver
            </Button>
          )}

          <Button onClick={() => speak("Test de synthèse vocale")} variant="outline">
            <Volume2 className="h-4 w-4 mr-2" />
            Test vocal
          </Button>

          <Button onClick={clearHistory} variant="ghost" size="sm">
            🗑️ Effacer
          </Button>
        </div>

        {/* Feedback en temps réel */}
        {feedback && (
          <div className="flex items-center gap-2 p-3 bg-secondary/50 rounded-lg">
            <span className="text-2xl">{getFeedbackIcon()}</span>
            <div className="flex-1">
              <p className="text-sm font-medium capitalize">{feedback.type}</p>
              {feedback.message && (
                <p className="text-xs text-muted-foreground">{feedback.message}</p>
              )}
            </div>
            {feedback.confidence !== undefined && (
              <Badge variant="outline">
                {(feedback.confidence * 100).toFixed(0)}%
              </Badge>
            )}
          </div>
        )}
      </Card>

      {/* Dernière commande */}
      {lastCommand && (
        <Card className="p-4 border-primary/20 bg-primary/5">
          <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
            <span>🎯</span> Dernière commande
          </h3>
          <div className="space-y-1">
            <p className="text-sm">
              <span className="font-mono bg-secondary px-2 py-1 rounded">
                {lastCommand.raw}
              </span>
            </p>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Badge variant="secondary">{lastCommand.type}</Badge>
              <span>•</span>
              <span>{(lastCommand.confidence * 100).toFixed(0)}% confiance</span>
              <span>•</span>
              <span>{lastCommand.timestamp.toLocaleTimeString()}</span>
            </div>
          </div>
        </Card>
      )}

      {/* Résultats d'exécution */}
      {executionResults.length > 0 && (
        <Card className="p-4">
          <h3 className="text-sm font-semibold mb-3">📊 Résultats</h3>
          <div className="space-y-2">
            {executionResults.map((result, idx) => (
              <div
                key={idx}
                className="p-2 bg-secondary/30 rounded text-sm border-l-2 border-success"
              >
                {result}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Historique commandes */}
      {commands.length > 0 && (
        <Card className="p-4">
          <h3 className="text-sm font-semibold mb-3">📝 Historique ({commands.length})</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {commands.slice().reverse().map((cmd, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-2 bg-secondary/20 rounded text-xs"
              >
                <div className="flex items-center gap-2 flex-1">
                  <Badge variant="outline" className="text-xs">
                    {cmd.type}
                  </Badge>
                  <span className="truncate">{cmd.raw}</span>
                </div>
                <span className="text-muted-foreground">
                  {cmd.timestamp.toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Commandes disponibles */}
      <Card className="p-4">
        <h3 className="text-sm font-semibold mb-3">💡 Commandes disponibles</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
          <div className="p-2 bg-secondary/20 rounded">
            <span className="font-semibold">🔍</span> "Cherche client Dupont"
          </div>
          <div className="p-2 bg-secondary/20 rounded">
            <span className="font-semibold">➕</span> "Crée intervention Peugeot 308"
          </div>
          <div className="p-2 bg-secondary/20 rounded">
            <span className="font-semibold">📱</span> "Envoie SMS à Dupont"
          </div>
          <div className="p-2 bg-secondary/20 rounded">
            <span className="font-semibold">📅</span> "Affiche planning"
          </div>
          <div className="p-2 bg-secondary/20 rounded">
            <span className="font-semibold">📦</span> "Vérifie stock COM2000"
          </div>
          <div className="p-2 bg-secondary/20 rounded">
            <span className="font-semibold">🧾</span> "Crée facture Dupont"
          </div>
        </div>
      </Card>
    </div>
  );
};
