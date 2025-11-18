import { test, expect } from '@playwright/test';

/**
 * Tests E2E SUPERIA - Gestion des Factures
 */

test.describe('Factures Management', () => {

  // Pré-condition: Se connecter avant chaque test
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('input[name="email"]');
    await page.fill('input[name="email"]', 'test@example.com');
    await page.fill('input[name="password"]', 'password123');
    await page.click('button[type="submit"]');
    await page.waitForURL('/dashboard');
  });

  test('should allow a user to export an invoice as PDF', async ({ page }) => {
    await page.goto('/factures');

    // Attendre que la liste des factures soit chargée
    await page.waitForSelector('text=Exporter PDF');

    // Cliquer sur le bouton "Exporter PDF" de la première facture de la liste
    await page.locator('button:has-text("Exporter PDF")').first().click();

    // Vérifier que le message de succès (toast) s'affiche
    await expect(page.locator('text=✅ PDF généré avec succès !')).toBeVisible();
    
    console.log('✅ PDF export test passed successfully');
  });

});