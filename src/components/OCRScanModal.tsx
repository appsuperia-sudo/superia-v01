/**
 * 🔍 OCR SCAN MODAL
 *
 * Modal pour scanner du texte avec ML Kit OCR
 * - Scan caméra ou galerie
 * - Affichage texte détecté
 * - Extraction données (nombres, dates, emails, téléphones)
 * - Copie texte dans presse-papier
 * - Historique scans
 */

import { useState } from 'react';
import { Camera, ScanText, Image, Copy, Check, X, History } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { toast } from '@/hooks/use-toast';
import { ocrService, OCRScanResult } from '@/services/ocrService';

interface OCRScanModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onTextDetected?: (text: string, scanResult: OCRScanResult) => void;
  metadata?: OCRScanResult['metadata'];
}

export function OCRScanModal({
  open,
  onOpenChange,
  onTextDetected,
  metadata
}: OCRScanModalProps) {
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<OCRScanResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const handleScanCamera = async () => {
    setScanning(true);
    setScanResult(null);
    try {
      const result = await ocrService.scanFromCamera(metadata);
      if (result) {
        setScanResult(result);
        toast({
          title: '✅ Texte détecté',
          description: `${result.text.length} caractères reconnus`,
        });
        onTextDetected?.(result.text, result);
      } else {
        toast({
          title: '❌ Échec du scan',
          description: 'Impossible de détecter du texte',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error scanning:', error);
      toast({
        title: '❌ Erreur',
        description: 'Erreur lors du scan OCR',
        variant: 'destructive',
      });
    } finally {
      setScanning(false);
    }
  };

  const handleScanGallery = async () => {
    setScanning(true);
    setScanResult(null);
    try {
      const result = await ocrService.scanFromGallery(metadata);
      if (result) {
        setScanResult(result);
        toast({
          title: '✅ Texte détecté',
          description: `${result.text.length} caractères reconnus`,
        });
        onTextDetected?.(result.text, result);
      } else {
        toast({
          title: '❌ Échec du scan',
          description: 'Impossible de détecter du texte',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error scanning:', error);
      toast({
        title: '❌ Erreur',
        description: 'Erreur lors du scan OCR',
        variant: 'destructive',
      });
    } finally {
      setScanning(false);
    }
  };

  const handleCopyText = () => {
    if (!scanResult) return;
    navigator.clipboard.writeText(scanResult.text);
    setCopied(true);
    toast({
      title: '✅ Copié',
      description: 'Texte copié dans le presse-papier',
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleViewHistory = () => {
    setShowHistory(!showHistory);
  };

  const handleSelectHistoryItem = (item: OCRScanResult) => {
    setScanResult(item);
    setShowHistory(false);
    onTextDetected?.(item.text, item);
  };

  const history = ocrService.getScanHistory(10);

  // Extraction données
  const numbers = scanResult ? ocrService.extractNumbers(scanResult.text) : [];
  const dates = scanResult ? ocrService.extractDates(scanResult.text) : [];
  const emails = scanResult ? ocrService.extractEmails(scanResult.text) : [];
  const phones = scanResult ? ocrService.extractPhones(scanResult.text) : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ScanText className="w-5 h-5" />
            Scanner du texte (OCR)
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Actions Scan */}
          {!showHistory && (
            <div className="flex gap-2">
              <Button
                onClick={handleScanCamera}
                disabled={scanning}
                className="flex-1"
              >
                <Camera className="w-4 h-4 mr-2" />
                {scanning ? 'Scan en cours...' : 'Caméra'}
              </Button>
              <Button
                onClick={handleScanGallery}
                disabled={scanning}
                variant="outline"
                className="flex-1"
              >
                <Image className="w-4 h-4 mr-2" />
                Galerie
              </Button>
              <Button
                onClick={handleViewHistory}
                variant="outline"
              >
                <History className="w-4 h-4" />
              </Button>
            </div>
          )}

          {/* Historique */}
          {showHistory && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Historique des scans</h3>
                <Button
                  onClick={handleViewHistory}
                  variant="ghost"
                  size="sm"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <ScrollArea className="h-[400px]">
                <div className="space-y-2">
                  {history.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-8">
                      Aucun scan dans l'historique
                    </p>
                  ) : (
                    history.map((item) => (
                      <div
                        key={item.id}
                        className="p-3 border rounded-lg cursor-pointer hover:bg-accent"
                        onClick={() => handleSelectHistoryItem(item)}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <Badge variant="outline">
                            {item.sourceType === 'camera' ? (
                              <Camera className="w-3 h-3 mr-1" />
                            ) : (
                              <Image className="w-3 h-3 mr-1" />
                            )}
                            {new Date(item.timestamp).toLocaleDateString('fr-FR')}
                          </Badge>
                          {item.metadata?.documentType && (
                            <Badge>{item.metadata.documentType}</Badge>
                          )}
                        </div>
                        <p className="text-sm line-clamp-2">{item.text}</p>
                        <div className="flex gap-1 mt-2">
                          {item.languages.map((lang) => (
                            <Badge key={lang} variant="secondary" className="text-xs">
                              {lang}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </div>
          )}

          {/* Résultat Scan */}
          {!showHistory && scanResult && (
            <div className="space-y-4">
              {/* Texte détecté */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold">Texte détecté</h3>
                  <Button
                    onClick={handleCopyText}
                    variant="ghost"
                    size="sm"
                  >
                    {copied ? (
                      <Check className="w-4 h-4 text-green-500" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </Button>
                </div>
                <ScrollArea className="h-[200px] border rounded-lg p-3">
                  <pre className="text-sm whitespace-pre-wrap font-mono">
                    {scanResult.text}
                  </pre>
                </ScrollArea>
              </div>

              <Separator />

              {/* Informations */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">Caractères</p>
                  <p className="text-sm font-semibold">{scanResult.text.length}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Blocs</p>
                  <p className="text-sm font-semibold">{scanResult.blocks.length}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Langues</p>
                  <div className="flex gap-1 mt-1">
                    {scanResult.languages.map((lang) => (
                      <Badge key={lang} variant="secondary" className="text-xs">
                        {lang}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Source</p>
                  <Badge variant="outline" className="mt-1">
                    {scanResult.sourceType === 'camera' ? (
                      <Camera className="w-3 h-3 mr-1" />
                    ) : (
                      <Image className="w-3 h-3 mr-1" />
                    )}
                    {scanResult.sourceType}
                  </Badge>
                </div>
              </div>

              {/* Données extraites */}
              {(numbers.length > 0 || dates.length > 0 || emails.length > 0 || phones.length > 0) && (
                <>
                  <Separator />
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold">Données extraites</h3>

                    {numbers.length > 0 && (
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Nombres ({numbers.length})</p>
                        <div className="flex flex-wrap gap-1">
                          {numbers.slice(0, 10).map((num, i) => (
                            <Badge key={i} variant="outline" className="text-xs">
                              {num}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {dates.length > 0 && (
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Dates ({dates.length})</p>
                        <div className="flex flex-wrap gap-1">
                          {dates.map((date, i) => (
                            <Badge key={i} variant="outline" className="text-xs">
                              {date}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {emails.length > 0 && (
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Emails ({emails.length})</p>
                        <div className="flex flex-wrap gap-1">
                          {emails.map((email, i) => (
                            <Badge key={i} variant="outline" className="text-xs">
                              {email}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {phones.length > 0 && (
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Téléphones ({phones.length})</p>
                        <div className="flex flex-wrap gap-1">
                          {phones.map((phone, i) => (
                            <Badge key={i} variant="outline" className="text-xs">
                              {phone}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* État vide */}
          {!showHistory && !scanning && !scanResult && (
            <div className="text-center py-12 text-muted-foreground">
              <ScanText className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p className="text-sm">Scannez un document pour extraire le texte</p>
              <p className="text-xs mt-2">
                Factures, attestations, références de pièces, etc.
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
