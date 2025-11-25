/**
 * Page de gestion des backups automatiques
 * Permet de créer, visualiser et restaurer les backups
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import backupService, { type BackupRecord, type BackupConfig } from '@/services/backupService';
import {
  Database,
  Download,
  Upload,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Trash2,
  RefreshCw,
  Settings,
  Cloud,
  HardDrive,
  FileJson,
} from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const Backups = () => {
  const { toast } = useToast();
  const [config, setConfig] = useState<BackupConfig | null>(null);
  const [backupHistory, setBackupHistory] = useState<BackupRecord[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [selectedBackup, setSelectedBackup] = useState<BackupRecord | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    try {
      const cfg = backupService.getConfig();
      const history = backupService.getBackupHistory();
      const st = backupService.getStats();

      setConfig(cfg);
      setBackupHistory(history);
      setStats(st);

      console.log('📊 Backup data loaded:', { history: history.length, stats: st });
    } catch (error) {
      console.error('❌ Error loading backup data:', error);
      toast({
        title: '❌ Erreur',
        description: 'Impossible de charger les données de backup.',
        variant: 'destructive',
      });
    }
  };

  // Backup manuel complet
  const handleBackupNow = async () => {
    setIsBackingUp(true);

    toast({
      title: '💾 Backup en cours...',
      description: 'Sauvegarde de toutes vos données...',
    });

    try {
      const result = await backupService.backupComplete();

      loadData();

      toast({
        title: '✅ Backup réussi !',
        description: `Données sauvegardées (${(result.local.size / 1024).toFixed(2)} KB)`,
      });
    } catch (error) {
      console.error('❌ Backup failed:', error);
      toast({
        title: '❌ Backup échoué',
        description: error instanceof Error ? error.message : 'Erreur inconnue',
        variant: 'destructive',
      });
    } finally {
      setIsBackingUp(false);
    }
  };

  // Backup local uniquement
  const handleBackupLocal = async () => {
    setIsBackingUp(true);

    toast({
      title: '💾 Backup local...',
      description: 'Sauvegarde locale en cours...',
    });

    try {
      const result = await backupService.backupLocal();

      loadData();

      toast({
        title: '✅ Backup local réussi !',
        description: `Sauvegardé localement (${(result.size / 1024).toFixed(2)} KB)`,
      });
    } catch (error) {
      console.error('❌ Backup local failed:', error);
      toast({
        title: '❌ Backup local échoué',
        description: error instanceof Error ? error.message : 'Erreur inconnue',
        variant: 'destructive',
      });
    } finally {
      setIsBackingUp(false);
    }
  };

  // Backup Google Drive
  const handleBackupDrive = async () => {
    setIsBackingUp(true);

    toast({
      title: '☁️ Backup Google Drive...',
      description: 'Upload vers Google Drive...',
    });

    try {
      const result = await backupService.backupToDrive();

      loadData();

      toast({
        title: '✅ Backup Drive réussi !',
        description: `Uploadé sur Google Drive (${(result.size / 1024).toFixed(2)} KB)`,
      });
    } catch (error) {
      console.error('❌ Backup Drive failed:', error);
      toast({
        title: '❌ Backup Drive échoué',
        description: error instanceof Error ? error.message : 'Authentification Google requise',
        variant: 'destructive',
      });
    } finally {
      setIsBackingUp(false);
    }
  };

  // Restaurer depuis backup
  const handleRestore = async (backup: BackupRecord) => {
    const confirmMsg = `⚠️ ATTENTION: La restauration va écraser toutes les données actuelles avec celles du backup du ${format(new Date(backup.timestamp), 'dd/MM/yyyy à HH:mm')}.\n\nContinuer ?`;

    if (!confirm(confirmMsg)) {
      return;
    }

    toast({
      title: '📥 Restauration...',
      description: 'Restauration des données en cours...',
    });

    try {
      const success = await backupService.restoreFromLocal(backup.id);

      if (success) {
        toast({
          title: '✅ Restauration réussie !',
          description: 'Données restaurées. Rechargez la page.',
        });

        // Recharger l'app après 2s
        setTimeout(() => {
          window.location.reload();
        }, 2000);
      } else {
        throw new Error('Restauration échouée');
      }
    } catch (error) {
      console.error('❌ Restore failed:', error);
      toast({
        title: '❌ Restauration échouée',
        description: error instanceof Error ? error.message : 'Erreur inconnue',
        variant: 'destructive',
      });
    }
  };

  // Mettre à jour config
  const handleConfigUpdate = async (updates: Partial<BackupConfig>) => {
    try {
      await backupService.updateConfig(updates);
      setConfig({ ...config!, ...updates });

      toast({
        title: '✅ Configuration mise à jour',
        description: 'Les paramètres de backup ont été sauvegardés.',
      });
    } catch (error) {
      console.error('❌ Config update failed:', error);
      toast({
        title: '❌ Erreur',
        description: 'Impossible de mettre à jour la configuration.',
        variant: 'destructive',
      });
    }
  };

  // Obtenir le badge status
  const getStatusBadge = (status: BackupRecord['status']) => {
    switch (status) {
      case 'success':
        return <Badge className="bg-green-500"><CheckCircle2 className="w-3 h-3 mr-1" /> Réussi</Badge>;
      case 'error':
        return <Badge className="bg-red-500"><XCircle className="w-3 h-3 mr-1" /> Échoué</Badge>;
      case 'uploading':
        return <Badge className="bg-blue-500"><RefreshCw className="w-3 h-3 mr-1 animate-spin" /> En cours</Badge>;
    }
  };

  if (!config) {
    return (
      <div className="p-6">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-3">
          <Database className="w-8 h-8 text-primary" />
          Gestion des Backups
        </h1>
        <p className="text-muted-foreground mt-1">
          Sauvegardez et restaurez vos données automatiquement
        </p>
      </div>

      {/* Statistiques */}
      {stats && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Database className="w-4 h-4" />
                Total Backups
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.totalBackups}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {stats.successfulBackups} réussi(s)
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Dernier Backup
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm font-medium">
                {stats.lastBackup
                  ? format(stats.lastBackup, 'dd/MM/yyyy', { locale: fr })
                  : 'Jamais'}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {stats.lastBackup
                  ? format(stats.lastBackup, 'HH:mm', { locale: fr })
                  : 'Aucun backup'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <HardDrive className="w-4 h-4" />
                Taille Totale
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                {(stats.totalSize / (1024 * 1024)).toFixed(2)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">MB</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-500" />
                Échecs
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-500">{stats.failedBackups}</div>
              <p className="text-xs text-muted-foreground mt-1">Backups échoués</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Actions rapides */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="w-5 h-5" />
            Actions Rapides
          </CardTitle>
          <CardDescription>Créer un nouveau backup maintenant</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <Button
              onClick={handleBackupNow}
              disabled={isBackingUp}
              size="lg"
              className="gap-2"
            >
              {isBackingUp ? (
                <RefreshCw className="w-5 h-5 animate-spin" />
              ) : (
                <Database className="w-5 h-5" />
              )}
              Backup Complet
            </Button>

            <Button
              onClick={handleBackupLocal}
              disabled={isBackingUp}
              size="lg"
              variant="outline"
              className="gap-2"
            >
              <HardDrive className="w-5 h-5" />
              Backup Local
            </Button>

            <Button
              onClick={handleBackupDrive}
              disabled={isBackingUp}
              size="lg"
              variant="outline"
              className="gap-2"
            >
              <Cloud className="w-5 h-5" />
              Backup Google Drive
            </Button>
          </div>

          {isBackingUp && (
            <div className="bg-blue-500/10 p-3 rounded-lg border border-blue-500/20">
              <div className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin text-blue-500" />
                <span className="text-sm">Backup en cours... Veuillez patienter.</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Configuration
          </CardTitle>
          <CardDescription>Paramètres de backup automatique</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Backup automatique activé */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="auto-backup">Backup automatique</Label>
              <p className="text-sm text-muted-foreground">
                Sauvegarder automatiquement chaque jour
              </p>
            </div>
            <Switch
              id="auto-backup"
              checked={config.enabled}
              onCheckedChange={(checked) => handleConfigUpdate({ enabled: checked })}
            />
          </div>

          <Separator />

          {/* Heure backup */}
          <div className="space-y-2">
            <Label htmlFor="backup-time">Heure du backup automatique</Label>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <Input
                id="backup-time"
                type="time"
                value={config.autoBackupTime}
                onChange={(e) => handleConfigUpdate({ autoBackupTime: e.target.value })}
                disabled={!config.enabled}
                className="max-w-[150px]"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Prochain backup : {config.enabled ? 'aujourd\'hui ou demain à ' + config.autoBackupTime : 'désactivé'}
            </p>
          </div>

          <Separator />

          {/* Nombre backups à garder */}
          <div className="space-y-2">
            <Label htmlFor="max-backups">Nombre de backups à conserver</Label>
            <div className="flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-muted-foreground" />
              <Input
                id="max-backups"
                type="number"
                min="1"
                max="90"
                value={config.maxBackups}
                onChange={(e) => handleConfigUpdate({ maxBackups: parseInt(e.target.value) || 7 })}
                className="max-w-[150px]"
              />
              <span className="text-sm text-muted-foreground">jours</span>
            </div>
          </div>

          <Separator />

          {/* Inclure photos */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="include-photos">Inclure les photos</Label>
              <p className="text-sm text-muted-foreground">
                Sauvegarder les métadonnées des photos
              </p>
            </div>
            <Switch
              id="include-photos"
              checked={config.includePhotos}
              onCheckedChange={(checked) => handleConfigUpdate({ includePhotos: checked })}
            />
          </div>
        </CardContent>
      </Card>

      {/* Historique */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Historique des Backups
          </CardTitle>
          <CardDescription>
            {backupHistory.length} backup(s) disponible(s)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[400px] pr-4">
            {backupHistory.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Database className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>Aucun backup disponible</p>
                <p className="text-sm mt-1">Créez votre premier backup ci-dessus</p>
              </div>
            ) : (
              <div className="space-y-3">
                {backupHistory.map((backup, index) => (
                  <div
                    key={backup.id}
                    className={`p-4 border rounded-lg transition-colors ${
                      selectedBackup?.id === backup.id
                        ? 'bg-primary/10 border-primary'
                        : 'hover:bg-muted'
                    }`}
                    onClick={() => setSelectedBackup(backup)}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <FileJson className="w-4 h-4" />
                          <span className="font-medium">{backup.fileName}</span>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(backup.timestamp), 'dd MMMM yyyy à HH:mm', {
                            locale: fr,
                          })}
                        </p>
                      </div>
                      {getStatusBadge(backup.status)}
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-4">
                        <span className="text-muted-foreground">
                          {(backup.size / 1024).toFixed(2)} KB
                        </span>
                        {backup.localPath && (
                          <span className="flex items-center gap-1 text-muted-foreground">
                            <HardDrive className="w-3 h-3" />
                            Local
                          </span>
                        )}
                        {backup.driveFileId && (
                          <span className="flex items-center gap-1 text-muted-foreground">
                            <Cloud className="w-3 h-3" />
                            Drive
                          </span>
                        )}
                      </div>

                      {backup.status === 'success' && backup.localPath && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRestore(backup);
                          }}
                          className="gap-1"
                        >
                          <Download className="w-3 h-3" />
                          Restaurer
                        </Button>
                      )}
                    </div>

                    {backup.error && (
                      <div className="mt-2 text-xs text-red-500 bg-red-500/10 p-2 rounded">
                        {backup.error}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
};

export default Backups;
