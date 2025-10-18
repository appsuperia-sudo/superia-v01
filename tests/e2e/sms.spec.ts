import { test, expect } from '@playwright/test';

/**
 * Tests E2E SUPERIA - Envoi de SMS (sélection client + envoi)
 */

test.describe('SMS Sending Flows (Client Selection + Send)', () => {

  // Pré-condition: Se connecter avant chaque test d'envoi de SMS
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('input[name="email"]');
    await page.fill('input[name="email"]', 'test@example.com'); // Remplacez par un email de test valide
    await page.fill('input[name="password"]', 'password123'); // Remplacez par un mot de passe de test valide
    await page.click('button[type="submit"]');
    await page.waitForURL('/dashboard'); // Assurez-vous que la redirection est correcte
  });

  test('should allow a user to select a client for SMS', async ({ page }) => {
    await page.goto('/sms/send'); // Naviguer vers la page d'envoi de SMS

    // Sélectionner un client (assumons un champ de sélection ou de recherche)
    await page.fill('input[placeholder="Rechercher un client"]', 'Nouveau Client'); // Remplacez par le sélecteur réel
    await page.click('text=Nouveau Client'); // Cliquer sur le client dans les résultats

    // Vérifier que le client sélectionné est affiché
    await expect(page.locator('text=Client sélectionné: Nouveau Client')).toBeVisible();
    console.log('✅ Client selected for SMS successfully');
  });

  test('should allow a user to compose and send an SMS', async ({ page }) => {
    await page.goto('/sms/send');

    // Sélectionner un client
    await page.fill('input[placeholder="Rechercher un client"]', 'Nouveau Client');
    await page.click('text=Nouveau Client');

    // Remplir le champ du message SMS
    await page.fill('textarea[name="smsMessage"]', 'Bonjour Nouveau Client, voici un message de test.');

    // Cliquer sur le bouton "Envoyer SMS"
    await page.click('button:has-text("Envoyer SMS")'); // Remplacez par le sélecteur réel

    // Vérifier qu'un message de succès s'affiche
    await expect(page.locator('text=SMS envoyé avec succès')).toBeVisible();
    // Optionnel: Vérifier que le message apparaît dans une liste de messages envoyés
    // await expect(page.locator('text=Bonjour Nouveau Client, voici un message de test.')).toBeVisible();
    console.log('✅ SMS composed and sent successfully');
  });

  test('should display validation errors for empty SMS message', async ({ page }) => {
    await page.goto('/sms/send');

    // Sélectionner un client
    await page.fill('input[placeholder="Rechercher un client"]', 'Nouveau Client');
    await page.click('text=Nouveau Client');

    // Tenter d'envoyer un SMS vide
    await page.click('button:has-text("Envoyer SMS")');

    // Vérifier que des messages d'erreur de validation s'affichent
    await expect(page.locator('text=Le message SMS ne peut pas être vide')).toBeVisible();
    console.log('✅ Validation errors displayed for empty SMS message');
  });

});
