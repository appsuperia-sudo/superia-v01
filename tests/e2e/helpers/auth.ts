/**
 * 🔐 AUTH HELPERS - Playwright E2E
 *
 * Fonctions réutilisables pour l'authentification dans les tests
 */

import { Page, expect } from '@playwright/test';
import { TEST_USER, SELECTORS, TIMEOUTS } from './test-data';

/**
 * Se connecter avec les credentials de test
 */
export async function login(page: Page, email = TEST_USER.email, password = TEST_USER.password) {
  console.log('[Auth] Login attempt:', email);

  // Aller à la page de login
  await page.goto('/');

  // Attendre que la page de login soit chargée
  await page.waitForSelector(SELECTORS.login.emailInput, { timeout: TIMEOUTS.navigation });

  // Remplir les champs
  await page.fill(SELECTORS.login.emailInput, email);
  await page.fill(SELECTORS.login.passwordInput, password);

  // Soumettre le formulaire
  await page.click(SELECTORS.login.submitButton);

  // Attendre la redirection vers le dashboard
  await page.waitForURL(/\/dashboard/, { timeout: TIMEOUTS.login });

  console.log('[Auth] ✅ Login successful');
}

/**
 * Se déconnecter
 */
export async function logout(page: Page) {
  console.log('[Auth] Logout attempt');

  // Chercher le bouton de déconnexion (peut être dans un menu)
  const logoutButton = page.locator(SELECTORS.dashboard.logoutButton).first();

  // Attendre que le bouton soit visible (peut nécessiter d'ouvrir un menu)
  if (await logoutButton.isVisible({ timeout: 2000 }).catch(() => false)) {
    await logoutButton.click();
  } else {
    // Essayer de trouver un menu utilisateur à ouvrir
    const userMenu = page.locator('[aria-label*="menu"], [aria-label*="profil"]').first();
    if (await userMenu.isVisible({ timeout: 2000 }).catch(() => false)) {
      await userMenu.click();
      await page.waitForTimeout(500);
      await logoutButton.click();
    } else {
      console.warn('[Auth] ⚠️ Logout button not found, skipping');
      return;
    }
  }

  // Attendre la redirection vers la page de login
  await page.waitForURL(/\/$/, { timeout: TIMEOUTS.navigation });

  console.log('[Auth] ✅ Logout successful');
}

/**
 * Vérifier que l'utilisateur est authentifié
 */
export async function expectAuthenticated(page: Page) {
  await expect(page).toHaveURL(/\/dashboard/);
  console.log('[Auth] ✅ User is authenticated');
}

/**
 * Vérifier que l'utilisateur n'est pas authentifié
 */
export async function expectNotAuthenticated(page: Page) {
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator(SELECTORS.login.loginTitle)).toBeVisible();
  console.log('[Auth] ✅ User is not authenticated');
}
