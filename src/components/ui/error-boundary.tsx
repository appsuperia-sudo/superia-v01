import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { networkStatusService } from '@/services/networkStatusService';
import type { Subscription } from 'rxjs';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  isOnline: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  private networkSubscription: Subscription | null = null;

  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      isOnline: true,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    console.error('🔴 ErrorBoundary - Erreur capturée:', error);
    return { hasError: true, error };
  }

  componentDidMount() {
    this.networkSubscription = networkStatusService.onStatusChange().subscribe(isOnline => {
      this.setState({ isOnline });
    });
  }

  componentWillUnmount() {
    if (this.networkSubscription) {
      this.networkSubscription.unsubscribe();
    }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('🔴 ErrorBoundary - Détails erreur:', {
      error,
      errorInfo,
      componentStack: errorInfo.componentStack,
    });
    // logErrorToService(error, errorInfo);
  }

  handleReset = () => {
    console.log('🔄 ErrorBoundary - Reset erreur');
    this.setState({ hasError: false, error: null });
  };

  handleGoHome = () => {
    console.log('🏠 ErrorBoundary - Retour accueil');
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      // Use custom fallback if provided
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const isNetworkError = !this.state.isOnline || (this.state.error && this.state.error.message.includes('network'));

      if (isNetworkError) {
        return (
          <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
            <Card className="w-full max-w-md bg-slate-800 border-slate-700 text-center">
              <CardHeader>
                <div className="mx-auto h-12 w-12 rounded-full bg-yellow-500/20 flex items-center justify-center">
                  <WifiOff size={24} className="text-yellow-400" />
                </div>
                <CardTitle className="text-white text-xl mt-4">
                  Problème de connexion
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-slate-400 mb-6">
                  Il semble que vous soyez hors ligne. Veuillez vérifier votre connexion internet.
                </p>
                <Button onClick={() => window.location.reload()} className="w-full">
                  <RefreshCw size={16} className="mr-2" />
                  Réessayer
                </Button>
              </CardContent>
            </Card>
          </div>
        );
      }

      // Fallback par défaut pour les autres erreurs
      return (
        <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
          <Card className="w-full max-w-2xl bg-slate-800 border-slate-700">
            <CardHeader>
              <div className="flex items-center gap-3 mb-4">
                <div className="h-12 w-12 rounded-full bg-red-500/20 flex items-center justify-center">
                  <AlertTriangle size={24} className="text-red-400" />
                </div>
                <div>
                  <CardTitle className="text-white text-xl">
                    Oups ! Une erreur s'est produite
                  </CardTitle>
                  <p className="text-slate-400 text-sm mt-1">
                    L'application a rencontré un problème inattendu.
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
                <p className="text-red-400 font-mono text-sm">
                  {this.state.error?.message || 'Erreur inconnue'}
                </p>
              </div>
              {process.env.NODE_ENV === 'development' && this.state.error?.stack && (
                <details className="bg-slate-700/50 rounded-lg p-4">
                  <summary className="text-slate-300 cursor-pointer mb-2">
                    Détails techniques (dev)
                  </summary>
                  <pre className="text-xs text-slate-400 overflow-auto max-h-40">
                    {this.state.error.stack}
                  </pre>
                </details>
              )}
              <div className="flex gap-3 pt-4">
                <Button onClick={this.handleReset} className="flex-1 bg-blue-600 hover:bg-blue-700">
                  <RefreshCw size={16} className="mr-2" />
                  Réessayer
                </Button>
                <Button onClick={this.handleGoHome} variant="outline" className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-700">
                  <Home size={16} className="mr-2" />
                  Retour accueil
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}

// Hook pour déclencher erreur manuellement
export const useErrorHandler = () => {
  const [, setError] = React.useState();

  return React.useCallback(
    (error: Error) => {
      console.error('🔴 useErrorHandler - Erreur déclenchée:', error);
      setError(() => {
        throw error;
      });
    },
    [setError]
  );
};
