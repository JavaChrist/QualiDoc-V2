import { uid } from './format.js';

/**
 * Templates de structure prédéfinis pour la création de procédures UNITEP.
 * Chaque template renvoie une liste de sections avec leurs étapes initiales.
 */

const baseChapters = (objet, perimetre) => [
  {
    id: uid('sec'),
    title: 'OBJET',
    type: 'section',
    level: 1,
    body: objet,
    steps: [],
  },
  {
    id: uid('sec'),
    title: "PÉRIMÈTRE D'APPLICATION",
    type: 'section',
    level: 1,
    body: perimetre,
    steps: [],
  },
];

function makeStep(title, description = '') {
  return {
    id: uid('step'),
    title,
    description,
    image: null,
    annotations: [],
    note: null,
    critical: false,
  };
}

export const templates = {
  qualification: {
    label: 'Qualification produit',
    description: 'Déballage → Installation → Configuration → Tests → Recette',
    build: ({ produit, objet, perimetre }) => [
      ...baseChapters(
        objet || `La présente procédure décrit les étapes de qualification du produit ${produit || ''}.`,
        perimetre || 'Cette procédure s\'applique à toute installation du produit référencé.'
      ),
      {
        id: uid('sec'), title: 'INSTALLATION PHYSIQUE', type: 'section', level: 1, body: '',
        steps: [
          makeStep('', '-Vérifier le contenu du carton et l\'état du matériel\n-Tous les éléments doivent être présents et en bon état'),
          makeStep('', '-Fixer le produit sur son support conformément à la documentation constructeur\n-Vérifier que le produit est solidement fixé'),
        ],
      },
      {
        id: uid('sec'), title: 'CONFIGURATION RÉSEAU', type: 'section', level: 1, body: '',
        steps: [
          makeStep('', '-Lancer l\'outil de découverte constructeur (SADP, AXIS IP Utility...)\n-Le produit doit apparaître dans la liste'),
          makeStep('', '-Configurer l\'adresse IP statique selon le plan d\'adressage\n-Vérifier que le produit répond au ping sur la nouvelle IP'),
        ],
      },
      {
        id: uid('sec'), title: 'PARAMÉTRAGE', type: 'section', level: 1, body: '',
        steps: [
          makeStep('', '-Saisir l\'IP dans un navigateur et s\'authentifier\n-L\'interface d\'administration doit s\'afficher'),
          makeStep('', '-Paramétrer les flux principal et secondaire\n-Vérifier que les flux sont opérationnels'),
        ],
      },
      {
        id: uid('sec'), title: 'TESTS DE VALIDATION', type: 'section', level: 1, body: '',
        steps: [
          makeStep('', '-Vérifier la qualité d\'image jour/nuit\n-L\'image doit être conforme aux exigences'),
          makeStep('', '-Tester détection, alarmes, audio si applicables\n-Toutes les fonctions doivent être opérationnelles'),
        ],
      },
      {
        id: uid('sec'), title: 'RECETTE', type: 'section', level: 1, body: 'Compléter la fiche de recette associée et la faire signer par le client.',
        steps: [],
      },
    ],
  },

  firmware: {
    label: 'Mise à jour firmware',
    description: 'Prérequis → Sauvegarde → Téléchargement → Mise à jour → Vérification',
    build: ({ produit, objet, perimetre }) => [
      ...baseChapters(
        objet || `Ce document décrit les étapes de mise à jour du firmware du produit ${produit || ''}.`,
        perimetre || `L'utilisation de ce document est limitée au cadre de mise à jour du firmware du produit ${produit || ''}.`
      ),
      {
        id: uid('sec'), title: 'PRÉREQUIS', type: 'section', level: 1, body: '',
        children: [
          { id: uid('sec'), title: 'MATÉRIEL NÉCESSAIRE', level: 2, body: '• Avoir les derniers fichiers de mise à jour LTS\n• Avoir un accès navigateur (Firefox, Chrome) à jour\n• Les informations concernant l\'adressage IP du produit\n• Un accès facile au mot de passe', type: 'section', steps: [] },
          { id: uid('sec'), title: 'PRÉPARATION', level: 2, body: '• Enregistrer les nouveaux firmwares dans une partition accessible\n• Ouvrir le navigateur et saisir l\'adresse IP\n• Rentrer l\'identifiant et le mot de passe\n• Contrôler les zones de masquage et faire une impression écran si nécessaire', type: 'section', steps: [] },
        ],
        steps: [],
      },
      {
        id: uid('sec'), title: "CONVENTION D'ÉCRITURE", type: 'section', level: 1,
        body: 'Texte en gras : menu ou champ de configuration\n<Texte_en_italique_courrier> : texte à saisir par l\'intégrateur\nTexte en police courrier : nom de fichier ou de répertoire\n[Texte entre crochets] : objet (bouton, case à cocher) sur lequel agir',
        steps: [],
      },
      {
        id: uid('sec'), title: 'MISE À JOUR FIRMWARE', type: 'section', level: 1,
        body: 'La montée de version peut nécessiter un palier si la version est trop ancienne.',
        steps: [
          makeStep('', '-Exporter la configuration actuelle depuis l\'interface d\'administration\n-Le fichier de configuration doit être téléchargé localement'),
          makeStep('', '-Télécharger le firmware cible depuis le site constructeur\n-Le fichier .bin/.zip doit être disponible localement'),
          makeStep('', '-Naviguer dans [Maintenance] → [Mise à niveau]\n-Charger le firmware\n-Cliquer sur [Mise à niveau]'),
          makeStep('', '-Contrôler la version après redémarrage automatique\n-La nouvelle version doit être affichée'),
        ],
      },
      {
        id: uid('sec'), title: 'APRÈS REDÉMARRAGE', type: 'section', level: 1,
        body: 'À la fin du redémarrage, contrôler que le produit est bien à jour. Contrôler le paramétrage en suivant la documentation de mise en service.',
        steps: [],
      },
    ],
  },

  installation: {
    label: 'Installation complète',
    description: 'Prérequis → Câblage → Mise sous tension → Config IP → Intégration VMS → Tests',
    build: ({ produit, objet, perimetre }) => [
      ...baseChapters(
        objet || `La présente procédure décrit l'installation complète du produit ${produit || ''}.`,
        perimetre || 'Installation sur site dans le cadre du projet vidéosurveillance.'
      ),
      { id: uid('sec'), title: 'PRÉREQUIS', type: 'section', level: 1, body: '', steps: [] },
      { id: uid('sec'), title: 'CÂBLAGE', type: 'section', level: 1, body: '', steps: [makeStep('', '-Tirer le câble entre le local technique et le point d\'installation'), makeStep('', '-Sertir le connecteur RJ45 selon la norme T568B')] },
      { id: uid('sec'), title: 'MISE SOUS TENSION', type: 'section', level: 1, body: '', steps: [makeStep('', '-Brancher le câble PoE\n-Vérifier la LED de mise sous tension')] },
      { id: uid('sec'), title: 'CONFIGURATION IP', type: 'section', level: 1, body: '', steps: [makeStep('', '-Lancer l\'outil de découverte réseau'), makeStep('', '-Attribuer l\'adresse IP fixe selon le plan d\'adressage')] },
      { id: uid('sec'), title: 'INTÉGRATION VMS', type: 'section', level: 1, body: '', steps: [makeStep('', '-Ajouter le produit dans le VMS'), makeStep('', '-Configurer le profil d\'enregistrement')] },
      { id: uid('sec'), title: 'TESTS', type: 'section', level: 1, body: '', steps: [makeStep('', '-Tester l\'enregistrement continu'), makeStep('', '-Tester la relecture des séquences')] },
    ],
  },

  blank: {
    label: 'Procédure vierge',
    description: 'Structure libre, à compléter selon vos besoins',
    build: ({ objet, perimetre }) => [
      ...baseChapters(
        objet || 'À compléter.',
        perimetre || 'À compléter.'
      ),
    ],
  },
};

export const templateList = Object.entries(templates).map(([key, t]) => ({
  key,
  label: t.label,
  description: t.description,
}));
