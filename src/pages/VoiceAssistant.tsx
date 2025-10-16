/**
 * 🎤 Page Assistant Vocal Mains Libres
 * SUPERIA V1.0 - Interface complète pour commandes vocales
 */

import React from 'react';
import { VoiceCommandPanel } from '@/components/VoiceCommandPanel';
import { Card } from '@/components/ui/card';
import { AlertCircle, Mic } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const VoiceAssistant = () => {
  // Vérification support navigateur
  const isSpeechSupported = 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-12 w-12 rounded-full bg-gradient-to-r from-purple-500 to-blue-500 flex items-center justify-center">
            <Mic className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white">
              Assistant Vocal Mains Libres
            </h1>
            <p className="text-slate-400">
              Contrôlez SUPERIA avec votre voix pendant vos réparations
            </p>
          </div>
        </div>

        {/* Description */}
        <Card className="p-6 bg-gradient-to-r from-purple-900/20 to-blue-900/20 border-purple-500/20">
          <h2 className="text-lg font-semibold mb-2 text-white">🚀 Comment ça marche ?</h2>
          <div className="space-y-2 text-sm text-slate-300">
            <p>
              <span className="font-semibold text-purple-400">1.</span> Activez l'écoute en cliquant sur "Activer l'écoute"
            </p>
            <p>
              <span className="font-semibold text-purple-400">2.</span> Dites "<span className="font-mono bg-purple-900/40 px-2 py-0.5 rounded">Hey Superia</span>" pour réveiller l'assistant
            </p>
            <p>
              <span className="font-semibold text-purple-400">3.</span> Prononcez votre commande (ex: "cherche client Dupont")
            </p>
            <p>
              <span className="font-semibold text-purple-400">4.</span> SUPERIA exécute l'action et vous répond vocalement
            </p>
          </div>
        </Card>
      </div>

      {/* Support browser check */}
      {!isSpeechSupported && (
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Navigateur non compatible</AlertTitle>
          <AlertDescription>
            Votre navigateur ne supporte pas la reconnaissance vocale.
            Veuillez utiliser Chrome, Edge ou Safari pour cette fonctionnalité.
          </AlertDescription>
        </Alert>
      )}

      {/* Panel principal */}
      {isSpeechSupported && <VoiceCommandPanel />}

      {/* Info sécurité */}
      <Card className="mt-6 p-4 bg-slate-800/40 border-slate-700">
        <h3 className="text-sm font-semibold mb-2 text-slate-300">🔒 Confidentialité</h3>
        <p className="text-xs text-slate-400">
          La reconnaissance vocale s'effectue directement dans votre navigateur via Web Speech API.
          Aucun audio n'est envoyé à des serveurs tiers sans votre consentement.
          Les commandes sont analysées localement et via l'API Perplexity pour le parsing NLP avancé.
        </p>
      </Card>

      {/* Exemples d'usage */}
      <Card className="mt-6 p-6 bg-gradient-to-r from-green-900/10 to-blue-900/10 border-green-500/20">
        <h3 className="text-lg font-semibold mb-4 text-white">💡 Cas d'usage recommandés</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-slate-800/40 rounded-lg border border-slate-700">
            <h4 className="font-semibold text-green-400 mb-2">🔧 Pendant une réparation</h4>
            <p className="text-xs text-slate-300 mb-2">
              Vos mains sont occupées ? Utilisez la voix pour :
            </p>
            <ul className="text-xs text-slate-400 space-y-1">
              <li>• "Affiche planning" - Voir les interventions du jour</li>
              <li>• "Cherche client Martin" - Retrouver un dossier</li>
              <li>• "Vérifie stock airbag" - Contrôler disponibilité</li>
            </ul>
          </div>

          <div className="p-4 bg-slate-800/40 rounded-lg border border-slate-700">
            <h4 className="font-semibold text-blue-400 mb-2">📱 Gestion rapide</h4>
            <p className="text-xs text-slate-300 mb-2">
              Gagnez du temps avec :
            </p>
            <ul className="text-xs text-slate-400 space-y-1">
              <li>• "Envoie SMS à Dupont" - Communication client</li>
              <li>• "Crée intervention Peugeot 308" - Nouvelle tâche</li>
              <li>• "Crée facture Dupont" - Génération rapide</li>
            </ul>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default VoiceAssistant;
