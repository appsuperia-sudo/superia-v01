import { Download, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { usePWA } from '@/hooks/usePWA';
import { useState } from 'react';

export default function PWAInstallPrompt() {
  const { isInstallable, promptInstall } = usePWA();
  const [dismissed, setDismissed] = useState(false);

  if (!isInstallable || dismissed) {
    return null;
  }

  const handleInstall = async () => {
    const accepted = await promptInstall();
    if (!accepted) {
      setDismissed(true);
    }
  };

  return (
    <Card className="fixed bottom-20 md:bottom-4 left-4 right-4 md:left-auto md:right-4 md:max-w-md z-50 p-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white border-none shadow-2xl">
      <div className="flex items-start gap-3">
        <Download className="h-6 w-6 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <h3 className="font-bold text-lg mb-1">Installer SUPERIA</h3>
          <p className="text-sm opacity-90 mb-3">
            Installez l'application pour un accès rapide et hors ligne.
          </p>
          <div className="flex gap-2">
            <Button
              onClick={handleInstall}
              className="bg-white text-indigo-600 hover:bg-gray-100"
              size="sm"
            >
              Installer
            </Button>
            <Button
              onClick={() => setDismissed(true)}
              variant="ghost"
              className="text-white hover:bg-white/20"
              size="sm"
            >
              Plus tard
            </Button>
          </div>
        </div>
        <Button
          onClick={() => setDismissed(true)}
          variant="ghost"
          size="icon"
          className="text-white hover:bg-white/20 h-8 w-8"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </Card>
  );
}
