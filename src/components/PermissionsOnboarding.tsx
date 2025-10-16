/**
 * 🎯 Composant Onboarding Permissions
 * Guide l'utilisateur à travers la demande de permissions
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
import { Progress } from '@/components/ui/progress';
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
  ChevronRight,
  Settings,
  AlertTriangle,
} from 'lucide-react';

interface PermissionsOnboardingProps {
  onComplete: (permissions: PermissionsState) => void;
  onSkip?: () => void;
}

export function PermissionsOnboarding({
  onComplete,
  onSkip,
}: PermissionsOnboardingProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [permissions, setPermissions] = useState<PermissionsState | null>(null);
  const [isRequesting, setIsRequesting] = useState(false);
  const [deniedPermissions, setDeniedPermissions] = useState<string[]>([]);

  const permissionsList = permissionsService.getPermissionDescriptions();
  const currentPermission = permissionsList[currentStep];
  const progress = ((currentStep + 1) / permissionsList.length) * 100;

  // Vérifier permissions au montage
  useEffect(() => {
    checkExistingPermissions();
  }, []);

  const checkExistingPermissions = async () => {
    const state = await permissionsService.checkAllPermissions();
    setPermissions(state);
  };

  const requestCurrentPermission = async () => {
    if (!currentPermission) return;

    setIsRequesting(true);

    try {
      // Demander la permission selon son type
      let status;
      switch (currentPermission.name) {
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
        default:
          status = 'denied';
      }

      // Mettre à jour l'état
      const newPermissions = { ...permissions, [currentPermission.name]: status };
      setPermissions(newPermissions as PermissionsState);

      // Tracker les refus
      if (status === 'denied' && currentPermission.required) {
        setDeniedPermissions([...deniedPermissions, currentPermission.name]);
      }

      // Passer à la permission suivante
      if (currentStep < permissionsList.length - 1) {
        setCurrentStep(currentStep + 1);
      } else {
        // Fin de l'onboarding
        onComplete(newPermissions as PermissionsState);
      }
    } catch (error) {
      console.error('Erreur demande permission:', error);
    } finally {
      setIsRequesting(false);
    }
  };

  const skipCurrentPermission = () => {
    if (currentPermission?.required) {
      setDeniedPermissions([...deniedPermissions, currentPermission.name]);
    }

    if (currentStep < permissionsList.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      if (onSkip) onSkip();
    }
  };

  const requestAllAtOnce = async () => {
    setIsRequesting(true);

    try {
      const state = await permissionsService.requestAllCriticalPermissions();
      setPermissions(state);

      // Vérifier permissions refusées
      const denied = permissionsList
        .filter((p) => p.required && state[p.name] !== 'granted')
        .map((p) => p.name);

      setDeniedPermissions(denied);
      onComplete(state);
    } catch (error) {
      console.error('Erreur demande permissions:', error);
    } finally {
      setIsRequesting(false);
    }
  };

  const openSettings = () => {
    permissionsService.openAppSettings();
  };

  // Écran d'introduction
  if (currentStep === 0 && !isRequesting) {
    return (
      <div className="fixed inset-0 bg-slate-900/95 z-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-2xl bg-slate-800 border-slate-700">
          <CardHeader className="text-center">
            <div className="text-6xl mb-4">🔐</div>
            <CardTitle className="text-3xl text-white">
              Autorisations SUPERIA
            </CardTitle>
            <CardDescription className="text-lg text-slate-300">
              Pour fonctionner, SUPERIA a besoin d'accéder à certaines
              fonctionnalités de votre téléphone
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Liste des permissions */}
            <div className="space-y-3">
              {permissionsList.map((perm) => (
                <Card
                  key={perm.name}
                  className="bg-slate-700/50 border-slate-600"
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="text-2xl">{perm.icon}</div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-white">
                            {perm.title}
                          </h3>
                          {perm.required && (
                            <Badge variant="destructive" className="text-xs">
                              Requis
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-slate-300 mb-2">
                          {perm.description}
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {perm.features.map((feature) => (
                            <Badge
                              key={feature}
                              variant="outline"
                              className="text-xs text-slate-400 border-slate-600"
                            >
                              {feature}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-3">
              <Button
                onClick={requestAllAtOnce}
                size="lg"
                className="w-full"
                disabled={isRequesting}
              >
                <CheckCircle2 className="w-5 h-5 mr-2" />
                Autoriser toutes les permissions
              </Button>

              <Button
                onClick={() => setCurrentStep(1)}
                variant="outline"
                size="lg"
                className="w-full"
              >
                <ChevronRight className="w-5 h-5 mr-2" />
                Autoriser une par une
              </Button>

              {onSkip && (
                <Button
                  onClick={onSkip}
                  variant="ghost"
                  size="sm"
                  className="text-slate-400"
                >
                  Passer pour le moment
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Écran permission par permission
  if (currentPermission && currentStep > 0) {
    const alreadyGranted = permissions?.[currentPermission.name] === 'granted';

    return (
      <div className="fixed inset-0 bg-slate-900/95 z-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-xl bg-slate-800 border-slate-700">
          <CardHeader>
            <div className="flex items-center justify-between mb-2">
              <Badge variant="outline" className="text-slate-400">
                {currentStep} / {permissionsList.length}
              </Badge>
              <Progress value={progress} className="w-32" />
            </div>

            <div className="text-center">
              <div className="text-6xl mb-4">{currentPermission.icon}</div>
              <CardTitle className="text-2xl text-white mb-2">
                {currentPermission.title}
              </CardTitle>
              <CardDescription className="text-lg text-slate-300">
                {currentPermission.description}
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Fonctionnalités */}
            <div>
              <h4 className="font-semibold text-white mb-3">
                Cette permission permet :
              </h4>
              <ul className="space-y-2">
                {currentPermission.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2 text-slate-300"
                  >
                    <CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Alerte si requis */}
            {currentPermission.required && (
              <Alert className="bg-orange-900/20 border-orange-900">
                <AlertTriangle className="w-4 h-4 text-orange-500" />
                <AlertDescription className="text-orange-300">
                  Cette permission est <strong>obligatoire</strong> pour le bon
                  fonctionnement de l'application
                </AlertDescription>
              </Alert>
            )}

            {/* Déjà accordée */}
            {alreadyGranted && (
              <Alert className="bg-green-900/20 border-green-900">
                <CheckCircle2 className="w-4 h-4 text-green-500" />
                <AlertDescription className="text-green-300">
                  Permission déjà accordée ✓
                </AlertDescription>
              </Alert>
            )}

            {/* Actions */}
            <div className="flex flex-col gap-3">
              <Button
                onClick={requestCurrentPermission}
                size="lg"
                className="w-full"
                disabled={isRequesting || alreadyGranted}
              >
                {alreadyGranted ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 mr-2" />
                    Déjà autorisé
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-5 h-5 mr-2" />
                    Autoriser {currentPermission.title}
                  </>
                )}
              </Button>

              {!currentPermission.required && (
                <Button
                  onClick={skipCurrentPermission}
                  variant="outline"
                  size="lg"
                  className="w-full"
                >
                  <XCircle className="w-5 h-5 mr-2" />
                  Passer cette permission
                </Button>
              )}

              {currentPermission.required && (
                <Button
                  onClick={skipCurrentPermission}
                  variant="ghost"
                  size="sm"
                  className="text-slate-400"
                >
                  Rappeler plus tard
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Écran final - Permissions refusées
  if (deniedPermissions.length > 0) {
    return (
      <div className="fixed inset-0 bg-slate-900/95 z-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-xl bg-slate-800 border-slate-700">
          <CardHeader className="text-center">
            <div className="text-6xl mb-4">⚠️</div>
            <CardTitle className="text-2xl text-white">
              Permissions manquantes
            </CardTitle>
            <CardDescription className="text-lg text-slate-300">
              Certaines fonctionnalités ne seront pas disponibles
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Liste permissions refusées */}
            <div className="space-y-2">
              {deniedPermissions.map((permName) => {
                const perm = permissionsList.find((p) => p.name === permName);
                if (!perm) return null;

                return (
                  <Alert key={permName} className="bg-red-900/20 border-red-900">
                    <XCircle className="w-4 h-4 text-red-500" />
                    <AlertDescription className="text-red-300">
                      <strong>{perm.icon} {perm.title}</strong> refusé
                      {perm.required && ' (requis)'}
                    </AlertDescription>
                  </Alert>
                );
              })}
            </div>

            <Alert className="bg-blue-900/20 border-blue-900">
              <Settings className="w-4 h-4 text-blue-400" />
              <AlertDescription className="text-blue-300">
                Vous pouvez activer ces permissions à tout moment dans les
                paramètres de l'application
              </AlertDescription>
            </Alert>

            {/* Actions */}
            <div className="flex flex-col gap-3">
              <Button onClick={openSettings} size="lg" className="w-full">
                <Settings className="w-5 h-5 mr-2" />
                Ouvrir les paramètres
              </Button>

              <Button
                onClick={() => onComplete(permissions!)}
                variant="outline"
                size="lg"
                className="w-full"
              >
                Continuer malgré tout
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return null;
}
