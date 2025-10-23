import { test, expect } from '@playwright/test';

/**
 * Tests E2E SUPERIA - Gestion du planning (nouvelle modale RDV)
 */

test.describe('Planning Management Flows (New RDV Modal)', () => {

  // Pré-condition: Se connecter avant chaque test de gestion du planning
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('input[name="email"]');
    await page.fill('input[name="email"]', 'test@example.com'); // Remplacez par un email de test valide
    await page.fill('input[name="password"]', 'password123'); // Remplacez par un mot de passe de test valide
    await page.click('button[type="submit"]');
    await page.waitForURL('/dashboard'); // Assurez-vous que la redirection est correcte
  });

  test('should allow a user to open the new RDV modal', async ({ page }) => {
    await page.goto('/planning'); // Naviguer vers la page de planning

    // Cliquer sur un bouton ou un élément pour ouvrir la modale de nouveau RDV
    await page.click('button:has-text("Ajouter un RDV")'); // Remplacez par le sélecteur réel

    // Vérifier que la modale est visible
    await expect(page.locator('h2:has-text("Nouveau Rendez-vous")')).toBeVisible();
    console.log('✅ New RDV modal opened successfully');
  });

  test('should allow a user to create a new appointment via the RDV modal', async ({ page }) => {
    await page.goto('/planning');

    // Ouvrir la modale
    await page.click('button:has-text("Ajouter un RDV")');

    // Remplir les champs du formulaire de RDV
    await page.fill('input[name="title"]', 'Rendez-vous Client A');
    await page.fill('input[name="clientName"]', 'Nouveau Client'); // Assurez-vous que ce client existe
    await page.fill('input[name="date"]', '2025-12-25'); // Exemple de date
    await page.fill('input[name="time"]', '10:00'); // Exemple d'heure
    await page.fill('textarea[name="notes"]', 'Notes pour le rendez-vous.');

    // Cliquer sur le bouton "Enregistrer" dans la modale
    await page.click('button[type="submit"]:has-text("Enregistrer le RDV")'); // Remplacez par le sélecteur réel

    // Vérifier que la modale se ferme et que le nouveau RDV apparaît dans le calendrier/liste
    await expect(page.locator('h2:has-text("Nouveau Rendez-vous")')).not.toBeVisible(); // Modale fermée
    await expect(page.locator('text=Rendez-vous Client A')).toBeVisible(); // RDV visible dans le planning
    console.log('✅ New appointment created successfully via RDV modal');
  });

  test('should display validation errors for incomplete RDV data', async ({ page }) => {
    await page.goto('/planning');

    // Ouvrir la modale
    await page.click('button:has-text("Ajouter un RDV")');

    // Tenter d'enregistrer sans remplir les champs obligatoires
    await page.click('button[type="submit"]:has-text("Enregistrer le RDV")');

    // Vérifier que des messages d'erreur de validation s'affichent
    await expect(page.locator('text=Le titre est requis')).toBeVisible();
    await expect(page.locator('text=Le client est requis')).toBeVisible();
    console.log('✅ Validation errors displayed for incomplete RDV data');
  });

});
