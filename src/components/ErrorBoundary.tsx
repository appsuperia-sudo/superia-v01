import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): State {
    console.error('🔴 ErrorBoundary - Erreur capturée:', error);
    return {
      hasError: true,
      error,
      errorInfo: null,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('🔴 ErrorBoundary - Détails erreur:', {
      error,
      errorInfo,
      componentStack: errorInfo.componentStack,
    });

    // Envoyer à monitoring (Sentry, etc)
    // logErrorToService(error, errorInfo);
  }

  handleReset = () => {
    console.log('🔄 ErrorBoundary - Reset erreur');
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  handleGoHome = () => {
    console.log('🏠 ErrorBoundary - Retour accueil');
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      // Fallback personnalisé si fourni
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Fallback par défaut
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
                    L'application a rencontré un problème inattendu
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Message d'erreur */}
              <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
                <p className="text-red-400 font-mono text-sm">
                  {this.state.error?.message || 'Erreur inconnue'}
                </p>
              </div>

              {/* Stack trace (dev seulement) */}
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

              {/* Actions */}
              <div className="flex gap-3 pt-4">
                <Button
                  onClick={this.handleReset}
                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                >
                  <RefreshCw size={16} className="mr-2" />
                  Réessayer
                </Button>
                <Button
                  onClick={this.handleGoHome}
                  variant="outline"
                  className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-700"
                >
                  <Home size={16} className="mr-2" />
                  Retour accueil
                </Button>
              </div>

              {/* Info */}
              <p className="text-xs text-slate-500 text-center pt-2">
                Si le problème persiste, contactez le support technique
              </p>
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
