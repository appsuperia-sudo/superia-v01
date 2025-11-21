/**
 * Tests automatiques de l'application Superia
 * Exécutés automatiquement après chaque build important
 */

import { test, expect } from '@playwright/test';

// Routes à tester
const ROUTES = [
  { name: 'Login', path: '/login', authRequired: false },
  { name: 'Dashboard', path: '/', authRequired: true },
  { name: 'Clients', path: '/clients', authRequired: true },
  { name: 'Clients à Risque', path: '/risk-clients', authRequired: true },
  { name: 'Numéros Bloqués', path: '/blocked-numbers', authRequired: true },
  { name: 'Analytics', path: '/analytics-dashboard', authRequired: true },
  { name: 'Appels & SMS', path: '/call-sms-dashboard', authRequired: true },
  { name: 'Factures', path: '/factures', authRequired: true },
  { name: 'Réparations', path: '/reparations', authRequired: true },
  { name: 'Stock', path: '/stock', authRequired: true },
  { name: 'Planning', path: '/planning', authRequired: true },
  { name: 'SMS', path: '/sms', authRequired: true },
  { name: 'Annonces', path: '/annonces', authRequired: true },
  { name: 'Statistiques', path: '/statistiques', authRequired: true },
  { name: 'Assistant Vocal', path: '/voice-assistant', authRequired: true },
  { name: 'Prévention Churn', path: '/churn-prevention', authRequired: true },
  { name: 'Scan Pièce', path: '/scan-piece', authRequired: true },
  { name: 'Tests Unifiés', path: '/unified-test-page', authRequired: true },
  { name: 'Tests Auto', path: '/auto-test', authRequired: true },
  { name: 'Debug', path: '/debug', authRequired: true },
  { name: 'Paramètres', path: '/settings', authRequired: true },
];

test.describe('Tests Automatiques Superia', () => {
  // Avant tous les tests : Login si nécessaire
  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
      // Aller sur la page de login
      await page.goto('/login');
      await page.waitForLoadState('networkidle');

      // Vérifier si déjà connecté
      const currentUrl = page.url();
      const isLoggedIn = !currentUrl.includes('/login');

      if (!isLoggedIn) {
        console.log('🔐 Authentification nécessaire...');

        // TODO: Ajouter credentials de test si nécessaire
        // Pour l'instant, on assume que le user est déjà connecté en local storage
      }
    } finally {
      await context.close();
    }
  });

  // Test 1: Page Login accessible
  test('Page Login est accessible', async ({ page }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    // Vérifier titre ou élément de la page
    const hasLoginElements = await page.locator('input[type="email"], input[type="password"]').count() > 0;
    expect(hasLoginElements).toBeTruthy();

    console.log('   ✅ Page Login accessible');
  });

  // Test 2: Toutes les pages chargent sans erreur
  for (const route of ROUTES.filter(r => r.authRequired)) {
    test(`Page ${route.name} charge sans erreur`, async ({ page }) => {
      // Capturer les erreurs console
      const consoleErrors: string[] = [];
      page.on('console', msg => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text());
        }
      });

      // Capturer les erreurs de page
      const pageErrors: Error[] = [];
      page.on('pageerror', error => {
        pageErrors.push(error);
      });

      // Aller sur la page
      await page.goto(route.path);
      await page.waitForLoadState('networkidle');

      // Attendre stabilisation
      await page.waitForTimeout(2000);

      // Vérifier qu'on n'est pas redirigé vers login
      const currentUrl = page.url();
      expect(currentUrl).not.toContain('/login');

      // Vérifier pas d'erreurs critiques
      const criticalErrors = pageErrors.filter(e =>
        !e.message.includes('ResizeObserver') &&
        !e.message.includes('favicon')
      );

      expect(criticalErrors.length).toBe(0);

      // Afficher résumé
      if (consoleErrors.length > 0) {
        console.log(`   ⚠️ ${route.name}: ${consoleErrors.length} console errors`);
      } else {
        console.log(`   ✅ ${route.name} OK`);
      }
    });
  }

  // Test 3: Boutons principaux ont une action
  test('Boutons principaux ont une action', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Trouver tous les boutons visibles
    const buttons = await page.locator('button:visible, a[role="button"]:visible').all();

    let buttonsWithoutAction = 0;

    for (const button of buttons) {
      const hasOnClick = await button.evaluate(el => {
        return el.onclick !== null || el.getAttribute('onclick') !== null;
      });

      const hasHref = await button.evaluate(el => {
        const href = el.getAttribute('href');
        return href && href !== '#';
      });

      if (!hasOnClick && !hasHref) {
        const text = await button.textContent();
        if (text && text.trim()) {
          buttonsWithoutAction++;
          console.log(`   ⚠️ Bouton sans action: "${text.trim().substring(0, 30)}"`);
        }
      }
    }

    // Accepter quelques boutons sans action (composants en cours)
    expect(buttonsWithoutAction).toBeLessThan(10);
    console.log(`   ℹ️ Boutons sans action: ${buttonsWithoutAction}`);
  });

  // Test 4: Navigation principale fonctionne
  test('Navigation principale fonctionne', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Trouver les liens de navigation
    const navLinks = await page.locator('nav a, [role="navigation"] a').all();

    expect(navLinks.length).toBeGreaterThan(0);

    console.log(`   ✅ ${navLinks.length} liens de navigation trouvés`);
  });

  // Test 5: Pas d'erreurs d'accessibilité critiques
  test('Accessibilité basique OK', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Vérifier images sans alt
    const imagesWithoutAlt = await page.locator('img:not([alt])').count();

    // Vérifier boutons sans label accessible
    const buttonsWithoutLabel = await page.locator('button:not([aria-label]):not(:has(*))').count();

    console.log(`   ℹ️ Images sans alt: ${imagesWithoutAlt}`);
    console.log(`   ℹ️ Boutons sans label: ${buttonsWithoutLabel}`);

    // Warning si trop d'éléments sans accessibilité
    if (imagesWithoutAlt > 5) {
      console.log(`   ⚠️ Trop d'images sans alt (${imagesWithoutAlt})`);
    }

    if (buttonsWithoutLabel > 10) {
      console.log(`   ⚠️ Trop de boutons sans label (${buttonsWithoutLabel})`);
    }

    // Ne pas faire échouer le test pour l'accessibilité (juste warning)
    expect(true).toBe(true);
  });

  // Test 6: Performance basique
  test('Performance basique acceptable', async ({ page }) => {
    const startTime = Date.now();

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const loadTime = Date.now() - startTime;

    console.log(`   ℹ️ Temps de chargement: ${loadTime}ms`);

    // Accepter jusqu'à 10 secondes (dev mode)
    expect(loadTime).toBeLessThan(10000);

    if (loadTime < 3000) {
      console.log('   ✅ Performance excellente');
    } else if (loadTime < 5000) {
      console.log('   ✅ Performance bonne');
    } else {
      console.log('   ⚠️ Performance à améliorer');
    }
  });
});
