import { test, expect } from '@playwright/test';

/**
 * Tests E2E SUPERIA - Flux de connexion et déconnexion
 */

test.describe('Login and Logout Flows', () => {

  test('should allow a user to log in successfully', async ({ page }) => {
    await page.goto('/');

    // Attendre que la page de login soit visible
    await page.waitForSelector('input[name="email"]');

    // Remplir les champs de connexion
    await page.fill('input[name="email"]', 'test@example.com'); // Remplacez par un email de test valide
    await page.fill('input[name="password"]', 'password123'); // Remplacez par un mot de passe de test valide

    // Cliquer sur le bouton de connexion
    await page.click('button[type="submit"]');

    // Vérifier que la connexion a réussi (par exemple, redirection vers le tableau de bord)
    await page.waitForURL('/dashboard'); // Remplacez par l'URL du tableau de bord après connexion
    await expect(page).toHaveURL(/dashboard/);
    await expect(page.locator('text=Bienvenue')).toBeVisible(); // Vérifier un élément visible après connexion

    console.log('✅ User logged in successfully');
  });

  test('should display an error for invalid login credentials', async ({ page }) => {
    await page.goto('/');

    // Attendre que la page de login soit visible
    await page.waitForSelector('input[name="email"]');

    // Remplir les champs avec des identifiants invalides
    await page.fill('input[name="email"]', 'invalid@example.com');
    await page.fill('input[name="password"]', 'wrongpassword');

    // Cliquer sur le bouton de connexion
    await page.click('button[type="submit"]');

    // Vérifier qu'un message d'erreur s'affiche
    await expect(page.locator('text=Identifiants invalides')).toBeVisible(); // Remplacez par le message d'erreur réel

    console.log('✅ Invalid login error displayed');
  });

  test('should allow a user to log out successfully', async ({ page }) => {
    // Pré-condition: l'utilisateur doit être connecté
    await page.goto('/');
    await page.waitForSelector('input[name="email"]');
    await page.fill('input[name="email"]', 'test@example.com'); // Remplacez par un email de test valide
    await page.fill('input[name="password"]', 'password123'); // Remplacez par un mot de passe de test valide
    await page.click('button[type="submit"]');
    await page.waitForURL('/dashboard');
    await expect(page).toHaveURL(/dashboard/);

    // Cliquer sur le bouton ou le lien de déconnexion
    // Ceci est un exemple, le sélecteur peut varier (ex: un bouton dans un menu utilisateur)
    await page.click('button[aria-label="Déconnexion"]'); // Remplacez par le sélecteur réel du bouton de déconnexion

    // Vérifier que la déconnexion a réussi (par exemple, redirection vers la page de login)
    await page.waitForURL('/'); // Remplacez par l'URL de la page de login après déconnexion
    await expect(page).toHaveURL('/');
    await expect(page.locator('text=Connectez-vous')).toBeVisible(); // Vérifier un élément visible sur la page de login

    console.log('✅ User logged out successfully');
  });

});
