import React, { useState, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Mic, MicOff, Send, Phone, PhoneOff } from 'lucide-react';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface ClientInfo {
  nom?: string;
  telephone?: string;
  probleme?: string;
  diagnostic?: string;
}

const VoiceAIChat = () => {
  const { toast } = useToast();
  const [isRecording, setIsRecording] = useState(false);
  const [isCallActive, setIsCallActive] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [clientInfo, setClientInfo] = useState<ClientInfo>({});
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const startCall = () => {
    setIsCallActive(true);
    setMessages([{
      id: crypto.randomUUID(),
      role: 'assistant',
      content: 'Communication vocale IA activée. Je suis prêt à vous aider pour diagnostiquer les problèmes techniques. Décrivez-moi le problème rencontré.',
      timestamp: new Date()
    }]);
    
    toast({
      title: "Communication IA activée",
      description: "L'assistant IA est prêt à analyser vos appels",
    });
  };

  const endCall = () => {
    setIsCallActive(false);
    setIsRecording(false);
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
    }
    
    toast({
      title: "Communication IA désactivée",
      description: "L'analyse de l'appel est terminée",
    });
  };

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          sampleRate: 24000,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
      
      audioChunksRef.current = [];
      mediaRecorderRef.current = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });
      
      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };
      
      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await processAudioTranscription(audioBlob);
        
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
      };
      
      mediaRecorderRef.current.start();
      setIsRecording(true);
      
      toast({
        title: "Enregistrement démarré",
        description: "Parlez maintenant, l'IA vous écoute...",
      });
    } catch (error) {
      console.error('Error starting recording:', error);
      toast({
        title: "Erreur d'enregistrement",
        description: "Impossible d'accéder au microphone",
        variant: "destructive",
      });
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  }, [isRecording]);

  const processAudioTranscription = async (audioBlob: Blob) => {
    // Pour cette démo, on simule la transcription
    // Dans un vrai projet, on utiliserait une API de transcription
    const simulatedTranscription = "Le client signale un problème de connexion internet intermittent depuis ce matin.";
    
    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: simulatedTranscription,
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, userMessage]);
    await sendToAI(simulatedTranscription);
  };

  const sendMessage = async () => {
    if (!inputMessage.trim()) return;
    
    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: inputMessage,
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, userMessage]);
    await sendToAI(inputMessage);
    setInputMessage('');
  };

  const sendToAI = useCallback(async (message: string) => {
    setIsLoading(true);
    
    try {
      const conversationHistory = messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }));

      const { data, error } = await supabase.functions.invoke('voice-ai-chat', {
        body: {
          message,
          conversationHistory
        }
      });

      if (error) {
        throw error;
      }

      const aiMessage: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: data.response,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, aiMessage]);
      
      // Extraction automatique des informations client
      extractClientInfo(data.response);
      
    } catch (error) {
      console.error('Error sending message to AI:', error);
      toast({
        title: "Erreur de communication",
        description: "Impossible de contacter l'assistant IA",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [messages, toast]);

  const extractClientInfo = (aiResponse: string) => {
    // Extraction simple basée sur des mots-clés
    const newInfo: ClientInfo = { ...clientInfo };
    
    if (aiResponse.includes('diagnostic') || aiResponse.includes('problème')) {
      newInfo.diagnostic = aiResponse;
    }
    
    setClientInfo(newInfo);
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <Card className="p-6 card-gradient">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-primary">Communication Vocale IA</h2>
          <div className="flex gap-2">
            {!isCallActive ? (
              <Button onClick={startCall} className="bg-success hover:bg-success/90">
                <Phone className="h-4 w-4 mr-2" />
                Démarrer l'appel IA
              </Button>
            ) : (
              <Button onClick={endCall} variant="destructive">
                <PhoneOff className="h-4 w-4 mr-2" />
                Terminer l'appel
              </Button>
            )}
          </div>
        </div>
        
        {isCallActive && (
          <div className="flex gap-2 mb-4">
            {!isRecording ? (
              <Button onClick={startRecording} className="bg-primary hover:bg-primary/90">
                <Mic className="h-4 w-4 mr-2" />
                Commencer l'écoute
              </Button>
            ) : (
              <Button onClick={stopRecording} variant="secondary">
                <MicOff className="h-4 w-4 mr-2" />
                Arrêter l'écoute
              </Button>
            )}
          </div>
        )}
      </Card>

      {isCallActive && (
        <>
          <Card className="p-6 max-h-96 overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4 text-primary">Conversation</h3>
            <div className="space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[70%] p-3 rounded-lg ${
                      message.role === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-secondary text-secondary-foreground'
                    }`}
                  >
                    <p className="text-sm">{message.content}</p>
                    <span className="text-xs opacity-70">
                      {message.timestamp.toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              ))}
              
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-secondary text-secondary-foreground p-3 rounded-lg">
                    <div className="flex items-center gap-2">
                      <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full"></div>
                      <span className="text-sm">L'IA analyse...</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4 text-primary">Saisie manuelle</h3>
            <div className="flex gap-2">
              <Textarea
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder="Tapez votre message ou les informations du client..."
                className="flex-1"
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
              />
              <Button 
                onClick={sendMessage} 
                disabled={!inputMessage.trim() || isLoading}
                className="bg-primary hover:bg-primary/90"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </Card>

          {clientInfo.diagnostic && (
            <Card className="p-6 border-success/20 bg-success/5">
              <h3 className="text-lg font-semibold mb-4 text-success">Diagnostic IA</h3>
              <p className="text-sm">{clientInfo.diagnostic}</p>
            </Card>
          )}
        </>
      )}
    </div>
  );
};

export default VoiceAIChat;