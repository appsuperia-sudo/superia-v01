/**
 * Service de diagnostic et capture d'erreurs
 * Permet de capturer toutes les erreurs de l'app pour debug
 */

import { localStorageService } from '@/services/localStorageService';

export interface ErrorLog {
  id: string;
  timestamp: number;
  type: 'error' | 'warning' | 'info' | 'startup';
  message: string;
  stack?: string;
  context?: Record<string, any>;
  userAgent?: string;
  url?: string;
}

class DiagnosticService {
  private errors: ErrorLog[] = [];
  private maxErrors = 100; // Limite pour éviter la mémoire saturée
  private isInitialized = false;

  constructor() {
    console.log('[Diagnostic] Service créé');
  }

  /**
   * Initialise le service de diagnostic
   * Capture les erreurs globales, rejections, et erreurs console
   */
  initialize(): void {
    if (this.isInitialized) {
      console.log('[Diagnostic] Déjà initialisé');
      return;
    }

    console.log('[Diagnostic] Initialisation...');

    // Capturer erreurs JavaScript non gérées
    window.addEventListener('error', (event) => {
      console.error('[Diagnostic] Error capturée:', event.error);
      this.logError({
        type: 'error',
        message: event.message || 'Erreur inconnue',
        stack: event.error?.stack,
        context: {
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno,
        },
        url: window.location.href,
      });
    });

    // Capturer rejections de promesses non gérées
    window.addEventListener('unhandledrejection', (event) => {
      console.error('[Diagnostic] Promise rejection capturée:', event.reason);
      this.logError({
        type: 'error',
        message: `Promise rejection: ${event.reason?.message || event.reason}`,
        stack: event.reason?.stack,
        context: {
          promise: event.promise,
        },
        url: window.location.href,
      });
    });

    // Log de démarrage
    this.logError({
      type: 'startup',
      message: 'App démarrée',
      context: {
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        language: navigator.language,
        online: navigator.onLine,
        cookieEnabled: navigator.cookieEnabled,
        screen: {
          width: window.screen.width,
          height: window.screen.height,
        },
        timestamp: new Date().toISOString(),
      },
    });

    // Intercepter console.error pour capturer
    const originalError = console.error;
    console.error = (...args: any[]) => {
      originalError.apply(console, args);

      const message = args.map(arg => {
        if (typeof arg === 'object') {
          try {
            return JSON.stringify(arg, null, 2);
          } catch {
            return String(arg);
          }
        }
        return String(arg);
      }).join(' ');

      this.logError({
        type: 'error',
        message: `Console Error: ${message}`,
        context: { args },
      });
    };

    // Intercepter console.warn
    const originalWarn = console.warn;
    console.warn = (...args: any[]) => {
      originalWarn.apply(console, args);

      const message = args.map(arg => String(arg)).join(' ');
      this.logError({
        type: 'warning',
        message: `Console Warning: ${message}`,
        context: { args },
      });
    };

    this.isInitialized = true;
    console.log('[Diagnostic] ✅ Initialisé avec succès');
  }

  /**
   * Log une erreur dans le système
   */
  logError(params: Omit<ErrorLog, 'id' | 'timestamp' | 'userAgent'>): void {
    const errorLog: ErrorLog = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      userAgent: navigator.userAgent,
      ...params,
    };

    this.errors.push(errorLog);

    // Limiter le nombre d'erreurs en mémoire
    if (this.errors.length > this.maxErrors) {
      this.errors = this.errors.slice(-this.maxErrors);
    }

    // Sauvegarder dans localStorage pour persistence
    try {
      localStorageService.set('superia-diagnostic-errors', this.errors);
    } catch (error) {
      console.error('[Diagnostic] Impossible de sauvegarder les erreurs:', error);
    }

    console.log('[Diagnostic] Erreur loggée:', errorLog);
  }

  /**
   * Log une info de debug
   */
  logInfo(message: string, context?: Record<string, any>): void {
    this.logError({
      type: 'info',
      message,
      context,
    });
  }

  /**
   * Récupère toutes les erreurs
   */
  getErrors(): ErrorLog[] {
    return [...this.errors];
  }

  /**
   * Récupère les erreurs depuis localStorage
   */
  loadErrorsFromStorage(): ErrorLog[] {
    try {
      const stored = localStorageService.get<ErrorLog[]>('superia-diagnostic-errors');
      if (stored) {
        this.errors = Array.isArray(stored) ? stored : [];
        return this.errors;
      }
    } catch (error) {
      console.error('[Diagnostic] Impossible de charger les erreurs:', error);
    }
    return [];
  }

  /**
   * Vide les erreurs
   */
  clearErrors(): void {
    this.errors = [];
    try {
      localStorageService.remove('superia-diagnostic-errors');
    } catch (error) {
      console.error('[Diagnostic] Impossible de vider les erreurs:', error);
    }
    console.log('[Diagnostic] Erreurs vidées');
  }

  /**
   * Exporte les erreurs en JSON
   */
  exportErrors(): string {
    return JSON.stringify({
      timestamp: new Date().toISOString(),
      appVersion: '1.1.212',
      errors: this.errors,
    }, null, 2);
  }

  /**
   * Récupère un résumé des erreurs
   */
  getErrorSummary(): {
    total: number;
    byType: Record<string, number>;
    recent: ErrorLog[];
  } {
    const byType: Record<string, number> = {};

    this.errors.forEach(error => {
      byType[error.type] = (byType[error.type] || 0) + 1;
    });

    return {
      total: this.errors.length,
      byType,
      recent: this.errors.slice(-10),
    };
  }
}

// Singleton
export const diagnosticService = new DiagnosticService();

// Auto-initialisation
if (typeof window !== 'undefined') {
  diagnosticService.initialize();
}
