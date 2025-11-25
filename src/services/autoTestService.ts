/**
 * Service de test automatique de l'application
 * Teste toutes les pages, détecte les boutons sans action, capture les erreurs
 */

import { supabase } from '@/integrations/supabase/client';

// Types pour les résultats de test
export interface TestResult {
  page: string;
  path: string;
  timestamp: Date;
  status: 'success' | 'error' | 'warning';
  errors: ErrorDetail[];
  warnings: WarningDetail[];
  buttons: ButtonTestResult[];
  consoleErrors: ConsoleError[];
  loadTime: number;
}

export interface ErrorDetail {
  type: 'react' | 'js' | 'network' | 'rendering';
  message: string;
  stack?: string;
  timestamp: Date;
}

export interface WarningDetail {
  type: 'accessibility' | 'performance' | 'ux';
  message: string;
  element?: string;
}

export interface ButtonTestResult {
  text: string;
  hasAction: boolean;
  hasHref: boolean;
  type: 'button' | 'link' | 'div';
  selector: string;
  warning?: string;
}

export interface ConsoleError {
  type: 'error' | 'warn';
  message: string;
  timestamp: Date;
}

export interface TestReport {
  runId: string;
  startTime: Date;
  endTime: Date;
  totalPages: number;
  totalErrors: number;
  totalWarnings: number;
  totalButtonsWithoutAction: number;
  results: TestResult[];
  summary: TestSummary;
}

export interface TestSummary {
  pagesWithErrors: number;
  pagesWithWarnings: number;
  criticalIssues: number;
  recommendation: string;
}

// Routes à tester
const ROUTES_TO_TEST = [
  { name: 'Dashboard', path: '/' },
  { name: 'Clients', path: '/clients' },
  { name: 'Clients à Risque', path: '/risk-clients' },
  { name: 'Numéros Bloqués', path: '/blocked-numbers' },
  { name: 'Analytics', path: '/analytics-dashboard' },
  { name: 'Appels & SMS', path: '/call-sms-dashboard' },
  { name: 'Factures', path: '/factures' },
  { name: 'Réparations', path: '/reparations' },
  { name: 'Stock', path: '/stock' },
  { name: 'Planning', path: '/planning' },
  { name: 'SMS', path: '/sms' },
  { name: 'Annonces', path: '/annonces' },
  { name: 'Statistiques', path: '/statistiques' },
  { name: 'Assistant Vocal', path: '/voice-assistant' },
  { name: 'Prévention Churn', path: '/churn-prevention' },
  { name: 'Scan Pièce', path: '/scan-piece' },
  { name: 'Tests Unifiés', path: '/unified-test-page' },
  { name: 'Debug', path: '/debug' },
  { name: 'Paramètres', path: '/settings' },
];

class AutoTestService {
  private consoleErrors: ConsoleError[] = [];
  private originalConsoleError: typeof console.error;
  private originalConsoleWarn: typeof console.warn;

  constructor() {
    this.originalConsoleError = console.error;
    this.originalConsoleWarn = console.warn;
  }

  /**
   * Démarre la capture des erreurs console
   */
  private startConsoleCapture(): void {
    this.consoleErrors = [];

    // Override console.error
    console.error = (...args: unknown[]) => {
      this.consoleErrors.push({
        type: 'error',
        message: args.map(arg =>
          typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
        ).join(' '),
        timestamp: new Date(),
      });
      this.originalConsoleError.apply(console, args);
    };

    // Override console.warn
    console.warn = (...args: unknown[]) => {
      this.consoleErrors.push({
        type: 'warn',
        message: args.map(arg =>
          typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
        ).join(' '),
        timestamp: new Date(),
      });
      this.originalConsoleWarn.apply(console, args);
    };

    console.log('✅ Capture console activée');
  }

  /**
   * Arrête la capture des erreurs console
   */
  private stopConsoleCapture(): void {
    console.error = this.originalConsoleError;
    console.warn = this.originalConsoleWarn;
    console.log('✅ Capture console désactivée');
  }

  /**
   * Teste une page spécifique
   */
  private async testPage(route: { name: string; path: string }): Promise<TestResult> {
    const startTime = Date.now();
    const errors: ErrorDetail[] = [];
    const warnings: WarningDetail[] = [];
    const buttons: ButtonTestResult[] = [];

    console.log(`\n🧪 Test de la page: ${route.name} (${route.path})`);

    try {
      // Capturer les erreurs console avant navigation
      const consoleErrorsBefore = [...this.consoleErrors];

      // Naviguer vers la page
      window.location.hash = route.path;

      // Attendre que la page se charge
      await this.waitForPageLoad();

      // Capturer les nouvelles erreurs console
      const newConsoleErrors = this.consoleErrors.slice(consoleErrorsBefore.length);

      // Tester les boutons
      const buttonResults = await this.testButtons();
      buttons.push(...buttonResults);

      // Vérifier les erreurs React
      const reactErrors = await this.checkReactErrors();
      errors.push(...reactErrors);

      // Vérifier les warnings d'accessibilité
      const a11yWarnings = await this.checkAccessibility();
      warnings.push(...a11yWarnings);

      // Calculer le temps de chargement
      const loadTime = Date.now() - startTime;

      // Déterminer le statut global
      let status: 'success' | 'error' | 'warning' = 'success';
      if (errors.length > 0) {
        status = 'error';
      } else if (warnings.length > 0 || buttons.some(b => !b.hasAction && !b.hasHref)) {
        status = 'warning';
      }

      console.log(`✅ Test terminé: ${route.name} - ${status} (${loadTime}ms)`);
      console.log(`   Erreurs: ${errors.length}, Warnings: ${warnings.length}, Boutons: ${buttons.length}`);

      return {
        page: route.name,
        path: route.path,
        timestamp: new Date(),
        status,
        errors,
        warnings,
        buttons,
        consoleErrors: newConsoleErrors,
        loadTime,
      };
    } catch (error) {
      console.error(`❌ Erreur lors du test de ${route.name}:`, error);

      errors.push({
        type: 'js',
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        timestamp: new Date(),
      });

      return {
        page: route.name,
        path: route.path,
        timestamp: new Date(),
        status: 'error',
        errors,
        warnings,
        buttons,
        consoleErrors: [],
        loadTime: Date.now() - startTime,
      };
    }
  }

  /**
   * Attend que la page soit chargée
   */
  private waitForPageLoad(): Promise<void> {
    return new Promise((resolve) => {
      // Attendre 2 secondes pour que la page se stabilise
      setTimeout(resolve, 2000);
    });
  }

  /**
   * Teste tous les boutons de la page
   */
  private async testButtons(): Promise<ButtonTestResult[]> {
    const results: ButtonTestResult[] = [];

    // Sélectionner tous les éléments interactifs
    const buttons = document.querySelectorAll('button, a, [role="button"], [onclick]');

    buttons.forEach((button) => {
      const text = (button.textContent || '').trim();
      const tagName = button.tagName.toLowerCase();

      // Vérifier si c'est un bouton ou un lien
      const isButton = tagName === 'button' || button.getAttribute('role') === 'button';
      const isLink = tagName === 'a';

      // Vérifier si le bouton a une action
      const hasOnClick = button.hasAttribute('onclick') ||
                         button.hasAttribute('data-testid') ||
                         (button as HTMLElement).onclick !== null;

      const hasHref = isLink && button.hasAttribute('href') && button.getAttribute('href') !== '#';

      const hasAction = hasOnClick || hasHref;

      // Créer le sélecteur
      const id = button.id ? `#${button.id}` : '';
      const classes = button.className ? `.${button.className.split(' ').join('.')}` : '';
      const selector = `${tagName}${id}${classes}`.substring(0, 100); // Limiter la longueur

      const result: ButtonTestResult = {
        text: text.substring(0, 50), // Limiter la longueur du texte
        hasAction,
        hasHref,
        type: isButton ? 'button' : (isLink ? 'link' : 'div'),
        selector,
      };

      // Ajouter un warning si pas d'action
      if (!hasAction && text) {
        result.warning = `Bouton/lien sans action: "${text}"`;
      }

      if (text) {
        results.push(result);
      }
    });

    console.log(`   📊 Boutons testés: ${results.length}`);
    console.log(`   ⚠️ Boutons sans action: ${results.filter(b => !b.hasAction).length}`);

    return results;
  }

  /**
   * Vérifie les erreurs React
   */
  private async checkReactErrors(): Promise<ErrorDetail[]> {
    const errors: ErrorDetail[] = [];

    // Vérifier si React Error Boundary a capturé des erreurs
    const errorBoundaries = document.querySelectorAll('[data-error-boundary]');

    errorBoundaries.forEach((boundary) => {
      const errorMessage = boundary.getAttribute('data-error-message');
      if (errorMessage) {
        errors.push({
          type: 'react',
          message: errorMessage,
          timestamp: new Date(),
        });
      }
    });

    return errors;
  }

  /**
   * Vérifie l'accessibilité
   */
  private async checkAccessibility(): Promise<WarningDetail[]> {
    const warnings: WarningDetail[] = [];

    // Vérifier les images sans alt
    const imgsWithoutAlt = document.querySelectorAll('img:not([alt])');
    if (imgsWithoutAlt.length > 0) {
      warnings.push({
        type: 'accessibility',
        message: `${imgsWithoutAlt.length} image(s) sans attribut alt`,
      });
    }

    // Vérifier les boutons sans label
    const buttonsWithoutLabel = document.querySelectorAll('button:not([aria-label]):not(:has(*))');
    if (buttonsWithoutLabel.length > 0) {
      warnings.push({
        type: 'accessibility',
        message: `${buttonsWithoutLabel.length} bouton(s) sans label accessible`,
      });
    }

    // Vérifier les formulaires sans label
    const inputsWithoutLabel = document.querySelectorAll('input:not([aria-label]):not([id])');
    if (inputsWithoutLabel.length > 0) {
      warnings.push({
        type: 'accessibility',
        message: `${inputsWithoutLabel.length} input(s) sans label`,
      });
    }

    return warnings;
  }

  /**
   * Lance tous les tests
   */
  async runAllTests(): Promise<TestReport> {
    const runId = `test-${Date.now()}`;
    const startTime = new Date();

    console.log('\n');
    console.log('='.repeat(80));
    console.log('🚀 DÉMARRAGE TEST AUTOMATIQUE SUPERIA');
    console.log('='.repeat(80));
    console.log(`📋 ID Exécution: ${runId}`);
    console.log(`⏰ Heure de démarrage: ${startTime.toLocaleString()}`);
    console.log(`📄 Pages à tester: ${ROUTES_TO_TEST.length}`);
    console.log('='.repeat(80));

    // Activer la capture console
    this.startConsoleCapture();

    const results: TestResult[] = [];

    // Tester chaque page
    for (const route of ROUTES_TO_TEST) {
      try {
        const result = await this.testPage(route);
        results.push(result);
      } catch (error) {
        console.error(`❌ Erreur critique lors du test de ${route.name}:`, error);
        results.push({
          page: route.name,
          path: route.path,
          timestamp: new Date(),
          status: 'error',
          errors: [{
            type: 'js',
            message: error instanceof Error ? error.message : String(error),
            timestamp: new Date(),
          }],
          warnings: [],
          buttons: [],
          consoleErrors: [],
          loadTime: 0,
        });
      }
    }

    // Désactiver la capture console
    this.stopConsoleCapture();

    const endTime = new Date();

    // Calculer le résumé
    const totalErrors = results.reduce((sum, r) => sum + r.errors.length, 0);
    const totalWarnings = results.reduce((sum, r) => sum + r.warnings.length, 0);
    const totalButtonsWithoutAction = results.reduce(
      (sum, r) => sum + r.buttons.filter(b => !b.hasAction && !b.hasHref).length,
      0
    );
    const pagesWithErrors = results.filter(r => r.status === 'error').length;
    const pagesWithWarnings = results.filter(r => r.status === 'warning').length;
    const criticalIssues = pagesWithErrors + totalButtonsWithoutAction;

    let recommendation = '';
    if (criticalIssues === 0 && totalWarnings === 0) {
      recommendation = '✅ Excellent ! Aucun problème détecté.';
    } else if (criticalIssues === 0) {
      recommendation = '⚠️ Bon état général. Quelques warnings à vérifier.';
    } else if (criticalIssues < 5) {
      recommendation = '⚠️ Quelques problèmes à corriger. Priorité moyenne.';
    } else {
      recommendation = '❌ Plusieurs problèmes critiques détectés. Correction urgente recommandée.';
    }

    const summary: TestSummary = {
      pagesWithErrors,
      pagesWithWarnings,
      criticalIssues,
      recommendation,
    };

    const report: TestReport = {
      runId,
      startTime,
      endTime,
      totalPages: ROUTES_TO_TEST.length,
      totalErrors,
      totalWarnings,
      totalButtonsWithoutAction,
      results,
      summary,
    };

    // Sauvegarder le rapport dans Supabase
    await this.saveReport(report);

    // Afficher le résumé
    this.printSummary(report);

    return report;
  }

  /**
   * Sauvegarde le rapport dans Supabase
   */
  private async saveReport(report: TestReport): Promise<void> {
    try {
      const { error } = await supabase
        .from('test_reports')
        .insert({
          run_id: report.runId,
          start_time: report.startTime.toISOString(),
          end_time: report.endTime.toISOString(),
          total_pages: report.totalPages,
          total_errors: report.totalErrors,
          total_warnings: report.totalWarnings,
          total_buttons_without_action: report.totalButtonsWithoutAction,
          results: report.results,
          summary: report.summary,
        });

      if (error) {
        console.error('❌ Erreur sauvegarde rapport:', error);
      } else {
        console.log('✅ Rapport sauvegardé dans Supabase');
      }
    } catch (error) {
      console.error('❌ Erreur sauvegarde rapport:', error);
    }
  }

  /**
   * Affiche le résumé des tests
   */
  private printSummary(report: TestReport): void {
    console.log('\n');
    console.log('='.repeat(80));
    console.log('📊 RÉSUMÉ DES TESTS');
    console.log('='.repeat(80));
    console.log(`⏱️ Durée totale: ${Math.round((report.endTime.getTime() - report.startTime.getTime()) / 1000)}s`);
    console.log(`📄 Pages testées: ${report.totalPages}`);
    console.log(`❌ Erreurs totales: ${report.totalErrors}`);
    console.log(`⚠️ Warnings totaux: ${report.totalWarnings}`);
    console.log(`🔘 Boutons sans action: ${report.totalButtonsWithoutAction}`);
    console.log(`\n📌 ${report.summary.recommendation}`);
    console.log('='.repeat(80));

    // Afficher les pages avec erreurs
    if (report.summary.pagesWithErrors > 0) {
      console.log('\n❌ PAGES AVEC ERREURS:');
      report.results
        .filter(r => r.status === 'error')
        .forEach(r => {
          console.log(`   • ${r.page} (${r.path}): ${r.errors.length} erreur(s)`);
          r.errors.forEach(e => {
            console.log(`      - ${e.type}: ${e.message.substring(0, 100)}`);
          });
        });
    }

    // Afficher les boutons sans action
    if (report.totalButtonsWithoutAction > 0) {
      console.log('\n⚠️ BOUTONS SANS ACTION:');
      report.results.forEach(r => {
        const buttonsWithoutAction = r.buttons.filter(b => !b.hasAction && !b.hasHref);
        if (buttonsWithoutAction.length > 0) {
          console.log(`   • ${r.page} (${r.path}):`);
          buttonsWithoutAction.forEach(b => {
            console.log(`      - "${b.text}" (${b.type})`);
          });
        }
      });
    }

    console.log('\n');
  }

  /**
   * Teste une page spécifique par son path
   */
  async testSinglePage(path: string): Promise<TestResult | null> {
    const route = ROUTES_TO_TEST.find(r => r.path === path);
    if (!route) {
      console.error(`❌ Page non trouvée: ${path}`);
      return null;
    }

    this.startConsoleCapture();
    const result = await this.testPage(route);
    this.stopConsoleCapture();

    return result;
  }

  /**
   * Récupère l'historique des rapports de test
   */
  async getTestHistory(limit: number = 10): Promise<TestReport[]> {
    try {
      const { data, error } = await supabase
        .from('test_reports')
        .select('*')
        .order('start_time', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('❌ Erreur récupération historique:', error);
        return [];
      }

      return (data || []).map(d => ({
        runId: d.run_id,
        startTime: new Date(d.start_time),
        endTime: new Date(d.end_time),
        totalPages: d.total_pages,
        totalErrors: d.total_errors,
        totalWarnings: d.total_warnings,
        totalButtonsWithoutAction: d.total_buttons_without_action,
        results: d.results as TestResult[],
        summary: d.summary as TestSummary,
      }));
    } catch (error) {
      console.error('❌ Erreur récupération historique:', error);
      return [];
    }
  }
}

// Export singleton
export const autoTestService = new AutoTestService();
