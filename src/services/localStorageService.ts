/**
 * 🗄️ LOCAL STORAGE SERVICE
 *
 * Service centralisé pour gestion localStorage
 * - Type-safe avec génériques
 * - Support TTL (Time To Live)
 * - Gestion quota exceeded
 * - Automatic cleanup
 * - Key prefixing automatique
 *
 * Remplace 81 appels localStorage dispersés dans 19 fichiers
 */

export interface StorageOptions {
  ttl?: number; // Time to live en secondes
  prefix?: string; // Prefix custom (default: 'superia_')
}

interface StorageItem<T> {
  value: T;
  timestamp: number;
  ttl?: number;
}

class LocalStorageService {
  private readonly defaultPrefix = 'superia_';
  private readonly maxSize = 5 * 1024 * 1024; // 5MB (limite browser généralement 10MB)

  /**
   * Récupérer valeur du localStorage
   * @param key - Clé de stockage
   * @param options - Options (prefix)
   * @returns Valeur parsée ou null si inexistante/expirée
   */
  get<T>(key: string, options?: StorageOptions): T | null {
    try {
      const fullKey = this.getFullKey(key, options?.prefix);
      const raw = localStorage.getItem(fullKey);

      if (!raw) {
        return null;
      }

      const item: StorageItem<T> = JSON.parse(raw);

      // Vérifier TTL
      if (item.ttl) {
        const now = Date.now();
        const age = (now - item.timestamp) / 1000; // Age en secondes

        if (age > item.ttl) {
          console.log(`🗑️ LocalStorage: Clé expirée "${fullKey}" (age: ${age}s, ttl: ${item.ttl}s)`);
          this.remove(key, options);
          return null;
        }
      }

      return item.value;
    } catch (error) {
      console.error(`❌ LocalStorage.get error for key "${key}":`, error);
      return null;
    }
  }

  /**
   * Sauvegarder valeur dans localStorage
   * @param key - Clé de stockage
   * @param value - Valeur à sauvegarder
   * @param options - Options (ttl, prefix)
   * @returns True si succès, false si échec
   */
  set<T>(key: string, value: T, options?: StorageOptions): boolean {
    try {
      const fullKey = this.getFullKey(key, options?.prefix);

      const item: StorageItem<T> = {
        value,
        timestamp: Date.now(),
        ttl: options?.ttl
      };

      const serialized = JSON.stringify(item);

      // Vérifier taille avant d'écrire
      const size = new Blob([serialized]).size;
      if (size > this.maxSize) {
        console.warn(`⚠️ LocalStorage: Item trop gros "${fullKey}" (${size} bytes)`);
        return false;
      }

      localStorage.setItem(fullKey, serialized);
      console.log(`✅ LocalStorage.set: "${fullKey}" (${size} bytes, ttl: ${options?.ttl || 'none'})`);
      return true;
    } catch (error) {
      if (error instanceof Error && error.name === 'QuotaExceededError') {
        console.error('❌ LocalStorage quota exceeded, cleaning up...');
        this.cleanup();

        // Retry après cleanup
        try {
          const fullKey = this.getFullKey(key, options?.prefix);
          const item: StorageItem<T> = {
            value,
            timestamp: Date.now(),
            ttl: options?.ttl
          };
          localStorage.setItem(fullKey, JSON.stringify(item));
          console.log(`✅ LocalStorage.set (après cleanup): "${fullKey}"`);
          return true;
        } catch (retryError) {
          console.error('❌ LocalStorage.set failed même après cleanup:', retryError);
          return false;
        }
      }

      console.error(`❌ LocalStorage.set error for key "${key}":`, error);
      return false;
    }
  }

  /**
   * Supprimer valeur du localStorage
   * @param key - Clé à supprimer
   * @param options - Options (prefix)
   */
  remove(key: string, options?: StorageOptions): void {
    try {
      const fullKey = this.getFullKey(key, options?.prefix);
      localStorage.removeItem(fullKey);
      console.log(`🗑️ LocalStorage.remove: "${fullKey}"`);
    } catch (error) {
      console.error(`❌ LocalStorage.remove error for key "${key}":`, error);
    }
  }

  /**
   * Vérifier existence clé
   * @param key - Clé à vérifier
   * @param options - Options (prefix)
   * @returns True si clé existe et non expirée
   */
  has(key: string, options?: StorageOptions): boolean {
    const value = this.get(key, options);
    return value !== null;
  }

  /**
   * Nettoyer entrées expirées
   * @returns Nombre d'entrées supprimées
   */
  cleanup(): number {
    let cleaned = 0;

    try {
      const keys = Object.keys(localStorage);

      for (const key of keys) {
        // Uniquement keys avec prefix superia_
        if (!key.startsWith(this.defaultPrefix)) {
          continue;
        }

        try {
          const raw = localStorage.getItem(key);
          if (!raw) continue;

          const item: StorageItem<unknown> = JSON.parse(raw);

          if (item.ttl) {
            const now = Date.now();
            const age = (now - item.timestamp) / 1000;

            if (age > item.ttl) {
              localStorage.removeItem(key);
              cleaned++;
            }
          }
        } catch (error) {
          // Item corrompu, le supprimer
          console.warn(`⚠️ LocalStorage: Item corrompu supprimé "${key}"`);
          localStorage.removeItem(key);
          cleaned++;
        }
      }

      if (cleaned > 0) {
        console.log(`🧹 LocalStorage cleanup: ${cleaned} entrées supprimées`);
      }

      return cleaned;
    } catch (error) {
      console.error('❌ LocalStorage.cleanup error:', error);
      return 0;
    }
  }

  /**
   * Vider tout le localStorage (prefix superia_ uniquement)
   */
  clear(): void {
    try {
      const keys = Object.keys(localStorage);
      let cleared = 0;

      for (const key of keys) {
        if (key.startsWith(this.defaultPrefix)) {
          localStorage.removeItem(key);
          cleared++;
        }
      }

      console.log(`🗑️ LocalStorage.clear: ${cleared} entrées supprimées`);
    } catch (error) {
      console.error('❌ LocalStorage.clear error:', error);
    }
  }

  /**
   * Lister toutes les clés (sans prefix)
   * @param prefix - Prefix custom optionnel
   * @returns Liste des clés sans prefix
   */
  keys(prefix?: string): string[] {
    try {
      const fullPrefix = prefix || this.defaultPrefix;
      const keys = Object.keys(localStorage);

      return keys
        .filter(key => key.startsWith(fullPrefix))
        .map(key => key.replace(fullPrefix, ''));
    } catch (error) {
      console.error('❌ LocalStorage.keys error:', error);
      return [];
    }
  }

  /**
   * Obtenir taille totale utilisée (bytes)
   * @returns Taille en bytes
   */
  getSize(): number {
    try {
      let totalSize = 0;
      const keys = Object.keys(localStorage);

      for (const key of keys) {
        if (key.startsWith(this.defaultPrefix)) {
          const value = localStorage.getItem(key);
          if (value) {
            totalSize += new Blob([value]).size;
          }
        }
      }

      return totalSize;
    } catch (error) {
      console.error('❌ LocalStorage.getSize error:', error);
      return 0;
    }
  }

  /**
   * Statistiques localStorage
   * @returns Stats (count, size, sizeFormatted)
   */
  getStats(): { count: number; size: number; sizeFormatted: string } {
    const size = this.getSize();
    const count = this.keys().length;

    return {
      count,
      size,
      sizeFormatted: this.formatBytes(size)
    };
  }

  /**
   * Formater bytes en human readable
   * @param bytes - Nombre de bytes
   * @returns String formatée (ex: "1.5 MB")
   */
  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';

    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
  }

  /**
   * Obtenir clé complète avec prefix
   * @param key - Clé sans prefix
   * @param customPrefix - Prefix custom optionnel
   * @returns Clé complète avec prefix
   */
  private getFullKey(key: string, customPrefix?: string): string {
    const prefix = customPrefix || this.defaultPrefix;
    return `${prefix}${key}`;
  }

  /**
   * Migration helper: Migrer ancienne clé vers nouvelle avec prefix
   * @param oldKey - Ancienne clé sans prefix
   * @param newKey - Nouvelle clé (sera préfixée)
   */
  migrate(oldKey: string, newKey?: string): boolean {
    try {
      const raw = localStorage.getItem(oldKey);
      if (!raw) {
        return false;
      }

      // Parser ancienne valeur
      let value: unknown;
      try {
        value = JSON.parse(raw);
      } catch {
        // Valeur n'est pas JSON, la garder telle quelle
        value = raw;
      }

      // Sauvegarder avec nouveau système
      const targetKey = newKey || oldKey;
      const success = this.set(targetKey, value);

      if (success) {
        // Supprimer ancienne clé
        localStorage.removeItem(oldKey);
        console.log(`✅ LocalStorage.migrate: "${oldKey}" → "${this.getFullKey(targetKey)}"`);
        return true;
      }

      return false;
    } catch (error) {
      console.error(`❌ LocalStorage.migrate error for key "${oldKey}":`, error);
      return false;
    }
  }
}

export const localStorageService = new LocalStorageService();
