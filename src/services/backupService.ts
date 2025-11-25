/**
 * 💾 BACKUP SERVICE
 *
 * Sauvegarde automatique Google Drive
 * - Backup automatique 19h30 quotidien
 * - Export JSON toutes données Supabase
 * - Upload Google Drive dossier "SUPERIA Backups"
 * - Multi-device sync
 * - Permission: FOREGROUND_SERVICE_DATA_SYNC
 */

import { supabase } from '@/integrations/supabase/client';
import alarmService from './alarmService';
import googleDriveService from './googleDriveService';
import { Capacitor } from '@capacitor/core';
import { Device } from '@capacitor/device';
import type { Client } from './clientService';
import type { Intervention } from './interventionService';
import type { Piece } from './stockService';
import type { Facture } from './factureService';

export interface BackupConfig {
  enabled: boolean;
  autoBackupTime: string; // "19:30"
  driveFolder: string; // "SUPERIA Backups"
  includePhotos: boolean;
  keepLocal: boolean;
  maxBackups: number; // Nombre de backups à garder
}

export interface BackupData {
  version: string;
  timestamp: number;
  device: string;
  tables: {
    clients: Client[];
    reparations: unknown[]; // Table non définie dans interfaces
    interventions: Intervention[];
    rdv: unknown[]; // Table RDV non définie
    factures: Facture[];
    stock: Piece[];
    sms: unknown[]; // Table SMS non définie
    calls: unknown[]; // Table calls non définie
    photos_metadata: unknown[]; // Photos metadata non définie
    settings: Record<string, unknown>; // Settings générique
  };
}

export interface BackupRecord {
  id: string;
  timestamp: number;
  fileName: string;
  size: number; // bytes
  driveFileId?: string;
  localPath?: string;
  status: 'success' | 'error' | 'uploading';
  error?: string;
}

class BackupService {
  private isNative: boolean = false;
  private config: BackupConfig = {
    enabled: true,
    autoBackupTime: '19:30',
    driveFolder: 'SUPERIA Backups',
    includePhotos: true,
    keepLocal: true,
    maxBackups: 30, // 30 jours
  };

  private backupHistory: BackupRecord[] = [];
  private isBackingUp: boolean = false;

  constructor() {
    this.isNative = Capacitor.isNativePlatform();
    console.log('[BackupService] Mode:', this.isNative ? 'NATIVE' : 'WEB');

    // Charger config
    this.loadConfig();
    this.loadBackupHistory();

    // Planifier backup automatique
    this.scheduleAutoBackup();
  }

  // ===========================
  // CONFIGURATION
  // ===========================

  getConfig(): BackupConfig {
    return { ...this.config };
  }

  async updateConfig(updates: Partial<BackupConfig>): Promise<void> {
    this.config = { ...this.config, ...updates };
    this.saveConfig();

    // Replanifier si horaire changé
    if (updates.autoBackupTime || updates.enabled !== undefined) {
      await this.scheduleAutoBackup();
    }

    console.log('[BackupService] Config mise à jour:', this.config);
  }

  private loadConfig() {
    try {
      const saved = localStorage.getItem('superia_backup_config');
      if (saved) {
        this.config = { ...this.config, ...JSON.parse(saved) };
        console.log('[BackupService] Config chargée');
      }
    } catch (error) {
      console.error('[BackupService] Error loading config:', error);
    }
  }

  private saveConfig() {
    try {
      localStorage.setItem('superia_backup_config', JSON.stringify(this.config));
    } catch (error) {
      console.error('[BackupService] Error saving config:', error);
    }
  }

  // ===========================
  // PLANIFICATION AUTO
  // ===========================

  /**
   * Planifier backup automatique quotidien
   */
  async scheduleAutoBackup(): Promise<void> {
    if (!this.isNative) {
      console.log('[BackupService] Auto-backup non supporté sur le web.');
      return;
    }
    if (!this.config.enabled) {
      console.log('[BackupService] Auto-backup désactivé');
      await alarmService.cancelAlarmsFor('daily_backup', 'backup');
      return;
    }

    try {
      // Annuler alarmes backup existantes pour éviter les doublons
      await alarmService.cancelAlarmsFor('daily_backup', 'backup');

      // Parser heure backup (ex: "19:30")
      const [hours, minutes] = this.config.autoBackupTime.split(':').map(Number);

      // Calculer prochaine occurrence
      const now = new Date();
      let nextBackup = new Date();
      nextBackup.setHours(hours, minutes, 0, 0);

      // Si déjà passé aujourd'hui, planifier demain
      if (nextBackup <= now) {
        nextBackup.setDate(nextBackup.getDate() + 1);
      }

      console.log(`[BackupService] Prochain backup auto: ${nextBackup.toLocaleString()}`);

      await alarmService.scheduleAlarm({
        type: 'backup',
        relatedId: 'daily_backup',
        title: 'Sauvegarde automatique',
        message: 'La sauvegarde automatique de vos données va commencer.',
        timestamp: nextBackup.getTime(),
      });

    } catch (error) {
      console.error('[BackupService] Error scheduling auto backup:', error);
    }
  }

  /**
   * Vérifier si backup automatique dû maintenant
   */
  shouldBackupNow(): boolean {
    if (!this.config.enabled) return false;

    const now = new Date();
    const [hours, minutes] = this.config.autoBackupTime.split(':').map(Number);

    // Tolérance ±5 minutes
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const backupMinutes = hours * 60 + minutes;

    const diff = Math.abs(currentMinutes - backupMinutes);

    return diff <= 5;
  }

  // ===========================
  // EXPORT DONNÉES
  // ===========================

  /**
   * Exporter toutes les données Supabase en JSON
   */
  async exportData(): Promise<BackupData> {
    console.log('[BackupService] 📦 Export données...');

    try {
      // Identifier device
      const deviceInfo = await this.getDeviceInfo();

      // Exporter tables
      const [clients, reparations, interventions, rdv, factures, stock, sms, calls, photosMetadata] =
        await Promise.all([
          this.exportTable('clients'),
          this.exportTable('reparations'),
          this.exportTable('interventions'),
          this.exportTable('rdv'),
          this.exportTable('factures'),
          this.exportTable('stock'),
          this.exportTable('sms_history'),
          this.exportTable('calls_history'),
          this.exportTable('photos_metadata'),
        ]);

      // Exporter settings localStorage
      const settings = this.exportLocalStorage();

      const backupData: BackupData = {
        version: '1.1.0',
        timestamp: Date.now(),
        device: deviceInfo,
        tables: {
          clients: clients || [],
          reparations: reparations || [],
          interventions: interventions || [],
          rdv: rdv || [],
          factures: factures || [],
          stock: stock || [],
          sms: sms || [],
          calls: calls || [],
          photos_metadata: photosMetadata || [],
          settings,
        },
      };

      console.log('[BackupService] ✅ Export terminé:', {
        clients: backupData.tables.clients.length,
        reparations: backupData.tables.reparations.length,
        interventions: backupData.tables.interventions.length,
        rdv: backupData.tables.rdv.length,
        factures: backupData.tables.factures.length,
        stock: backupData.tables.stock.length,
        sms: backupData.tables.sms.length,
        calls: backupData.tables.calls.length,
        photos: backupData.tables.photos_metadata.length,
      });

      return backupData;
    } catch (error) {
      console.error('[BackupService] ❌ Error exporting data:', error);
      throw error;
    }
  }

  /**
   * Exporter une table Supabase
   */
  private async exportTable(tableName: string): Promise<any[] | null> {
    try {
      const { data, error } = await supabase.from(tableName).select('*');

      if (error) {
        console.error(`[BackupService] Error exporting ${tableName}:`, error);
        return null;
      }

      console.log(`[BackupService] ✅ ${tableName}: ${data?.length || 0} rows`);

      return data;
    } catch (error) {
      console.error(`[BackupService] Error exporting ${tableName}:`, error);
      return null;
    }
  }

  /**
   * Exporter settings localStorage
   */
  private exportLocalStorage(): Record<string, unknown> {
    const settings: Record<string, unknown> = {};

    try {
      // Keys à exporter
      const keysToExport = [
        'superia_calendar_settings',
        'superia_contacts_abbreviations',
        'superia_camera_settings',
        'superia_audio_config',
        'superia_backup_config',
      ];

      keysToExport.forEach((key) => {
        const value = localStorage.getItem(key);
        if (value) {
          try {
            settings[key] = JSON.parse(value);
          } catch {
            settings[key] = value;
          }
        }
      });

      console.log('[BackupService] ✅ Settings exportés:', Object.keys(settings).length);
    } catch (error) {
      console.error('[BackupService] Error exporting localStorage:', error);
    }

    return settings;
  }

  /**
   * Obtenir infos device
   */
  private async getDeviceInfo(): Promise<string> {
    try {
      if (this.isNative) {
        const info = await Device.getInfo();
        return `${info.manufacturer} ${info.model}`;
      } else {
        return 'Web Browser';
      }
    } catch (error) {
      return 'Unknown Device';
    }
  }

  // ===========================
  // BACKUP LOCAL
  // ===========================

  /**
   * Sauvegarder localement (localStorage)
   */
  async backupLocal(): Promise<BackupRecord> {
    console.log('[BackupService] 💾 Backup local...');

    try {
      const backupData = await this.exportData();

      // Générer filename
      const fileName = this.generateBackupFileName(backupData.timestamp);

      // Sauvegarder dans localStorage (avec limite taille)
      const jsonString = JSON.stringify(backupData);
      const size = new Blob([jsonString]).size;

      // Vérifier taille (localStorage max ~5-10MB selon navigateur)
      if (size > 5 * 1024 * 1024) {
        console.warn('[BackupService] ⚠️ Backup trop volumineux pour localStorage:', size);
      }

      localStorage.setItem(`superia_backup_${backupData.timestamp}`, jsonString);

      const record: BackupRecord = {
        id: `local_${backupData.timestamp}`,
        timestamp: backupData.timestamp,
        fileName,
        size,
        localPath: `localStorage:superia_backup_${backupData.timestamp}`,
        status: 'success',
      };

      this.addToHistory(record);

      console.log('[BackupService] ✅ Backup local réussi:', fileName);

      return record;
    } catch (error) {
      console.error('[BackupService] ❌ Error backup local:', error);

      const record: BackupRecord = {
        id: `local_${Date.now()}`,
        timestamp: Date.now(),
        fileName: 'error.json',
        size: 0,
        status: 'error',
        error: error instanceof Error ? error.message : 'Unknown error',
      };

      this.addToHistory(record);

      throw error;
    }
  }

  // ===========================
  // GOOGLE DRIVE
  // ===========================

  /**
   * Upload vers Google Drive
   * Note: Nécessite authentification OAuth2 Google
   */
  async backupToDrive(): Promise<BackupRecord> {
    console.log('[BackupService] ☁️ Backup Google Drive...');

    this.isBackingUp = true;

    try {
      // Vérifier authentification Google Drive
      if (!googleDriveService.isAuthenticated()) {
        console.log('[BackupService] Authentification Google Drive requise...');
        const authenticated = await googleDriveService.authenticate();

        if (!authenticated) {
          throw new Error('Authentification Google Drive échouée');
        }
      }

      // Export données
      const backupData = await this.exportData();

      const fileName = this.generateBackupFileName(backupData.timestamp);
      const jsonString = JSON.stringify(backupData, null, 2);
      const size = new Blob([jsonString]).size;

      console.log('[BackupService] 📤 Upload Google Drive...');
      console.log(`[BackupService] Fichier: ${fileName} (${(size / 1024).toFixed(2)} KB)`);

      // Upload vers Google Drive
      const driveFile = await googleDriveService.uploadFile(fileName, jsonString);

      // Record upload réussi
      const record: BackupRecord = {
        id: `drive_${backupData.timestamp}`,
        timestamp: backupData.timestamp,
        fileName,
        size,
        driveFileId: driveFile.id,
        status: 'success',
      };

      this.addToHistory(record);

      console.log('[BackupService] ✅ Backup Google Drive réussi:', driveFile.id);

      this.isBackingUp = false;

      return record;
    } catch (error) {
      console.error('[BackupService] ❌ Error backup Google Drive:', error);

      this.isBackingUp = false;

      const record: BackupRecord = {
        id: `drive_${Date.now()}`,
        timestamp: Date.now(),
        fileName: 'error.json',
        size: 0,
        status: 'error',
        error: error instanceof Error ? error.message : 'Unknown error',
      };

      this.addToHistory(record);

      throw error;
    }
  }

  /**
   * Backup complet (local + drive)
   */
  async backupComplete(): Promise<{ local: BackupRecord; drive?: BackupRecord }> {
    console.log('[BackupService] 🚀 Backup complet...');

    const result: { local: BackupRecord; drive?: BackupRecord } = {
      local: await this.backupLocal(),
    };

    // Upload Google Drive si configuré
    try {
      result.drive = await this.backupToDrive();
    } catch (error) {
      console.warn('[BackupService] Backup Drive échoué, local seulement');
    }

    // Nettoyer vieux backups
    await this.cleanupOldBackups();

    // Re-planifier pour le jour suivant
    await this.scheduleAutoBackup();

    return result;
  }

  // ===========================
  // RESTAURATION
  // ===========================

  /**
   * Restaurer depuis backup local
   */
  async restoreFromLocal(backupId: string): Promise<boolean> {
    console.log('[BackupService] 📥 Restauration depuis backup local:', backupId);

    try {
      const record = this.backupHistory.find((r) => r.id === backupId);

      if (!record || !record.localPath) {
        throw new Error('Backup introuvable');
      }

      // Récupérer depuis localStorage
      const key = record.localPath.replace('localStorage:', '');
      const jsonString = localStorage.getItem(key);

      if (!jsonString) {
        throw new Error('Backup données introuvables');
      }

      const backupData: BackupData = JSON.parse(jsonString);

      // Restaurer tables
      await this.restoreData(backupData);

      console.log('[BackupService] ✅ Restauration réussie');

      return true;
    } catch (error) {
      console.error('[BackupService] ❌ Error restoring:', error);
      return false;
    }
  }

  /**
   * Restaurer données dans Supabase
   */
  private async restoreData(backupData: BackupData): Promise<void> {
    console.log('[BackupService] 📥 Restauration données...');

    try {
      // Confirmation sécurité
      const confirm = window.confirm(
        '⚠️ ATTENTION: La restauration va écraser toutes les données actuelles. Continuer?'
      );

      if (!confirm) {
        throw new Error('Restauration annulée par utilisateur');
      }

      // Restaurer chaque table (ATTENTION: écrase données existantes)
      const tables = Object.entries(backupData.tables) as [string, any[]][];

      for (const [tableName, rows] of tables) {
        if (tableName === 'settings') continue; // Skip settings (géré séparément)

        if (!Array.isArray(rows) || rows.length === 0) {
          console.log(`[BackupService] Skip ${tableName} (vide)`);
          continue;
        }

        console.log(`[BackupService] Restauration ${tableName}: ${rows.length} rows`);

        // Option A: Delete all + Insert (dangereux)
        // Option B: Upsert (plus sûr)

        // Utiliser upsert pour éviter doublons
        const { error } = await supabase.from(tableName).upsert(rows);

        if (error) {
          console.error(`[BackupService] Error restoring ${tableName}:`, error);
        } else {
          console.log(`[BackupService] ✅ ${tableName} restauré`);
        }
      }

      // Restaurer settings localStorage
      if (backupData.tables.settings) {
        Object.entries(backupData.tables.settings).forEach(([key, value]) => {
          localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
        });

        console.log('[BackupService] ✅ Settings restaurés');
      }

      console.log('[BackupService] ✅ Restauration complète terminée');
    } catch (error) {
      console.error('[BackupService] ❌ Error restoring data:', error);
      throw error;
    }
  }

  // ===========================
  // HISTORIQUE
  // ===========================

  getBackupHistory(): BackupRecord[] {
    return [...this.backupHistory].sort((a, b) => b.timestamp - a.timestamp);
  }

  getLastBackup(): BackupRecord | null {
    const successful = this.backupHistory
      .filter((r) => r.status === 'success')
      .sort((a, b) => b.timestamp - a.timestamp);

    return successful[0] || null;
  }

  private addToHistory(record: BackupRecord) {
    this.backupHistory.push(record);
    this.saveBackupHistory();
  }

  private loadBackupHistory() {
    try {
      const saved = localStorage.getItem('superia_backup_history');
      if (saved) {
        this.backupHistory = JSON.parse(saved);
        console.log(`[BackupService] ${this.backupHistory.length} backups en historique`);
      }
    } catch (error) {
      console.error('[BackupService] Error loading backup history:', error);
    }
  }

  private saveBackupHistory() {
    try {
      localStorage.setItem('superia_backup_history', JSON.stringify(this.backupHistory));
    } catch (error) {
      console.error('[BackupService] Error saving backup history:', error);
    }
  }

  /**
   * Nettoyer vieux backups (garder seulement maxBackups)
   */
  private async cleanupOldBackups(): Promise<number> {
    const backups = this.getBackupHistory();

    if (backups.length <= this.config.maxBackups) {
      return 0;
    }

    const toDelete = backups.slice(this.config.maxBackups);
    let deleted = 0;

    for (const backup of toDelete) {
      // Supprimer localStorage
      if (backup.localPath) {
        const key = backup.localPath.replace('localStorage:', '');
        localStorage.removeItem(key);
        deleted++;
      }

      // TODO: Supprimer Google Drive si nécessaire
    }

    // Mettre à jour historique
    this.backupHistory = backups.slice(0, this.config.maxBackups);
    this.saveBackupHistory();

    console.log(`[BackupService] 🧹 ${deleted} vieux backups supprimés`);

    return deleted;
  }

  // ===========================
  // UTILS
  // ===========================

  private generateBackupFileName(timestamp: number): string {
    const date = new Date(timestamp);
    const dateStr = date.toISOString().split('T')[0]; // YYYY-MM-DD
    const timeStr = date.toTimeString().split(' ')[0].replace(/:/g, '-'); // HH-MM-SS
    return `superia_backup_${dateStr}_${timeStr}.json`;
  }

  isBackupInProgress(): boolean {
    return this.isBackingUp;
  }

  /**
   * Statistiques
   */
  getStats(): {
    totalBackups: number;
    successfulBackups: number;
    failedBackups: number;
    lastBackup: Date | null;
    totalSize: number;
  } {
    const totalBackups = this.backupHistory.length;
    const successfulBackups = this.backupHistory.filter((b) => b.status === 'success').length;
    const failedBackups = this.backupHistory.filter((b) => b.status === 'error').length;
    const lastBackup = this.getLastBackup();
    const totalSize = this.backupHistory.reduce((sum, b) => sum + b.size, 0);

    return {
      totalBackups,
      successfulBackups,
      failedBackups,
      lastBackup: lastBackup ? new Date(lastBackup.timestamp) : null,
      totalSize,
    };
  }
}

export const backupService = new BackupService();
export default backupService;
