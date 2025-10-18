import { test, expect } from '@playwright/test';

/**
 * Tests E2E SUPERIA - Génération de factures
 */

test.describe('Invoice Generation Flows', () => {

  // Pré-condition: Se connecter avant chaque test de génération de factures
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('input[name="email"]');
    await page.fill('input[name="email"]', 'test@example.com'); // Remplacez par un email de test valide
    await page.fill('input[name="password"]', 'password123'); // Remplacez par un mot de passe de test valide
    await page.click('button[type="submit"]');
    await page.waitForURL('/dashboard'); // Assurez-vous que la redirection est correcte
  });

  test('should allow a user to generate a new invoice', async ({ page }) => {
    await page.goto('/factures/generer'); // Naviguer vers la page de génération de factures

    // Sélectionner un client (assumons un champ de sélection ou de recherche)
    await page.fill('input[placeholder="Rechercher un client"]', 'Nouveau Client'); // Remplacez par le sélecteur réel
    await page.click('text=Nouveau Client'); // Cliquer sur le client dans les résultats

    // Ajouter un article à la facture
    await page.click('button:has-text("Ajouter un article")'); // Remplacez par le sélecteur réel
    await page.fill('input[name="itemDescription"]', 'Service de réparation');
    await page.fill('input[name="itemQuantity"]', '1');
    await page.fill('input[name="itemPrice"]', '150.00');
    await page.click('button:has-text("Confirmer l\'article")'); // Remplacez par le sélecteur réel

    // Cliquer sur le bouton "Générer la facture"
    await page.click('button:has-text("Générer la facture")'); // Remplacez par le sélecteur réel

    // Vérifier qu\'un message de succès s\'affiche et/ou qu\'un lien de téléchargement apparaît
    await expect(page.locator('text=Facture générée avec succès')).toBeVisible();
    await expect(page.locator('a:has-text("Télécharger la facture")')).toBeVisible();
    console.log('✅ Invoice generated successfully');
  });

  test('should display validation errors for incomplete invoice data', async ({ page }) => {
    await page.goto('/factures/generer'); // Naviguer vers la page de génération de factures

    // Tenter de générer une facture sans sélectionner de client ni ajouter d\'articles
    await page.click('button:has-text("Générer la facture")'); // Remplacez par le sélecteur réel

    // Vérifier que des messages d\'erreur de validation s\'affichent
    await expect(page.locator('text=Veuillez sélectionner un client')).toBeVisible();
    await expect(page.locator('text=Veuillez ajouter au moins un article')).toBeVisible();
    console.log('✅ Validation errors displayed for incomplete invoice data');
  });

});
