# 🧪 Guide Tests Automatiques Superia

## 🎯 Objectif

Système de tests automatiques qui **lance les tests tout seul** après chaque gros changement.

---

## 🚀 Utilisation (pour Claude Code)

### Tests basiques (sans logs Android)

```bash
npm run test:auto
```

### Tests avec capture logs Android (RECOMMANDÉ)

```bash
npm run test:auto -- --capture-logs
# ou
npm run test:auto -- -l
```

### Tests avec corrections automatiques (ULTRA MODE)

```bash
npm run test:auto -- --capture-logs --auto-fix
# ou
npm run test:auto -- -l -f
```

**Le script va** :
1. ✅ Démarrer serveur dev automatiquement
2. ✅ Attendre que le serveur soit prêt
3. ✅ Lancer tous les tests Playwright
4. ✅ Vérifier toutes les pages
5. ✅ Détecter boutons sans action
6. ✅ Capturer erreurs console
7. 📱 **[NOUVEAU]** Capturer logs Android en temps réel (si -l)
8. 🔍 **[NOUVEAU]** Analyser erreurs détectées (API, React, etc.)
9. 🔧 **[NOUVEAU]** Appliquer fixes automatiques (si -f)
10. ✅ Générer rapports (console + JSON)
11. ✅ Arrêter serveur automatiquement

**Résultat** : Rapport console + `.auto-test-report.json` + `.auto-test-fixes.json`

---

## 📋 Ce qui est testé automatiquement

### 1. **Pages accessibles** (21 routes)
- Login
- Dashboard
- Clients, Stock, Réparations, Factures
- SMS, Planning, Annonces
- Analytics, Statistiques
- Assistant Vocal, Churn Prevention
- Tests Auto, Debug, Settings
- **Toutes** les autres pages

### 2. **Erreurs critiques**
- ❌ Erreurs React (crashes)
- ❌ Erreurs console (console.error)
- ❌ Erreurs de navigation
- ❌ Redirections inattendues

### 3. **Boutons sans action**
- 🔘 Détecte boutons sans `onclick`
- 🔘 Détecte liens sans `href`
- 🔘 Warning si > 10 boutons morts

### 4. **Accessibilité basique**
- 🖼️ Images sans `alt`
- 🏷️ Boutons sans label
- ⚠️ Warnings (non bloquants)

### 5. **Performance**
- ⏱️ Temps de chargement page
- ⚠️ Warning si > 5s en dev

---

## 📊 Exemples de Résultats

### ✅ Succès total
```
================================================================================
🧪 EXÉCUTION DES TESTS
================================================================================

   ✅ Page Login accessible
   ✅ Dashboard OK
   ✅ Clients OK
   ✅ Stock OK
   ...
   ℹ️ Boutons sans action: 2
   ✅ 15 liens de navigation trouvés
   ℹ️ Temps de chargement: 2341ms
   ✅ Performance excellente

================================================================================
📊 RÉSUMÉ DES TESTS
================================================================================

✅ TOUS LES TESTS SONT PASSÉS

   • Toutes les pages accessibles
   • Aucun bouton sans action détecté
   • Aucune erreur console
   • Accessibilité OK

================================================================================
```

### ⚠️ Warnings détectés
```
   ⚠️ Factures: 3 console errors
   ⚠️ Bouton sans action: "Enregistrer brouillon"
   ⚠️ Trop d'images sans alt (12)
   ⚠️ Performance à améliorer (6234ms)

================================================================================
📊 RÉSUMÉ DES TESTS
================================================================================

❌ CERTAINS TESTS ONT ÉCHOUÉ

   Consultez les détails ci-dessus
```

---

## 🔧 Configuration

### Fichiers du système

1. **`scripts/auto-test.js`**
   - Script principal Node.js
   - Démarre serveur dev
   - Lance Playwright
   - Génère rapport

2. **`playwright.auto-test.config.ts`**
   - Config Playwright pour tests auto
   - 1 worker, pas de retry
   - Reporter simple

3. **`tests/auto/app.auto.test.ts`**
   - Tests Playwright
   - Vérifie toutes les pages
   - Détecte erreurs et boutons morts

4. **`package.json`**
   - Script `npm run test:auto`

---

## 🎯 Quand lancer les tests automatiques ?

### Pour Claude Code

Lancer après :
- ✅ **Création nouvelle feature** majeure
- ✅ **Refactoring** important
- ✅ **Fix bugs critiques**
- ✅ **Modification composants globaux** (Layout, Navigation)
- ✅ **Ajout/modification routes**
- ✅ **Avant chaque commit** important

**Ne PAS lancer après** :
- ❌ Petits changements CSS
- ❌ Typos, comments
- ❌ Modifications README

### Commande

```bash
# Après un gros changement
npm run test:auto

# Si tests OK → commit
git add .
git commit -m "feat: nouvelle feature"

# Si tests KO → corriger puis relancer
```

---

## 📝 Rapport HTML

Après chaque exécution, un rapport HTML est généré :

```
test-results/auto/index.html
```

**Contenu** :
- Screenshots des échecs
- Traces d'exécution
- Détails par test
- Temps d'exécution

**Ouvrir** :
```bash
npx playwright show-report test-results/auto
```

---

## 🐛 Troubleshooting

### Le serveur ne démarre pas
**Erreur** : `Timeout: Serveur dev non démarré après 60s`

**Solutions** :
1. Vérifier que port 5173 est libre : `lsof -i :5173`
2. Tuer processus : `kill -9 $(lsof -t -i:5173)`
3. Relancer : `npm run test:auto`

### Tests échouent alors que app fonctionne
**Cause** : Tests trop stricts ou timing

**Solutions** :
1. Augmenter timeouts dans `playwright.auto-test.config.ts`
2. Ajuster sélecteurs dans `tests/auto/app.auto.test.ts`
3. Vérifier logs dans `test-results/auto/`

### Trop de faux positifs (boutons sans action)
**Cause** : Composants avec handlers implicites

**Solutions** :
1. Ajouter `data-testid` aux composants
2. Ajuster seuil dans test : `expect(buttonsWithoutAction).toBeLessThan(20);`

---

## 🎯 Intégration Future (optionnel)

### CI/CD automatique
```yaml
# .github/workflows/test.yml
name: Tests Auto
on: [push]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
      - run: npm install
      - run: npm run test:auto
```

### Pre-commit hook
```bash
# .git/hooks/pre-commit
#!/bin/bash
npm run test:auto || exit 1
```

### Post-build automatique
```json
{
  "scripts": {
    "build:test": "npm run build && npm run test:auto"
  }
}
```

---

## ✨ Résumé

**Commande magique** : `npm run test:auto`

**Ce qui se passe** :
1. 🚀 Démarre serveur dev
2. ⏳ Attend stabilisation
3. 🧪 Lance tous les tests
4. 📊 Génère rapport
5. 🛑 Arrête serveur
6. ✅ Affiche résumé

**Temps** : ~1-2 min pour tout tester

**Résultat** : Confiance totale avant commit ! 🎉
