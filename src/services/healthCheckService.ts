/**
 * 🩺 Service Health Check / Diagnostic
 * SUPERIA V1.1.150 - Vérification complète de l'état du système
 * Spécialement adapté pour Xiaomi MIUI / HyperOS
 */

import { Capacitor } from '@capacitor/core';
import { permissionsService, type PermissionsState } from './permissionsService';
import { networkStatusService } from './networkStatusService';
import { supabase } from '@/integrations/supabase/client';

export interface HealthCheckResult {
  id: string;
  name: string;
  category: 'permissions' | 'network' | 'services' | 'xiaomi' | 'storage';
  status: 'ok' | 'warning' | 'error' | 'unknown';
  message: string;
  action?: string;
  actionUrl?: string;
}

export interface HealthCheckReport {
  timestamp: Date;
  platform: string;
  overallStatus: 'healthy' | 'degraded' | 'critical';
  checks: HealthCheckResult[];
  score: number; // 0-100
}

class HealthCheckService {
  /**
   * Exécute tous les diagnostics
   */
  async runFullDiagnostic(): Promise<HealthCheckReport> {
    console.log('🩺 HealthCheck.runFullDiagnostic...');

    const checks: HealthCheckResult[] = [];

    // 1. Permissions Android
    if (Capacitor.isNativePlatform()) {
      const permissionChecks = await this.checkPermissions();
      checks.push(...permissionChecks);
    }

    // 2. Réseau & Supabase
    const networkChecks = await this.checkNetwork();
    checks.push(...networkChecks);

    // 3. Services internes
    const serviceChecks = await this.checkServices();
    checks.push(...serviceChecks);

    // 4. Spécifique Xiaomi/MIUI (si applicable)
    if (Capacitor.isNativePlatform()) {
      const xiaomiChecks = await this.checkXiaomiSettings();
      checks.push(...xiaomiChecks);
    }

    // Calculer score global
    const okCount = checks.filter(c => c.status === 'ok').length;
    const warningCount = checks.filter(c => c.status === 'warning').length;
    const errorCount = checks.filter(c => c.status === 'error').length;
    const total = checks.length;

    const score = Math.round(((okCount * 1 + warningCount * 0.5) / total) * 100);

    let overallStatus: 'healthy' | 'degraded' | 'critical';
    if (errorCount === 0 && warningCount <= 2) {
      overallStatus = 'healthy';
    } else if (errorCount <= 2) {
      overallStatus = 'degraded';
    } else {
      overallStatus = 'critical';
    }

    const report: HealthCheckReport = {
      timestamp: new Date(),
      platform: Capacitor.getPlatform(),
      overallStatus,
      checks,
      score,
    };

    console.log('✅ HealthCheck terminé:', report);
    return report;
  }

  /**
   * Vérification des permissions Android
   */
  private async checkPermissions(): Promise<HealthCheckResult[]> {
    const results: HealthCheckResult[] = [];

    try {
      const state = await permissionsService.checkAllPermissions();

      // Permissions critiques
      const criticalPerms: (keyof PermissionsState)[] = ['phone', 'contacts', 'microphone', 'notifications'];

      for (const perm of criticalPerms) {
        results.push({
          id: `perm-${perm}`,
          name: `Permission ${perm}`,
          category: 'permissions',
          status: state[perm] === 'granted' ? 'ok' : 'error',
          message: state[perm] === 'granted' ? 'Activée' : 'Manquante - Critique',
          action: state[perm] !== 'granted' ? 'Activer dans paramètres' : undefined,
        });
      }

      // Permissions optionnelles
      const optionalPerms: (keyof PermissionsState)[] = ['camera', 'storage', 'calendar', 'sms'];

      for (const perm of optionalPerms) {
        results.push({
          id: `perm-${perm}`,
          name: `Permission ${perm}`,
          category: 'permissions',
          status: state[perm] === 'granted' ? 'ok' : 'warning',
          message: state[perm] === 'granted' ? 'Activée' : 'Optionnelle - Non activée',
          action: state[perm] !== 'granted' ? 'Activer pour fonctionnalité complète' : undefined,
        });
      }
    } catch (error) {
      results.push({
        id: 'perm-error',
        name: 'Vérification permissions',
        category: 'permissions',
        status: 'error',
        message: `Erreur: ${error}`,
      });
    }

    return results;
  }

  /**
   * Vérification réseau et Supabase
   */
  private async checkNetwork(): Promise<HealthCheckResult[]> {
    const results: HealthCheckResult[] = [];

    // État réseau
    const isOnline = networkStatusService.getStatus();
    results.push({
      id: 'network-status',
      name: 'Connexion Internet',
      category: 'network',
      status: isOnline ? 'ok' : 'error',
      message: isOnline ? 'Connecté' : 'Hors ligne',
    });

    // Connexion Supabase
    try {
      const start = Date.now();
      const { data, error } = await supabase.from('clients').select('id').limit(1);
      const latency = Date.now() - start;

      if (error) {
        results.push({
          id: 'supabase-connection',
          name: 'Connexion Supabase',
          category: 'network',
          status: 'error',
          message: `Erreur: ${error.message}`,
        });
      } else {
        results.push({
          id: 'supabase-connection',
          name: 'Connexion Supabase',
          category: 'network',
          status: latency < 1000 ? 'ok' : 'warning',
          message: `Connecté (${latency}ms)`,
        });
      }
    } catch (error) {
      results.push({
        id: 'supabase-connection',
        name: 'Connexion Supabase',
        category: 'network',
        status: 'error',
        message: `Erreur: ${error}`,
      });
    }

    return results;
  }

  /**
   * Vérification services internes
   */
  private async checkServices(): Promise<HealthCheckResult[]> {
    const results: HealthCheckResult[] = [];

    // VoiceService
    try {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      results.push({
        id: 'service-voice',
        name: 'Service Vocal (TTS)',
        category: 'services',
        status: SpeechRecognition ? 'ok' : 'warning',
        message: SpeechRecognition ? 'Disponible' : 'Non supporté par le navigateur',
      });
    } catch {
      results.push({
        id: 'service-voice',
        name: 'Service Vocal (TTS)',
        category: 'services',
        status: 'warning',
        message: 'Impossible de vérifier',
      });
    }

    // SpeechSynthesis
    try {
      const hasTTS = 'speechSynthesis' in window;
      results.push({
        id: 'service-tts',
        name: 'Synthèse Vocale',
        category: 'services',
        status: hasTTS ? 'ok' : 'warning',
        message: hasTTS ? 'Disponible' : 'Non supporté',
      });
    } catch {
      results.push({
        id: 'service-tts',
        name: 'Synthèse Vocale',
        category: 'services',
        status: 'unknown',
        message: 'Impossible de vérifier',
      });
    }

    return results;
  }

  /**
   * Vérifications spécifiques Xiaomi/MIUI
   */
  private async checkXiaomiSettings(): Promise<HealthCheckResult[]> {
    const results: HealthCheckResult[] = [];

    // Ces vérifications sont informatives - on ne peut pas vérifier programmatiquement
    // les paramètres MIUI, mais on peut rappeler à l'utilisateur de les configurer

    results.push({
      id: 'xiaomi-lockscreen',
      name: 'Affichage sur écran verrouillé',
      category: 'xiaomi',
      status: 'unknown',
      message: 'Vérifier manuellement dans les paramètres MIUI',
      action: 'Paramètres → Gestion Apps → Superia → Afficher sur écran verrouillé',
    });

    results.push({
      id: 'xiaomi-popup',
      name: 'Fenêtres contextuelles arrière-plan',
      category: 'xiaomi',
      status: 'unknown',
      message: 'Requis pour popup appels entrants',
      action: 'Paramètres → Gestion Apps → Superia → Autres autorisations',
    });

    results.push({
      id: 'xiaomi-battery',
      name: 'Économiseur de batterie',
      category: 'xiaomi',
      status: 'unknown',
      message: 'Doit être désactivé pour détection appels',
      action: 'Paramètres → Batterie → Superia → Aucune restriction',
    });

    results.push({
      id: 'xiaomi-autostart',
      name: 'Démarrage automatique',
      category: 'xiaomi',
      status: 'unknown',
      message: 'Recommandé pour service en arrière-plan',
      action: 'Paramètres → Gestion Apps → Superia → Démarrage auto',
    });

    return results;
  }

  /**
   * Ouvre les paramètres MIUI (si possible)
   */
  openMIUISettings(): void {
    if (Capacitor.isNativePlatform()) {
      // On utilise l'intent standard Android qui devrait fonctionner sur MIUI
      permissionsService.openAppSettings();
    }
  }
}

export const healthCheckService = new HealthCheckService();
