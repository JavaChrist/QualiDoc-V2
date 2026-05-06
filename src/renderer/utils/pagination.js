/**
 * Algorithme de pagination utilisé par l'export PDF (Puppeteer ne peut pas
 * mesurer le DOM côté renderer avant rendu, donc on garde une estimation
 * heuristique calibrée).
 *
 * Pour la preview, on utilise une mesure DOM réelle (cf. UnitepDocument.jsx).
 */

// A4 zone utile ≈ 247 mm de hauteur. Avec font 10pt × line-height 1.4,
// 1 ligne ≈ 4.8 mm → environ 51 lignes utiles par page.
// On vise un budget légèrement inférieur pour laisser du jeu (header décalé).
const PAGE_BUDGET = 950;

// Hauteurs unitaires (en "unités" virtuelles, ≈ pixels CSS)
const TITLE_H = 32;
const LINE_H = 14;
const STEP_HEADER_H = 24;       // ligne d'en-tête de tableau d'étapes (1 fois par section)
const STEP_BASE_H = 35;         // hauteur minimum d'une ligne d'étape (sans contenu)
const IMAGE_H = 200;            // hauteur d'une étape avec capture
const NOTE_H = 50;
const SUB_TITLE_H = 24;

/**
 * Estimation de la hauteur d'une section complète (titre, body, sous-sections,
 * étapes). Conservatrice mais pas excessive.
 */
export function estimateSectionHeight(s) {
  let h = TITLE_H;

  if (s.body) {
    const lines = s.body.split('\n').length;
    h += Math.max(lines * LINE_H, Math.ceil(s.body.length / 90) * LINE_H);
  }

  (s.children || []).forEach((c) => {
    h += SUB_TITLE_H;
    if (c.body) {
      const lines = c.body.split('\n').length;
      h += Math.max(lines * LINE_H, Math.ceil(c.body.length / 90) * LINE_H);
    }
  });

  if ((s.steps || []).length > 0) {
    h += STEP_HEADER_H;
    (s.steps || []).forEach((st) => {
      const txt = `${st.description || ''}${st.action || ''}${st.expected || ''}`;
      const lines = txt.split('\n').length;
      const textH = Math.max(STEP_BASE_H, lines * LINE_H + 10);
      const imgH = st.image ? IMAGE_H : 0;
      h += Math.max(textH, imgH);
      if (st.note?.text) h += NOTE_H;
    });
  }

  return h;
}

/**
 * Distribue les sections dans des pages (groupes) de manière séquentielle.
 * Plusieurs petites sections peuvent partager la même page.
 */
export function paginate(document) {
  const groups = [];
  let current = [];
  let currentH = 0;

  (document.sections || []).forEach((s, i) => {
    const h = estimateSectionHeight(s);
    const item = { section: s, n: i + 1, h };

    if (currentH > 0 && currentH + h > PAGE_BUDGET) {
      groups.push(current);
      current = [item];
      currentH = h;
    } else {
      current.push(item);
      currentH += h;
    }
  });
  if (current.length) groups.push(current);

  const pageMap = {};
  let pageNumber = 3;
  groups.forEach((group) => {
    group.forEach((it) => { pageMap[it.section.id] = pageNumber; });
    pageNumber += 1;
  });

  return { groups, pageMap, totalPages: 2 + groups.length };
}
