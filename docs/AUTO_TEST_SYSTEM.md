# Système de Tests Automatiques Superia

## 📋 Vue d'ensemble

Système complet de tests automatiques avec :
- Tests Playwright de toutes les pages
- Capture automatique des logs Android (Mi 15)
- Analyse intelligente des erreurs
- Corrections automatiques des problèmes détectés

## 🚀 Utilisation

### Tests basiques (sans logs Android)
```bash
npm run test:auto
```

### Tests avec capture logs Android
```bash
npm run test:auto -- --capture-logs
# ou
npm run test:auto -- -l
```

### Tests avec capture logs + fixes automatiques
```bash
npm run test:auto -- --capture-logs --auto-fix
# ou
npm run test:auto -- -l -f
```

## 📁 Architecture

```
scripts/
├── auto-test.js              # Script principal orchestration
└── utils/
    ├── logParser.js          # Parser logs Android
    ├── adbLogger.js          # Capture logs via adb
    └── autoFixer.js          # Système corrections auto

tests/
└── auto/
    └── app.auto.test.ts      # Tests Playwright

playwright.auto-test.config.ts # Config Playwright
```

## 🔍 Fonctionnalités

### 1. Tests Playwright

Tests automatiques de 21 routes :
- ✅ Chargement sans erreur
- ✅ Pas de redirection login
- ✅ Boutons avec action
- ✅ Navigation fonctionnelle
- ✅ Accessibilité basique
- ✅ Performance acceptable

### 2. Capture Logs Android

Capture en temps réel via `adb logcat` :
- Tags: `Superia`, `chromium`, `Console`, `capacitor`, `ReactNativeJS`
- Filtres: Errors (E), Warnings (W), Info (I)
- Durée: 90 secondes (pendant les tests)
- Nettoyage automatique avant capture

### 3. Analyse Erreurs

Parser intelligent qui détecte :

#### Types d'erreurs
- `API_ERROR` - Erreurs API (Perplexity, Supabase, etc.)
- `REACT_ERROR` - Erreurs composants React
- `CONSOLE_ERROR` - Erreurs console JavaScript
- `SERVICE_WORKER` - Erreurs Service Worker
- `ACCESSIBILITY` - Warnings accessibilité
- `NETWORK` - Erreurs réseau
- `PERMISSION` - Erreurs permissions Android
- `DATABASE` - Erreurs base de données
- `UNKNOWN` - Erreurs non classifiées

#### Niveaux de sévérité
- `CRITICAL` - Bloque l'application
- `HIGH` - Fonctionnalité cassée
- `MEDIUM` - Dégradation UX
- `LOW` - Warning mineur
- `INFO` - Information

### 4. Corrections Automatiques

Fixes implémentés :

#### FIX_PERPLEXITY_MODEL
**Problème** : Modèle Perplexity invalide `sonar-large-online`
**Solution** : Remplacement automatique par `sonar-pro`
**Fichiers** :
- `src/lib/perplexity.ts`
- `src/lib/perplexityClient.ts`
- `src/components/AIAssistant.tsx`
- `src/services/perplexityService.ts`

#### FIX_SERVICE_WORKER_CACHE
**Problème** : Service Worker ne peut pas cacher les requêtes POST
**Solution** : Ajout check `event.request.method !== 'GET'`
**Fichiers** :
- `public/sw.js`
- `public/service-worker.js`

#### ADD_ACCESSIBILITY_DESCRIPTION
**Problème** : `DialogContent` sans `aria-describedby`
**Solution** : Ajout automatique de l'attribut
**Fichiers** : Tous les `*.tsx` avec `DialogContent`

## 📊 Rapports

### Rapport console

Affiché à la fin des tests :
```
📊 RÉSUMÉ FINAL
================================================================================

🧪 Tests Playwright:
   ✅ TOUS LES TESTS SONT PASSÉS
   • Toutes les pages accessibles
   • Aucun bouton sans action détecté
   • Aucune erreur console
   • Accessibilité OK

📱 Logs Android:
   ⚠️ 3 erreur(s) détectée(s):
      • Critique: 0
      • Haute: 2
      • Moyenne: 1
      • Basse: 0
      • Auto-fixables: 2

🔧 Fixes Automatiques:
   ✅ 2 fix(es) appliqué(s) avec succès
```

### Rapport JSON complet

Fichier : `.auto-test-report.json`
```json
{
  "timestamp": "2025-01-25T10:30:00.000Z",
  "testsPassed": true,
  "androidLogs": {
    "success": true,
    "errorsCount": 3,
    "report": {
      "total": 3,
      "critical": 0,
      "high": 2,
      "medium": 1,
      "low": 0,
      "byType": [...],
      "autoFixable": 2
    }
  },
  "fixes": {
    "total": 2,
    "applied": 2,
    "failed": 0,
    "results": [...]
  }
}
```

### Rapport fixes

Fichier : `.auto-test-fixes.json`
```json
{
  "timestamp": "2025-01-25T10:30:00.000Z",
  "summary": {
    "total": 2,
    "applied": 2,
    "failed": 0
  },
  "fixes": [
    {
      "action": "FIX_PERPLEXITY_MODEL",
      "description": "Remplacer le modèle Perplexity par un modèle valide",
      "success": true,
      "filesModified": 2,
      "message": "Modèle Perplexity mis à jour vers sonar-pro"
    }
  ]
}
```

## 🔧 Configuration

### Prérequis

#### Device Android connecté (pour capture logs)
```bash
# Vérifier device connecté
adb devices

# Doit afficher :
# List of devices attached
# 9438c942	device
```

#### Variables d'environnement
```bash
export ANDROID_HOME=~/Android/Sdk
export PATH=$PATH:$ANDROID_HOME/platform-tools
```

### Playwright

Config : `playwright.auto-test.config.ts`
```typescript
export default defineConfig({
  testDir: './tests/auto',
  workers: 1,           // Tests séquentiels
  retries: 0,           // Pas de retry
  use: {
    baseURL: 'http://localhost:5173',
    headless: true,     // Sans UI
    screenshot: 'only-on-failure',
    video: 'retain-on-failure'
  }
});
```

## 🛠️ Développement

### Ajouter un nouveau type d'erreur

**1. Dans `logParser.js`**
```javascript
export const ERROR_TYPES = {
  // ... existants
  NEW_ERROR_TYPE: 'new_error_type'
};

function analyzeLogEntry(parsed) {
  // ... existing checks

  if (messageLower.includes('new_pattern')) {
    return {
      type: ERROR_TYPES.NEW_ERROR_TYPE,
      severity: SEVERITY.HIGH,
      timestamp,
      tag,
      message,
      suggestion: getNewErrorSuggestion(message)
    };
  }
}
```

**2. Créer fonction suggestion**
```javascript
function getNewErrorSuggestion(message) {
  return {
    action: 'FIX_NEW_ERROR',
    description: 'Description du fix',
    files: ['file1.ts', 'file2.tsx'],
    autoFixable: true,
    changes: [...]
  };
}
```

### Ajouter un nouveau fix automatique

**Dans `autoFixer.js`**
```javascript
export async function applyAutoFix(suggestion) {
  switch (suggestion.action) {
    // ... existing cases

    case 'FIX_NEW_ERROR':
      return await fixNewError(suggestion);
  }
}

async function fixNewError(suggestion) {
  console.log('   🔍 Application fix NEW_ERROR...');

  // 1. Trouver fichiers concernés
  // 2. Lire contenu
  // 3. Appliquer modifications
  // 4. Écrire fichiers

  return {
    success: true,
    filesModified: [...],
    message: 'Fix appliqué avec succès'
  };
}
```

## 📈 Workflow Recommandé

### Après chaque grosse modification

1. **Build APK**
   ```bash
   npm run build:apk
   ```

2. **Install Mi 15**
   ```bash
   adb install -r android/app/build/outputs/apk/debug/app-debug.apk
   ```

3. **Tests automatiques complets**
   ```bash
   npm run test:auto -- -l -f
   ```

4. **Vérifier rapports**
   - Console output
   - `.auto-test-report.json`
   - `.auto-test-fixes.json`

5. **Commit si OK**
   ```bash
   git add .
   git commit -m "feat: description

   Tests automatiques: ✅ PASS
   Logs Android: ✅ 0 erreurs
   Fixes auto: N/A

   🤖 Generated with Claude Code
   Co-Authored-By: Claude <noreply@anthropic.com>"
   ```

## 🐛 Troubleshooting

### Device non détecté

```bash
# Redémarrer serveur adb
adb kill-server
adb start-server
adb devices
```

### Playwright timeout

Augmenter timeout dans `playwright.auto-test.config.ts` :
```typescript
use: {
  timeout: 60000  // 60 secondes
}
```

### Tests échouent en local

Vérifier :
- Serveur dev sur port 5173
- Base de données accessible
- Variables d'environnement `.env`
- Authentification Supabase

### Fixes auto ne s'appliquent pas

Vérifier :
- Patterns de recherche corrects
- Permissions écriture fichiers
- Syntaxe modifications correcte

## 🔒 Sécurité

### Fixes automatiques

⚠️ **IMPORTANT** : Les fixes auto modifient le code source.

**Toujours** :
- Revoir les modifications appliquées
- Tester après fixes auto
- Commit séparé pour fixes auto
- Backup avant fixes critiques

**Jamais** :
- Fix auto sur code production direct
- Fix auto sans review si critique
- Fix auto sur fichiers config sensibles

## 📚 Ressources

- [Playwright Docs](https://playwright.dev)
- [ADB Commands](https://developer.android.com/tools/adb)
- [Logcat Format](https://developer.android.com/tools/logcat)

## 🎯 Roadmap

### Prochaines améliorations

- [ ] Tests visuels (screenshot diff)
- [ ] Tests performance (metrics)
- [ ] Tests accessibilité WCAG complets
- [ ] Intégration CI/CD GitHub Actions
- [ ] Notifications Slack/Discord résultats
- [ ] Dashboard web résultats historiques
- [ ] Machine Learning suggestions fixes
- [ ] Tests E2E complets workflows utilisateur

---

**Version** : 1.0.0
**Dernière mise à jour** : 2025-01-25
**Auteur** : Claude Code (MODE GOD)
