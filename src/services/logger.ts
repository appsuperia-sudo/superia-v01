/**
 * 🔒 Service Logging Sécurisé
 * Remplace console.log avec contrôle environnement
 * SUPERIA V1.1 - SÉCURITÉ
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  data?: unknown;
  context?: string;
}

class Logger {
  private isDevelopment: boolean;
  private isProduction: boolean;
  private logs: LogEntry[] = [];
  private readonly MAX_LOGS = 100; // Limite mémoire

  constructor() {
    this.isDevelopment = import.meta.env.DEV;
    this.isProduction = import.meta.env.PROD;
  }

  /**
   * Log debug - Uniquement en développement
   */
  debug(message: string, data?: unknown, context?: string): void {
    if (!this.isDevelopment) return;

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: 'debug',
      message,
      data: this.sanitizeData(data),
      context,
    };

    this.addLog(entry);
    console.log(`🔍 [DEBUG] ${message}`, data ? data : '');
  }

  /**
   * Log info - En développement ET production (limité)
   */
  info(message: string, data?: unknown, context?: string): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: 'info',
      message,
      data: this.sanitizeData(data),
      context,
    };

    this.addLog(entry);

    if (this.isDevelopment) {
      console.info(`ℹ️  [INFO] ${message}`, data ? data : '');
    } else if (this.isProduction) {
      // En production: seulement message, pas de data
      console.info(`ℹ️  ${message}`);
    }
  }

  /**
   * Log warning - Toujours loggé
   */
  warn(message: string, data?: unknown, context?: string): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: 'warn',
      message,
      data: this.sanitizeData(data),
      context,
    };

    this.addLog(entry);

    if (this.isDevelopment) {
      console.warn(`⚠️  [WARN] ${message}`, data ? data : '');
    } else {
      // Production: message seulement
      console.warn(`⚠️  ${message}`);
    }
  }

  /**
   * Log error - Toujours loggé avec stack trace
   */
  error(message: string, error?: Error | any, context?: string): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: 'error',
      message,
      data: this.sanitizeError(error),
      context,
    };

    this.addLog(entry);

    if (this.isDevelopment) {
      console.error(`❌ [ERROR] ${message}`, error ? error : '');
    } else {
      // Production: message + erreur sanitisée
      console.error(`❌ ${message}`, error?.message || '');

      // TODO: Envoyer à service monitoring (Sentry, etc.)
      this.reportToMonitoring(entry);
    }
  }

  /**
   * Sanitiser données sensibles
   */
  private sanitizeData(data: unknown): unknown {
    if (!data) return undefined;

    // En production, ne jamais logger les données complètes
    if (this.isProduction) {
      return '[REDACTED]';
    }

    // En dev, sanitiser quand même certains champs
    if (typeof data === 'object') {
      const sanitized = { ...data };

      // Supprimer champs sensibles
      const sensitiveFields = [
        'password',
        'token',
        'apiKey',
        'secret',
        'authorization',
        'cookie',
        'session',
      ];

      sensitiveFields.forEach((field) => {
        if (sanitized[field]) {
          sanitized[field] = '[REDACTED]';
        }
      });

      return sanitized;
    }

    return data;
  }

  /**
   * Sanitiser erreurs
   */
  private sanitizeError(error: unknown): unknown {
    if (!error) return undefined;

    if (error instanceof Error) {
      return {
        name: error.name,
        message: error.message,
        stack: this.isDevelopment ? error.stack : '[REDACTED]',
      };
    }

    return this.sanitizeData(error);
  }

  /**
   * Ajouter log à la liste (mémoire limitée)
   */
  private addLog(entry: LogEntry): void {
    this.logs.push(entry);

    // Limiter taille
    if (this.logs.length > this.MAX_LOGS) {
      this.logs.shift(); // Supprimer plus ancien
    }
  }

  /**
   * Obtenir logs récents (pour debug UI)
   */
  getRecentLogs(count: number = 50): LogEntry[] {
    return this.logs.slice(-count);
  }

  /**
   * Exporter logs (debug uniquement)
   */
  exportLogs(): string {
    if (this.isProduction) {
      this.warn('Export logs désactivé en production');
      return '';
    }

    return JSON.stringify(this.logs, null, 2);
  }

  /**
   * Effacer logs
   */
  clearLogs(): void {
    this.logs = [];
    this.info('Logs effacés');
  }

  /**
   * Reporter à service monitoring (Sentry, etc.)
   */
  private reportToMonitoring(entry: LogEntry): void {
    // TODO: Intégrer Sentry ou autre service
    // if (window.Sentry) {
    //   window.Sentry.captureMessage(entry.message, {
    //     level: entry.level,
    //     extra: entry.data,
    //   });
    // }
  }

  /**
   * Méthode spéciale: Log permissions (sécurité)
   */
  logPermissionRequest(
    permission: string,
    result: 'granted' | 'denied',
    context?: string
  ): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: 'info',
      message: `Permission ${permission}: ${result}`,
      data: { permission, result },
      context: context || 'permissions',
    };

    this.addLog(entry);

    if (this.isDevelopment) {
      console.log(`🔐 [PERMISSION] ${permission} → ${result}`);
    }

    // En production, logger seulement si refusé (suspect)
    if (this.isProduction && result === 'denied') {
      console.warn(`Permission ${permission} refusée`);
    }
  }

  /**
   * Méthode spéciale: Log tentative suspecte
   */
  logSuspiciousActivity(activity: string, details?: unknown): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: 'warn',
      message: `🚨 Activité suspecte: ${activity}`,
      data: this.sanitizeData(details),
      context: 'security',
    };

    this.addLog(entry);

    // Toujours logger en console (dev + prod)
    console.warn(`🚨 [SECURITY] ${activity}`, this.isDevelopment ? details : '');

    // Reporter immédiatement
    this.reportToMonitoring(entry);
  }
}

// Export instance singleton
export const logger = new Logger();

// Export type pour usage externe
export type { LogLevel, LogEntry };
