/**
 * Page Debug - Diagnostic et visualisation des erreurs
 * Accessible via /debug
 */

import { useState, useEffect } from 'react';
import { diagnosticService, ErrorLog } from '@/services/diagnosticService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { notificationService } from '@/services/notificationService';
import { Download, Trash2, RefreshCw, AlertCircle, Info, AlertTriangle } from 'lucide-react';

export default function Debug() {
  const [errors, setErrors] = useState<ErrorLog[]>([]);
  const [summary, setSummary] = useState<{
    total: number;
    byType: Record<string, number>;
    recent: ErrorLog[];
  }>({ total: 0, byType: {}, recent: [] });

  const loadErrors = () => {
    const allErrors = diagnosticService.getErrors();
    const errorSummary = diagnosticService.getErrorSummary();
    setErrors(allErrors);
    setSummary(errorSummary);
    console.log('[Debug] Erreurs chargées:', allErrors.length);
  };

  useEffect(() => {
    // Charger erreurs depuis localStorage au montage
    diagnosticService.loadErrorsFromStorage();
    loadErrors();
  }, []);

  const handleClearErrors = () => {
    diagnosticService.clearErrors();
    loadErrors();
    notificationService.success('Erreurs vidées');
  };

  const handleExportErrors = () => {
    const json = diagnosticService.exportErrors();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `superia-diagnostic-${new Date().toISOString()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notificationService.success('Erreurs exportées');
  };

  const getTypeIcon = (type: ErrorLog['type']) => {
    switch (type) {
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'info':
        return <Info className="w-4 h-4 text-blue-500" />;
      case 'startup':
        return <RefreshCw className="w-4 h-4 text-green-500" />;
    }
  };

  const getTypeColor = (type: ErrorLog['type']) => {
    switch (type) {
      case 'error':
        return 'bg-red-50 border-red-200';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200';
      case 'info':
        return 'bg-blue-50 border-blue-200';
      case 'startup':
        return 'bg-green-50 border-green-200';
    }
  };

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <div className="p-4 space-y-4 max-w-6xl mx-auto">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Diagnostic Debug</h1>
          <p className="text-sm text-muted-foreground">
            Visualisation des erreurs et logs de l'application
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={loadErrors}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Actualiser
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportErrors}>
            <Download className="w-4 h-4 mr-2" />
            Exporter
          </Button>
          <Button variant="destructive" size="sm" onClick={handleClearErrors}>
            <Trash2 className="w-4 h-4 mr-2" />
            Vider
          </Button>
        </div>
      </div>

      {/* Résumé */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Logs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{summary.total}</div>
          </CardContent>
        </Card>

        {Object.entries(summary.byType).map(([type, count]) => (
          <Card key={type}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                {getTypeIcon(type as ErrorLog['type'])}
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{count}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Liste des erreurs */}
      <Card>
        <CardHeader>
          <CardTitle>Logs détaillés ({errors.length})</CardTitle>
          <CardDescription>
            Tous les logs capturés depuis le démarrage de l'app
          </CardDescription>
        </CardHeader>
        <CardContent>
          {errors.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Info className="w-12 h-12 mx-auto mb-2 opacity-20" />
              <p>Aucune erreur capturée</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[600px] overflow-y-auto">
              {[...errors].reverse().map((error) => (
                <div
                  key={error.id}
                  className={`p-3 border rounded-lg ${getTypeColor(error.type)}`}
                >
                  <div className="flex items-start gap-2">
                    {getTypeIcon(error.type)}
                    <div className="flex-1 space-y-1">
                      <div className="flex justify-between items-start">
                        <p className="font-medium text-sm">{error.message}</p>
                        <span className="text-xs text-muted-foreground whitespace-nowrap ml-2">
                          {formatTimestamp(error.timestamp)}
                        </span>
                      </div>

                      {error.stack && (
                        <details className="text-xs">
                          <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                            Stack trace
                          </summary>
                          <pre className="mt-2 p-2 bg-black/5 rounded overflow-x-auto">
                            {error.stack}
                          </pre>
                        </details>
                      )}

                      {error.context && Object.keys(error.context).length > 0 && (
                        <details className="text-xs">
                          <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                            Context ({Object.keys(error.context).length} items)
                          </summary>
                          <pre className="mt-2 p-2 bg-black/5 rounded overflow-x-auto">
                            {JSON.stringify(error.context, null, 2)}
                          </pre>
                        </details>
                      )}

                      {error.url && (
                        <p className="text-xs text-muted-foreground">
                          URL: {error.url}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Infos système */}
      <Card>
        <CardHeader>
          <CardTitle>Informations système</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="font-medium">Version app:</div>
            <div>1.1.213</div>
            <div className="font-medium">User Agent:</div>
            <div className="truncate">{navigator.userAgent}</div>
            <div className="font-medium">Platform:</div>
            <div>{navigator.platform}</div>
            <div className="font-medium">Langue:</div>
            <div>{navigator.language}</div>
            <div className="font-medium">Online:</div>
            <div>{navigator.onLine ? 'Oui' : 'Non'}</div>
            <div className="font-medium">Cookies:</div>
            <div>{navigator.cookieEnabled ? 'Activés' : 'Désactivés'}</div>
            <div className="font-medium">Screen:</div>
            <div>{window.screen.width}x{window.screen.height}</div>
            <div className="font-medium">Viewport:</div>
            <div>{window.innerWidth}x{window.innerHeight}</div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
