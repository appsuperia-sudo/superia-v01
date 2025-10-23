import { test, expect } from '@playwright/test';

/**
 * Tests E2E SUPERIA - Gestion du stock (avec nouvelle UI accordéon)
 */

test.describe('Stock Management Flows (Accordion UI)', () => {

  // Pré-condition: Se connecter avant chaque test de gestion du stock
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('input[name="email"]');
    await page.fill('input[name="email"]', 'test@example.com'); // Remplacez par un email de test valide
    await page.fill('input[name="password"]', 'password123'); // Remplacez par un mot de passe de test valide
    await page.click('button[type="submit"]');
    await page.waitForURL('/dashboard'); // Assurez-vous que la redirection est correcte
  });

  test('should display stock categories in an accordion UI', async ({ page }) => {
    await page.goto('/stock'); // Naviguer vers la page de gestion du stock

    // Vérifier que l'UI accordéon est présente
    await expect(page.locator('.accordion-item')).toHaveCount(3); // Exemple: 3 catégories de stock
    await expect(page.locator('text=Pièces détachées')).toBeVisible();
    await expect(page.locator('text=Consommables')).toBeVisible();
    await expect(page.locator('text=Outils')).toBeVisible();

    console.log('✅ Stock categories displayed in accordion UI');
  });

  test('should allow expanding and collapsing accordion sections', async ({ page }) => {
    await page.goto('/stock');

    // Cliquer pour développer la première section (ex: Pièces détachées)
    await page.click('text=Pièces détachées');
    await expect(page.locator('text=Nom de la pièce')).toBeVisible(); // Vérifier un élément à l'intérieur de la section développée

    // Cliquer à nouveau pour réduire la section
    await page.click('text=Pièces détachées');
    await expect(page.locator('text=Nom de la pièce')).not.toBeVisible(); // Vérifier que l'élément est masqué

    console.log('✅ Accordion sections expand and collapse correctly');
  });

  test('should allow adding a new stock item', async ({ page }) => {
    await page.goto('/stock');

    // Développer une section pour ajouter un article
    await page.click('text=Pièces détachées');
    await page.click('button:has-text("Ajouter un article de stock")'); // Remplacez par le sélecteur réel

    // Remplir le formulaire d'ajout d'article
    await page.fill('input[name="itemName"]', 'Nouvelle Pièce');
    await page.fill('input[name="itemQuantity"]', '10');
    await page.fill('input[name="itemPrice"]', '25.50');
    await page.selectOption('select[name="itemCategory"]', 'Pièces détachées'); // Sélectionner la catégorie
    await page.click('button[type="submit"]:has-text("Enregistrer")');

    // Vérifier que le nouvel article est visible dans la liste
    await expect(page.locator('text=Nouvelle Pièce')).toBeVisible();
    console.log('✅ New stock item added successfully');
  });

  test('should allow updating an existing stock item', async ({ page }) => {
    await page.goto('/stock');

    // Développer la section et cliquer sur un article pour l'éditer
    await page.click('text=Pièces détachées');
    await page.click('text=Nouvelle Pièce'); // Cliquer sur l'article créé précédemment
    await page.click('button:has-text("Modifier l\'article")');

    // Modifier la quantité
    await page.fill('input[name="itemQuantity"]', '15');
    await page.click('button[type="submit"]:has-text("Sauvegarder")');

    // Vérifier que la modification est visible
    await expect(page.locator('text=Quantité: 15')).toBeVisible(); // Assurez-vous que la quantité est affichée
    console.log('✅ Stock item updated successfully');
  });

  test('should allow deleting a stock item', async ({ page }) => {
    await page.goto('/stock');

    // Développer la section et cliquer sur un article pour le supprimer
    await page.click('text=Pièces détachées');
    await page.click('text=Nouvelle Pièce');
    await page.click('button:has-text("Supprimer l\'article")');

    // Confirmer la suppression
    page.on('dialog', async dialog => {
      expect(dialog.message()).toContain('Voulez-vous vraiment supprimer cet article ?');
      await dialog.accept();
    });

    // Vérifier que l'article n'est plus visible
    await expect(page.locator('text=Nouvelle Pièce')).not.toBeVisible();
    console.log('✅ Stock item deleted successfully');
  });

});
