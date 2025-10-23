/**
 * 🧪 TESTS E2E - Login & Logout
 *
 * Tests des flux d'authentification de l'application Superia
 */

import { test, expect } from '@playwright/test';
import { login, logout, expectAuthenticated, expectNotAuthenticated } from './helpers/auth';
import { TEST_USER, INVALID_USER, SELECTORS } from './helpers/test-data';

test.describe('Authentication Flows', () => {

  test.beforeEach(async ({ page }) => {
    // S'assurer que la page de login est accessible
    await page.goto('/');
  });

  test('should display login page correctly', async ({ page }) => {
    console.log('📋 Test: Login page display');

    // Vérifier que les éléments du formulaire sont présents
    await expect(page.locator(SELECTORS.login.emailInput)).toBeVisible();
    await expect(page.locator(SELECTORS.login.passwordInput)).toBeVisible();
    await expect(page.locator(SELECTORS.login.submitButton)).toBeVisible();

    console.log('✅ Login page displays correctly');
  });

  test('should login successfully with valid credentials', async ({ page }) => {
    console.log('📋 Test: Successful login');

    await login(page, TEST_USER.email, TEST_USER.password);

    // Vérifier que nous sommes sur le dashboard
    await expectAuthenticated(page);

    // Vérifier qu'un élément du dashboard est visible
    await expect(page.locator(SELECTORS.dashboard.welcomeMessage)).toBeVisible({ timeout: 10000 });

    console.log('✅ Login successful');
  });

  test('should display error with invalid credentials', async ({ page }) => {
    console.log('📋 Test: Invalid login credentials');

    // Remplir avec des identifiants invalides
    await page.fill(SELECTORS.login.emailInput, INVALID_USER.email);
    await page.fill(SELECTORS.login.passwordInput, INVALID_USER.password);

    // Soumettre
    await page.click(SELECTORS.login.submitButton);

    // Attendre un peu pour voir si une erreur apparaît
    await page.waitForTimeout(2000);

    // Vérifier qu'on est toujours sur la page de login (pas de redirection)
    await expect(page).toHaveURL(/\/$/);

    // Vérifier qu'un message d'erreur ou un toast est affiché
    // (peut varier selon l'implémentation - toast, alert, message inline)
    const errorVisible = await page.locator(SELECTORS.login.errorMessage).isVisible().catch(() => false);
    const toastVisible = await page.locator('[data-sonner-toast]').isVisible().catch(() => false);

    expect(errorVisible || toastVisible).toBe(true);

    console.log('✅ Invalid credentials error displayed');
  });

  test('should logout successfully', async ({ page }) => {
    console.log('📋 Test: Successful logout');

    // Se connecter d'abord
    await login(page);

    // Attendre que le dashboard soit chargé
    await page.waitForTimeout(1000);

    // Se déconnecter
    await logout(page);

    // Vérifier qu'on est de retour sur la page de login
    await expectNotAuthenticated(page);

    console.log('✅ Logout successful');
  });

  test('should persist session on page reload', async ({ page }) => {
    console.log('📋 Test: Session persistence');

    // Se connecter
    await login(page);
    await expectAuthenticated(page);

    // Recharger la page
    await page.reload();

    // Attendre le rechargement
    await page.waitForLoadState('networkidle');

    // Vérifier qu'on est toujours authentifié
    await expectAuthenticated(page);

    console.log('✅ Session persisted after reload');
  });

  test('should redirect to login when accessing protected route without auth', async ({ page }) => {
    console.log('📋 Test: Protected route redirect');

    // Essayer d'accéder directement à une page protégée
    await page.goto('/clients');

    // Devrait rediriger vers login
    await page.waitForURL(/\/$/);
    await expectNotAuthenticated(page);

    console.log('✅ Redirected to login for protected route');
  });

});
