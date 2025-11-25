/**
 * Parser de logs Android pour extraction et analyse des erreurs
 * Analyse les logs Capacitor, Chrome, et Android natifs
 */

/**
 * Types d'erreurs détectables
 */
export const ERROR_TYPES = {
  API_ERROR: 'api_error',
  REACT_ERROR: 'react_error',
  CONSOLE_ERROR: 'console_error',
  SERVICE_WORKER: 'service_worker_error',
  ACCESSIBILITY: 'accessibility_warning',
  NETWORK: 'network_error',
  PERMISSION: 'permission_error',
  DATABASE: 'database_error',
  UNKNOWN: 'unknown_error'
};

/**
 * Niveaux de sévérité
 */
export const SEVERITY = {
  CRITICAL: 'critical',   // Bloque l'app
  HIGH: 'high',          // Fonctionnalité cassée
  MEDIUM: 'medium',      // Dégradation UX
  LOW: 'low',           // Warning mineur
  INFO: 'info'          // Information
};

/**
 * Parse une ligne de log Android
 */
export function parseLogLine(line) {
  // Format logcat:
  // 01-01 12:34:56.789  1234  5678 I/TAG: Message

  const logPattern = /^(\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2}\.\d{3})\s+(\d+)\s+(\d+)\s+([VDIWEF])\/([^:]+):\s*(.+)$/;
  const match = line.match(logPattern);

  if (!match) {
    return null;
  }

  const [, timestamp, pid, tid, level, tag, message] = match;

  return {
    timestamp,
    pid,
    tid,
    level,
    tag: tag.trim(),
    message: message.trim(),
    rawLine: line
  };
}

/**
 * Extrait les erreurs d'une liste de lignes
 */
export function extractErrors(logLines) {
  const errors = [];

  for (const line of logLines) {
    if (typeof line !== 'string') continue;

    const parsed = parseLogLine(line);
    if (!parsed) continue;

    // Ignorer les logs de debug/verbose/info sauf cas spéciaux
    if (parsed.level === 'V' || parsed.level === 'D') continue;
    if (parsed.level === 'I' && !isInterestingInfo(parsed)) continue;

    const error = analyzeLogEntry(parsed);
    if (error) {
      errors.push(error);
    }
  }

  return errors;
}

/**
 * Détermine si un log info est intéressant
 */
function isInterestingInfo(parsed) {
  const tag = parsed.tag.toLowerCase();
  const message = parsed.message.toLowerCase();

  // Logs Capacitor/Superia
  if (tag.includes('superia')) return true;
  if (tag.includes('capacitor')) return true;

  // Console logs
  if (tag === 'Console' || tag === 'chromium') {
    if (message.includes('error') || message.includes('warning')) return true;
  }

  return false;
}

/**
 * Analyse une entrée de log pour identifier le type d'erreur
 */
function analyzeLogEntry(parsed) {
  const { tag, message, level, timestamp } = parsed;
  const messageLower = message.toLowerCase();

  // Erreur API
  if (messageLower.includes('api') || messageLower.includes('fetch') || messageLower.includes('http')) {
    // Erreur Perplexity API
    if (messageLower.includes('perplexity') || messageLower.includes('sonar')) {
      const modelMatch = message.match(/model[:\s]+['"]?([^'"}\s,]+)/i);
      const statusMatch = message.match(/status[:\s]+(\d+)/i);

      return {
        type: ERROR_TYPES.API_ERROR,
        severity: SEVERITY.HIGH,
        timestamp,
        tag,
        message,
        details: {
          service: 'Perplexity AI',
          model: modelMatch ? modelMatch[1] : null,
          statusCode: statusMatch ? parseInt(statusMatch[1]) : null
        },
        suggestion: getApiErrorSuggestion(message)
      };
    }

    // Erreur API générique
    return {
      type: ERROR_TYPES.API_ERROR,
      severity: SEVERITY.HIGH,
      timestamp,
      tag,
      message,
      suggestion: 'Vérifier la connectivité réseau et la disponibilité de l\'API'
    };
  }

  // Service Worker error
  if (messageLower.includes('service worker') || messageLower.includes('cache')) {
    return {
      type: ERROR_TYPES.SERVICE_WORKER,
      severity: SEVERITY.MEDIUM,
      timestamp,
      tag,
      message,
      suggestion: getServiceWorkerSuggestion(message)
    };
  }

  // React error
  if (tag === 'ReactNativeJS' || messageLower.includes('react') || messageLower.includes('component')) {
    return {
      type: ERROR_TYPES.REACT_ERROR,
      severity: SEVERITY.HIGH,
      timestamp,
      tag,
      message,
      suggestion: 'Vérifier le composant React et les props'
    };
  }

  // Accessibility warning
  if (messageLower.includes('accessibility') || messageLower.includes('aria') || messageLower.includes('description')) {
    return {
      type: ERROR_TYPES.ACCESSIBILITY,
      severity: SEVERITY.LOW,
      timestamp,
      tag,
      message,
      details: {
        component: extractComponentName(message)
      },
      suggestion: getAccessibilitySuggestion(message)
    };
  }

  // Network error
  if (messageLower.includes('network') || messageLower.includes('connection') || messageLower.includes('timeout')) {
    return {
      type: ERROR_TYPES.NETWORK,
      severity: SEVERITY.MEDIUM,
      timestamp,
      tag,
      message,
      suggestion: 'Vérifier la connexion internet et les timeouts'
    };
  }

  // Permission error
  if (messageLower.includes('permission') || messageLower.includes('denied')) {
    return {
      type: ERROR_TYPES.PERMISSION,
      severity: SEVERITY.HIGH,
      timestamp,
      tag,
      message,
      suggestion: 'Vérifier les permissions Android dans AndroidManifest.xml'
    };
  }

  // Database error
  if (messageLower.includes('database') || messageLower.includes('supabase') || messageLower.includes('postgres')) {
    return {
      type: ERROR_TYPES.DATABASE,
      severity: SEVERITY.CRITICAL,
      timestamp,
      tag,
      message,
      suggestion: 'Vérifier la connexion Supabase et les RLS policies'
    };
  }

  // Console error (niveau E ou W)
  if (level === 'E' || level === 'W') {
    return {
      type: ERROR_TYPES.CONSOLE_ERROR,
      severity: level === 'E' ? SEVERITY.HIGH : SEVERITY.MEDIUM,
      timestamp,
      tag,
      message,
      suggestion: 'Vérifier le code source et les logs'
    };
  }

  return null;
}

/**
 * Suggestions pour erreurs API
 */
function getApiErrorSuggestion(message) {
  const messageLower = message.toLowerCase();

  // Perplexity API - Invalid model
  if (messageLower.includes('invalid model') || messageLower.includes('sonar-large-online')) {
    return {
      action: 'FIX_PERPLEXITY_MODEL',
      description: 'Remplacer le modèle Perplexity par un modèle valide',
      files: ['src/lib/perplexity.ts', 'src/components/AIAssistant.tsx'],
      changes: [
        {
          file: 'src/lib/perplexity.ts',
          search: 'sonar-large-online',
          replace: 'sonar-pro',
          reason: 'Le modèle sonar-large-online n\'existe plus, utiliser sonar-pro'
        }
      ],
      autoFixable: true
    };
  }

  // Rate limit
  if (messageLower.includes('rate limit') || messageLower.includes('429')) {
    return {
      action: 'IMPLEMENT_RATE_LIMITING',
      description: 'Implémenter un système de rate limiting côté client',
      autoFixable: false
    };
  }

  // Unauthorized
  if (messageLower.includes('unauthorized') || messageLower.includes('401')) {
    return {
      action: 'CHECK_API_KEY',
      description: 'Vérifier la clé API dans .env',
      autoFixable: false
    };
  }

  return {
    action: 'GENERIC_API_FIX',
    description: 'Vérifier l\'endpoint API et les paramètres',
    autoFixable: false
  };
}

/**
 * Suggestions pour erreurs Service Worker
 */
function getServiceWorkerSuggestion(message) {
  const messageLower = message.toLowerCase();

  // POST not supported in cache
  if (messageLower.includes('post') && messageLower.includes('unsupported')) {
    return {
      action: 'FIX_SERVICE_WORKER_CACHE',
      description: 'Exclure les requêtes POST du cache Service Worker',
      files: ['public/sw.js', 'vite.config.ts'],
      changes: [
        {
          file: 'public/sw.js',
          code: `
// Ne pas cacher les requêtes POST
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') {
    return; // Ne pas cacher POST, PUT, DELETE
  }
  // ... reste du code cache
});
          `.trim()
        }
      ],
      autoFixable: true
    };
  }

  return {
    action: 'GENERIC_SW_FIX',
    description: 'Vérifier la configuration du Service Worker',
    autoFixable: false
  };
}

/**
 * Suggestions pour erreurs accessibilité
 */
function getAccessibilitySuggestion(message) {
  const messageLower = message.toLowerCase();

  // Missing description
  if (messageLower.includes('description') || messageLower.includes('dialogcontent')) {
    const componentMatch = message.match(/`([^`]+)`/);
    const component = componentMatch ? componentMatch[1] : 'DialogContent';

    return {
      action: 'ADD_ACCESSIBILITY_DESCRIPTION',
      description: `Ajouter aria-describedby au composant ${component}`,
      files: ['src/components/**/*.tsx'],
      changes: [
        {
          pattern: `<${component}`,
          add: `aria-describedby="dialog-description"`,
          reason: 'Améliorer l\'accessibilité pour les lecteurs d\'écran'
        }
      ],
      autoFixable: true
    };
  }

  return {
    action: 'GENERIC_A11Y_FIX',
    description: 'Améliorer l\'accessibilité du composant',
    autoFixable: false
  };
}

/**
 * Extrait le nom du composant depuis le message
 */
function extractComponentName(message) {
  const match = message.match(/`([^`]+)`/);
  return match ? match[1] : null;
}

/**
 * Groupe les erreurs par type
 */
export function groupErrorsByType(errors) {
  const grouped = {};

  for (const error of errors) {
    if (!grouped[error.type]) {
      grouped[error.type] = [];
    }
    grouped[error.type].push(error);
  }

  return grouped;
}

/**
 * Génère un rapport d'erreurs
 */
export function generateErrorReport(errors) {
  const grouped = groupErrorsByType(errors);

  const report = {
    total: errors.length,
    critical: errors.filter(e => e.severity === SEVERITY.CRITICAL).length,
    high: errors.filter(e => e.severity === SEVERITY.HIGH).length,
    medium: errors.filter(e => e.severity === SEVERITY.MEDIUM).length,
    low: errors.filter(e => e.severity === SEVERITY.LOW).length,
    byType: Object.keys(grouped).map(type => ({
      type,
      count: grouped[type].length,
      errors: grouped[type]
    })),
    autoFixable: errors.filter(e => e.suggestion?.autoFixable).length
  };

  return report;
}

/**
 * Extrait les fixes automatiques possibles
 */
export function getAutoFixableSuggestions(errors) {
  return errors
    .filter(e => e.suggestion?.autoFixable)
    .map(e => e.suggestion);
}
