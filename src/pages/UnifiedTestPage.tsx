import { useState, useEffect, lazy, Suspense } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Phone, MessageSquare, Calendar, User, CheckCircle, XCircle, Clock, Edit2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import pdfExportService, { type FactureData } from '@/services/pdfExportService';
import googleDriveService from '@/services/googleDriveService';
import { smartSMSService } from '@/services/smartSMSService';
import { voiceService } from '@/services/voiceService';
import { networkStatusService } from '@/services/networkStatusService';
import { localStorageService } from '@/services/localStorageService';
import { overlayFormService, type OverlayFormPayload } from '@/services/overlayFormService';
import { DEFAUTS_COMMODO, NOTES_RAPIDES, MARQUES_COMMODO, COMMUNICATION_LEVELS, INTERET_LEVELS } from '@/constants/callComDefaults';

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

export default function UnifiedTestPage() {
  const { toast } = useToast();
  const [loading, setLoading] = useState<string | null>(null);

  // TestServices states
  const [smsPhone, setSmsPhone] = useState(
    () => localStorageService.get<string>('test_phone_number') ?? '0687906598'
  );
  const [smsMessage, setSmsMessage] = useState('Test SMS depuis SUPERIA');
  const [transcript, setTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);

  // CallCom Notes test states
  const [ccPhone, setCcPhone] = useState('0612345678');
  const [ccMarque, setCcMarque] = useState('Peugeot');
  const [ccModele, setCcModele] = useState('308');
  const [ccAnnee, setCcAnnee] = useState('2015');
  const [ccPhase, setCcPhase] = useState('Phase 1');
  const [ccCp, setCcCp] = useState('35000');
  const [ccDefauts, setCcDefauts] = useState<string[]>([]);
  const [ccNotesRapides, setCcNotesRapides] = useState<string[]>([]);
  const [ccRatingComm, setCcRatingComm] = useState<number>(2);
  const [ccRatingInterest, setCcRatingInterest] = useState<number>(2);
  const [ccNoteLibre, setCcNoteLibre] = useState('');
  const [ccLastResult, setCcLastResult] = useState<string>('');

  // TestDebug states
  const [recentCalls, setRecentCalls] = useState<RecentCall[]>([]);
  const [recentSMS, setRecentSMS] = useState<RecentSMS[]>([]);
  const [testPhoneNumber, setTestPhoneNumber] = useState('');
  const [renameDialogOpen, setRenameDialogOpen] = useState(false);
  const [contactToRename, setContactToRename] = useState<{ phoneNumber: string; currentName: string } | null>(null);
  const [newContactName, setNewContactName] = useState('');

  // ===========================
  // TestServices Functions
  // ===========================

  const testPDF = async () => {
    setLoading('pdf');
    try {
      toast({ title: '📄 Génération PDF...', description: 'Facture test en cours' });

      const factureTest: FactureData = {
        numero: 'F-TEST-001',
        date_emission: new Date().toISOString(),
        date_echeance: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
        client: {
          nom: 'DUPONT',
          prenom: 'Jean',
          adresse: '123 Rue de Test',
          ville: 'Paris',
          code_postal: '75001',
          telephone: '0612345678',
          email: 'jean.dupont@test.fr',
        },
        intervention: {
          numero_reference: 'INT-TEST-001',
          vehicule_marque: 'Peugeot',
          vehicule_modele: '308',
          immatriculation: 'AB-123-CD',
          pannes: ['Commodo gauche défectueux', 'Clignotants ne fonctionnent pas'],
          date_intervention: new Date().toISOString(),
        },
        items: [
          {
            designation: 'Commodo COM2000 reconditionné',
            quantite: 1,
            prix_unitaire: 150.0,
            total: 150.0,
          },
          {
            designation: 'Main d\'œuvre (1h)',
            quantite: 1,
            prix_unitaire: 50.0,
            total: 50.0,
          },
        ],
        totaux: {
          ht: 200.0,
          tva: 40.0,
          tva_taux: 20,
          ttc: 240.0,
        },
        paiement: {
          mode: 'CB',
          statut: 'payee',
          montant_regle: 240.0,
        },
        notes: 'Garantie 12 mois pièces et main d\'œuvre',
      };

      const pdfPath = await pdfExportService.generateFacture(factureTest);

      toast({
        title: '✅ PDF Généré',
        description: `Facture sauvegardée: ${pdfPath}`,
        variant: 'default',
      });

      console.log('[TestServices] PDF généré:', pdfPath);
    } catch (error: unknown) {
      toast({
        title: '❌ Erreur PDF',
        description: error instanceof Error ? error.message : 'Erreur inconnue',
        variant: 'destructive',
      });
      console.error('[TestServices] Erreur PDF:', error);
    } finally {
      setLoading(null);
    }
  };

  const testGoogleAuth = async () => {
    setLoading('google-auth');
    try {
      toast({ title: '🔐 Authentification Google...', description: 'Connexion OAuth2' });

      const success = await googleDriveService.authenticate();

      if (success) {
        toast({
          title: '✅ Authentification réussie',
          description:
            googleDriveService.isAuthenticated() ? 'Connecté à Google Drive' : 'Mode mock activé (config credentials .env)',
          variant: 'default',
        });
      } else {
        throw new Error('Authentification échouée');
      }
    } catch (error: unknown) {
      toast({
        title: '❌ Erreur Google Auth',
        description: error instanceof Error ? error.message : 'Erreur inconnue',
        variant: 'destructive',
      });
    } finally {
      setLoading(null);
    }
  };

  const testGoogleDriveUpload = async () => {
    setLoading('google-upload');
    try {
      if (!googleDriveService.isAuthenticated()) {
        throw new Error('Pas authentifié. Cliquer "Auth Google" d\'abord.');
      }

      toast({ title: '☁️ Upload Google Drive...', description: 'Test backup' });

      const testData = {
        timestamp: new Date().toISOString(),
        test: 'Backup test depuis SUPERIA',
        clients: 10,
        interventions: 25,
      };

      const file = await googleDriveService.uploadFile(
        `superia-test-${Date.now()}.json`,
        JSON.stringify(testData, null, 2)
      );

      toast({
        title: '✅ Upload réussi',
        description: `Fichier ${file.name} uploadé (${file.id})`,
        variant: 'default',
      });
    } catch (error: unknown) {
      toast({
        title: '❌ Erreur Upload',
        description: error instanceof Error ? error.message : 'Erreur inconnue',
        variant: 'destructive',
      });
    } finally {
      setLoading(null);
    }
  };

  const testSMSExternal = async () => {
    setLoading('sms-external');
    try {
      if (!smsPhone || !smsMessage) {
        throw new Error('Numéro et message requis');
      }

      toast({ title: '📤 Envoi SMS...', description: `Vers ${smsPhone}` });

      const success = await smartSMSService.sendSMS(smsPhone, smsMessage);

      if (success) {
        toast({
          title: '✅ SMS envoyé',
          description: `Message envoyé à ${smsPhone}`,
          variant: 'default',
        });
      } else {
        throw new Error('Envoi échoué');
      }
    } catch (error: unknown) {
      toast({
        title: '❌ Erreur SMS',
        description: error instanceof Error ? error.message : 'Erreur inconnue',
        variant: 'destructive',
      });
    } finally {
      setLoading(null);
    }
  };

  const testVoiceInit = () => {
    try {
      const success = voiceService.initialize();
      if (success) {
        toast({
          title: '✅ Voice Service initialisé',
          description: 'Web Speech API prête',
        });
      } else {
        throw new Error('Web Speech API non supportée');
      }
    } catch (error: unknown) {
      toast({
        title: '❌ Erreur Voice',
        description: error instanceof Error ? error.message : 'Erreur inconnue',
        variant: 'destructive',
      });
    }
  };

  const testVoiceTranscription = () => {
    if (!voiceService.initialized) {
      toast({
        title: '⚠️ Voice non initialisé',
        description: 'Cliquer "Init Voice" d\'abord',
        variant: 'destructive',
      });
      return;
    }

    if (isListening) {
      voiceService.stopListening();
      setIsListening(false);
      toast({ title: '🛑 Transcription arrêtée' });
    } else {
      voiceService.onTranscript((transcript, confidence) => {
        console.log('[TestServices] Transcription:', transcript, confidence);
        const confPercent = (confidence * 100).toFixed(0);
        setTranscript((prev) => {
          const newLine = `[${confPercent}%] ${transcript}`;
          return prev ? `${prev}\n${newLine}` : newLine;
        });
      });

      voiceService.startListening();
      setIsListening(true);
      toast({ title: '🎤 Écoute activée', description: 'Parlez maintenant...' });
    }
  };

  const testTTS = async () => {
    try {
      await voiceService.speak('Bonjour, je suis SUPERIA, votre assistant vocal.');
      toast({ title: '🔊 TTS exécuté' });
    } catch (error: unknown) {
      toast({
        title: '❌ Erreur TTS',
        description: error instanceof Error ? error.message : 'Erreur inconnue',
        variant: 'destructive',
      });
    }
  };

  // ===========================
  // CallCom Notes Test Functions
  // ===========================

  const toggleDefaut = (id: string) => {
    setCcDefauts(prev => prev.includes(id) ? prev.filter(d => d !== id) : [...prev, id]);
  };

  const toggleNoteRapide = (id: string) => {
    setCcNotesRapides(prev => prev.includes(id) ? prev.filter(n => n !== id) : [...prev, id]);
  };

  const testCallComNotes = async () => {
    setLoading('callcom');
    setCcLastResult('');
    try {
      const notesRapidesLabels = ccNotesRapides
        .map(id => NOTES_RAPIDES.find(n => n.id === id)?.label)
        .filter(Boolean);

      const fullNotes = [
        ...notesRapidesLabels,
        ccNoteLibre ? ccNoteLibre : null,
      ].filter(Boolean).join(' | ');

      const comId = `TEST-${Date.now()}`;

      const payload: OverlayFormPayload = {
        comId,
        phoneNumber: ccPhone,
        marque: ccMarque,
        modele: ccModele,
        annee: ccAnnee,
        phase: ccPhase,
        defauts: ccDefauts,
        cp: ccCp,
        ratingComm: ccRatingComm,
        ratingInterest: ccRatingInterest,
        notes: fullNotes,
        action: 'test',
        timestamp: Date.now(),
      };

      console.log('[TestCallCom] Envoi payload:', JSON.stringify(payload));

      const result = await overlayFormService.saveToSupabase(payload);

      const resultText = result.isNewClient
        ? `Nouveau client cree (${result.clientId})`
        : `Client mis a jour (${result.clientId})`;
      const interventionText = result.interventionId
        ? ` + Intervention ${result.interventionId}`
        : ' (pas d\'intervention)';

      setCcLastResult(`${resultText}${interventionText}`);

      toast({
        title: result.isNewClient ? 'Nouveau client cree' : 'Client mis a jour',
        description: `ComId: ${comId} | Defauts: ${ccDefauts.length} | Notes: ${notesRapidesLabels.length}`,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erreur inconnue';
      setCcLastResult(`Erreur: ${message}`);
      toast({
        title: 'Erreur CallCom',
        description: message,
        variant: 'destructive',
      });
      console.error('[TestCallCom] Erreur:', error);
    } finally {
      setLoading(null);
    }
  };

  // ===========================
  // TestDebug Functions
  // ===========================

  useEffect(() => {
    loadRecentCalls();
    loadRecentSMS();
  }, []);

  const loadRecentCalls = async () => {
    try {
      const { data, error } = await supabase
        .from('call_history')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(10);

      if (error) throw error;

      setRecentCalls(data || []);
    } catch (error) {
      console.error('Erreur chargement appels:', error);
    }
  };

  const loadRecentSMS = async () => {
    try {
      const { data, error } = await supabase
        .from('sms_history')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;

      setRecentSMS(data || []);
    } catch (error) {
      console.error('Erreur chargement SMS:', error);
    }
  };

  const createContactFromCall = async (call: RecentCall) => {
    try {
      setLoading('create-contact');

      const { data: existingClient } = await supabase
        .from('clients')
        .select('id')
        .eq('telephone', call.phoneNumber)
        .single();

      if (existingClient) {
        toast({
          title: '⚠️ Contact existe déjà',
          description: 'Ce numéro est déjà dans vos contacts',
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
        title: '✅ Contact créé',
        description: `Contact créé pour ${call.phoneNumber}`,
      });

      loadRecentCalls();
    } catch (error) {
      console.error('Erreur création contact:', error);
      toast({
        title: '❌ Erreur',
        description: 'Impossible de créer le contact',
        variant: 'destructive',
      });
    } finally {
      setLoading(null);
    }
  };

  const testCallInternal = async () => {
    if (!testPhoneNumber) {
      toast({
        title: '⚠️ Numéro requis',
        description: 'Entrez votre numéro de test',
        variant: 'destructive',
      });
      return;
    }

    try {
      const { data: client } = await supabase
        .from('clients')
        .select('id, nom')
        .eq('telephone', testPhoneNumber)
        .single();

      if (!client) {
        toast({
          title: '⚠️ Contact non trouvé',
          description: 'Créez d\'abord un contact pour ce numéro',
          variant: 'destructive',
        });
        return;
      }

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
        title: '✅ Appel de test enregistré',
        description: `Appel vers ${client.nom} (${testPhoneNumber})`,
      });

      loadRecentCalls();
    } catch (error) {
      console.error('Erreur test appel:', error);
      toast({
        title: '❌ Erreur',
        description: 'Impossible d\'enregistrer l\'appel',
        variant: 'destructive',
      });
    }
  };

  const testSMSInternal = async () => {
    if (!testPhoneNumber) {
      toast({
        title: '⚠️ Numéro requis',
        description: 'Entrez votre numéro de test',
        variant: 'destructive',
      });
      return;
    }

    try {
      const { data: client } = await supabase
        .from('clients')
        .select('id, nom')
        .eq('telephone', testPhoneNumber)
        .single();

      if (!client) {
        toast({
          title: '⚠️ Contact non trouvé',
          description: 'Créez d\'abord un contact pour ce numéro',
          variant: 'destructive',
        });
        return;
      }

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
        title: '✅ SMS de test enregistré',
        description: `SMS vers ${client.nom} (${testPhoneNumber})`,
      });

      loadRecentSMS();
    } catch (error) {
      console.error('Erreur test SMS:', error);
      toast({
        title: '❌ Erreur',
        description: 'Impossible d\'enregistrer le SMS',
        variant: 'destructive',
      });
    }
  };

  const testRDV = async () => {
    if (!testPhoneNumber) {
      toast({
        title: '⚠️ Numéro requis',
        description: 'Entrez votre numéro de test',
        variant: 'destructive',
      });
      return;
    }

    try {
      const { data: client } = await supabase
        .from('clients')
        .select('id, nom')
        .eq('telephone', testPhoneNumber)
        .single();

      if (!client) {
        toast({
          title: '⚠️ Contact non trouvé',
          description: 'Créez d\'abord un contact pour ce numéro',
          variant: 'destructive',
        });
        return;
      }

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
        title: '✅ RDV de test créé',
        description: `RDV pour ${client.nom} le ${rdvDate.toLocaleDateString('fr-FR')} à 10h00`,
      });
    } catch (error) {
      console.error('Erreur test RDV:', error);
      toast({
        title: '❌ Erreur',
        description: 'Impossible de créer le RDV de test',
        variant: 'destructive',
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
        title: '⚠️ Nom requis',
        description: 'Veuillez entrer un nom pour le contact',
        variant: 'destructive',
      });
      return;
    }

    try {
      setLoading('rename-contact');

      const { error } = await supabase
        .from('clients')
        .update({ nom: newContactName.trim() })
        .eq('telephone', contactToRename.phoneNumber);

      if (error) throw error;

      toast({
        title: '✅ Contact renommé',
        description: `${contactToRename.currentName} → ${newContactName}`,
      });

      setRenameDialogOpen(false);
      setContactToRename(null);
      setNewContactName('');
      loadRecentCalls();
    } catch (error) {
      console.error('Erreur renommage contact:', error);
      toast({
        title: '❌ Erreur',
        description: 'Impossible de renommer le contact',
        variant: 'destructive',
      });
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="container mx-auto p-4 space-y-4">
      <h1 className="text-2xl font-bold mb-4">🧪 Page de Tests Unifiée</h1>

      {/* Section Tests Services Externes */}
      <Card>
        <CardHeader>
          <CardTitle>📄 Test PDF Export</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-600">
            Génère une facture PDF test avec jsPDF
          </p>
          <Button onClick={testPDF} disabled={loading === 'pdf'}>
            {loading === 'pdf' ? 'Génération...' : '📄 Générer Facture PDF'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>☁️ Test Google Drive</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-600">
            Authentification OAuth2 + Upload fichier test
          </p>
          <div className="flex gap-2">
            <Button onClick={testGoogleAuth} disabled={loading === 'google-auth'}>
              {loading === 'google-auth' ? 'Auth...' : '🔐 Auth Google'}
            </Button>
            <Button onClick={testGoogleDriveUpload} disabled={loading === 'google-upload'}>
              {loading === 'google-upload' ? 'Upload...' : '☁️ Upload Test'}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>📱 Test Envoi SMS (Externe)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            placeholder="Numéro (06...)"
            value={smsPhone}
            onChange={(e) => {
              const newPhone = e.target.value;
              setSmsPhone(newPhone);
              localStorageService.set('test_phone_number', newPhone);
            }}
            className="bg-slate-800 text-white border-slate-600"
          />
          <Textarea
            placeholder="Message"
            value={smsMessage}
            onChange={(e) => setSmsMessage(e.target.value)}
            rows={3}
          />
          <Button onClick={testSMSExternal} disabled={loading === 'sms-external'}>
            {loading === 'sms-external' ? 'Envoi...' : '📤 Envoyer SMS'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>🎤 Test Transcription Audio</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-600">
            Web Speech API - Transcription temps réel
          </p>
          <div className="flex gap-2">
            <Button onClick={testVoiceInit}>🔧 Init Voice</Button>
            <Button
              onClick={testVoiceTranscription}
              variant={isListening ? 'destructive' : 'default'}
            >
              {isListening ? '🛑 Arrêter' : '🎤 Transcrire'}
            </Button>
            <Button onClick={testTTS} variant="outline">
              🔊 Test TTS
            </Button>
          </div>

          {transcript && (
            <div className="mt-4 p-4 bg-slate-200 dark:bg-slate-800 rounded border border-slate-300 dark:border-slate-600">
              <p className="text-sm font-semibold mb-2 text-slate-900 dark:text-slate-100">Transcription:</p>
              <div className="max-h-48 overflow-y-auto space-y-1">
                {transcript.split('\n').map((line, idx) => (
                  <div key={idx} className="text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-700 px-2 py-1 rounded">
                    {line}
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Section Test CallCom Notes */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Phone className="w-5 h-5" />
            Test CallCom Notes (Data Bridge)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-600">
            Simule un formulaire post-appel natif et sauvegarde dans Supabase
          </p>

          {/* Ligne 1 : Telephone + Marque + Modele */}
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-xs font-medium">Telephone</label>
              <Input value={ccPhone} onChange={e => setCcPhone(e.target.value)} placeholder="06..." className="bg-slate-800 text-white border-slate-600" />
            </div>
            <div>
              <label className="text-xs font-medium">Marque</label>
              <select value={ccMarque} onChange={e => setCcMarque(e.target.value)} className="w-full mt-1 px-2 py-2 border rounded-md bg-slate-800 text-white border-slate-600 text-sm">
                {MARQUES_COMMODO.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium">Modele</label>
              <Input value={ccModele} onChange={e => setCcModele(e.target.value)} className="bg-slate-800 text-white border-slate-600" />
            </div>
          </div>

          {/* Ligne 2 : Annee + Phase + CP */}
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-xs font-medium">Annee</label>
              <Input value={ccAnnee} onChange={e => setCcAnnee(e.target.value)} className="bg-slate-800 text-white border-slate-600" />
            </div>
            <div>
              <label className="text-xs font-medium">Phase</label>
              <Input value={ccPhase} onChange={e => setCcPhase(e.target.value)} placeholder="Phase 1" className="bg-slate-800 text-white border-slate-600" />
            </div>
            <div>
              <label className="text-xs font-medium">Code Postal</label>
              <Input value={ccCp} onChange={e => setCcCp(e.target.value)} className="bg-slate-800 text-white border-slate-600" />
            </div>
          </div>

          {/* Defauts Commodo */}
          <div>
            <label className="text-xs font-medium block mb-1">Defauts Commodo</label>
            <div className="flex flex-wrap gap-1">
              {DEFAUTS_COMMODO.map(d => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => toggleDefaut(d.id)}
                  className={`px-2 py-1 text-xs rounded-md border transition-colors ${
                    ccDefauts.includes(d.id)
                      ? 'bg-blue-600 text-white border-blue-500'
                      : 'bg-slate-700 text-slate-300 border-slate-600'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
            {ccDefauts.length > 0 && (
              <p className="text-xs text-blue-400 mt-1">Selectionnes: {ccDefauts.join(', ')}</p>
            )}
          </div>

          {/* Ratings */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium block mb-1">Communication</label>
              <div className="flex gap-1">
                {COMMUNICATION_LEVELS.map(l => (
                  <button
                    key={l.value}
                    type="button"
                    onClick={() => setCcRatingComm(l.value)}
                    className={`flex-1 px-2 py-1 text-xs rounded-md border transition-colors ${
                      ccRatingComm === l.value
                        ? 'text-white border-transparent'
                        : 'bg-slate-700 text-slate-300 border-slate-600'
                    }`}
                    style={ccRatingComm === l.value ? { backgroundColor: l.color } : {}}
                  >
                    {l.value} {l.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium block mb-1">Interet</label>
              <div className="flex gap-1">
                {INTERET_LEVELS.map(l => (
                  <button
                    key={l.value}
                    type="button"
                    onClick={() => setCcRatingInterest(l.value)}
                    className={`flex-1 px-2 py-1 text-xs rounded-md border transition-colors ${
                      ccRatingInterest === l.value
                        ? 'text-white border-transparent'
                        : 'bg-slate-700 text-slate-300 border-slate-600'
                    }`}
                    style={ccRatingInterest === l.value ? { backgroundColor: l.color } : {}}
                  >
                    {l.value} {l.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Notes Rapides */}
          <div>
            <label className="text-xs font-medium block mb-1">Notes Rapides</label>
            <div className="space-y-1">
              {(['client', 'technique', 'commercial'] as const).map(cat => (
                <div key={cat} className="flex flex-wrap gap-1">
                  <span className="text-[10px] uppercase text-slate-500 w-16 pt-1 shrink-0">{cat}</span>
                  {NOTES_RAPIDES.filter(n => n.category === cat).map(n => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => toggleNoteRapide(n.id)}
                      className={`px-2 py-0.5 text-xs rounded-md border transition-colors ${
                        ccNotesRapides.includes(n.id)
                          ? 'bg-emerald-600 text-white border-emerald-500'
                          : 'bg-slate-700 text-slate-300 border-slate-600'
                      }`}
                    >
                      {n.icon} {n.label}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* Note libre */}
          <div>
            <label className="text-xs font-medium block mb-1">Note libre</label>
            <Textarea
              value={ccNoteLibre}
              onChange={e => setCcNoteLibre(e.target.value)}
              placeholder="Notes supplementaires..."
              rows={2}
              className="bg-slate-800 text-white border-slate-600"
            />
          </div>

          {/* Bouton Submit */}
          <Button
            onClick={testCallComNotes}
            disabled={loading === 'callcom' || !ccPhone}
            className="w-full bg-gradient-to-r from-blue-500 to-emerald-500 hover:from-blue-600 hover:to-emerald-600"
          >
            {loading === 'callcom' ? 'Sauvegarde...' : 'Envoyer CallCom Notes'}
          </Button>

          {/* Resultat */}
          {ccLastResult && (
            <div className={`p-3 rounded-lg text-sm ${
              ccLastResult.startsWith('Erreur')
                ? 'bg-red-900/30 border border-red-700 text-red-300'
                : 'bg-green-900/30 border border-green-700 text-green-300'
            }`}>
              {ccLastResult}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Section Zone Test Développeur */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5" />
            Zone Test - Numéro Perso (Interne)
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
            <Button onClick={testCallInternal} variant="outline">
              <Phone className="w-4 h-4 mr-2" />
              Test Appel
            </Button>
            <Button onClick={testSMSInternal} variant="outline">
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
                        disabled={loading === 'create-contact'}
                        size="sm"
                        variant="outline"
                      >
                        <User className="w-4 h-4 mr-1" />
                        Créer Contact
                      </Button>
                    ) : (
                      <Button
                        onClick={() => openRenameDialog(call.phoneNumber, call.contactName)}
                        disabled={loading === 'rename-contact'}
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
              disabled={loading === 'rename-contact'}
            >
              Annuler
            </Button>
            <Button onClick={renameContact} disabled={loading === 'rename-contact'}>
              {loading === 'rename-contact' ? "Enregistrement..." : "Enregistrer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
