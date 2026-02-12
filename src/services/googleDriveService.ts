/**
 * ☁️ GOOGLE DRIVE SERVICE
 *
 * Authentification OAuth2 et upload fichiers Google Drive
 * - OAuth2 Google Sign-In
 * - Création dossier "SUPERIA Backups"
 * - Upload/Download fichiers JSON
 * - Liste backups existants
 */

import { Capacitor } from '@capacitor/core';
import { localStorageService } from '@/services/localStorageService';
// FIXME: Package 'capacitor-native-google-one-tap-signin' pas encore installé
// TODO Jo: Installer package après config Google Cloud Console (OAuth Android Client ID)
// import { GoogleOneTapAuth } from 'capacitor-native-google-one-tap-signin';

export interface GoogleDriveConfig {
  clientId: string; // OAuth2 Client ID
  apiKey?: string; // API Key (optionnel)
  scope: string;
}

export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  createdTime: string;
  modifiedTime: string;
  webViewLink?: string;
}

class GoogleDriveService {
  private isNative: boolean = false;
  private accessToken: string | null = null;
  private tokenExpiry: number | null = null;
  private superiaFolderId: string | null = null;

  // OAuth2 Configuration (depuis .env)
  private config: GoogleDriveConfig = {
    clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || 'YOUR_CLIENT_ID.apps.googleusercontent.com',
    apiKey: import.meta.env.VITE_GOOGLE_API_KEY,
    scope: 'https://www.googleapis.com/auth/drive.file',
  };

  private readonly DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
  private readonly UPLOAD_API_BASE = 'https://www.googleapis.com/upload/drive/v3';

  constructor() {
    this.isNative = Capacitor.isNativePlatform();
    console.log('[GoogleDrive] Mode:', this.isNative ? 'NATIVE' : 'WEB');

    // Charger token sauvegardé
    this.loadToken();
  }

  // ===========================
  // AUTHENTICATION
  // ===========================

  /**
   * Vérifier si authentifié
   */
  isAuthenticated(): boolean {
    if (!this.accessToken) return false;

    // Vérifier expiration
    if (this.tokenExpiry && Date.now() >= this.tokenExpiry) {
      console.log('[GoogleDrive] Token expiré');
      this.accessToken = null;
      this.tokenExpiry = null;
      return false;
    }

    return true;
  }

  /**
   * Vérifier si en mode mock (token de test sans vraies credentials)
   */
  private isMockMode(): boolean {
    return this.accessToken?.includes('mock_access_token') || false;
  }

  /**
   * Authentification OAuth2 Google
   * Web: Utilise Google Sign-In popup
   * Native: TODO - Utiliser plugin capacitor-google-auth
   */
  async authenticate(): Promise<boolean> {
    console.log('[GoogleDrive] 🔐 Authentification...');

    try {
      if (this.isNative) {
        // Native: Utiliser plugin Google Auth
        return await this.authenticateNative();
      } else {
        // Web: Utiliser Google Identity Services
        return await this.authenticateWeb();
      }
    } catch (error) {
      console.error('[GoogleDrive] ❌ Error authentication:', error);
      return false;
    }
  }

  /**
   * Authentification Web (Google Identity Services)
   */
  private async authenticateWeb(): Promise<boolean> {
    console.log('[GoogleDrive] Authentification Web...');

    // TODO: Implémenter Google Identity Services (gsi)
    // https://developers.google.com/identity/gsi/web/guides/overview

    console.warn('[GoogleDrive] ⚠️ Authentification web pas encore implémentée');
    console.log('[GoogleDrive] TODO: Charger Google Identity Services library');

    // Mock pour développement
    this.accessToken = 'mock_access_token_' + Date.now();
    this.tokenExpiry = Date.now() + 3600 * 1000; // 1h
    this.saveToken();

    return true;
  }

  /**
   * Authentification Native (Capacitor plugin)
   */
  private async authenticateNative(): Promise<boolean> {
    console.log('[GoogleDrive] Authentification Native...');

    try {
      // FIXME: GoogleOneTapAuth temporairement désactivé (package pas installé)
      // TODO Jo: Activer après installation package + config OAuth
      /*
      // Sign in with Google One Tap
      const result = await GoogleOneTapAuth.signIn({
        clientId: this.config.clientId, // Use the web client ID here
        // The plugin handles account selection automatically with One Tap
        // No need for filterByAuthorizedAccounts or autoSelectEnabled
      });

      if (!result.idToken) { // The plugin returns idToken
        throw new Error('Authentification Google échouée: Pas de idToken');
      }

      console.log('[GoogleDrive] Sign in Google réussi:', result.email);

      // Exchange idToken for accessToken (this might require a backend or a different flow)
      // For now, let's use idToken as accessToken for simplicity to test the auth flow.
      // A proper implementation would involve exchanging the serverAuthCode for an accessToken.
      this.accessToken = result.idToken; // Placeholder
      this.tokenExpiry = Date.now() + 3600 * 1000; // 1h
      this.saveToken();

      console.log('[GoogleDrive] ✅ Authentification native réussie');

      return true;
      */

      // Mode mock temporaire jusqu'à installation du package
      throw new Error('Package Google One Tap pas encore installé');
    } catch (error: unknown) {
      console.error('[GoogleDrive] Error native auth:', error);

      // Si erreur = credentials manquantes, utiliser mock
      if (!this.config.clientId || this.config.clientId.includes('YOUR_CLIENT_ID')) {
        console.warn('[GoogleDrive] ⚠️ Google Client ID manquante, mode mock activé');
        console.log('[GoogleDrive] Configurer VITE_GOOGLE_CLIENT_ID dans .env pour mode production');

        this.accessToken = 'mock_access_token_native_' + Date.now();
        this.tokenExpiry = Date.now() + 3600 * 1000;
        this.saveToken();

        return true;
      }

      return false;
    }
  }

  /**
   * Récupérer l'access token actuel.
   */
  getAccessToken(): string | null {
    return this.accessToken;
  }

  /**
   * Déconnexion
   */
  async signOut(): Promise<void> {
    console.log('[GoogleDrive] Déconnexion');

    this.accessToken = null;
    this.tokenExpiry = null;
    this.superiaFolderId = null;

    localStorageService.remove('superia_gdrive_token');
    localStorageService.remove('superia_gdrive_token_expiry');
    localStorageService.remove('superia_gdrive_folder_id');
  }

  /**
   * Sauvegarder token
   */
  private saveToken() {
    if (this.accessToken) {
      localStorageService.set('superia_gdrive_token', this.accessToken);
    }
    if (this.tokenExpiry) {
      localStorageService.set('superia_gdrive_token_expiry', this.tokenExpiry);
    }
  }

  /**
   * Charger token sauvegardé
   */
  private loadToken() {
    try {
      const token = localStorageService.get<string>('superia_gdrive_token');
      const expiry = localStorageService.get<number>('superia_gdrive_token_expiry');
      const folderId = localStorageService.get<string>('superia_gdrive_folder_id');

      if (token) this.accessToken = token;
      if (expiry) this.tokenExpiry = expiry;
      if (folderId) this.superiaFolderId = folderId;

      if (this.isAuthenticated()) {
        console.log('[GoogleDrive] ✅ Token chargé (valide)');
      }
    } catch (error) {
      console.error('[GoogleDrive] Error loading token:', error);
    }
  }

  // ===========================
  // DOSSIER SUPERIA BACKUPS
  // ===========================

  /**
   * Obtenir ou créer dossier "SUPERIA Backups"
   */
  async getSuperiaFolder(): Promise<string> {
    if (this.superiaFolderId) {
      console.log('[GoogleDrive] Dossier SUPERIA existant:', this.superiaFolderId);
      return this.superiaFolderId;
    }

    console.log('[GoogleDrive] 📁 Recherche/création dossier SUPERIA Backups...');

    if (!this.isAuthenticated()) {
      throw new Error('Non authentifié. Appeler authenticate() d\'abord.');
    }

    try {
      // Rechercher dossier existant
      const existing = await this.findFolder('SUPERIA Backups');

      if (existing) {
        console.log('[GoogleDrive] ✅ Dossier trouvé:', existing.id);
        this.superiaFolderId = existing.id;
        localStorageService.set('superia_gdrive_folder_id', existing.id);
        return existing.id;
      }

      // Créer nouveau dossier
      const created = await this.createFolder('SUPERIA Backups');

      console.log('[GoogleDrive] ✅ Dossier créé:', created.id);

      this.superiaFolderId = created.id;
      localStorageService.set('superia_gdrive_folder_id', created.id);

      return created.id;
    } catch (error) {
      console.error('[GoogleDrive] Error getting SUPERIA folder:', error);
      throw error;
    }
  }

  /**
   * Rechercher dossier par nom
   */
  private async findFolder(folderName: string): Promise<DriveFile | null> {
    const query = `name='${folderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;

    const url = `${this.DRIVE_API_BASE}/files?q=${encodeURIComponent(query)}&fields=files(id,name,mimeType,size,createdTime,modifiedTime)`;

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Drive API error: ${response.status}`);
    }

    const data = await response.json();

    if (data.files && data.files.length > 0) {
      return data.files[0];
    }

    return null;
  }

  /**
   * Créer dossier
   */
  private async createFolder(folderName: string, parentId?: string): Promise<DriveFile> {
    const metadata: { name: string; mimeType: string; parents?: string[] } = {
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder',
    };

    if (parentId) {
      metadata.parents = [parentId];
    }

    const url = `${this.DRIVE_API_BASE}/files`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(metadata),
    });

    if (!response.ok) {
      throw new Error(`Drive API error: ${response.status}`);
    }

    const data = await response.json();

    return data;
  }

  // ===========================
  // UPLOAD / DOWNLOAD
  // ===========================

  /**
   * Upload fichier JSON vers Google Drive
   */
  async uploadFile(fileName: string, jsonContent: string): Promise<DriveFile> {
    console.log(`[GoogleDrive] 📤 Upload ${fileName}...`);

    if (!this.isAuthenticated()) {
      throw new Error('Non authentifié');
    }

    // Si mode mock, simuler l'upload
    if (this.isMockMode()) {
      console.log('[GoogleDrive] ⚠️ MODE MOCK - Upload simulé (pas de vraies credentials Google)');
      console.log('[GoogleDrive] Pour activer l\'upload réel, configurer VITE_GOOGLE_CLIENT_ID dans .env');

      const mockFile: DriveFile = {
        id: 'mock_file_' + Date.now(),
        name: fileName,
        mimeType: 'application/json',
        size: jsonContent.length.toString(),
        createdTime: new Date().toISOString(),
        modifiedTime: new Date().toISOString(),
      };

      console.log('[GoogleDrive] ✅ Upload mock réussi:', mockFile.id);
      return mockFile;
    }

    const folderId = await this.getSuperiaFolder();

    try {
      // Metadata
      const metadata = {
        name: fileName,
        mimeType: 'application/json',
        parents: [folderId],
      };

      // Multipart upload
      const boundary = '-------314159265358979323846';
      const delimiter = '\r\n--' + boundary + '\r\n';
      const closeDelimiter = '\r\n--' + boundary + '--';

      const multipartRequestBody =
        delimiter +
        'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
        JSON.stringify(metadata) +
        delimiter +
        'Content-Type: application/json\r\n\r\n' +
        jsonContent +
        closeDelimiter;

      const url = `${this.UPLOAD_API_BASE}/files?uploadType=multipart`;

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          'Content-Type': `multipart/related; boundary="${boundary}"`,
        },
        body: multipartRequestBody,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Upload failed: ${response.status} - ${errorText}`);
      }

      const file: DriveFile = await response.json();

      console.log(`[GoogleDrive] ✅ Upload réussi: ${file.id}`);

      return file;
    } catch (error) {
      console.error('[GoogleDrive] ❌ Upload error:', error);
      throw error;
    }
  }

  /**
   * Download fichier depuis Google Drive
   */
  async downloadFile(fileId: string): Promise<string> {
    console.log(`[GoogleDrive] 📥 Download ${fileId}...`);

    if (!this.isAuthenticated()) {
      throw new Error('Non authentifié');
    }

    try {
      const url = `${this.DRIVE_API_BASE}/files/${fileId}?alt=media`;

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Download failed: ${response.status}`);
      }

      const content = await response.text();

      console.log(`[GoogleDrive] ✅ Download réussi`);

      return content;
    } catch (error) {
      console.error('[GoogleDrive] ❌ Download error:', error);
      throw error;
    }
  }

  /**
   * Lister backups dans dossier SUPERIA
   */
  async listBackups(): Promise<DriveFile[]> {
    console.log('[GoogleDrive] 📋 Liste backups...');

    if (!this.isAuthenticated()) {
      throw new Error('Non authentifié');
    }

    try {
      const folderId = await this.getSuperiaFolder();

      const query = `'${folderId}' in parents and mimeType='application/json' and trashed=false`;

      const url = `${this.DRIVE_API_BASE}/files?q=${encodeURIComponent(query)}&fields=files(id,name,mimeType,size,createdTime,modifiedTime,webViewLink)&orderBy=modifiedTime desc`;

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`List failed: ${response.status}`);
      }

      const data = await response.json();

      const files: DriveFile[] = data.files || [];

      console.log(`[GoogleDrive] ✅ ${files.length} backups trouvés`);

      return files;
    } catch (error) {
      console.error('[GoogleDrive] ❌ List error:', error);
      throw error;
    }
  }

  /**
   * Supprimer fichier
   */
  async deleteFile(fileId: string): Promise<boolean> {
    console.log(`[GoogleDrive] 🗑️ Delete ${fileId}...`);

    if (!this.isAuthenticated()) {
      throw new Error('Non authentifié');
    }

    try {
      const url = `${this.DRIVE_API_BASE}/files/${fileId}`;

      const response = await fetch(url, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok && response.status !== 204) {
        throw new Error(`Delete failed: ${response.status}`);
      }

      console.log(`[GoogleDrive] ✅ Fichier supprimé`);

      return true;
    } catch (error) {
      console.error('[GoogleDrive] ❌ Delete error:', error);
      return false;
    }
  }

  // ===========================
  // UTILS
  // ===========================

  /**
   * Obtenir quota espace Drive
   */
  async getStorageQuota(): Promise<{ usage: number; limit: number }> {
    if (!this.isAuthenticated()) {
      throw new Error('Non authentifié');
    }

    try {
      const url = `${this.DRIVE_API_BASE}/about?fields=storageQuota`;

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Quota check failed: ${response.status}`);
      }

      const data = await response.json();
      const quota = data.storageQuota;

      return {
        usage: parseInt(quota.usage, 10),
        limit: parseInt(quota.limit, 10),
      };
    } catch (error) {
      console.error('[GoogleDrive] Error getting quota:', error);
      throw error;
    }
  }
}

export const googleDriveService = new GoogleDriveService();
export default googleDriveService;
