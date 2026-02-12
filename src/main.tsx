import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { diagnosticService } from "./services/diagnosticService";

// Initialiser diagnostic AVANT tout
console.log('🔧 [STARTUP] Initialisation diagnostic service...');
diagnosticService.initialize();
diagnosticService.logInfo('Application SUPERIA v1.1.213 démarrage', {
  timestamp: new Date().toISOString(),
  location: window.location.href,
});

// PWA Service Worker Registration - DÉSACTIVÉ TEMPORAIREMENT POUR DEBUG
// if ('serviceWorker' in navigator) {
//   window.addEventListener('load', () => {
//     diagnosticService.logInfo('Service Worker: Enregistrement en cours...');

//     navigator.serviceWorker
//       .register('/sw.js')
//       .then((registration) => {
//         console.log('✅ Service Worker enregistré:', registration.scope);
//         diagnosticService.logInfo('Service Worker enregistré avec succès', {
//           scope: registration.scope,
//         });
//       })
//       .catch((error) => {
//         console.error('❌ Erreur Service Worker:', error);
//         diagnosticService.logError({
//           type: 'error',
//           message: `Service Worker registration failed: ${error.message}`,
//           stack: error.stack,
//           context: { error },
//         });
//       });
//   });
// } else {
//   diagnosticService.logInfo('Service Worker non disponible dans ce navigateur');
// }
diagnosticService.logInfo('🚫 Service Worker DÉSACTIVÉ pour debug');

// Désinstaller SW existant
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    registrations.forEach((registration) => {
      registration.unregister();
      console.log('🗑️ Service Worker désinstallé:', registration.scope);
      diagnosticService.logInfo('Service Worker désinstallé', {
        scope: registration.scope,
      });
    });
  });
}

diagnosticService.logInfo('React App: Montage en cours...');
createRoot(document.getElementById("root")!).render(<App />);
diagnosticService.logInfo('React App: Monté avec succès');
