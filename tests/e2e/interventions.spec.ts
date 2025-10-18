import { test, expect } from '@playwright/test';

/**
 * Tests E2E SUPERIA - Gestion des interventions (CRUD)
 */

test.describe('Intervention Management (CRUD) Flows', () => {

  // Pré-condition: Se connecter avant chaque test de gestion des interventions
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('input[name="email"]');
    await page.fill('input[name="email"]', 'test@example.com'); // Remplacez par un email de test valide
    await page.fill('input[name="password"]', 'password123'); // Remplacez par un mot de passe de test valide
    await page.click('button[type="submit"]');
    await page.waitForURL('/dashboard'); // Assurez-vous que la redirection est correcte
  });

  test('should allow a user to create a new intervention', async ({ page }) => {
    await page.goto('/interventions'); // Naviguer vers la page de gestion des interventions

    // Cliquer sur le bouton "Ajouter une intervention"
    await page.click('button:has-text("Ajouter une intervention")'); // Remplacez par le sélecteur réel

    // Remplir le formulaire de création d'intervention
    await page.fill('input[name="title"]', 'Nouvelle Intervention');
    await page.fill('textarea[name="description"]', 'Description de la nouvelle intervention.');
    await page.fill('input[name="clientName"]', 'Nouveau Client'); // Assurez-vous que ce client existe
    await page.click('button[type="submit"]:has-text("Enregistrer")'); // Remplacez par le sélecteur réel

    // Vérifier que l'intervention a été créée et est visible dans la liste
    await expect(page.locator('text=Nouvelle Intervention')).toBeVisible();
    console.log('✅ New intervention created successfully');
  });

  test('should allow a user to view intervention details', async ({ page }) => {
    await page.goto('/interventions');

    // Cliquer sur une intervention dans la liste pour voir ses détails
    await page.click('text=Nouvelle Intervention'); // Cliquer sur l'intervention créée précédemment ou une existante

    // Vérifier que les détails de l'intervention sont affichés
    await expect(page.locator('text=Détails de l\'intervention')).toBeVisible();
    await expect(page.locator('input[name="title"][value="Nouvelle Intervention"]')).toBeVisible();
    console.log('✅ Intervention details viewed successfully');
  });

  test('should allow a user to update an existing intervention', async ({ page }) => {
    await page.goto('/interventions');

    // Cliquer sur une intervention pour l'éditer
    await page.click('text=Nouvelle Intervention');
    await page.click('button:has-text("Modifier")'); // Remplacez par le sélecteur réel du bouton d'édition

    // Modifier un champ
    await page.fill('textarea[name="description"]', 'Description de l\'intervention mise à jour.');
    await page.click('button[type="submit"]:has-text("Sauvegarder")'); // Remplacez par le sélecteur réel

    // Vérifier que la modification a été enregistrée
    await expect(page.locator('text=Intervention mise à jour')).toBeVisible(); // Message de confirmation
    await page.goto('/interventions'); // Revenir à la liste pour vérifier
    await page.click('text=Nouvelle Intervention');
    await expect(page.locator('text=Description de l\'intervention mise à jour.')).toBeVisible();
    console.log('✅ Intervention updated successfully');
  });

  test('should allow a user to delete an existing intervention', async ({ page }) => {
    await page.goto('/interventions');

    // Cliquer sur une intervention pour la supprimer
    await page.click('text=Nouvelle Intervention');
    await page.click('button:has-text("Supprimer")'); // Remplacez par le sélecteur réel du bouton de suppression

    // Confirmer la suppression (si une boîte de dialogue de confirmation apparaît)
    page.on('dialog', async dialog => {
      expect(dialog.message()).toContain('Voulez-vous vraiment supprimer cette intervention ?'); // Message de confirmation
      await dialog.accept();
    });

    // Vérifier que l'intervention n'est plus dans la liste
    await expect(page.locator('text=Nouvelle Intervention')).not.toBeVisible();
    console.log('✅ Intervention deleted successfully');
  });

});
