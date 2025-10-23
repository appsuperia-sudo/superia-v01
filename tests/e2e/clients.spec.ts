import { test, expect } from '@playwright/test';

/**
 * Tests E2E SUPERIA - Gestion des clients (CRUD)
 */

test.describe('Client Management (CRUD) Flows', () => {

  // Pré-condition: Se connecter avant chaque test de gestion des clients
  test.beforeEach(async ({ page }) => {
            await page.goto('/');
            await page.waitForSelector('input[name="email"]', { timeout: 60000 });
            await page.fill('input[name="email"]', 'test@example.com'); // Remplacez par un email de test valide
            await page.fill('input[name="password"]', 'password123'); // Remplacez par un mot de passe de test valide
    await page.click('button[type="submit"]');
    await page.waitForURL('/dashboard'); // Assurez-vous que la redirection est correcte
  });

  test('should allow a user to create a new client', async ({ page }) => {
    await page.goto('/clients'); // Naviguer vers la page de gestion des clients

    // Cliquer sur le bouton "Ajouter un client"
    await page.click('button:has-text("Ajouter un client")'); // Remplacez par le sélecteur réel

    // Remplir le formulaire de création de client
    await page.fill('input[name="firstName"]', 'Nouveau');
    await page.fill('input[name="lastName"]', 'Client');
    await page.fill('input[name="email"]', 'nouveau.client@example.com');
    await page.fill('input[name="phone"]', '0601020304');
    await page.click('button[type="submit"]:has-text("Enregistrer")'); // Remplacez par le sélecteur réel

    // Vérifier que le client a été créé et est visible dans la liste
    await expect(page.locator('text=Nouveau Client')).toBeVisible();
    console.log('✅ New client created successfully');
  });

  test('should allow a user to view client details', async ({ page }) => {
    // Supposons qu'un client existe déjà ou est créé dans un beforeEach/fixture
    await page.goto('/clients');

    // Cliquer sur un client dans la liste pour voir ses détails
    await page.click('text=Nouveau Client'); // Cliquer sur le client créé précédemment ou un client existant

    // Vérifier que les détails du client sont affichés
    await expect(page.locator('text=Détails du client')).toBeVisible();
    await expect(page.locator('input[name="firstName"][value="Nouveau"]')).toBeVisible();
    console.log('✅ Client details viewed successfully');
  });

  test('should allow a user to update an existing client', async ({ page }) => {
    await page.goto('/clients');

    // Cliquer sur un client pour l'éditer
    await page.click('text=Nouveau Client');
    await page.click('button:has-text("Modifier")'); // Remplacez par le sélecteur réel du bouton d'édition

    // Modifier un champ
    await page.fill('input[name="phone"]', '0711223344');
    await page.click('button[type="submit"]:has-text("Sauvegarder")'); // Remplacez par le sélecteur réel

    // Vérifier que la modification a été enregistrée
    await expect(page.locator('text=Client mis à jour')).toBeVisible(); // Message de confirmation
    await page.goto('/clients'); // Revenir à la liste pour vérifier
    await page.click('text=Nouveau Client');
    await expect(page.locator('input[name="phone"][value="0711223344"]')).toBeVisible();
    console.log('✅ Client updated successfully');
  });

  test('should allow a user to delete an existing client', async ({ page }) => {
    await page.goto('/clients');

    // Cliquer sur un client pour le supprimer
    await page.click('text=Nouveau Client');
    await page.click('button:has-text("Supprimer")'); // Remplacez par le sélecteur réel du bouton de suppression

    // Confirmer la suppression (si une boîte de dialogue de confirmation apparaît)
    page.on('dialog', async dialog => {
      expect(dialog.message()).toContain('Voulez-vous vraiment supprimer ce client ?'); // Message de confirmation
      await dialog.accept();
    });

    // Vérifier que le client n'est plus dans la liste
    await expect(page.locator('text=Nouveau Client')).not.toBeVisible();
    console.log('✅ Client deleted successfully');
  });

});
