/**
 * 🔔 NOTIFICATION SERVICE
 *
 * Service centralisé pour gestion notifications (toast)
 * - Wrapper type-safe de sonner
 * - Logging automatique
 * - Anti-spam avec queue
 * - Durées configurables
 * - Helpers pour patterns communs
 *
 * Remplace imports directs 'import { toast } from sonner'
 */

import { toast as sonnerToast } from 'sonner';

export interface NotificationOptions {
  description?: string;
  duration?: number; // Millisecondes
  action?: {
    label: string;
    onClick: () => void;
  };
  dismissible?: boolean;
  icon?: string;
}

export type NotificationType = 'success' | 'error' | 'info' | 'warning' | 'loading';

interface NotificationQueueItem {
  type: NotificationType;
  message: string;
  options?: NotificationOptions;
  timestamp: number;
}

class NotificationService {
  private queue: NotificationQueueItem[] = [];
  private readonly SPAM_THRESHOLD = 500; // ms - Éviter mêmes notifs en 500ms
  private readonly MAX_QUEUE_SIZE = 50;

  // Durées par défaut
  private readonly DEFAULT_DURATIONS = {
    success: 3000,
    error: 5000,
    info: 4000,
    warning: 4500,
    loading: undefined // Infini jusqu'à dismiss
  };

  /**
   * Notification de succès
   * @param message - Message principal
   * @param options - Options additionnelles
   * @returns Toast ID
   */
  success(message: string, options?: NotificationOptions): string | number {
    return this.show('success', message, options);
  }

  /**
   * Notification d'erreur
   * @param message - Message principal
   * @param options - Options additionnelles
   * @returns Toast ID
   */
  error(message: string, options?: NotificationOptions): string | number {
    return this.show('error', message, options);
  }

  /**
   * Notification d'information
   * @param message - Message principal
   * @param options - Options additionnelles
   * @returns Toast ID
   */
  info(message: string, options?: NotificationOptions): string | number {
    return this.show('info', message, options);
  }

  /**
   * Notification d'avertissement
   * @param message - Message principal
   * @param options - Options additionnelles
   * @returns Toast ID
   */
  warning(message: string, options?: NotificationOptions): string | number {
    return this.show('warning', message, options);
  }

  /**
   * Notification de chargement (spinner)
   * @param message - Message principal
   * @param options - Options additionnelles
   * @returns Toast ID (utiliser pour dismiss)
   */
  loading(message: string, options?: NotificationOptions): string | number {
    return this.show('loading', message, options);
  }

  /**
   * Notification générique
   * @param type - Type de notification
   * @param message - Message principal
   * @param options - Options additionnelles
   * @returns Toast ID
   */
  private show(
    type: NotificationType,
    message: string,
    options?: NotificationOptions
  ): string | number {
    // Anti-spam: Vérifier si notification identique récente
    if (this.isDuplicate(type, message)) {
      console.log(`🔕 Notification spam évitée: "${message}"`);
      return '';
    }

    // Ajouter à queue
    this.addToQueue(type, message, options);

    // Logging automatique
    this.logNotification(type, message, options);

    // Durée effective
    const duration = options?.duration || this.DEFAULT_DURATIONS[type];

    // Options sonner
    const sonnerOptions = {
      description: options?.description,
      duration,
      action: options?.action,
      dismissible: options?.dismissible ?? true,
      icon: options?.icon
    };

    // Afficher toast selon type
    let toastId: string | number;

    switch (type) {
      case 'success':
        toastId = sonnerToast.success(message, sonnerOptions);
        break;
      case 'error':
        toastId = sonnerToast.error(message, sonnerOptions);
        break;
      case 'info':
        toastId = sonnerToast.info(message, sonnerOptions);
        break;
      case 'warning':
        toastId = sonnerToast.warning(message, sonnerOptions);
        break;
      case 'loading':
        toastId = sonnerToast.loading(message, sonnerOptions);
        break;
      default:
        toastId = sonnerToast(message, sonnerOptions);
    }

    return toastId;
  }

  /**
   * Dismiss notification par ID
   * @param toastId - ID du toast à dismisser
   */
  dismiss(toastId?: string | number): void {
    sonnerToast.dismiss(toastId);
  }

  /**
   * Promise wrapper avec notifications auto
   * @param promise - Promise à exécuter
   * @param messages - Messages pour chaque état
   * @returns Résultat de la promise
   */
  async promise<T>(
    promise: Promise<T>,
    messages: {
      loading: string;
      success: string | ((data: T) => string);
      error: string | ((error: Error) => string);
    }
  ): Promise<T> {
    const loadingId = this.loading(messages.loading);

    try {
      const result = await promise;

      this.dismiss(loadingId);

      const successMessage =
        typeof messages.success === 'function'
          ? messages.success(result)
          : messages.success;

      this.success(successMessage);

      return result;
    } catch (error) {
      this.dismiss(loadingId);

      const errorMessage =
        typeof messages.error === 'function'
          ? messages.error(error as Error)
          : messages.error;

      this.error(errorMessage, {
        description: error instanceof Error ? error.message : undefined
      });

      throw error;
    }
  }

  /**
   * Helper: Notification succès avec emoji
   * @param message - Message
   * @param emoji - Emoji (default: ✅)
   */
  successWithEmoji(message: string, emoji = '✅', options?: NotificationOptions): string | number {
    return this.success(`${emoji} ${message}`, options);
  }

  /**
   * Helper: Notification erreur avec emoji
   * @param message - Message
   * @param emoji - Emoji (default: ❌)
   */
  errorWithEmoji(message: string, emoji = '❌', options?: NotificationOptions): string | number {
    return this.error(`${emoji} ${message}`, options);
  }

  /**
   * Helper: Notification API error standardisée
   * @param operation - Nom de l'opération
   * @param error - Erreur capturée
   */
  apiError(operation: string, error: unknown): string | number {
    const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';

    console.error(`❌ API Error [${operation}]:`, error);

    return this.error(`Erreur ${operation}`, {
      description: errorMessage
    });
  }

  /**
   * Helper: Notification succès sauvegarde
   * @param entity - Nom de l'entité sauvegardée
   */
  saved(entity: string): string | number {
    return this.successWithEmoji(`${entity} enregistré`, '💾');
  }

  /**
   * Helper: Notification succès suppression
   * @param entity - Nom de l'entité supprimée
   */
  deleted(entity: string): string | number {
    return this.successWithEmoji(`${entity} supprimé`, '🗑️');
  }

  /**
   * Helper: Notification upload succès
   * @param filename - Nom du fichier
   */
  uploaded(filename: string): string | number {
    return this.successWithEmoji(`Fichier uploadé: ${filename}`, '📤');
  }

  /**
   * Helper: Notification download succès
   * @param filename - Nom du fichier
   */
  downloaded(filename: string): string | number {
    return this.successWithEmoji(`Fichier téléchargé: ${filename}`, '📥');
  }

  /**
   * Helper: Notification copie dans presse-papier
   */
  copied(): string | number {
    return this.successWithEmoji('Copié dans presse-papier', '📋', { duration: 2000 });
  }

  /**
   * Helper: Notification email envoyé
   */
  emailSent(): string | number {
    return this.successWithEmoji('Email envoyé', '📧');
  }

  /**
   * Helper: Notification SMS envoyé
   */
  smsSent(): string | number {
    return this.successWithEmoji('SMS envoyé', '📱');
  }

  /**
   * Helper: Notification connexion réussie
   */
  connected(): string | number {
    return this.successWithEmoji('Connecté', '🔗');
  }

  /**
   * Helper: Notification déconnexion
   */
  disconnected(): string | number {
    return this.info('Déconnecté', { icon: '🔌' });
  }

  /**
   * Helper: Notification champ requis
   * @param fieldName - Nom du champ
   */
  fieldRequired(fieldName: string): string | number {
    return this.warning(`${fieldName} est requis`, { duration: 3000 });
  }

  /**
   * Helper: Notification validation formulaire
   * @param message - Message d'erreur
   */
  validationError(message: string): string | number {
    return this.warning(message, { duration: 4000 });
  }

  /**
   * Helper: Notification permission refusée
   * @param permission - Nom de la permission
   */
  permissionDenied(permission: string): string | number {
    return this.error(`Permission ${permission} refusée`, {
      description: 'Veuillez autoriser dans les paramètres'
    });
  }

  /**
   * Helper: Notification offline
   */
  offline(): string | number {
    return this.warning('Pas de connexion internet', {
      description: 'Certaines fonctionnalités sont indisponibles',
      duration: 5000
    });
  }

  /**
   * Helper: Notification online
   */
  online(): string | number {
    return this.successWithEmoji('Connexion rétablie', '🌐', { duration: 2500 });
  }

  /**
   * Vérifier si notification est duplicate (anti-spam)
   * @param type - Type de notification
   * @param message - Message
   * @returns True si duplicate récent
   */
  private isDuplicate(type: NotificationType, message: string): boolean {
    const now = Date.now();

    // Chercher notification identique dans derniers SPAM_THRESHOLD ms
    const duplicate = this.queue.find(
      item =>
        item.type === type &&
        item.message === message &&
        now - item.timestamp < this.SPAM_THRESHOLD
    );

    return !!duplicate;
  }

  /**
   * Ajouter notification à la queue
   * @param type - Type
   * @param message - Message
   * @param options - Options
   */
  private addToQueue(
    type: NotificationType,
    message: string,
    options?: NotificationOptions
  ): void {
    const item: NotificationQueueItem = {
      type,
      message,
      options,
      timestamp: Date.now()
    };

    this.queue.push(item);

    // Limiter taille queue
    if (this.queue.length > this.MAX_QUEUE_SIZE) {
      this.queue.shift(); // Retirer plus ancienne
    }

    // Cleanup queue périodiquement (retirer items > 5 min)
    this.cleanupQueue();
  }

  /**
   * Nettoyer queue (retirer items anciens)
   */
  private cleanupQueue(): void {
    const now = Date.now();
    const FIVE_MINUTES = 5 * 60 * 1000;

    this.queue = this.queue.filter(item => now - item.timestamp < FIVE_MINUTES);
  }

  /**
   * Logger notification
   * @param type - Type
   * @param message - Message
   * @param options - Options
   */
  private logNotification(
    type: NotificationType,
    message: string,
    options?: NotificationOptions
  ): void {
    const emoji = {
      success: '✅',
      error: '❌',
      info: 'ℹ️',
      warning: '⚠️',
      loading: '⏳'
    }[type];

    const log = `${emoji} Notification [${type}]: ${message}`;

    if (options?.description) {
      console.log(log, `\n   → ${options.description}`);
    } else {
      console.log(log);
    }
  }

  /**
   * Obtenir statistiques queue
   * @returns Stats
   */
  getStats(): {
    queueSize: number;
    byType: Record<NotificationType, number>;
  } {
    const byType: Record<NotificationType, number> = {
      success: 0,
      error: 0,
      info: 0,
      warning: 0,
      loading: 0
    };

    for (const item of this.queue) {
      byType[item.type]++;
    }

    return {
      queueSize: this.queue.length,
      byType
    };
  }

  /**
   * Clear toute la queue
   */
  clearQueue(): void {
    this.queue = [];
    console.log('🧹 Notification queue cleared');
  }
}

export const notificationService = new NotificationService();

// Export alias pour compatibilité
export const notify = notificationService;
