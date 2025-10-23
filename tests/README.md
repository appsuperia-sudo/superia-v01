# 🧪 Tests E2E Playwright - Superia V1.1.43

Tests end-to-end automatisés pour l'application Superia avec Playwright.

## 📋 Prérequis

1. **Utilisateur de test en base de données**

Les tests utilisent un utilisateur de test. Créez-le dans votre base Supabase :

```sql
-- Insérer un utilisateur de test (via Supabase Dashboard > Authentication > Users)
-- Email: test@superia.com
-- Password: TestPassword123!
```

Ou modifiez les credentials dans `tests/e2e/helpers/test-data.ts` :

```typescript
export const TEST_USER = {
  email: 'votre-email-test@example.com',
  password: 'VotreMotDePasse123!',
  nom: 'Test',
  prenom: 'User'
};
```

2. **Installation des dépendances**

```bash
npm install
npx playwright install chromium
```

## 🚀 Lancer les tests

### Tous les tests

```bash
npm run test:e2e
# ou
npx playwright test
```

### Un fichier spécifique

```bash
npx playwright test login.spec.ts
npx playwright test clients.spec.ts
```

### Mode UI (interactif)

```bash
npx playwright test --ui
```

### Mode debug

```bash
npx playwright test --debug
```

### Mode headed (voir le navigateur)

```bash
npx playwright test --headed
```

## 📁 Structure

```
tests/
├── e2e/
│   ├── helpers/
│   │   ├── test-data.ts    # Données de test et sélecteurs
│   │   └── auth.ts          # Helpers auth (login, logout)
│   ├── login.spec.ts        # Tests authentification ✅
│   ├── clients.spec.ts      # Tests gestion clients
│   ├── stock.spec.ts        # Tests gestion stock
│   ├── factures.spec.ts     # Tests gestion factures
│   ├── planning.spec.ts     # Tests planning
│   ├── sms.spec.ts          # Tests SMS
│   └── interventions.spec.ts # Tests interventions
└── README.md
```

## 🔧 Configuration

### Playwright Config (`playwright.config.ts`)

- **baseURL**: `http://localhost:5173`
- **timeout**: 60s par test
- **retries**: 0 (local), 2 (CI)
- **webServer**: Démarre automatiquement `npm run dev`

### Helpers

**auth.ts** - Fonctions réutilisables :
- `login(page, email?, password?)` - Connexion
- `logout(page)` - Déconnexion
- `expectAuthenticated(page)` - Vérifier authentifié
- `expectNotAuthenticated(page)` - Vérifier non authentifié

**test-data.ts** - Données et sélecteurs :
- `TEST_USER` - Credentials utilisateur test
- `INVALID_USER` - Credentials invalides
- `TEST_CLIENT` - Données client test
- `TEST_PIECE` - Données pièce test
- `SELECTORS` - Sélecteurs CSS réutilisables

## ✅ Tests Login (login.spec.ts)

Tests implémentés :

1. ✅ **Login page display** - Vérifie affichage formulaire
2. ✅ **Successful login** - Connexion valide
3. ✅ **Invalid credentials** - Erreur identifiants invalides
4. ✅ **Logout** - Déconnexion
5. ✅ **Session persistence** - Session persiste après reload
6. ✅ **Protected route redirect** - Redirection login si non auth

## 📊 Rapports

### HTML Report

Généré automatiquement après les tests :

```bash
npx playwright show-report
```

### Screenshots

Captures automatiques en cas d'échec dans :
- `test-results/`

### Traces

Traces Playwright en cas d'échec (retry) :
- `test-results/*.zip`

Visualiser :

```bash
npx playwright show-trace test-results/trace.zip
```

## 🐛 Troubleshooting

### Timeout errors

Si les tests timeout :

1. Vérifier que le serveur dev démarre :
```bash
npm run dev
```

2. Vérifier que l'app est accessible :
```bash
curl http://localhost:5173
```

3. Augmenter les timeouts dans `playwright.config.ts`

### Credentials invalides

Si le test login échoue :

1. Vérifier que l'utilisateur existe en base
2. Vérifier les credentials dans `test-data.ts`
3. Tester manuellement la connexion dans l'app

### Sélecteurs invalides

Si les sélecteurs ne fonctionnent pas :

1. Utiliser Playwright Inspector :
```bash
npx playwright test --debug
```

2. Mettre à jour les sélecteurs dans `test-data.ts`

### Port déjà utilisé

Si le port 5173 est déjà utilisé :

```bash
# Tuer le processus
lsof -ti:5173 | xargs kill -9

# Ou changer le port dans playwright.config.ts
```

## 📝 Écrire de nouveaux tests

### Template de base

```typescript
import { test, expect } from '@playwright/test';
import { login } from './helpers/auth';
import { SELECTORS } from './helpers/test-data';

test.describe('Feature Name', () => {

  test.beforeEach(async ({ page }) => {
    // Setup : connexion si nécessaire
    await login(page);
    await page.goto('/ma-page');
  });

  test('should do something', async ({ page }) => {
    console.log('📋 Test: Description');

    // Actions
    await page.click(SELECTORS.clients.addButton);
    await page.fill('input[name="nom"]', 'Test');

    // Assertions
    await expect(page.locator('.success-message')).toBeVisible();

    console.log('✅ Test passed');
  });

});
```

### Bonnes pratiques

1. **Utiliser les helpers** - Réutiliser `login()`, `logout()`
2. **Sélecteurs constants** - Centraliser dans `test-data.ts`
3. **Logs explicites** - `console.log()` pour traçabilité
4. **Attentes explicites** - Utiliser `waitFor*()` au lieu de `waitForTimeout()`
5. **Tests isolés** - Chaque test doit être indépendant
6. **Cleanup** - Nettoyer les données créées en test

## 🔄 CI/CD

Configuration pour GitHub Actions :

```yaml
- name: Install dependencies
  run: npm ci

- name: Install Playwright
  run: npx playwright install --with-deps

- name: Run Playwright tests
  run: npx playwright test

- name: Upload test results
  if: always()
  uses: actions/upload-artifact@v3
  with:
    name: playwright-report
    path: playwright-report/
```

## 📚 Documentation

- [Playwright Docs](https://playwright.dev/)
- [Best Practices](https://playwright.dev/docs/best-practices)
- [API Reference](https://playwright.dev/docs/api/class-playwright)

---

**🤖 Tests E2E configurés par Claude Code - MODE ULTRA GOD**
**✅ Helpers créés pour réutilisabilité maximale**
