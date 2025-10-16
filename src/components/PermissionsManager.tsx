/**
 * 🛡️ Gestionnaire Permissions
 * Affiche les permissions manquantes et permet de les redemander
 * SUPERIA V1.1
 */

import { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  permissionsService,
  type PermissionRequest,
  type PermissionsState,
} from '@/services/permissionsService';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Settings,
  RefreshCw,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export function PermissionsManager() {
  const [permissions, setPermissions] = useState<PermissionsState | null>(null);
  const [missingCritical, setMissingCritical] = useState<PermissionRequest[]>(
    []
  );
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    checkPermissions();
  }, []);

  const checkPermissions = async () => {
    setIsLoading(true);

    try {
      const state = await permissionsService.checkAllPermissions();
      setPermissions(state);

      const missing = await permissionsService.getMissingCriticalPermissions();
      setMissingCritical(missing);

      console.log('📊 État permissions:', state);
      console.log('⚠️ Permissions manquantes critiques:', missing);
    } catch (error) {
      console.error('Erreur vérification permissions:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const requestPermission = async (permName: keyof PermissionsState) => {
    try {
      let status;

      switch (permName) {
        case 'camera':
          status = await permissionsService.requestCamera();
          break;
        case 'storage':
          status = await permissionsService.requestStorage();
          break;
        case 'location':
          status = await permissionsService.requestLocation();
          break;
        case 'notifications':
          status = await permissionsService.requestNotifications();
          break;
        case 'phone':
          status = await permissionsService.requestPhone();
          break;
        case 'microphone':
          status = await permissionsService.requestMicrophone();
          break;
        case 'contacts':
          status = await permissionsService.requestContacts();
          break;
        case 'sms':
          status = await permissionsService.requestSMS();
          break;
        case 'calendar':
          status = await permissionsService.requestCalendar();
          break;
      }

      // Mettre à jour l'état
      setPermissions({ ...permissions!, [permName]: status });

      if (status === 'granted') {
        toast({
          title: '✅ Permission accordée',
          description: `La permission a été activée avec succès`,
        });
        checkPermissions(); // Refresh
      } else {
        toast({
          title: '❌ Permission refusée',
          description: `Vous devez activer cette permission dans les paramètres`,
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Erreur demande permission:', error);
      toast({
        title: '❌ Erreur',
        description: 'Impossible de demander la permission',
        variant: 'destructive',
      });
    }
  };

  const openSettings = () => {
    permissionsService.openAppSettings();
    toast({
      title: '⚙️ Paramètres',
      description: 'Activez les permissions requises puis revenez à l\'app',
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="w-6 h-6 animate-spin text-slate-400" />
      </div>
    );
  }

  const allPermissions = permissionsService.getPermissionDescriptions();

  return (
    <div className="space-y-6">
      {/* Alerte permissions critiques manquantes */}
      {missingCritical.length > 0 && (
        <Alert className="bg-red-900/20 border-red-900">
          <AlertTriangle className="w-5 h-5 text-red-500" />
          <AlertDescription className="text-red-300">
            <strong>{missingCritical.length} permissions critiques</strong> sont
            manquantes. L'application ne fonctionnera pas correctement sans
            celles-ci.
          </AlertDescription>
        </Alert>
      )}

      {/* Liste toutes les permissions */}
      <div className="grid gap-4">
        {allPermissions.map((perm) => {
          const status = permissions?.[perm.name];
          const isGranted = status === 'granted';
          const isDenied = status === 'denied';
          const isMissing = missingCritical.some((p) => p.name === perm.name);

          return (
            <Card
              key={perm.name}
              className={`${
                isMissing
                  ? 'bg-red-900/10 border-red-900'
                  : isGranted
                  ? 'bg-green-900/10 border-green-900'
                  : 'bg-slate-800 border-slate-700'
              }`}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className="text-3xl">{perm.icon}</div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <CardTitle className="text-lg text-white">
                          {perm.title}
                        </CardTitle>
                        {perm.required && (
                          <Badge variant="destructive" className="text-xs">
                            Requis
                          </Badge>
                        )}
                        {isGranted && (
                          <Badge
                            variant="outline"
                            className="text-xs text-green-500 border-green-500"
                          >
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Activé
                          </Badge>
                        )}
                        {isDenied && (
                          <Badge
                            variant="outline"
                            className="text-xs text-red-500 border-red-500"
                          >
                            <XCircle className="w-3 h-3 mr-1" />
                            Refusé
                          </Badge>
                        )}
                      </div>
                      <CardDescription className="text-slate-300">
                        {perm.description}
                      </CardDescription>
                    </div>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Fonctionnalités */}
                <div className="space-y-1">
                  {perm.features.map((feature) => (
                    <div
                      key={feature}
                      className="flex items-center gap-2 text-sm text-slate-400"
                    >
                      <div className="w-1 h-1 rounded-full bg-slate-500" />
                      {feature}
                    </div>
                  ))}
                </div>

                {/* Actions */}
                {!isGranted && (
                  <div className="flex gap-2">
                    <Button
                      onClick={() => requestPermission(perm.name)}
                      size="sm"
                      variant={perm.required ? 'default' : 'outline'}
                      className="flex-1"
                    >
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Autoriser
                    </Button>
                    {isDenied && (
                      <Button
                        onClick={openSettings}
                        size="sm"
                        variant="outline"
                      >
                        <Settings className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Actions globales */}
      <div className="flex gap-3">
        <Button onClick={checkPermissions} variant="outline" className="flex-1">
          <RefreshCw className="w-4 h-4 mr-2" />
          Actualiser
        </Button>
        <Button onClick={openSettings} variant="outline" className="flex-1">
          <Settings className="w-4 h-4 mr-2" />
          Paramètres système
        </Button>
      </div>

      {/* Aide */}
      <Alert className="bg-slate-800 border-slate-700">
        <AlertDescription className="text-slate-300 text-sm">
          <strong>💡 Astuce :</strong> Si une permission est refusée, vous devez
          l'activer manuellement dans les paramètres Android de l'application.
          Allez dans <strong>Paramètres → Applications → SUPERIA → Autorisations</strong>.
        </AlertDescription>
      </Alert>
    </div>
  );
}
