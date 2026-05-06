# Qualidoc V2 — Génération de procédures UNITEP

Application de bureau **Electron + React + Tailwind** pour la génération
automatisée de procédures techniques de qualification vidéosurveillance,
respectant strictement le **gabarit documentaire UNITEP / EDF — DTEAM**.

![Stack](https://img.shields.io/badge/Electron-33-47848F?logo=electron) ![React](https://img.shields.io/badge/React-18-61DAFB?logo=react) ![Tailwind](https://img.shields.io/badge/Tailwind-3.4-38B2AC?logo=tailwindcss) ![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite)

---

## Fonctionnalités

- **Tableau de bord** : liste de tous les documents avec filtres par type,
  catégorie, statut (brouillon / approuvé / archivé), recherche full-text
  et actions (ouvrir, dupliquer, valider, archiver, supprimer).
- **Assistant de création en 4 étapes** : informations générales →
  périmètre → choix d'un template structurel (qualification, mise à jour
  firmware, installation complète, vierge) → révision.
- **Éditeur 3 colonnes** :
  - Arborescence du document (sections + étapes) avec actions de
    déplacement et suppression.
  - Éditeur d'étapes complet (titre, description, action opérateur, image
    annotée, résultat attendu, note/avertissement/danger, étape critique).
  - Panneau latéral : métadonnées, page de garde, historique des indices.
- **Annotation d'images non-destructive** : flèches orientables,
  rectangles, cercles, surbrillance, texte libre, numérotation. Calque SVG
  séparé fusionné uniquement à l'export.
- **Prévisualisation A4** : rendu fidèle au gabarit UNITEP avec en-tête,
  pied de page, page de garde, table des matières et pagination.
- **Export DOCX** (`docx` js) reproduisant le gabarit exact (header 3
  colonnes, footer, styles Word UNITEP).
- **Export PDF** via Puppeteer headless dans le main process Electron, A4
  portrait avec marges de référence.
- **Versioning par indice** : conservation de l'indice A + des deux
  derniers indices, conformément au gabarit EDF.
- **Mode lecture seule** automatique pour les documents approuvés.
- **Autosave** toutes les 30 s + raccourcis clavier (Ctrl+S, Ctrl+P,
  Ctrl+Shift+N).
- **Stockage local** persistant via `electron-store` (JSON).

---

## Stack technique

| Couche | Technologie |
|---|---|
| Framework UI | **React 18** + **Vite 5** |
| Desktop | **Electron 33** + electron-builder |
| Style | **Tailwind CSS v3** + couleurs custom UNITEP |
| État | **Zustand** |
| Routing | **React Router v6** (HashRouter) |
| Export Word | **docx.js** |
| Export PDF | **Puppeteer** (main process via IPC) |
| Images | **sharp** (optimisation côté main process) |
| Stockage | **electron-store** + fallback localStorage |
| Icônes | **Lucide React** |

---

## Installation et lancement

### Prérequis

- **Node.js 18+** (recommandé : 20 LTS)
- **npm 9+**
- Connexion Internet pour le premier `npm install` (Puppeteer télécharge
  Chromium ≈ 170 Mo)

### Installation

```bash
npm install
```

### Mode développement

```bash
npm run dev
```

Lance Vite (`http://localhost:5173`) puis Electron en mode dev avec
DevTools détachées.

### Build de production

```bash
npm run build
```

Génère le binaire dans `release/` (NSIS pour Windows).

---

## Structure du projet

```
qualidoc-v2/
├── src/
│   ├── main/                  # Processus Electron principal (IPC, store, sharp, puppeteer)
│   │   └── main.js
│   ├── preload/               # Pont sécurisé contextIsolation
│   │   └── preload.cjs
│   └── renderer/              # Application React
│       ├── App.jsx
│       ├── main.jsx
│       ├── index.html
│       ├── index.css          # Tailwind + classes UNITEP
│       ├── components/
│       │   ├── layout/        # Shell, Toast
│       │   ├── editor/        # StepEditor, DocumentTree, ImageDropzone, AnnotationCanvas
│       │   ├── preview/       # UnitepHeader/Footer, CoverPage, RevisionTable, WarningBlock,
│       │   │                  # StepNumber, StepPreview, TableOfContents, UnitepDocument
│       │   └── export/        # ExportModal
│       ├── pages/             # Dashboard, NewDocument, Editor, Preview, Settings
│       ├── store/             # Zustand stores (documents, settings, UI)
│       └── utils/             # storage, format, demo, templates, exportDocx, exportHtml
├── icone/                     # Logos EDF/UNITEP + favicons
├── tailwind.config.js         # Couleurs unitep.* customisées
├── vite.config.js             # Vite avec root src/renderer
└── package.json
```

---

## Gabarit UNITEP respecté

### Couleurs

| Usage | Hex | Tailwind |
|---|---|---|
| Bleu marine institutionnel | `#003366` | `unitep-navy` |
| Orange EDF / étape critique | `#FF6F00` | `unitep-step` |
| Avertissement | `#FFC107` | `unitep-warning` |
| Danger | `#DC3545` | `unitep-danger` |
| Note info | `#17A2B8` | `unitep-info` |

### Typographie

- Police : **Arial** (avec Inter en fallback web)
- Titre niveau 1 : **12 pt gras MAJUSCULES**
- Titre niveau 2 : **11 pt gras MAJUSCULES**
- Titre niveau 3 : **11 pt gras casse normale**
- Corps : **10 pt** justifié
- Notes : **8 pt**

### Structure documentaire

1. **En-tête fixe** : tableau 3 colonnes (logo · titre+indice · pages+ref)
2. **Page de garde** : entité, résumé, type, processus, périmètre, indices,
   accessibilité (LIBRE/INTERNE/RESTREINT/CONFIDENTIEL), liste de diffusion
3. **Table des matières** automatique
4. **Corps** : sections numérotées 1, 1.1, 1.1.1
5. **Pied de page fixe** : copyright + adresse + Page X / Y

### Étape technique (tableau 2 colonnes UNITEP)

| Numéro | Action à réaliser | Illustration |
|--------|-------------------|--------------|
| Badge rond bleu marine | Description + action + résultat attendu | Capture annotée |

Avec optionnellement :

- Encadré coloré **NOTE / ATTENTION / DANGER**
- Mise en évidence **étape critique** (bordure orange 4 px)

---

## Document de démonstration

Au premier lancement, l'application crée automatiquement :

> **Qualification caméra IP fixe — Hikvision DS-2CD2143G2-I v2.0**
>
> 6 sections : Objet · Périmètre · Installation physique · Configuration
> réseau · Paramétrage · Tests de validation, avec étapes types pré-remplies.

Les logos EDF et UNITEP du dossier `icone/` sont automatiquement chargés
au premier lancement (`LogoEDF-1.png` et `logoUnitep.png`).

---

## Raccourcis clavier (Éditeur)

| Raccourci | Action |
|---|---|
| `Ctrl+S` | Enregistrer |
| `Ctrl+P` | Prévisualiser |
| `Ctrl+Shift+N` | Nouvelle étape dans la section sélectionnée |
| `Ctrl+V` | Coller image depuis le presse-papier |
| `Ctrl+Z` (annotation) | Annuler la dernière annotation |
| `Suppr` (annotation) | Supprimer l'annotation sélectionnée |
| `Échap` (annotation) | Fermer l'éditeur d'annotation |

---

## Notes techniques

- **Annotations non-destructives** : l'image originale reste intacte ; les
  annotations sont stockées au format SVG (viewBox 0 0 1000 1000) et
  fusionnées uniquement lors du rendu (preview, DOCX, PDF).
- **Puppeteer** est lancé dans le main process Electron via IPC pour
  éviter les problèmes de sécurité contextIsolation.
- **Toutes les images** sont stockées en base64 dans `electron-store`
  pour assurer la portabilité du document (un seul fichier JSON contient
  tout : texte + images).
- **Optimisation images** : redimensionnement automatique à 1600 px max et
  ré-encodage JPEG qualité 85 via **sharp** (sauf SVG conservé).
- **Lecture seule** : un document au statut « approuvé » ne peut plus
  être modifié. Pour le modifier, créer une nouvelle révision (qui
  incrémente l'indice et repasse au statut « brouillon »).

---

## Personnalisation

Modifiez `tailwind.config.js` pour ajuster les couleurs UNITEP. Les valeurs
`#003366`, `#FF6F00`, etc. peuvent être adaptées aux chartes graphiques
d'autres entités.

Pour modifier les templates de structure, éditez
`src/renderer/utils/templates.js` (chaque template renvoie un tableau de
sections avec leurs étapes initiales).

---

## Licence

Application interne UNITEP — usage selon les directives EDF DTEAM.

Copyright © 2026 — Tous droits réservés.
