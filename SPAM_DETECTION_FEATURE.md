# 🚫 DÉTECTION SPAM AUTOMATIQUE + SIGNALEMENT

**Date:** 2025-10-08
**Migration:** 013_spam_detection_signalement.sql
**Status:** ✅ Ajouté au script EXECUTE_ALL_MIGRATIONS_FIXED.sql

---

## 🎯 FONCTIONNALITÉ

Système **intelligent** de détection et signalement spam avec :
- ✅ **Détection automatique IA** dans transcriptions d'appels
- ✅ **Signalement manuel** par utilisateur
- ✅ **40+ mots-clés** spam (panneaux solaires, isolation, assurance, etc.)
- ✅ **Blocage automatique** après 3 signalements
- ✅ **Liste noire partagée**
- ✅ **Proposition automatique** de signalement en fin d'appel
- ✅ **Statistiques** spam par type

---

## 🎭 SCÉNARIO UTILISATEUR

### Cas 1: Détection automatique

1. **Appel reçu** - "Bonjour, je vous propose panneaux solaires gratuits..."
2. **Fin appel** - Transcription envoyée à l'IA
3. **IA analyse** - Détecte mots-clés: "panneaux solaires", "gratuit"
4. **Score calculé** - Confiance: 100% (spam certain)
5. **Popup affichée** - "🚨 Spam détecté automatiquement - Voulez-vous signaler ?"
6. **Utilisateur confirme** - Clic sur "Signaler"
7. **Numéro marqué spam** - Ajouté à la liste noire

### Cas 2: Signalement manuel

1. **Appel reçu** - Démarchage téléphonique non détecté auto
2. **Fin appel** - Aucune alerte automatique
3. **Utilisateur clique** - Bouton "🚫 Signaler spam" sur la carte appel
4. **Dialog s'ouvre** - Sélection type spam (panneaux solaires, assurance, etc.)
5. **Notes ajoutées** - (optionnel) "Démarchage insistant"
6. **Confirmation** - Numéro marqué spam + compteur +1

### Cas 3: Blocage automatique

1. **Premier signalement** - Numéro marqué spam (compteur: 1)
2. **Deuxième signalement** - Compteur: 2
3. **Troisième signalement** - 🚫 **BLOCAGE AUTOMATIQUE**
4. **Appels futurs** - Rejetés automatiquement ou affichés avec alerte rouge

---

## 📊 TABLES CRÉÉES

### 1. `spam_signalements`

Historique complet de tous les signalements spam.

| Colonne | Type | Description | Exemple |
|---------|------|-------------|---------|
| id | UUID | ID unique | uuid |
| telephone | VARCHAR(20) | Numéro signalé | '0601020304' |
| signalement_source | VARCHAR(20) | Source | 'auto_ia', 'manuel_utilisateur' |
| spam_type | VARCHAR(50) | Type détecté | 'panneaux_solaires', 'assurance' |
| confidence_score | INTEGER | Confiance IA (0-100%) | 95 |
| keywords_detected | TEXT[] | Mots-clés trouvés | ['panneaux solaires', 'gratuit'] |
| transcription_excerpt | TEXT | Extrait transcription | "...panneaux solaires gratuits..." |
| call_recording_id | UUID | ID appel source | uuid |
| statut | VARCHAR(20) | Statut | 'actif', 'verifie', 'bloque', 'faux_positif' |
| notes | TEXT | Notes utilisateur | "Démarchage insistant" |
| nb_signalements | INTEGER | Nombre signalements | 3 |
| derniere_activite | TIMESTAMPTZ | Dernier appel | 2025-10-08 14:30 |

**Index:**
- `idx_spam_signalements_telephone` - Sur numéro
- `idx_spam_signalements_type` - Sur type
- `idx_spam_signalements_statut` - Sur statut
- `idx_spam_signalements_source` - Sur source

---

### 2. `spam_keywords`

Base de mots-clés spam (extensible).

| Colonne | Type | Description | Exemple |
|---------|------|-------------|---------|
| id | UUID | ID unique | uuid |
| keyword | VARCHAR(200) | Mot-clé ou expression | 'panneaux solaires' |
| categorie | VARCHAR(50) | Catégorie | 'panneaux_solaires' |
| score_importance | INTEGER | Importance (1-10) | 10 |
| is_regex | BOOLEAN | Est regex ? | false |
| actif | BOOLEAN | Actif ? | true |
| nb_detections | INTEGER | Fois détecté | 142 |

**40+ mots-clés intégrés:**

#### Panneaux solaires (10 mots-clés)
- "panneau solaire" (score 10)
- "panneaux solaires" (score 10)
- "photovoltaïque" (score 10)
- "énergie solaire" (score 9)
- "installation solaire" (score 9)
- "centrale solaire" (score 8)
- "autoconsommation" (score 8)

#### Énergie / Économies (6 mots-clés)
- "économie énergie" (score 9)
- "prime énergie" (score 9)
- "rénovation énergétique" (score 8)
- "isolation gratuite" (score 10)
- "pompe à chaleur" (score 8)

#### Rénovation (5 mots-clés)
- "rénovation gratuite" (score 10)
- "travaux gratuits" (score 10)
- "subvention rénovation" (score 8)
- "aide état" (score 7)
- "ma prime rénov" (score 9)

#### Assurance (4 mots-clés)
- "assurance vie" (score 8)
- "mutuelle santé" (score 8)
- "complémentaire santé" (score 8)

#### Crédit / Finance (4 mots-clés)
- "rachat crédit" (score 9)
- "crédit gratuit" (score 10)
- "taux exceptionnel" (score 8)

#### Marketing agressif (7 mots-clés)
- "offre exceptionnelle" (score 9)
- "offre limitée" (score 9)
- "dernière chance" (score 10)
- "gratuit" (score 8)
- "ne payez rien" (score 10)
- "100% gratuit" (score 10)
- "sans engagement" (score 7)

#### Autre (4 mots-clés)
- "sondage" (score 8)
- "enquête satisfaction" (score 8)
- "gagnant" (score 9)
- "tirage au sort" (score 9)

---

## 📊 COLONNES AJOUTÉES

### Table `call_recordings` (5 colonnes)

| Colonne | Type | Description | Exemple |
|---------|------|-------------|---------|
| spam_detected | BOOLEAN | Spam détecté par IA ? | true |
| spam_type | VARCHAR(50) | Type spam | 'panneaux_solaires' |
| spam_confidence | INTEGER | Confiance IA (0-100%) | 95 |
| spam_keywords | TEXT[] | Mots-clés trouvés | ['panneaux solaires'] |
| spam_signale_par_user | BOOLEAN | Signalé manuellement ? | true |

### Table `clients` (5 colonnes)

| Colonne | Type | Description | Exemple |
|---------|------|-------------|---------|
| est_spam | BOOLEAN | Est un spammeur ? | true |
| spam_nb_signalements | INTEGER | Nombre signalements | 3 |
| spam_type | VARCHAR(50) | Type spam | 'panneaux_solaires' |
| spam_bloque | BOOLEAN | Bloqué ? | true |
| spam_date_blocage | TIMESTAMPTZ | Date blocage | 2025-10-08 14:30 |

**Index:**
- `idx_clients_est_spam` - Sur est_spam = TRUE
- `idx_clients_spam_bloque` - Sur spam_bloque = TRUE

---

## ⚙️ FONCTIONS CRÉÉES

### 1. `detect_spam_in_transcription(transcription)`

Analyse une transcription et détecte si c'est du spam.

**Retourne:**
- `is_spam` (BOOLEAN) - Est spam ?
- `spam_type` (VARCHAR) - Type dominant
- `confidence` (INTEGER) - Confiance 0-100%
- `keywords_found` (TEXT[]) - Mots-clés détectés

**Algorithme:**

```
Pour chaque mot-clé actif:
  Si présent dans transcription:
    total_score += score_importance
    keywords_found[] += mot-clé

Calcul confiance:
  - Score >= 15 → 100% (spam certain)
  - Score 10-14 → 80-99% (très probable)
  - Score 5-9 → 50-79% (probable)
  - Score 3-4 → 30-49% (douteux)
  - Score < 3 → 0-29% (peu probable)

is_spam = TRUE si score >= 5
```

**Exemple:**

```sql
SELECT * FROM detect_spam_in_transcription(
  'Bonjour, je vous propose une installation de panneaux solaires gratuite avec la prime énergie.'
);

-- Retourne:
-- is_spam: TRUE
-- spam_type: 'panneaux_solaires'
-- confidence: 100
-- keywords_found: ['panneaux solaires', 'gratuit', 'prime énergie']
```

---

### 2. `signaler_spam(...)`

Signale un numéro comme spam (auto ou manuel).

**Paramètres:**
- `p_telephone` - Numéro à signaler
- `p_source` - 'auto_ia' ou 'manuel_utilisateur'
- `p_spam_type` - Type spam
- `p_confidence` - Confiance 0-100%
- `p_keywords` - Mots-clés détectés
- `p_transcription` - Transcription (extrait)
- `p_call_id` - ID appel source
- `p_notes` - Notes utilisateur

**Retourne:** UUID du signalement

**Comportement:**

1. **Si déjà signalé** - Incrémente compteur `nb_signalements`
2. **Sinon** - Crée nouveau signalement
3. **Mise à jour client:**
   - `est_spam = TRUE`
   - `spam_nb_signalements += 1`
   - **Si >= 3 signalements** → `spam_bloque = TRUE` (blocage auto)

**Exemple:**

```sql
-- Signalement automatique
SELECT signaler_spam(
  '0601020304',
  'auto_ia',
  'panneaux_solaires',
  95,
  ARRAY['panneaux solaires', 'gratuit'],
  'Bonjour, je vous propose...',
  'uuid-appel',
  'Détection automatique IA'
);

-- Signalement manuel
SELECT signaler_spam(
  '0601020304',
  'manuel_utilisateur',
  'assurance',
  100,
  NULL,
  NULL,
  NULL,
  'Démarchage insistant mutuelle santé'
);
```

---

### 3. `debloquer_numero(telephone)`

Débloque un numéro (faux positif).

**Comportement:**
1. Débloque dans `clients` (`spam_bloque = FALSE`)
2. Marque signalement comme `faux_positif`

**Exemple:**

```sql
SELECT debloquer_numero('0601020304');
-- Retourne: TRUE
```

---

## 🔄 TRIGGER AUTOMATIQUE

### `trigger_auto_detect_spam`

**Déclenché:** `BEFORE INSERT OR UPDATE OF transcription ON call_recordings`

**Fonctionnement:**

1. **Si transcription existe** (> 20 caractères)
2. **Et pas déjà détecté** (`spam_detected != TRUE`)
3. **Analyse transcription** avec `detect_spam_in_transcription()`
4. **Si spam détecté** (score >= 5):
   - Remplit colonnes `spam_detected`, `spam_type`, `spam_confidence`, `spam_keywords`
   - Appelle `signaler_spam()` automatiquement
   - Log dans console

**Log exemple:**

```
🚨 SPAM AUTO-DÉTECTÉ: 0601020304 - Type: panneaux_solaires - Confiance: 100% - Mots-clés: panneaux solaires, gratuit, prime énergie
```

---

## 📈 VUES STATISTIQUES

### 1. `spam_liste_noire`

Liste complète des numéros spam actifs.

```sql
SELECT * FROM spam_liste_noire
ORDER BY nb_signalements DESC;

-- Colonnes:
-- telephone, spam_type, confidence_score, nb_signalements,
-- signalement_source, statut, derniere_activite, keywords_detected,
-- nom, prenom, display_name, spam_bloque
```

---

### 2. `stats_spam_by_type`

Statistiques par type de spam.

```sql
SELECT * FROM stats_spam_by_type;

-- Résultat exemple:
-- spam_type            | total_signalements | numeros_uniques | avg_confidence | total_appels_spam | dernier_appel
-- panneaux_solaires    | 142                | 85              | 92.5           | 256               | 2025-10-08 14:30
-- assurance            | 68                 | 42              | 87.3           | 112               | 2025-10-08 12:15
-- energie              | 54                 | 38              | 89.1           | 98                | 2025-10-08 10:05
```

---

### 3. `appels_spam_recents`

Liste des appels spam récents.

```sql
SELECT * FROM appels_spam_recents
LIMIT 20;

-- Colonnes:
-- id, client_telephone, client_name, call_date, duration,
-- spam_detected, spam_type, spam_confidence, spam_keywords,
-- spam_signale_par_user, transcription, spam_bloque, spam_nb_signalements
```

---

### 4. `clients_bloques`

Liste des clients bloqués (>= 3 signalements).

```sql
SELECT * FROM clients_bloques;

-- Colonnes:
-- id, nom, prenom, telephone, telephone_mobile, display_name,
-- spam_type, spam_nb_signalements, spam_date_blocage, created_at
```

---

## 💡 EXEMPLES UTILISATION

### Requêtes SQL courantes

```sql
-- 1. Tous les spam panneaux solaires
SELECT * FROM spam_liste_noire
WHERE spam_type = 'panneaux_solaires'
ORDER BY nb_signalements DESC;

-- 2. Spam bloqués (>= 3 signalements)
SELECT * FROM clients_bloques
ORDER BY spam_date_blocage DESC;

-- 3. Stats spam aujourd'hui
SELECT
  spam_type,
  COUNT(*) as total_appels
FROM appels_spam_recents
WHERE DATE(call_date) = CURRENT_DATE
GROUP BY spam_type;

-- 4. Top 10 spammeurs
SELECT
  telephone,
  spam_type,
  nb_signalements,
  spam_bloque
FROM spam_liste_noire
ORDER BY nb_signalements DESC
LIMIT 10;

-- 5. Mots-clés les plus détectés
SELECT
  keyword,
  categorie,
  nb_detections
FROM spam_keywords
WHERE actif = TRUE
ORDER BY nb_detections DESC
LIMIT 20;

-- 6. Débloquer un faux positif
SELECT debloquer_numero('0601020304');
```

---

## 🎨 COMPOSANTS REACT

### 1. `SpamReportDialog`

Dialog de signalement spam (automatique ou manuel).

**Props:**
```typescript
interface SpamReportDialogProps {
  callId: string;
  telephone: string;
  clientName: string;
  transcription?: string;
  spamDetected?: boolean;      // Si détecté auto par IA
  spamType?: string;            // Type suggéré
  spamConfidence?: number;      // Confiance IA
  onClose: () => void;
  onReported: () => void;
}
```

**Fonctionnalités:**
- ✅ 8 catégories spam avec emojis
- ✅ Champ notes optionnel
- ✅ Affiche confiance IA si auto-détecté
- ✅ Informe du blocage auto après 3 signalements
- ✅ Appelle `signaler_spam()` via RPC

**Exemple:**

```tsx
import { SpamReportDialog } from '@/components/calls/SpamReportDialog';

<SpamReportDialog
  callId="uuid"
  telephone="0601020304"
  clientName="Démarcheur"
  spamDetected={true}
  spamType="panneaux_solaires"
  spamConfidence={95}
  onClose={() => setShowDialog(false)}
  onReported={() => {
    alert('Spam signalé !');
    refetch();
  }}
/>
```

---

### 2. `CallRecordingCard`

Carte appel avec détection spam automatique.

**Fonctionnalités:**
- ✅ Affiche badge "🚨 SPAM" si détecté
- ✅ Alerte visuelle si spam auto-détecté (bordure rouge + animation pulse)
- ✅ Popup automatique "Spam détecté - Voulez-vous signaler ?"
- ✅ Bouton "🚫 Signaler spam" manuel
- ✅ Affiche mots-clés détectés
- ✅ Player audio + transcription
- ✅ Métadonnées (sentiment, intention, keywords)

**Props:**
```typescript
interface CallRecordingCardProps {
  call: {
    id: string;
    client_telephone: string;
    client_name?: string;
    call_date: string;
    duration: number;
    recording_url?: string;
    transcription?: string;
    sentiment?: string;
    intention?: string;
    keywords?: string[];
    spam_detected?: boolean;
    spam_type?: string;
    spam_confidence?: number;
    spam_keywords?: string[];
    spam_signale_par_user?: boolean;
  };
  onSpamReported?: () => void;
}
```

**Exemple:**

```tsx
import { CallRecordingCard } from '@/components/calls/CallRecordingCard';

<CallRecordingCard
  call={{
    id: 'uuid',
    client_telephone: '0601020304',
    client_name: 'Démarcheur',
    call_date: '2025-10-08T14:30:00Z',
    duration: 120,
    transcription: 'Bonjour, panneaux solaires gratuits...',
    spam_detected: true,
    spam_type: 'panneaux_solaires',
    spam_confidence: 95,
    spam_keywords: ['panneaux solaires', 'gratuit'],
  }}
  onSpamReported={() => {
    console.log('Spam signalé');
  }}
/>
```

---

## 🧪 TESTS INCLUS

La migration 013 inclut 4 tests automatiques :

```
🧪 Tests détection spam...

  Test 1: Détection panneaux solaires
    → Spam: TRUE, Type: panneaux_solaires, Confiance: 100%,
      Mots-clés: panneau solaire, panneaux solaires, gratuit, subvention rénovation

  Test 2: Détection isolation gratuite
    → Spam: TRUE, Type: energie, Confiance: 100%,
      Mots-clés: isolation gratuite, prime énergie

  Test 3: Conversation normale
    → Spam: FALSE, Type: N/A, Confiance: 0%

  Test 4: Signalement manuel
    → Signalement créé: uuid
```

---

## 📊 STATISTIQUES AFFICHÉES

Après migration :

```
📊 STATISTIQUES SPAM:
  📝 Mots-clés actifs: 40+
  🚨 Signalements: 0
```

---

## ✅ WORKFLOW COMPLET

### Scénario: Appel spam panneaux solaires

```
1. APPEL REÇU
   └─> Enregistrement démarré

2. FIN APPEL
   └─> Enregistrement uploadé Supabase Storage
   └─> Transcription IA générée

3. TRIGGER AUTO-DÉTECTION
   └─> Analyse transcription
   └─> Mots-clés trouvés: "panneaux solaires", "gratuit", "prime énergie"
   └─> Score: 27 (10 + 10 + 8 + 9)
   └─> Confiance: 100%
   └─> spam_detected = TRUE

4. POPUP UTILISATEUR
   ┌────────────────────────────────────────────┐
   │ 🚨 Spam détecté automatiquement            │
   │ Notre IA a détecté un appel suspect        │
   │ (95% de confiance)                         │
   │                                            │
   │ Mots-clés: panneaux solaires, gratuit     │
   │                                            │
   │ [🚫 Signaler ce spam]                     │
   └────────────────────────────────────────────┘

5. UTILISATEUR CONFIRME
   └─> signaler_spam() appelé
   └─> Signalement créé (source: manuel_utilisateur)
   └─> Client.spam_nb_signalements = 1
   └─> Client.est_spam = TRUE

6. SI 2 AUTRES SIGNALEMENTS
   └─> Client.spam_nb_signalements = 3
   └─> 🚫 Client.spam_bloque = TRUE (BLOCAGE AUTO)
   └─> Client.spam_date_blocage = NOW()

7. PROCHAIN APPEL DE CE NUMÉRO
   └─> Affichage alerte rouge "NUMÉRO BLOQUÉ"
   └─> Option: Raccrocher auto ou débloquer
```

---

## 🎯 AVANTAGES

### Pour l'utilisateur

1. **⚡ Protection automatique** - Détection IA sans intervention
2. **🚫 Blocage intelligent** - Après 3 signalements confirmés
3. **📊 Transparence** - Confiance IA affichée (0-100%)
4. **✋ Contrôle total** - Signalement manuel + déblocage faux positifs
5. **📈 Statistiques** - Voir types spam les plus fréquents

### Pour l'application

1. **🧠 Apprentissage continu** - Compteur `nb_detections` par mot-clé
2. **🎯 Précision élevée** - 40+ mots-clés + score pondéré
3. **📊 Données riches** - Historique complet signalements
4. **🔄 Évolutif** - Facile d'ajouter nouveaux mots-clés
5. **⚡ Performance** - Index sur colonnes clés

---

## 🚀 PROCHAINES ÉTAPES

### Court terme (V1.1.3)

- [ ] Ajouter page "Liste noire" dans menu
- [ ] Notifications push pour spam détecté
- [ ] Export Excel liste spam
- [ ] Widget stats spam dashboard

### Moyen terme (V1.2)

- [ ] Apprentissage ML sur signalements
- [ ] API externe vérification spam (base communautaire)
- [ ] Regex avancées pour détection
- [ ] Suggestions auto nouveaux mots-clés

### Long terme (V1.3+)

- [ ] Partage liste noire inter-utilisateurs
- [ ] Score réputation numéro temps réel
- [ ] Intégration bases spam publiques
- [ ] Blocage automatique niveau OS Android

---

## 📝 NOTES TECHNIQUES

### Extensibilité mots-clés

Ajouter un nouveau mot-clé :

```sql
INSERT INTO spam_keywords (keyword, categorie, score_importance)
VALUES ('nouveau mot', 'categorie', 8);
```

### Ajuster seuil blocage

Par défaut: 3 signalements. Modifier dans fonction `signaler_spam()` :

```sql
-- Ligne à modifier:
WHEN COALESCE(spam_nb_signalements, 0) + 1 >= 3 THEN TRUE
                                              ^
                                          Changer ici
```

### Performance

- ✅ Index sur `spam_signalements(telephone)`
- ✅ Index sur `clients(est_spam)` et `clients(spam_bloque)`
- ✅ Fonction `detect_spam_in_transcription` optimisée (ORDER BY score DESC)

---

**Version:** SUPERIA V1.1.3
**Migration:** 013 (incluse dans EXECUTE_ALL_MIGRATIONS_FIXED.sql)
**Status:** ✅ Prêt pour déploiement
**Mots-clés:** 40+
**Tests:** ✅ 4 tests inclus

**🚫 FINI LE SPAM ! PROTECTION MAXIMALE ! 🚫**
