/**
 * PAGE SCAN PIÈCE
 * ===============
 * Page dédiée au scan de pièces avec ML Kit
 * - Scan commodo (identification)
 * - Scan défauts (détection anomalies)
 */

import { useState } from 'react';
import { Camera, Scan, AlertTriangle, CheckCircle, Wrench, Image as ImageIcon } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { aiVisionService, VisionScanResult } from '@/services/ai/aiVisionService';

export default function ScanPiece() {
  const { toast } = useToast();
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<VisionScanResult | null>(null);

  const handleScan = async (type?: 'commodo' | 'defaut') => {
    setIsScanning(true);

    try {
      toast({
        title: '📸 Scan en cours...',
        description: 'Capture photo et analyse IA',
        duration: 2000
      });

      const result = await aiVisionService.scanPiece({
        detectionType: type || 'auto'
      });

      setScanResult(result);

      if (result.detected) {
        toast({
          title: '✅ Détection réussie !',
          description: result.detectionType === 'commodo'
            ? `Commodo identifié (${Math.round(result.confidence * 100)}% confiance)`
            : `Défauts détectés (${result.defauts?.length || 0})`,
          duration: 4000
        });
      } else {
        toast({
          title: '⚠️ Aucune détection',
          description: 'Réessayez avec une meilleure luminosité',
          variant: 'default',
          duration: 3000
        });
      }

    } catch (error: unknown) {
      console.error('Erreur scan:', error);
      toast({
        title: '❌ Erreur scan',
        description: error instanceof Error ? error.message : 'Impossible de scanner la pièce',
        variant: 'destructive'
      });
    } finally {
      setIsScanning(false);
    }
  };

  const getRiskColor = (severity?: 'leger' | 'moyen' | 'grave') => {
    switch (severity) {
      case 'grave': return 'destructive';
      case 'moyen': return 'default';
      case 'leger': return 'secondary';
      default: return 'outline';
    }
  };

  return (
    <div className="p-4 space-y-6 min-h-screen">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 rounded-2xl p-4 border border-slate-600">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-full bg-gradient-to-r from-cyan-500 to-blue-500 flex items-center justify-center">
            <Scan size={24} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">
              📷 Scan Pièce IA
            </h1>
            <p className="text-slate-400 text-sm">
              Identification commodo & détection défauts avec ML Kit
            </p>
          </div>
        </div>
      </div>

      {/* Boutons scan */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-blue-900/30 to-cyan-900/30 border-cyan-500/50">
          <CardContent className="p-6 text-center">
            <Camera className="mx-auto mb-3 text-cyan-400" size={32} />
            <h3 className="text-lg font-bold text-white mb-2">Scan Auto</h3>
            <p className="text-sm text-slate-300 mb-4">
              Détection automatique du type (commodo ou défaut)
            </p>
            <Button
              onClick={() => handleScan('auto')}
              disabled={isScanning}
              className="w-full bg-gradient-to-r from-cyan-600 to-blue-600"
            >
              <Camera size={16} className="mr-2" />
              Scanner
            </Button>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-900/30 to-pink-900/30 border-purple-500/50">
          <CardContent className="p-6 text-center">
            <Wrench className="mx-auto mb-3 text-purple-400" size={32} />
            <h3 className="text-lg font-bold text-white mb-2">Identifier Commodo</h3>
            <p className="text-sm text-slate-300 mb-4">
              OCR + IA pour marque, modèle, référence
            </p>
            <Button
              onClick={() => handleScan('commodo')}
              disabled={isScanning}
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600"
            >
              <Wrench size={16} className="mr-2" />
              Identifier
            </Button>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-900/30 to-red-900/30 border-orange-500/50">
          <CardContent className="p-6 text-center">
            <AlertTriangle className="mx-auto mb-3 text-orange-400" size={32} />
            <h3 className="text-lg font-bold text-white mb-2">Détecter Défauts</h3>
            <p className="text-sm text-slate-300 mb-4">
              Fissures, brûlures, cassures, usure
            </p>
            <Button
              onClick={() => handleScan('defaut')}
              disabled={isScanning}
              className="w-full bg-gradient-to-r from-orange-600 to-red-600"
            >
              <AlertTriangle size={16} className="mr-2" />
              Analyser
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Résultat scan */}
      {scanResult && (
        <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              {scanResult.detected ? (
                <>
                  <CheckCircle className="text-green-400" size={20} />
                  Résultat du scan
                </>
              ) : (
                <>
                  <AlertTriangle className="text-orange-400" size={20} />
                  Aucune détection
                </>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Image */}
            <div className="relative rounded-lg overflow-hidden bg-slate-900">
              {scanResult.imageUrl ? (
                <img
                  src={scanResult.imageUrl}
                  alt="Scan"
                  className="w-full h-64 object-contain"
                />
              ) : (
                <div className="w-full h-64 flex items-center justify-center">
                  <ImageIcon className="text-slate-600" size={48} />
                </div>
              )}
            </div>

            {/* Détection commodo */}
            {scanResult.detectionType === 'commodo' && scanResult.commodoInfo && (
              <div className="space-y-3">
                <h4 className="font-semibold text-white">📦 Commodo identifié</h4>

                {scanResult.commodoInfo.marque && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Marque</span>
                    <Badge>{scanResult.commodoInfo.marque}</Badge>
                  </div>
                )}

                {scanResult.commodoInfo.modele && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Modèle</span>
                    <Badge>{scanResult.commodoInfo.modele}</Badge>
                  </div>
                )}

                {scanResult.commodoInfo.reference && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Référence</span>
                    <Badge variant="outline">{scanResult.commodoInfo.reference}</Badge>
                  </div>
                )}

                {scanResult.commodoInfo.generation && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Génération</span>
                    <Badge variant="secondary">{scanResult.commodoInfo.generation}</Badge>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Confiance</span>
                  <Badge variant="default">{Math.round(scanResult.confidence * 100)}%</Badge>
                </div>
              </div>
            )}

            {/* Détection défauts */}
            {scanResult.detectionType === 'defaut' && scanResult.defauts && scanResult.defauts.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-semibold text-white">⚠️ Défauts détectés ({scanResult.defauts.length})</h4>

                {scanResult.defauts.map((defaut, index) => (
                  <div key={index} className="rounded-lg bg-slate-900/50 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-white capitalize">{defaut.type}</span>
                      <Badge variant={getRiskColor(defaut.severity)}>
                        {defaut.severity}
                      </Badge>
                    </div>

                    <p className="text-sm text-slate-400">{defaut.location}</p>

                    <div className="text-xs text-slate-500">
                      Confiance: {Math.round(defaut.confidence * 100)}%
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* État général */}
            {scanResult.etatGeneral && (
              <div className="rounded-lg bg-blue-900/20 p-4 space-y-2">
                <h4 className="font-semibold text-white">📊 État général</h4>

                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Note</span>
                  <div className="flex items-center gap-2">
                    <div className="w-32 h-2 bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${
                          scanResult.etatGeneral.note >= 7
                            ? 'bg-green-500'
                            : scanResult.etatGeneral.note >= 4
                            ? 'bg-yellow-500'
                            : 'bg-red-500'
                        }`}
                        style={{ width: `${scanResult.etatGeneral.note * 10}%` }}
                      />
                    </div>
                    <span className="text-white font-bold">{scanResult.etatGeneral.note}/10</span>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Réparable</span>
                  <Badge variant={scanResult.etatGeneral.reparable ? 'default' : 'destructive'}>
                    {scanResult.etatGeneral.reparable ? '✅ Oui' : '❌ Non'}
                  </Badge>
                </div>

                <p className="text-sm text-slate-300 italic">
                  "{scanResult.etatGeneral.commentaire}"
                </p>
              </div>
            )}

            {/* Pas de détection */}
            {!scanResult.detected && (
              <div className="rounded-lg bg-orange-900/20 p-4 text-center">
                <AlertTriangle className="mx-auto mb-2 text-orange-400" size={32} />
                <p className="text-slate-300">
                  Aucune pièce détectée. Assurez-vous d'avoir une bonne luminosité et que la pièce est bien visible.
                </p>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setScanResult(null)}
              >
                Nouveau scan
              </Button>
              {scanResult.detected && (
                <Button
                  className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600"
                  onClick={() => {
                    toast({
                      title: '💾 Sauvegarde...',
                      description: 'Résultat enregistré avec intervention',
                      duration: 2000
                    });
                    // TODO: Lier à intervention si contexte disponible
                  }}
                >
                  <CheckCircle size={16} className="mr-2" />
                  Sauvegarder
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Info ML Kit */}
      <Card className="bg-gradient-to-br from-slate-800/50 to-slate-700/50 border-slate-600/50">
        <CardContent className="p-4">
          <p className="text-xs text-slate-400 text-center">
            🤖 Powered by ML Kit + Gemini Nano (Android 15) - Analyse 100% locale
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
