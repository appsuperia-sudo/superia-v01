import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Phone, MessageSquare, Calendar, User, CheckCircle, XCircle, Clock, Edit2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

interface RecentCall {
  id: string;
  phoneNumber: string;
  type: 'incoming' | 'outgoing' | 'missed';
  timestamp: string;
  contactName?: string;
  processed?: boolean;
  processedInfo?: string;
}

interface RecentSMS {
  id: string;
  phone_number: string;
  message: string;
  direction: 'incoming' | 'outgoing';
  created_at: string;
  processed?: boolean;
  processed_info?: string;
}

export default function TestDebug() {
  const { toast } = useToast();
  const [recentCalls, setRecentCalls] = useState<RecentCall[]>([]);
  const [recentSMS, setRecentSMS] = useState<RecentSMS[]>([]);
  const [testPhoneNumber, setTestPhoneNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [renameDialogOpen, setRenameDialogOpen] = useState(false);
  const [contactToRename, setContactToRename] = useState<{ phoneNumber: string; currentName: string } | null>(null);
  const [newContactName, setNewContactName] = useState("");
  const [dbError, setDbError] = useState(false);

  useEffect(() => {
    loadRecentCalls();
    loadRecentSMS();
  }, []);

  const loadRecentCalls = async () => {
    try {
      // Charger les 10 derniers appels
      const { data, error } = await supabase
        .from('call_history')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(10);

      if (error) {
        console.error('❌ Table call_history manquante:', error);
        setDbError(true);
        return;
      }

      setRecentCalls(data || []);
    } catch (error) {
      console.error('Erreur chargement appels:', error);
      setDbError(true);
    }
  };

  const loadRecentSMS = async () => {
    try {
      // Charger les 10 derniers SMS
      const { data, error } = await supabase
        .from('sms_history')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) {
        console.error('❌ Table sms_history manquante:', error);
        setDbError(true);
        return;
      }

      setRecentSMS(data || []);
    } catch (error) {
      console.error('Erreur chargement SMS:', error);
      setDbError(true);
    }
  };

  const createContactFromCall = async (call: RecentCall) => {
    try {
      setLoading(true);

      const { data: existingClient } = await supabase
        .from('clients')
        .select('id')
        .eq('telephone', call.phoneNumber)
        .single();

      if (existingClient) {
        toast({
          title: "⚠️ Contact existe déjà",
          description: "Ce numéro est déjà dans vos contacts",
        });
        return;
      }

      const { data, error } = await supabase
        .from('clients')
        .insert({
          nom: `Nouveau Contact ${call.phoneNumber.slice(-4)}`,
          telephone: call.phoneNumber,
          source: 'call_history',
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "✅ Contact créé",
        description: `Contact créé pour ${call.phoneNumber}`,
      });

      loadRecentCalls();
    } catch (error) {
      console.error('Erreur création contact:', error);
      toast({
        title: "❌ Erreur",
        description: "Impossible de créer le contact",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const testCall = async () => {
    if (!testPhoneNumber) {
      toast({
        title: "⚠️ Numéro requis",
        description: "Entrez votre numéro de test",
        variant: "destructive",
      });
      return;
    }

    try {
      // Vérifier si le contact existe
      const { data: client } = await supabase
        .from('clients')
        .select('id, nom')
        .eq('telephone', testPhoneNumber)
        .single();

      if (!client) {
        toast({
          title: "⚠️ Contact non trouvé",
          description: "Créez d'abord un contact pour ce numéro",
          variant: "destructive",
        });
        return;
      }

      // Enregistrer l'appel dans call_history
      const { error } = await supabase
        .from('call_history')
        .insert({
          phoneNumber: testPhoneNumber,
          contactName: client.nom,
          type: 'outgoing',
          timestamp: new Date().toISOString(),
        });

      if (error) throw error;

      toast({
        title: "✅ Appel de test enregistré",
        description: `Appel vers ${client.nom} (${testPhoneNumber})`,
      });

      // Rafraîchir la liste
      loadRecentCalls();
    } catch (error) {
      console.error('Erreur test appel:', error);
      toast({
        title: "❌ Erreur",
        description: "Impossible d'enregistrer l'appel",
        variant: "destructive",
      });
    }
  };

  const testSMS = async () => {
    if (!testPhoneNumber) {
      toast({
        title: "⚠️ Numéro requis",
        description: "Entrez votre numéro de test",
        variant: "destructive",
      });
      return;
    }

    try {
      // Vérifier si le contact existe
      const { data: client } = await supabase
        .from('clients')
        .select('id, nom')
        .eq('telephone', testPhoneNumber)
        .single();

      if (!client) {
        toast({
          title: "⚠️ Contact non trouvé",
          description: "Créez d'abord un contact pour ce numéro",
          variant: "destructive",
        });
        return;
      }

      // Enregistrer SMS de test dans sms_history
      const testMessage = `Message de test automatique - ${new Date().toLocaleTimeString('fr-FR')}`;

      const { error } = await supabase
        .from('sms_history')
        .insert({
          phone_number: testPhoneNumber,
          message: testMessage,
          direction: 'outgoing',
          processed: false,
        });

      if (error) throw error;

      toast({
        title: "✅ SMS de test enregistré",
        description: `SMS vers ${client.nom} (${testPhoneNumber})`,
      });

      // Rafraîchir la liste
      loadRecentSMS();
    } catch (error) {
      console.error('Erreur test SMS:', error);
      toast({
        title: "❌ Erreur",
        description: "Impossible d'enregistrer le SMS",
        variant: "destructive",
      });
    }
  };

  const testRDV = async () => {
    if (!testPhoneNumber) {
      toast({
        title: "⚠️ Numéro requis",
        description: "Entrez votre numéro de test",
        variant: "destructive",
      });
      return;
    }

    try {
      // Vérifier si le contact existe
      const { data: client } = await supabase
        .from('clients')
        .select('id, nom')
        .eq('telephone', testPhoneNumber)
        .single();

      if (!client) {
        toast({
          title: "⚠️ Contact non trouvé",
          description: "Créez d'abord un contact pour ce numéro",
          variant: "destructive",
        });
        return;
      }

      // Créer un RDV de test dans 2 jours à 10h00
      const rdvDate = new Date();
      rdvDate.setDate(rdvDate.getDate() + 2);
      rdvDate.setHours(10, 0, 0, 0);

      const { error } = await supabase
        .from('rendez_vous')
        .insert({
          client_id: client.id,
          date_heure: rdvDate.toISOString(),
          statut: 'planifie',
          type: 'reparation',
          notes: `RDV de test automatique créé le ${new Date().toLocaleString('fr-FR')}`,
        });

      if (error) throw error;

      toast({
        title: "✅ RDV de test créé",
        description: `RDV pour ${client.nom} le ${rdvDate.toLocaleDateString('fr-FR')} à 10h00`,
      });
    } catch (error) {
      console.error('Erreur test RDV:', error);
      toast({
        title: "❌ Erreur",
        description: "Impossible de créer le RDV de test",
        variant: "destructive",
      });
    }
  };

  const openRenameDialog = (phoneNumber: string, currentName: string) => {
    setContactToRename({ phoneNumber, currentName });
    setNewContactName(currentName);
    setRenameDialogOpen(true);
  };

  const renameContact = async () => {
    if (!contactToRename || !newContactName.trim()) {
      toast({
        title: "⚠️ Nom requis",
        description: "Veuillez entrer un nom pour le contact",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);

      const { error } = await supabase
        .from('clients')
        .update({ nom: newContactName.trim() })
        .eq('telephone', contactToRename.phoneNumber);

      if (error) throw error;

      toast({
        title: "✅ Contact renommé",
        description: `${contactToRename.currentName} → ${newContactName}`,
      });

      setRenameDialogOpen(false);
      setContactToRename(null);
      setNewContactName("");
      loadRecentCalls();
    } catch (error) {
      console.error('Erreur renommage contact:', error);
      toast({
        title: "❌ Erreur",
        description: "Impossible de renommer le contact",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Afficher erreur BDD si tables manquantes
  if (dbError) {
    return (
      <div className="container mx-auto p-6">
        <Card className="bg-orange-900/10 border-orange-500/50">
          <CardHeader>
            <CardTitle className="text-orange-400 flex items-center gap-2">
              ⚠️ Tables de base de données manquantes
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-slate-300">
              La page Test & Debug nécessite les tables suivantes dans Supabase :
            </p>
            <ul className="list-disc list-inside text-slate-400 space-y-2">
              <li><code className="bg-slate-800 px-2 py-1 rounded">call_history</code> - Historique appels téléphoniques</li>
              <li><code className="bg-slate-800 px-2 py-1 rounded">sms_history</code> - Historique SMS reçus/envoyés</li>
            </ul>
            <p className="text-sm text-slate-500 mt-4">
              💡 Ces tables seront créées dans une prochaine migration. Cette page est en cours de développement.
            </p>
            <Button
              onClick={() => window.history.back()}
              variant="outline"
              className="border-orange-500 text-orange-400 hover:bg-orange-500/10"
            >
              ← Retour
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">🧪 Test & Debug</h1>
        <p className="text-muted-foreground">Zone de test pour développement et debug</p>
      </div>

      {/* Zone Test Numéro Perso */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5" />
            Zone Test - Numéro Perso
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium">Numéro de test</label>
            <input
              type="tel"
              value={testPhoneNumber}
              onChange={(e) => setTestPhoneNumber(e.target.value)}
              placeholder="06 12 34 56 78"
              className="w-full mt-1 px-3 py-2 border rounded-md"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Button onClick={testCall} variant="outline">
              <Phone className="w-4 h-4 mr-2" />
              Test Appel
            </Button>
            <Button onClick={testSMS} variant="outline">
              <MessageSquare className="w-4 h-4 mr-2" />
              Test SMS
            </Button>
            <Button onClick={testRDV} variant="outline">
              <Calendar className="w-4 h-4 mr-2" />
              Test RDV
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Derniers SMS */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5" />
            Derniers SMS ({recentSMS.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {recentSMS.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucun SMS récent</p>
            ) : (
              recentSMS.map((sms) => (
                <div
                  key={sms.id}
                  className="flex items-start justify-between p-3 border rounded-lg"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium">{sms.phone_number}</span>
                      <Badge variant={sms.direction === 'incoming' ? 'default' : 'secondary'}>
                        {sms.direction === 'incoming' ? 'Reçu' : 'Envoyé'}
                      </Badge>
                      {sms.processed ? (
                        <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Traité
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
                          <Clock className="w-3 h-3 mr-1" />
                          Non traité
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">{sms.message}</p>
                    {sms.processed_info && (
                      <p className="text-xs text-green-600 mt-1">
                        ✓ {sms.processed_info}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(sms.created_at).toLocaleString('fr-FR')}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          <Button
            onClick={loadRecentSMS}
            variant="outline"
            className="w-full mt-4"
          >
            🔄 Actualiser
          </Button>
        </CardContent>
      </Card>

      {/* Derniers Appels */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Phone className="w-5 h-5" />
            Derniers Appels ({recentCalls.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {recentCalls.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucun appel récent</p>
            ) : (
              recentCalls.map((call) => (
                <div
                  key={call.id}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">
                        {call.contactName || call.phoneNumber}
                      </span>
                      <Badge
                        variant={
                          call.type === 'incoming'
                            ? 'default'
                            : call.type === 'outgoing'
                            ? 'secondary'
                            : 'destructive'
                        }
                      >
                        {call.type === 'incoming'
                          ? 'Entrant'
                          : call.type === 'outgoing'
                          ? 'Sortant'
                          : 'Manqué'}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(call.timestamp).toLocaleString('fr-FR')}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    {!call.contactName ? (
                      <Button
                        onClick={() => createContactFromCall(call)}
                        disabled={loading}
                        size="sm"
                        variant="outline"
                      >
                        <User className="w-4 h-4 mr-1" />
                        Créer Contact
                      </Button>
                    ) : (
                      <Button
                        onClick={() => openRenameDialog(call.phoneNumber, call.contactName)}
                        disabled={loading}
                        size="sm"
                        variant="outline"
                      >
                        <Edit2 className="w-4 h-4 mr-1" />
                        Renommer
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <Button
            onClick={loadRecentCalls}
            variant="outline"
            className="w-full mt-4"
          >
            🔄 Actualiser
          </Button>
        </CardContent>
      </Card>

      {/* Dialog Renommer Contact */}
      <Dialog open={renameDialogOpen} onOpenChange={setRenameDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Renommer le contact</DialogTitle>
            <DialogDescription>
              Modifiez le nom du contact {contactToRename?.phoneNumber}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label htmlFor="name" className="text-sm font-medium">
                Nouveau nom
              </label>
              <Input
                id="name"
                value={newContactName}
                onChange={(e) => setNewContactName(e.target.value)}
                placeholder="Entrez le nouveau nom"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    renameContact();
                  }
                }}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setRenameDialogOpen(false)}
              disabled={loading}
            >
              Annuler
            </Button>
            <Button onClick={renameContact} disabled={loading}>
              {loading ? "Enregistrement..." : "Enregistrer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
