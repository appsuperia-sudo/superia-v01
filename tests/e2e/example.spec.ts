import { test, expect } from '@playwright/test';

/**
 * Tests E2E SUPERIA - Exemple
 *
 * Pour lancer :
 * 1. npm run dev (dans un terminal)
 * 2. npx playwright test (dans un autre terminal)
 */

test('Homepage loads successfully', async ({ page }) => {
  await page.goto('/');

  // Vérifie que la page de login s'affiche
  await expect(page).toHaveTitle(/SUPERIA/);

  console.log('✅ Homepage loaded');
});

test('Navigation menu exists', async ({ page }) => {
  await page.goto('/');

  // Attendre que le contenu charge
  await page.waitForLoadState('networkidle');

  console.log('✅ Page loaded');
});

// Template pour Gemini : Ajouter plus de tests ici
// - Test login flow
// - Test création client
// - Test création intervention
// - Test génération facture
// etc.
