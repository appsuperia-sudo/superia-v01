# 📦 Import Stock Réel - Guide Complet

## 📋 Vue d'ensemble

Ce dossier contient les fichiers nécessaires pour importer votre stock réel dans Superia.

**Stock total**: 243 pièces | **12 références** | **Valeur**: 680€

---

## 📁 Fichiers créés

### 1. `STOCK-IMPORT.md`
Documentation complète avec:
- Tableau récapitulatif des pièces
- Calculs des prix moyens pondérés
- Statistiques globales
- Alertes stock faible

### 2. `stock-data.json`
Données structurées prêtes à importer:
```json
{
  "pieces": [...],  // 12 références
  "stats": {...}    // Statistiques
}
```

### 3. `import-stock.js`
Script Node.js pour import automatique dans Supabase

### 4. `stock-import.sql`
Script SQL brut pour import direct en base

---

## 🚀 Méthodes d'import

### Méthode 1: Interface Superia (Recommandée)
1. Connexion à Superia
2. Menu **Stock** → **Ajouter pièce**
3. Saisir les données depuis `STOCK-IMPORT.md`

### Méthode 2: Import JSON via script
```bash
# Installation dépendances (si besoin)
npm install @supabase/supabase-js

# Configuration variables env
export VITE_SUPABASE_URL="votre_url"
export VITE_SUPABASE_ANON_KEY="votre_clé"

# Exécution import
node import-stock.js
```

### Méthode 3: SQL direct (Supabase Dashboard)
1. Ouvrir Supabase Dashboard
2. SQL Editor → New Query
3. Copier contenu de `stock-import.sql`
4. Run

---

## 📊 Analyse Stock Importé

### Répartition par catégorie
- **Composants COM2000**: 7 réf (177 pcs) - Pièces électroniques
- **Éclairage**: 2 réf (50 pcs) - Ampoules T5/LED
- **Consommables**: 5 réf (16 pcs) - Fournitures atelier

### Top 3 valeur stock
1. **@ 2000 Delphi**: 257,76€ (24 pcs × 10,74€)
2. **Poussoir DAV**: 250€ (50 pcs × 5€)
3. **@ DAV**: 197,40€ (21 pcs × 9,40€)

### Marge théorique totale
- **Achat**: 680,42€
- **Vente**: 1 452,50€
- **Marge**: +772,08€ (+113%)

---

## ⚠️ Alertes Stock Faible

À commander URGENT:
1. ❌ **Scotch marron**: 2/5 pcs
2. ⚠️ **Scotch carton**: 1/3 pcs
3. ⚠️ **Bombe nettoyant**: 1/2 pcs
4. ⚠️ **Scotch transparent**: 5/5 pcs (seuil critique)

---

## 📝 Notes importantes

### @ 2000 Delphi
- **24 pcs actuels** (dont 5 en attente réception)
- Commande du 05/10/2025 à réceptionner
- Vérifier livraison fournisseur

### Prix calculés
Tous les prix moyens sont **pondérés** par quantité:
- Nappe Delphi: 1,10€/pc (3 achats)
- @ DAV: 9,40€/pc (8 achats)
- @ 2000 Delphi: 10,74€/pc (3 achats)

### Prix de vente
Marge moyenne appliquée: **~100-150%**
- Ajuster selon marché/concurrence
- Composants complexes: marge haute
- Consommables: marge standard

---

## ✅ Checklist après import

- [ ] Vérifier import des 12 références
- [ ] Contrôler quantités (243 pcs total)
- [ ] Valider prix achat/vente
- [ ] Configurer alertes automatiques stock min
- [ ] Réceptionner @ 2000 Delphi (5 pcs)
- [ ] Commander consommables (scotchs + bombe)
- [ ] Vérifier emplacements physiques (A1-C5)

---

## 📞 Support

Questions sur l'import?
- Consulter `STOCK-IMPORT.md` pour détails
- Vérifier `stock-data.json` pour données brutes
- Utiliser `import-stock.js` pour auto-import

**Données mises à jour**: Juin 2024
**Source**: Stock physique Électro Services 35
