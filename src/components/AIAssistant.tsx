import { useState, useRef, useEffect } from 'react';
import { Bot, Send, Loader2, Sparkles, X, Trash2, Mic } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { perplexityService, PerplexityMessage, PERPLEXITY_MODELS } from '@/services/perplexityService';
import { useToast } from '@/hooks/use-toast';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

// Suggestions rapides
const QUICK_SUGGESTIONS = [
  '📊 Analyse mes performances',
  '👥 Clients à risque',
  '💰 Prévisions CA',
  '📦 État du stock',
  '✉️ Rédige un email',
];

export default function AIAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: '👋 Salut ! Je suis ton assistant IA ultra-intelligent, propulsé par Perplexity Pro.\n\n💡 Je peux t\'aider à:\n• Analyser tes données business\n• Prédire les tendances\n• Optimiser ton activité\n• Rédiger des messages\n• Et bien plus encore!\n\nQue puis-je faire pour toi ?',
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [conversationContext, setConversationContext] = useState<PerplexityMessage[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // Auto-scroll vers le bas
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (text?: string) => {
    const messageText = text || input;
    if (!messageText.trim() || isLoading) return;

    const userMessage: Message = {
      role: 'user',
      content: messageText,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      console.log('🤖 Envoi question à IA:', messageText);

      // Construire le contexte de conversation
      const newContext: PerplexityMessage[] = [
        ...conversationContext,
        { role: 'user', content: messageText },
      ];

      // Utiliser le contexte complet pour une conversation naturelle
      const response = await perplexityService.chat(
        [
          {
            role: 'system',
            content: `Tu es l'assistant IA expert de SUPERIA, application de gestion pour Johann, artisan réparateur de commodos COM2000.
Tu as accès à des données business et peux aider sur:
- Analyse de performance et KPIs
- Prédictions et prévisions
- Optimisation opérationnelle
- Rédaction de messages professionnels
- Conseils business stratégiques

Réponds de manière concise, professionnelle et actionnable. Utilise des emojis avec modération.`,
          },
          ...newContext,
        ],
        PERPLEXITY_MODELS.SONAR_LARGE,
        {
          temperature: 0.8,
          maxTokens: 2500,
        }
      );

      const assistantMessage: Message = {
        role: 'assistant',
        content: response,
        timestamp: new Date(),
      };

      // Mettre à jour le contexte pour la prochaine question
      setConversationContext([
        ...newContext,
        { role: 'assistant', content: response },
      ].slice(-10)); // Garder les 10 derniers échanges

      setMessages(prev => [...prev, assistantMessage]);
      console.log('✅ Réponse IA reçue');
    } catch (error: unknown) {
      console.error('❌ Erreur IA:', error);
      toast({
        title: '❌ Erreur IA',
        description: error instanceof Error ? error.message : 'Impossible de contacter l\'assistant IA',
        variant: 'destructive',
      });

      const errorMessage: Message = {
        role: 'assistant',
        content: '😔 Désolé, je rencontre un problème technique. Réessaye dans un instant.',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickSuggestion = (suggestion: string) => {
    setInput(suggestion);
    // Envoi automatique après un court délai pour montrer l'input
    setTimeout(() => handleSend(suggestion), 100);
  };

  const handleClearConversation = () => {
    setMessages([
      {
        role: 'assistant',
        content: '🔄 Conversation réinitialisée.\n\nComment puis-je t\'aider ?',
        timestamp: new Date(),
      },
    ]);
    setConversationContext([]);
    toast({
      title: '🗑️ Conversation effacée',
      description: 'L\'historique a été réinitialisé',
    });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!isOpen) {
    return (
      <Button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-20 md:bottom-6 right-6 h-14 w-14 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 shadow-lg z-50"
        size="icon"
        aria-label="Ouvrir assistant IA"
      >
        <Bot size={24} className="text-white" />
      </Button>
    );
  }

  return (
    <Card className="fixed inset-4 md:bottom-6 md:right-6 md:left-auto md:top-auto md:w-[420px] md:h-[600px] w-auto h-auto shadow-2xl z-50 flex flex-col bg-slate-800 border-slate-700">
      <CardHeader className="pb-3 border-b border-slate-700">
        <div className="flex items-center justify-between">
          <CardTitle className="text-white flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 flex items-center justify-center animate-pulse">
              <Sparkles size={16} className="text-white" />
            </div>
            Assistant IA Ultra
          </CardTitle>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleClearConversation}
              className="text-slate-400 hover:text-white"
              title="Effacer la conversation"
            >
              <Trash2 size={16} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsOpen(false)}
              className="text-slate-400 hover:text-white"
            >
              <X size={20} />
            </Button>
          </div>
        </div>
        <div className="flex items-center gap-2 mt-1">
          <Badge variant="secondary" className="bg-purple-500/20 text-purple-400 border-purple-500/50 text-xs">
            Perplexity Pro
          </Badge>
          <Badge variant="secondary" className="bg-green-500/20 text-green-400 border-green-500/50 text-xs">
            ● En ligne
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] rounded-lg p-3 ${
                message.role === 'user'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-700 text-slate-100'
              }`}
            >
              <p className="text-sm whitespace-pre-wrap">{message.content}</p>
              <p className="text-xs opacity-60 mt-1">
                {message.timestamp.toLocaleTimeString('fr-FR', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-slate-700 rounded-lg p-3 flex items-center gap-2">
              <Loader2 className="animate-spin text-purple-400" size={20} />
              <span className="text-sm text-slate-300">L'IA réfléchit...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </CardContent>

      <div className="p-4 border-t border-slate-700 space-y-3">
        {/* Suggestions rapides */}
        {messages.length <= 2 && !isLoading && (
          <div className="space-y-2">
            <p className="text-xs text-slate-400 font-medium">Suggestions rapides:</p>
            <div className="flex flex-wrap gap-2">
              {QUICK_SUGGESTIONS.map((suggestion, index) => (
                <Button
                  key={index}
                  variant="outline"
                  size="sm"
                  onClick={() => handleQuickSuggestion(suggestion)}
                  className="text-xs bg-slate-700 border-slate-600 text-slate-200 hover:bg-slate-600 hover:text-white"
                >
                  {suggestion}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <div className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Pose ta question..."
            className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-400"
            disabled={isLoading}
          />
          <Button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
            size="icon"
          >
            <Send size={18} />
          </Button>
        </div>
        <p className="text-xs text-slate-500 mt-2">
          Appuie sur Entrée pour envoyer
        </p>
      </div>
    </Card>
  );
}
