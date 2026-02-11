import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Layout } from "./components/Layout";
import { AuthProvider } from "./contexts/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { lazy, Suspense, useState, useEffect } from "react";
import AIAssistant from "./components/AIAssistant";
import NotificationCenter from "./components/NotificationCenter";
import PWAInstallPrompt from "./components/PWAInstallPrompt";
import { QuickTestButton } from "./components/QuickTestButton";
import { ChurnNotificationProvider, ChurnNotificationToggle } from "./components/ChurnNotificationProvider";
import { PermissionsOnboarding } from "./components/PermissionsOnboarding";
import { permissionsService, type PermissionsState } from "./services/permissionsService";
import { Capacitor } from "@capacitor/core";
import { CallRecordingPopup } from "./components/CallRecordingPopup";
import { callRecordingService } from "./services/callRecordingService";
import { SmartSMSPopup } from "./components/SmartSMSPopup";
import CallManager from "./plugins/CallManager";
import SMSReceiver from "./plugins/SMSReceiver";
import { AICallWorkflowManager } from "./components/ai/AICallWorkflowManager";
import { SimpleCallWorkflowManager } from "./components/call/SimpleCallWorkflowManager";
import { networkStatusService } from "./services/networkStatusService";
import { WifiOff } from "lucide-react";
import { localStorageService } from "./services/localStorageService";
import { smsTTSService } from "./services/smsTTSService";
import { overlayFormService } from "./services/overlayFormService";
import { callerIdService } from "./services/callerIdService";
import { migratePhoneNotesToSupabase } from "./services/notesMigrationService";

// Lazy loading pour améliorer les performances
const Dashboard = lazy(() => import("./pages/Dashboard"));
const AnalyticsDashboard = lazy(() => import("./pages/AnalyticsDashboardPage")); // My new dashboard page
const Clients = lazy(() => import("./pages/Clients"));
const Factures = lazy(() => import("./pages/Factures"));
const Reparations = lazy(() => import("./pages/Reparations"));
const Stock = lazy(() => import("./pages/Stock"));
const Planning = lazy(() => import("./pages/Planning"));
const SMS = lazy(() => import("./pages/SMS"));
const Settings = lazy(() => import("./pages/Settings"));
const Annonces = lazy(() => import("./pages/Annonces"));
const Statistiques = lazy(() => import("./pages/Statistiques"));
const VoiceAssistant = lazy(() => import("./pages/VoiceAssistant"));
const ChurnPrevention = lazy(() => import("./pages/ChurnPrevention"));
const Catalog = lazy(() => import("./pages/Catalog"));
const ScanPiece = lazy(() => import("./pages/ScanPiece"));
const UnifiedTestPage = lazy(() => import("./pages/UnifiedTestPage"));
const AutoTest = lazy(() => import("./pages/AutoTest"));
const Backups = lazy(() => import("./pages/Backups"));
const Debug = lazy(() => import("./pages/Debug"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Login = lazy(() => import("./pages/Login"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const RiskClientsPage = lazy(() => import("./pages/RiskClientsPage"));
const CallSmsDashboard = lazy(() => import("./pages/CallSmsDashboard"));
const BlockedNumbersPage = lazy(() => import("./pages/BlockedNumbersPage"));
const IncomingCallPage = lazy(() => import("./pages/IncomingCallPage"));

const queryClient = new QueryClient();

const App = () => {
  const [isOnline, setIsOnline] = useState(true);
  const [showPermissionsOnboarding, setShowPermissionsOnboarding] = useState(false);
  const [permissionsChecked, setPermissionsChecked] = useState(false);

  useEffect(() => {
    const subscription = networkStatusService.onStatusChange().subscribe(setIsOnline);
    checkPermissions();
    initializeCallRecording();
    initializeSMSAndCallListeners();
    initializeSMSTTS();
    // Migration notes locales vers Supabase (one-shot)
    migratePhoneNotesToSupabase().catch(err =>
      console.error('[NotesMigration] Erreur:', err)
    );
    return () => subscription.unsubscribe();
  }, []);

  const initializeSMSTTS = async () => {
    if (!Capacitor.isNativePlatform()) return;

    try {
      console.log('🔊 Initialisation service TTS SMS...');
      await smsTTSService.initialize();
      console.log('✅ Service TTS SMS initialisé');
    } catch (error) {
      console.error('❌ Erreur initialisation TTS SMS:', error);
    }
  };

  const initializeCallRecording = async () => {
    if (!Capacitor.isNativePlatform()) return;

    try {
      console.log('📞 Initialisation service enregistrement appels...');

      callRecordingService.initialize({
        onCallDetected: (call) => {
          console.log('📞 Appel détecté:', call);
        },
        onRecordingStarted: () => {
          console.log('🎙️ Enregistrement démarré');
        },
        onRecordingStopped: (recording) => {
          console.log('💾 Enregistrement terminé:', recording);
          if (recording.isNewClient) {
            console.log('🆕 Nouveau client créé:', recording.clientId);
          }
        }
      });

      console.log('✅ Service enregistrement appels initialisé');
    } catch (error) {
      console.error('❌ Erreur initialisation enregistrement appels:', error);
    }
  };

  const initializeSMSAndCallListeners = async () => {
    if (!Capacitor.isNativePlatform()) {
      console.log('⚠️ SMS/Call listeners uniquement sur plateforme native');
      return;
    }

    try {
      console.log('📱 DÉMARRAGE listeners SMS et Appels...');

      // 🔥 DÉMARRAGE LISTENER SMS
      const smsStart = await SMSReceiver.startSMSListener();
      console.log('📩 SMS Listener:', smsStart);

      // Écoute événements SMS reçus
      await SMSReceiver.addListener('smsReceived', (event) => {
        console.log('📩 SMS REÇU:', event);
        console.log('  - Numéro:', event.phoneNumber);
        console.log('  - Message:', event.message);
        console.log('  - Timestamp:', new Date(event.timestamp).toLocaleString());

        // TODO: Afficher popup SmartSMS pour réponse IA
      });

      // 🔥 DÉMARRAGE LISTENER APPELS
      console.log('📞 Préparation du listener d\'appels...');

      // 1. Écoute changements état appels (ON ÉCOUTE D'ABORD)
      await CallManager.addListener('callStateChanged', async (event) => {
        console.log('📞 CHANGEMENT ÉTAT APPEL:', event);
        
        // V1.2: Identification automatique dès la sonnerie
        if (event.state === 'ringing' && event.phoneNumber) {
          console.log('🔍 Lookup Caller ID pour:', event.phoneNumber);
          try {
            await callerIdService.identifyAndPush(event.phoneNumber);
          } catch (err) {
            console.error('❌ Erreur lookup Caller ID:', err);
          }
        }

        // TODO: Déclencher popup enregistrement/notes selon état
      });

      // 2. Démarrage listener natif (ON LANCE APRÈS)
      const callStart = await CallManager.startCallListener();
      console.log('📞 Call Listener démarré:', callStart);

      // Initialiser le service formulaire overlay natif (post-appel)
      await overlayFormService.init();

      console.log('✅ SMS & Call listeners ACTIVÉS et FONCTIONNELS');
    } catch (error) {
      console.error('❌ ERREUR activation listeners SMS/Appels:', error);
    }
  };

  const checkPermissions = async () => {
    // Vérifier uniquement sur plateforme native
    if (!Capacitor.isNativePlatform()) {
      setPermissionsChecked(true);
      return;
    }

    try {
      // Vérifier si onboarding déjà fait
      const onboardingDone = localStorageService.get<string>('permissions_onboarding_done');

      if (!onboardingDone) {
        // Première fois - Vérifier si permissions manquantes
        const missingCritical = await permissionsService.getMissingCriticalPermissions();

        if (missingCritical.length > 0) {
          console.log('🔐 Permissions critiques manquantes, affichage onboarding...');
          setShowPermissionsOnboarding(true);
        } else {
          console.log('✅ Toutes les permissions critiques sont accordées');
          localStorageService.set('permissions_onboarding_done', 'true');
          setPermissionsChecked(true);
        }
      } else {
        setPermissionsChecked(true);
      }
    } catch (error) {
      console.error('❌ Erreur vérification permissions:', error);
      setPermissionsChecked(true);
    }
  };

  const handlePermissionsComplete = (permissions: PermissionsState) => {
    console.log('✅ Onboarding permissions terminé:', permissions);
    localStorageService.set('permissions_onboarding_done', 'true');
    setShowPermissionsOnboarding(false);
    setPermissionsChecked(true);
  };

  const handlePermissionsSkip = () => {
    console.log('⏭️ Onboarding permissions ignoré');
    localStorageService.set('permissions_onboarding_done', 'true');
    setShowPermissionsOnboarding(false);
    setPermissionsChecked(true);
  };

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <TooltipProvider>
            <ChurnNotificationProvider config={{ enabled: true, minRiskLevel: 'critical' }}>
              <div className="dark">
                <Toaster />
                <Sonner />

                {!isOnline && (
                  <div className="bg-red-500 text-white text-center p-2">
                    <WifiOff className="inline-block mr-2" />
                    Vous êtes hors ligne. Certaines fonctionnalités peuvent être indisponibles.
                  </div>
                )}

                {/* Onboarding permissions - Affiché en premier */}
                {showPermissionsOnboarding && (
                  <PermissionsOnboarding
                    onComplete={handlePermissionsComplete}
                    onSkip={handlePermissionsSkip}
                  />
                )}

                {/* App principale - Affichée après vérification permissions */}
                {permissionsChecked && (
                  <BrowserRouter>
                    <Suspense fallback={
                      <div className="min-h-screen bg-background flex items-center justify-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                      </div>
                    }>
                      <Routes>
                        {/* Routes publiques */}
                        <Route path="/login" element={<Login />} />
                        <Route path="/reset-password" element={<ResetPassword />} />
                        <Route path="/incoming-call" element={<IncomingCallPage />} />

                        {/* Routes protégées */}
                        <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
                          <Route index element={<Dashboard />} />
                          <Route path="clients" element={<Clients />} />
                          <Route path="risk-clients" element={<RiskClientsPage />} />
                          <Route path="blocked-numbers" element={<BlockedNumbersPage />} />
                          <Route path="analytics-dashboard" element={<AnalyticsDashboard />} /> {/* New route */}
                          <Route path="call-sms-dashboard" element={<CallSmsDashboard />} />
                          <Route path="factures" element={<Factures />} />
                          <Route path="reparations" element={<Reparations />} />
                          <Route path="stock" element={<Stock />} />
                          <Route path="planning" element={<Planning />} />
                          <Route path="sms" element={<SMS />} />
                          <Route path="annonces" element={<Annonces />} />
                          <Route path="statistiques" element={<Statistiques />} />
                          <Route path="voice-assistant" element={<VoiceAssistant />} />
                          <Route path="churn-prevention" element={<ChurnPrevention />} />
                          <Route path="catalog" element={<Catalog />} />
                          <Route path="scan-piece" element={<ScanPiece />} />
                          <Route path="unified-test-page" element={<UnifiedTestPage />} />
                          <Route path="auto-test" element={<AutoTest />} />
                          <Route path="backups" element={<Backups />} />
                          <Route path="debug" element={<Debug />} />
                          <Route path="settings" element={<Settings />} />
                        </Route>

                        <Route path="*" element={<NotFound />} />
                      </Routes>

                      {/* Assistant IA Global - Perplexity Pro */}
                      <AIAssistant />

                      {/* Centre de notifications */}
                      <NotificationCenter />

                      {/* PWA Install Prompt */}
                      <PWAInstallPrompt />

                      {/* Churn Notifications Toggle - DÉSACTIVÉ */}
                      {/* <ChurnNotificationToggle /> */}

                      {/* Popup enregistrement appels */}
                      <CallRecordingPopup />

                      {/* Popup SMS intelligent */}
                      <SmartSMSPopup />

                      {/* AI Call Workflow Manager - Nouveau système IA */}
                      <AICallWorkflowManager />

                      {/* Simple Call Workflow Manager - Workflow appel simple qui marche */}
                      <SimpleCallWorkflowManager />

                      {/* Quick Test Button - Bouton flottant pour tests rapides */}
                      <QuickTestButton />
                    </Suspense>
                  </BrowserRouter>
                )}
              </div>
            </ChurnNotificationProvider>
          </TooltipProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
};

export default App;