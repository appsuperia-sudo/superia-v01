import { useState, useEffect, memo } from "react";
import { Send, Bot, Clock, CheckCircle, Users, MessageSquare, Sparkles, Loader2, Trash2, RefreshCw, Inbox } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useClients } from "@/hooks/useClients";
import { perplexityService } from "@/services/perplexityService";
import { smsProcessingService, type SMSProcessingResult } from "@/services/smsProcessingService";
import { CheckNewSMSButton } from "@/components/ai/CheckNewSMSButton";
import { localStorageService } from '@/services/localStorageService';

interface Message {
  id: string;
  client_id: string;
  client_nom: string;
  contenu: string;
  type: "manuel" | "ia" | "template";
  statut: "envoye" | "en_attente" | "echec";
  timestamp: string;
}

// Templates basés sur analyse 8836 SMS réels
const SMS_TEMPLATES = {
  reparation_terminee: "Bonjour {nom}, votre commodo COM2000 est réparé et testé. Vous pouvez venir le récupérer. Cordialement.",
  rappel_rdv: "Bonjour {nom}, rappel RDV {date} à {heure} pour diagnostic de votre commodo. À bientôt !",
  facture_impayee: "Bonjour {nom}, votre facture {numero} est en attente de paiement. Merci de régulariser. Cordialement.",
  devis_disponible: "Bonjour {nom}, votre devis pour réparation COM2000 est prêt : {montant}€. Confirmation sous 48h. Cordialement.",
  piece_commandee: "Bonjour {nom}, la pièce pour votre commodo est commandée. Délai estimé : {jours} jours. Je vous tiens informé.",
  reception_colis: "Bonjour {nom}, j'ai bien reçu votre commodo. Je commence le diagnostic aujourd'hui. Je vous tiens informé.",
  diagnostic_termine: "Bonjour {nom}, diagnostic terminé : {diagnostic}. Devis : {montant}€. Votre accord pour réparer ?",
  envoi_colis: "Bonjour {nom}, votre commodo réparé a été expédié ce jour. Suivi : {numero_suivi}. Réception sous 48-72h.",
  paiement_recu: "Bonjour {nom}, paiement bien reçu. Merci pour votre confiance ! N'hésitez pas pour toute question.",
  garantie_rappel: "Bonjour {nom}, votre commodo réparé il y a {mois} mois est toujours sous garantie. Tout fonctionne bien ?",
};

const SMS = memo(() => {
  const { toast } = useToast();
  const { data: clientsData } = useClients();

  // Protection array avec Array.isArray()
  const clients = (() => {
    if (!clientsData?.pages) return [];
    const flattened = clientsData.pages.flatMap(page => page.data || []);
    return Array.isArray(flattened) ? flattened : [];
  })();

  const [message, setMessage] = useState("");
  const [selectedClientId, setSelectedClientId] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingResult, setProcessingResult] = useState<SMSProcessingResult | null>(null);

  // Chargement historique depuis localStorage
  useEffect(() => {
    const savedMessages = localStorageService.get<Message[]>('superia_sms_history');
    if (savedMessages) {
      setMessages(savedMessages);
    }
  }, []);

  // Sauvegarde automatique
  const saveMessages = (newMessages: Message[]) => {
    setMessages(newMessages);
    localStorageService.set('superia_sms_history', newMessages);
  };

  // Génération SMS avec IA Perplexity
  const handleGenerateAI = async () => {
    if (!selectedClientId) {
      toast({
        title: "⚠️ Client requis",
        description: "Sélectionnez un client pour générer un SMS IA",
        variant: "destructive"
      });
      return;
    }

    const selectedClient = clients.find(c => c.id === selectedClientId);
    if (!selectedClient) return;

    setIsGenerating(true);
    console.log('🤖 Génération SMS IA pour:', selectedClient.nom);

    try {
      const contextInfo = message.trim() || "réparation en cours";

      const sms = await perplexityService.genererReponseSMS({
        clientNom: selectedClient.nom,
        probleme: contextInfo,
        statut: "en_cours",
        derniersMessages: messages
          .filter(m => m.client_id === selectedClientId)
          .slice(-3)
          .map(m => m.contenu)
      });

      setMessage(sms);
      console.log('✅ SMS IA généré:', sms);

      toast({
        title: "✨ SMS généré avec IA !",
        description: "Message personnalisé créé par Perplexity Pro",
      });
    } catch (error: unknown) {
      console.error('❌ Erreur génération SMS IA:', error);
      toast({
        title: "❌ Erreur génération IA",
        description: error instanceof Error ? error.message : "Impossible de générer le SMS",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  };

  // Utiliser un template
  const handleUseTemplate = (templateKey: keyof typeof SMS_TEMPLATES) => {
    const selectedClient = clients.find(c => c.id === selectedClientId);
    if (!selectedClient) {
      toast({
        title: "⚠️ Client requis",
        description: "Sélectionnez un client d'abord",
        variant: "destructive"
      });
      return;
    }

    let template = SMS_TEMPLATES[templateKey];
    template = template.replace('{nom}', selectedClient.nom);
    template = template.replace('{date}', new Date().toLocaleDateString('fr-FR'));
    template = template.replace('{heure}', '14h00');
    template = template.replace('{montant}', '280');
    template = template.replace('{numero}', 'FAC-2025-0001');
    template = template.replace('{jours}', '3-5');
    template = template.replace('{diagnostic}', 'Relais défectueux');
    template = template.replace('{numero_suivi}', 'LA123456789FR');
    template = template.replace('{mois}', '6');

    setMessage(template);
  };

  // Envoi SMS
  const handleSend = async () => {
    if (!message.trim()) {
      toast({
        title: "⚠️ Message vide",
        description: "Écrivez un message avant d'envoyer",
        variant: "destructive"
      });
      return;
    }

    if (!selectedClientId) {
      toast({
        title: "⚠️ Client requis",
        description: "Sélectionnez un destinataire",
        variant: "destructive"
      });
      return;
    }

    const selectedClient = clients.find(c => c.id === selectedClientId);
    if (!selectedClient) return;

    setIsSending(true);
    console.log('📱 Envoi SMS à:', selectedClient.nom, '→', message);

    // Simulation envoi (en production : API SMS réelle)
    setTimeout(() => {
      const newMessage: Message = {
        id: crypto.randomUUID(),
        client_id: selectedClientId,
        client_nom: selectedClient.nom,
        contenu: message,
        type: message.includes('IA') || message.length < 50 ? 'ia' : 'manuel',
        statut: 'envoye',
        timestamp: new Date().toISOString()
      };

      saveMessages([newMessage, ...messages]);

      toast({
        title: "✅ SMS envoyé !",
        description: `Message envoyé à ${selectedClient.nom}`,
      });

      setMessage("");
      setIsSending(false);
    }, 1500);
  };

  // Supprimer message
  const handleDelete = (id: string) => {
    saveMessages(messages.filter(m => m.id !== id));
    toast({
      title: "🗑️ Message supprimé",
      description: "Message retiré de l'historique"
    });
  };

  // Vérifier et traiter les SMS reçus
  const handleProcessNewSMS = async () => {
    setIsProcessing(true);
    setProcessingResult(null);

    try {
      toast({
        title: "🔄 Vérification SMS...",
        description: "Lecture des nouveaux SMS"
      });

      const result = await smsProcessingService.processNewSMS();
      setProcessingResult(result);

      if (result.totalProcessed === 0) {
        toast({
          title: "✅ Aucun nouveau SMS",
          description: "Aucun SMS depuis la dernière vérification"
        });
      } else {
        toast({
          title: `✅ ${result.totalProcessed} SMS traités !`,
          description: `${result.clientsUpdated.length} clients mis à jour`,
        });
      }
    } catch (error: unknown) {
      toast({
        title: "❌ Erreur",
        description: error instanceof Error ? error.message : 'Erreur traitement SMS',
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const getStatusBadge = (statut: Message["statut"]) => {
    const config = {
      envoye: { className: "bg-green-500/20 text-green-400 border-green-500/50", label: "Envoyé", icon: CheckCircle },
      en_attente: { className: "bg-yellow-500/20 text-yellow-400 border-yellow-500/50", label: "En attente", icon: Clock },
      echec: { className: "bg-red-500/20 text-red-400 border-red-500/50", label: "Échec", icon: CheckCircle }
    };

    const { className, label, icon: Icon } = config[statut];
    return (
      <Badge className={className}>
        <Icon size={12} className="mr-1" />
        {label}
      </Badge>
    );
  };

  const getTypeBadge = (type: Message["type"]) => {
    const config = {
      manuel: { className: "bg-slate-600/50 text-slate-300", label: "Manuel", icon: null },
      ia: { className: "bg-purple-500/20 text-purple-300 border-purple-500/50", label: "IA", icon: Bot },
      template: { className: "bg-blue-500/20 text-blue-300 border-blue-500/50", label: "Template", icon: null }
    };

    const { className, label, icon: Icon } = config[type];
    return (
      <Badge className={className}>
        {Icon && <Icon size={12} className="mr-1" />}
        {label}
      </Badge>
    );
  };

  return (
    <div className="p-4 space-y-6 min-h-screen">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 rounded-2xl p-4 border border-slate-600">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center">
            <MessageSquare size={24} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              💬 SMS Manager IA
            </h1>
            <p className="text-slate-400 text-sm">
              Communication client avec Perplexity Pro
            </p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
          <CardContent className="p-4 text-center">
            <MessageSquare className="mx-auto mb-2 text-blue-400" size={20} />
            <p className="text-2xl font-bold text-white">{messages.length}</p>
            <p className="text-xs text-slate-400">Total envoyés</p>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
          <CardContent className="p-4 text-center">
            <Bot className="mx-auto mb-2 text-purple-400" size={20} />
            <p className="text-2xl font-bold text-white">{messages.filter(m => m.type === "ia").length}</p>
            <p className="text-xs text-slate-400">Via IA</p>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
          <CardContent className="p-4 text-center">
            <Users className="mx-auto mb-2 text-green-400" size={20} />
            <p className="text-2xl font-bold text-white">{clients.length}</p>
            <p className="text-xs text-slate-400">Clients</p>
          </CardContent>
        </Card>
      </div>

      {/* Boutons Vérification SMS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Bouton existant - Vérification SMS Intelligente */}
        <Card className="bg-gradient-to-br from-purple-900/30 to-blue-900/30 border-purple-500/50">
          <CardContent className="p-6">
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <Inbox className="text-purple-400" size={24} />
                <h3 className="text-lg font-bold text-white">Vérification SMS (Perplexity)</h3>
              </div>
              <p className="text-sm text-slate-300">
                Vérifie les SMS reçus et met à jour automatiquement les fiches clients avec IA
              </p>
              <Button
                onClick={handleProcessNewSMS}
                disabled={isProcessing}
                className="w-full bg-gradient-to-r from-purple-600 to-blue-600"
              >
                {isProcessing ? (
                  <>
                    <Loader2 size={20} className="mr-2 animate-spin" />
                    Traitement...
                  </>
                ) : (
                  <>
                    <RefreshCw size={20} className="mr-2" />
                    Vérifier SMS (Perplexity)
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Nouveau bouton - AI SMS Intelligence */}
        <Card className="bg-gradient-to-br from-blue-900/30 to-cyan-900/30 border-cyan-500/50">
          <CardContent className="p-6">
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <Bot className="text-cyan-400" size={24} />
                <h3 className="text-lg font-bold text-white">AI SMS Intelligence ⭐ NOUVEAU</h3>
              </div>
              <p className="text-sm text-slate-300">
                Analyse avancée avec détection statut commodo (7 statuts), urgence et actions suggérées
              </p>
              <CheckNewSMSButton className="w-full bg-gradient-to-r from-cyan-600 to-blue-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Nouveau SMS */}
      <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Send size={20} className="text-blue-400" />
            Nouveau SMS
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Select value={selectedClientId} onValueChange={(value) => {
              console.log('📋 Client sélectionné:', value);
              setSelectedClientId(value);
            }}>
              <SelectTrigger className="bg-slate-700/50 border-slate-600 text-white">
                <SelectValue placeholder={clients.length === 0 ? "⚠️ Aucun client disponible" : "Sélectionner un client"} />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-slate-600 max-h-64 overflow-y-auto">
                {clients.length === 0 ? (
                  <div className="p-4 text-center text-slate-400">
                    Aucun client trouvé
                  </div>
                ) : (
                  clients.map((client) => (
                    <SelectItem
                      key={client.id}
                      value={client.id}
                      className="text-white hover:bg-slate-700 cursor-pointer"
                    >
                      {client.nom} {client.prenom} - {client.telephone}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            {clients.length > 0 && (
              <p className="text-xs text-slate-400">
                {clients.length} client{clients.length > 1 ? 's' : ''} disponible{clients.length > 1 ? 's' : ''}
              </p>
            )}
          </div>

          <Textarea
            placeholder="Tapez votre message ou utilisez un template / l'IA..."
            className="bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-400 resize-none"
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            disabled={isSending}
          />

          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{message.length}/160 caractères</span>
            {message.length > 160 && (
              <span className="text-orange-400">⚠️ {Math.ceil(message.length / 160)} SMS</span>
            )}
          </div>

          <div className="flex gap-2">
            <Button
              className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white"
              onClick={handleSend}
              disabled={isSending || !message.trim() || !selectedClientId}
            >
              {isSending ? (
                <>
                  <Loader2 size={16} className="mr-2 animate-spin" />
                  Envoi...
                </>
              ) : (
                <>
                  <Send size={16} className="mr-2" />
                  Envoyer
                </>
              )}
            </Button>
            <Button
              variant="outline"
              className="border-purple-500/50 text-purple-300 hover:bg-purple-500/10"
              onClick={handleGenerateAI}
              disabled={isGenerating || !selectedClientId}
            >
              {isGenerating ? (
                <>
                  <Loader2 size={16} className="mr-2 animate-spin" />
                  Génération...
                </>
              ) : (
                <>
                  <Sparkles size={16} className="mr-2" />
                  Générer avec IA
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Templates rapides */}
      <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
        <CardHeader>
          <CardTitle className="text-white">⚡ Templates rapides</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(SMS_TEMPLATES).map(([key, template]) => (
              <Button
                key={key}
                variant="outline"
                className="justify-start text-left h-auto py-3 border-slate-600 text-slate-300 hover:border-blue-500 hover:bg-blue-500/10"
                onClick={() => handleUseTemplate(key as keyof typeof SMS_TEMPLATES)}
              >
                <span className="text-xs truncate">{key.replace(/_/g, ' ').toUpperCase()}</span>
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Historique */}
      <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
        <CardHeader>
          <CardTitle className="text-white">📜 Historique des envois</CardTitle>
        </CardHeader>
        <CardContent>
          {messages.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              <MessageSquare size={48} className="mx-auto mb-4 text-slate-500" />
              <p>Aucun SMS envoyé</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {messages.map((msg) => (
                <div key={msg.id} className="border-b border-slate-600 last:border-0 pb-3 last:pb-0">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-medium text-white">{msg.client_nom}</p>
                      <p className="text-xs text-slate-400">
                        {new Date(msg.timestamp).toLocaleString('fr-FR')}
                      </p>
                    </div>
                    <div className="flex gap-2 items-center">
                      {getTypeBadge(msg.type)}
                      {getStatusBadge(msg.statut)}
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleDelete(msg.id)}
                        className="h-6 w-6 text-slate-400 hover:text-red-400"
                      >
                        <Trash2 size={12} />
                      </Button>
                    </div>
                  </div>
                  <p className="text-sm text-slate-300 bg-slate-900/50 p-2 rounded border border-slate-700">
                    {msg.contenu}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
});

SMS.displayName = 'SMS';

export default SMS;
