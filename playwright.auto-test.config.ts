/**
 * Configuration Playwright pour tests automatiques
 * Utilisé par scripts/auto-test.js
 */

import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/auto',
  testMatch: '**/*.auto.test.ts',

  // Timeout
  timeout: 60000,
  expect: {
    timeout: 10000,
  },

  // Pas de retry en mode auto
  fullyParallel: false,
  forbidOnly: false,
  retries: 0,
  workers: 1,

  // Reporter simple pour CI/auto
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report/auto', open: 'never' }],
  ],

  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  // Projet de test
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  // Serveur dev (déjà démarré par auto-test.js)
  webServer: undefined,
});
