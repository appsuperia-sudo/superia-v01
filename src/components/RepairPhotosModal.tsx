/**
 * 📸 REPAIR PHOTOS MODAL
 *
 * Modal capture et affichage photos intervention
 * - Capture avant/après avec Capacitor Camera
 * - Upload Supabase Storage
 * - Galerie photos existantes
 * - Suppression photos
 */

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Camera,
  Image as ImageIcon,
  Loader2,
  AlertCircle,
  Trash2,
  X,
  CheckCircle
} from "lucide-react";
import { Camera as CapacitorCamera, CameraResultType, CameraSource } from '@capacitor/camera';
import { storageService } from "@/services/storageService";
import { interventionPhotoService, type InterventionPhoto } from "@/services/interventionPhotoService";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface RepairPhotosModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  interventionId: string;
  interventionNumero: string;
  clientId?: string | null;
}

type PhotoType = 'before' | 'after' | 'diagnostic' | 'other';

interface CaptureState {
  type: PhotoType;
  description: string;
}

export function RepairPhotosModal({
  open,
  onOpenChange,
  interventionId,
  interventionNumero,
  clientId
}: RepairPhotosModalProps) {
  const [loading, setLoading] = useState(false);
  const [photos, setPhotos] = useState<InterventionPhoto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [captureMode, setCaptureMode] = useState(false);
  const [captureState, setCaptureState] = useState<CaptureState>({
    type: 'before',
    description: ''
  });
  const { toast } = useToast();

  // Charger photos existantes
  useEffect(() => {
    if (open && interventionId) {
      loadPhotos();
    } else {
      setPhotos([]);
      setError(null);
      setCaptureMode(false);
    }
  }, [open, interventionId]);

  const loadPhotos = async () => {
    setLoading(true);
    setError(null);

    try {
      console.log(`📷 Chargement photos intervention ${interventionId}...`);
      const data = await interventionPhotoService.getByInterventionId(interventionId);
      console.log(`✅ ${data.length} photo(s) chargée(s)`);
      setPhotos(data);
    } catch (err: unknown) {
      console.error('❌ Erreur chargement photos:', err);
      setError(err instanceof Error ? err.message : 'Impossible de charger les photos');
    } finally {
      setLoading(false);
    }
  };

  const handleCapturePhoto = async () => {
    try {
      console.log(`📸 Capture photo type: ${captureState.type}...`);
      setUploading(true);

      // Demander permission et capturer
      const image = await CapacitorCamera.getPhoto({
        quality: 85,
        resultType: CameraResultType.Uri,
        source: CameraSource.Camera,
        saveToGallery: false,
        correctOrientation: true
      });

      if (!image.webPath) {
        throw new Error('Aucune image capturée');
      }

      console.log('📸 Photo capturée:', image.webPath);

      // Upload vers Supabase Storage
      const uploadResult = await storageService.uploadInterventionPhoto(
        image.webPath,
        interventionId,
        captureState.type
      );

      console.log('☁️ Upload Storage réussi:', uploadResult.url);

      // Créer entrée BDD
      await interventionPhotoService.create({
        intervention_id: interventionId,
        client_id: clientId,
        photo_type: captureState.type,
        filename: uploadResult.filename,
        url: uploadResult.url,
        size: uploadResult.size,
        width: image.width || null,
        height: image.height || null,
        description: captureState.description || null
      });

      console.log('✅ Photo enregistrée en BDD');

      toast({
        title: "📸 Photo ajoutée",
        description: `Photo ${getTypeLabel(captureState.type)} enregistrée`,
      });

      // Reload photos
      await loadPhotos();

      // Reset capture mode
      setCaptureMode(false);
      setCaptureState({ type: 'before', description: '' });
    } catch (err: unknown) {
      console.error('❌ Erreur capture photo:', err);
      toast({
        title: "❌ Erreur",
        description: err instanceof Error ? err.message : 'Impossible de capturer la photo',
        variant: "destructive"
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDeletePhoto = async (photo: InterventionPhoto) => {
    try {
      console.log(`🗑️ Suppression photo ${photo.id}...`);

      // Supprimer du storage
      const pathParts = photo.url.split('/');
      const path = pathParts.slice(-2).join('/'); // interventionId/filename
      await storageService.deletePhoto(path);

      // Supprimer de BDD
      await interventionPhotoService.delete(photo.id);

      console.log('✅ Photo supprimée');

      toast({
        title: "🗑️ Photo supprimée",
        description: "Photo supprimée avec succès",
      });

      // Reload photos
      await loadPhotos();
    } catch (err: unknown) {
      console.error('❌ Erreur suppression:', err);
      toast({
        title: "❌ Erreur",
        description: "Impossible de supprimer la photo",
        variant: "destructive"
      });
    }
  };

  const getTypeLabel = (type: PhotoType): string => {
    const labels: Record<PhotoType, string> = {
      before: 'Avant',
      after: 'Après',
      diagnostic: 'Diagnostic',
      other: 'Autre'
    };
    return labels[type];
  };

  const getTypeBadgeClass = (type: PhotoType): string => {
    const classes: Record<PhotoType, string> = {
      before: 'bg-blue-500/20 text-blue-400 border-blue-500/50',
      after: 'bg-green-500/20 text-green-400 border-green-500/50',
      diagnostic: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50',
      other: 'bg-slate-500/20 text-slate-400 border-slate-500/50'
    };
    return classes[type];
  };

  const getTypeIcon = (type: PhotoType): string => {
    const icons: Record<PhotoType, string> = {
      before: '📷',
      after: '✅',
      diagnostic: '🔍',
      other: '📸'
    };
    return icons[type];
  };

  // Statistiques photos
  const photoStats = {
    total: photos.length,
    before: photos.filter(p => p.photo_type === 'before').length,
    after: photos.filter(p => p.photo_type === 'after').length,
    diagnostic: photos.filter(p => p.photo_type === 'diagnostic').length,
    other: photos.filter(p => p.photo_type === 'other').length
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Camera className="w-5 h-5" />
            Photos Intervention - {interventionNumero}
          </DialogTitle>
          <DialogDescription>
            Capturez des photos avant/après et de diagnostic
          </DialogDescription>
        </DialogHeader>

        {/* Stats */}
        {!loading && !captureMode && photos.length > 0 && (
          <div className="grid grid-cols-5 gap-2 p-3 bg-slate-800/30 rounded-lg border border-slate-700">
            <div className="text-center">
              <p className="text-xs text-slate-400">Total</p>
              <p className="text-lg font-bold text-white">{photoStats.total}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-slate-400">📷 Avant</p>
              <p className="text-lg font-bold text-blue-400">{photoStats.before}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-slate-400">✅ Après</p>
              <p className="text-lg font-bold text-green-400">{photoStats.after}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-slate-400">🔍 Diag</p>
              <p className="text-lg font-bold text-yellow-400">{photoStats.diagnostic}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-slate-400">📸 Autre</p>
              <p className="text-lg font-bold text-slate-400">{photoStats.other}</p>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="w-12 h-12 animate-spin text-primary mb-4" />
            <p className="text-muted-foreground">Chargement photos...</p>
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
            <p className="text-red-400 font-semibold mb-2">Erreur</p>
            <p className="text-sm text-muted-foreground">{error}</p>
          </div>
        )}

        {/* Mode Capture */}
        {captureMode && !loading && (
          <div className="space-y-4 py-4">
            <div className="bg-gradient-to-br from-blue-900/20 to-purple-900/20 border border-blue-500/30 rounded-lg p-4">
              <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                <Camera className="w-5 h-5" />
                Nouvelle Photo
              </h3>

              {/* Sélection type */}
              <div className="space-y-2 mb-4">
                <label className="text-sm text-slate-400">Type de photo</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['before', 'after', 'diagnostic', 'other'] as PhotoType[]).map(type => (
                    <Button
                      key={type}
                      variant={captureState.type === type ? "default" : "outline"}
                      size="sm"
                      onClick={() => setCaptureState({ ...captureState, type })}
                      className={cn(
                        "text-xs",
                        captureState.type === type && getTypeBadgeClass(type)
                      )}
                    >
                      {getTypeIcon(type)} {getTypeLabel(type)}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Description optionnelle */}
              <div className="space-y-2 mb-4">
                <label className="text-sm text-slate-400">Description (optionnel)</label>
                <Textarea
                  placeholder="Ajoutez une description..."
                  value={captureState.description}
                  onChange={(e) => setCaptureState({ ...captureState, description: e.target.value })}
                  className="bg-slate-800/50 border-slate-600"
                  rows={2}
                />
              </div>

              {/* Boutons */}
              <div className="flex gap-2">
                <Button
                  onClick={handleCapturePhoto}
                  disabled={uploading}
                  className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Upload...
                    </>
                  ) : (
                    <>
                      <Camera className="w-4 h-4 mr-2" />
                      Prendre Photo
                    </>
                  )}
                </Button>
                <Button
                  onClick={() => {
                    setCaptureMode(false);
                    setCaptureState({ type: 'before', description: '' });
                  }}
                  variant="outline"
                  disabled={uploading}
                  className="border-slate-600"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Galerie Photos */}
        {!loading && !captureMode && (
          <>
            {photos.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12">
                <ImageIcon className="w-12 h-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-2">Aucune photo</p>
                <p className="text-xs text-slate-400">
                  Commencez par capturer une photo avant réparation
                </p>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto pr-2 space-y-3">
                {photos.map((photo) => (
                  <div
                    key={photo.id}
                    className="relative group bg-slate-800/30 border border-slate-700 rounded-lg p-3 hover:bg-slate-800/50 transition-all"
                  >
                    <div className="flex gap-3">
                      {/* Thumbnail */}
                      <div className="flex-shrink-0 w-24 h-24 rounded-lg overflow-hidden bg-slate-700">
                        <img
                          src={photo.url}
                          alt={`Photo ${getTypeLabel(photo.photo_type)}`}
                          className="w-full h-full object-cover"
                          onClick={() => window.open(photo.url, '_blank')}
                        />
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between mb-2">
                          <Badge className={getTypeBadgeClass(photo.photo_type)}>
                            {getTypeIcon(photo.photo_type)} {getTypeLabel(photo.photo_type)}
                          </Badge>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeletePhoto(photo)}
                            className="text-red-400 hover:text-red-300 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>

                        {photo.description && (
                          <p className="text-sm text-slate-300 mb-2">{photo.description}</p>
                        )}

                        <div className="flex items-center gap-3 text-xs text-slate-400">
                          <span>{(photo.size / 1024).toFixed(0)} KB</span>
                          {photo.width && photo.height && (
                            <span>{photo.width}x{photo.height}</span>
                          )}
                          <span>
                            {new Date(photo.created_at).toLocaleDateString('fr-FR', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Footer */}
        {!loading && !captureMode && (
          <div className="flex gap-2 pt-4 border-t border-slate-700">
            <Button
              onClick={() => setCaptureMode(true)}
              className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            >
              <Camera className="w-4 h-4 mr-2" />
              Ajouter Photo
            </Button>
            <Button
              onClick={() => onOpenChange(false)}
              variant="outline"
              className="border-slate-600"
            >
              Fermer
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
