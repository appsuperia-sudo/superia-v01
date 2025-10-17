/**
 * PAGE TEST SERVICES EXTERNES
 * Tests fonctionnels PDF, Google Drive, SMS, Transcription
 */

import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';

import pdfExportService, { type FactureData } from '@/services/pdfExportService';
import googleDriveService from '@/services/googleDriveService';
import { smartSMSService } from '@/services/smartSMSService';
import { voiceService } from '@/services/voiceService';

export default function TestServices() {
  const { toast } = useToast();
  const [loading, setLoading] = useState<string | null>(null);

  // États tests - Numéro mémorisé
  const [smsPhone, setSmsPhone] = useState(
    () => localStorage.getItem('test_phone_number') || '0687906598'
  );
  const [smsMessage, setSmsMessage] = useState('Test SMS depuis SUPERIA');
  const [transcript, setTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);

  // ===========================
  // TEST PDF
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
    } catch (error: any) {
      toast({
        title: '❌ Erreur PDF',
        description: error.message,
        variant: 'destructive',
      });
      console.error('[TestServices] Erreur PDF:', error);
    } finally {
      setLoading(null);
    }
  };

  // ===========================
  // TEST GOOGLE DRIVE
  // ===========================

  const testGoogleAuth = async () => {
    setLoading('google-auth');
    try {
      toast({ title: '🔐 Authentification Google...', description: 'Connexion OAuth2' });

      const success = await googleDriveService.authenticate();

      if (success) {
        toast({
          title: '✅ Authentification réussie',
          description: googleDriveService.isAuthenticated()
            ? 'Connecté à Google Drive'
            : 'Mode mock activé (config credentials .env)',
          variant: 'default',
        });
      } else {
        throw new Error('Authentification échouée');
      }
    } catch (error: any) {
      toast({
        title: '❌ Erreur Google Auth',
        description: error.message,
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
    } catch (error: any) {
      toast({
        title: '❌ Erreur Upload',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(null);
    }
  };

  // ===========================
  // TEST SMS
  // ===========================

  const testSMS = async () => {
    setLoading('sms');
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
    } catch (error: any) {
      toast({
        title: '❌ Erreur SMS',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(null);
    }
  };

  // ===========================
  // TEST TRANSCRIPTION AUDIO
  // ===========================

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
    } catch (error: any) {
      toast({
        title: '❌ Erreur Voice',
        description: error.message,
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
      // Abonner aux transcriptions brutes (pour test)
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
    } catch (error: any) {
      toast({
        title: '❌ Erreur TTS',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="container mx-auto p-4 space-y-4">
      <h1 className="text-2xl font-bold mb-4">🧪 Test Services Externes</h1>

      {/* PDF */}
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

      {/* Google Drive */}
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

      {/* SMS */}
      <Card>
        <CardHeader>
          <CardTitle>📱 Test Envoi SMS</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            placeholder="Numéro (06...)"
            value={smsPhone}
            onChange={(e) => {
              const newPhone = e.target.value;
              setSmsPhone(newPhone);
              localStorage.setItem('test_phone_number', newPhone);
            }}
            className="bg-slate-800 text-white border-slate-600"
          />
          <Textarea
            placeholder="Message"
            value={smsMessage}
            onChange={(e) => setSmsMessage(e.target.value)}
            rows={3}
          />
          <Button onClick={testSMS} disabled={loading === 'sms'}>
            {loading === 'sms' ? 'Envoi...' : '📤 Envoyer SMS'}
          </Button>
        </CardContent>
      </Card>

      {/* Voice / Transcription */}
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

      {/* Info */}
      <Card className="bg-blue-50">
        <CardContent className="pt-6">
          <p className="text-sm">
            <strong>Note:</strong> Les tests fonctionnent en mode web. Pour tests complets natifs
            (SMS, Google Auth), builder APK et installer sur Mi 15.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
