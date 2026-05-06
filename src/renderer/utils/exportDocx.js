import {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType,
  Table, TableRow, TableCell, BorderStyle, WidthType, ShadingType,
  Header, Footer, PageNumber, ImageRun, Media, TableOfContents,
  PageBreak, LevelFormat, convertInchesToTwip, NumberFormat,
  HeightRule, VerticalAlign,
} from 'docx';

const NAVY = '003366';
const STEP = 'FF6F00';
const GRAY_HEADER = 'E7E6E6';
const WARN_BG = 'FFF3CD';
const WARN_BD = 'FFC107';
const INFO_BG = 'D1ECF1';
const INFO_BD = '17A2B8';
const DANGER_BG = 'F8D7DA';
const DANGER_BD = 'DC3545';
const STEP_BG = 'FFF8E1';

const noBorder = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const blackBorder = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
const allBlackBorders = {
  top: blackBorder, bottom: blackBorder, left: blackBorder, right: blackBorder,
  insideHorizontal: blackBorder, insideVertical: blackBorder,
};

function dataUrlToBuffer(dataUrl) {
  if (!dataUrl) return null;
  try {
    const base64 = dataUrl.split(',')[1];
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

function tx(text, opts = {}) {
  return new TextRun({ text: String(text ?? ''), font: 'Arial', ...opts });
}

function p(children, opts = {}) {
  const arr = Array.isArray(children) ? children : [children];
  return new Paragraph({
    spacing: { before: 60, after: 60, ...(opts.spacing || {}) },
    ...opts,
    children: arr.map((c) => typeof c === 'string' ? tx(c) : c),
  });
}

function shadedCell({ color, children, width, vertical = VerticalAlign.TOP, rowSpan, columnSpan }) {
  return new TableCell({
    width: width ? { size: width, type: WidthType.PERCENTAGE } : undefined,
    shading: color ? { type: ShadingType.SOLID, color, fill: color } : undefined,
    margins: { top: 80, bottom: 80, left: 100, right: 100 },
    verticalAlign: vertical,
    rowSpan, columnSpan,
    children: Array.isArray(children) ? children : [children],
  });
}

/* ─── Header / Footer ─── */

function buildHeader(doc, settings) {
  const company = settings.company;
  const lastIndex = doc.indices?.[doc.indices.length - 1];
  const logoBuf = company?.logo ? dataUrlToBuffer(company.logo) : null;
  const acc = doc.cover?.accessibility || 'Interne';
  const accFormatted = acc.charAt(0).toUpperCase() + acc.slice(1).toLowerCase();
  const annexCount = doc.annexCount || 0;

  // Logo cell (rowspan 2)
  const logoCell = shadedCell({
    width: 22,
    vertical: VerticalAlign.CENTER,
    rowSpan: 2,
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: logoBuf
          ? [new ImageRun({ data: logoBuf, transformation: { width: 90, height: 45 } })]
          : [tx('eDF', { color: STEP, bold: true, size: 36 })],
      }),
    ],
  });

  // Title cell (1st row of middle column)
  const titleCell = shadedCell({
    width: 52,
    vertical: VerticalAlign.CENTER,
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [tx(doc.title || '', { bold: true, size: 22 })],
      }),
    ],
  });

  // Indice / Nb Pages / Nb Annexes cell (rowspan 2)
  const indCell = shadedCell({
    width: 26,
    rowSpan: 2,
    children: [
      new Paragraph({ children: [tx('Indice : ', { bold: true, size: 18 }), tx(lastIndex?.letter || 'A', { size: 18 })] }),
      new Paragraph({
        children: [
          tx('Nb Pages : ', { bold: true, size: 18 }),
          new TextRun({ children: [PageNumber.TOTAL_PAGES], font: 'Arial', size: 18 }),
        ],
      }),
      new Paragraph({
        children: [tx('Nb Annexe(s) : ', { bold: true, size: 18 }), tx(String(annexCount), { size: 18 })],
      }),
    ],
  });

  // Référence (2nd row of middle column)
  const refCell = shadedCell({
    width: 52,
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [tx('Référence : ', { bold: true, size: 16 }), tx(doc.reference || '—', { size: 16 })],
      }),
    ],
  });

  // Top text row above table
  const topRow = new Paragraph({
    spacing: { before: 0, after: 40 },
    tabStops: [{ type: 'right', position: 9000 }],
    children: [
      tx('Document DTEAM-UNITEP', { size: 17 }),
      new TextRun({ text: '\t', font: 'Arial' }),
      tx(`Accessibilité : ${accFormatted}`, { size: 17 }),
    ],
  });

  return new Header({
    children: [
      topRow,
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: allBlackBorders,
        rows: [
          new TableRow({ children: [logoCell, titleCell, indCell] }),
          new TableRow({ children: [refCell] }),
        ],
      }),
    ],
  });
}

function buildFooter(settings, isCover = false) {
  const c = settings.company;
  if (isCover) {
    return new Footer({
      children: [
        new Paragraph({ alignment: AlignmentType.CENTER, children: [tx(c?.name || 'EDF', { bold: true, size: 14 })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [tx(c?.address || '', { size: 14 })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [tx(c?.legalLine || '', { italics: true, size: 12 })] }),
        new Paragraph({
          alignment: AlignmentType.RIGHT,
          children: [
            tx('Page ', { bold: true, size: 14 }),
            new TextRun({ children: [PageNumber.CURRENT], font: 'Arial', size: 14 }),
            tx(' / ', { size: 14 }),
            new TextRun({ children: [PageNumber.TOTAL_PAGES], font: 'Arial', size: 14 }),
          ],
        }),
      ],
    });
  }
  return new Footer({
    children: [
      new Paragraph({ children: [tx(`Copyright ${(c?.name || 'EDF').split(' ')[0]}`, { bold: true, size: 14 })] }),
      new Paragraph({ children: [tx(c?.copyright?.replace(/^Copyright\s+\S+\s*-?\s*/i, '') || "Ce document est la propriété d'EDF...", { italics: true, size: 12 })] }),
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [
          tx('Page ', { bold: true, size: 14 }),
          new TextRun({ children: [PageNumber.CURRENT], font: 'Arial', size: 14 }),
          tx(' / ', { size: 14 }),
          new TextRun({ children: [PageNumber.TOTAL_PAGES], font: 'Arial', size: 14 }),
        ],
      }),
    ],
  });
}

/* ─── Page de garde ─── */

function buildCoverPage(doc, settings) {
  const c = settings.company;
  const cover = doc.cover || {};
  const blocks = [];
  const acc = cover.accessibility || 'INTERNE';
  const accFormatted = acc.charAt(0) + acc.slice(1).toLowerCase();

  // Division (texte souligné, pas bandeau bleu)
  if (c?.division) {
    blocks.push(new Paragraph({
      children: [tx(c.division.toUpperCase(), { bold: true, size: 17 })],
      border: { bottom: { color: '000000', space: 1, style: BorderStyle.SINGLE, size: 6 } },
      spacing: { before: 100, after: 200 },
    }));
  }

  // Entité émettrice + logo UNITEP
  const logoUnitepBuf = c?.logoSecondary ? dataUrlToBuffer(c.logoSecondary) : null;
  blocks.push(new Paragraph({
    spacing: { before: 100, after: 200 },
    children: [
      tx('Entité émettrice : ', { bold: true, size: 19 }),
      ...(logoUnitepBuf
        ? [new ImageRun({ data: logoUnitepBuf, transformation: { width: 90, height: 28 } })]
        : [tx(cover.entity || 'UNITEP', { bold: true, italics: true, color: '1E5AA8', size: 19 })]),
    ],
  }));

  // Tableau cover (Résumé + Documents associés)
  const coverRows = [
    ['Résumé', cover.summary],
    ['Documents associés', cover.associatedDocs],
  ];
  blocks.push(new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: allBlackBorders,
    rows: coverRows.map(([label, value]) => new TableRow({
      children: [
        shadedCell({
          width: 22,
          color: GRAY_HEADER,
          vertical: VerticalAlign.CENTER,
          children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [tx(label, { bold: true, size: 19 })] })],
        }),
        shadedCell({
          width: 78,
          vertical: VerticalAlign.CENTER,
          children: [p(tx(value || ' ', { size: 19 }))],
        }),
      ],
    })),
  }));

  // Champs texte simple
  const textFields = [
    ['Type', `${doc.type || ''}${doc.title ? ' : ' + doc.title : ''}`],
    ['Processus', cover.process || ''],
    ["Périmètre d'application", cover.perimeter || ''],
    ["Date d'applicabilité", cover.applicabilityDate || ''],
  ];
  blocks.push(new Paragraph({ children: [tx(' ', { size: 16 })], spacing: { before: 120 } }));
  textFields.forEach(([label, value]) => {
    blocks.push(new Paragraph({
      spacing: { before: 60, after: 60 },
      children: [tx(`${label} : `, { bold: true, size: 19 }), tx(value, { size: 19 })],
    }));
  });

  // Note italique au-dessus du tableau d'indices
  blocks.push(p(tx('Veillez à conserver les informations liées à l\'indice A (création) + informations des deux derniers indices.', { italics: true, size: 15 }), { spacing: { before: 200, after: 60 } }));

  blocks.push(buildRevisionTable(doc.indices || []));

  // Accessibilité (banner gris + bloc texte)
  blocks.push(new Paragraph({
    shading: { type: ShadingType.SOLID, color: GRAY_HEADER, fill: GRAY_HEADER },
    border: {
      top: { color: '000000', space: 1, style: BorderStyle.SINGLE, size: 4 },
      bottom: { color: '000000', space: 1, style: BorderStyle.SINGLE, size: 4 },
      left: { color: '000000', space: 1, style: BorderStyle.SINGLE, size: 4 },
      right: { color: '000000', space: 1, style: BorderStyle.SINGLE, size: 4 },
    },
    alignment: AlignmentType.CENTER,
    children: [tx(`Accessibilité du document : ${accFormatted}`, { bold: true, size: 20 })],
    spacing: { before: 240, after: 120 },
  }));

  const accRows = [
    ['LIBRE', '(C=0)', "L'information peut être rendue publique à l'intérieur et hors de l'entreprise"],
    ['INTERNE', '(C=1)', "L'information est destinée à être traitée au sein du périmètre de l'entreprise. Elle peut être partagée avec des externes dès lors que l'accès à cette information leur est nécessaire dans le cadre de leur relation avec l'entreprise."],
    ['RESTREINT', '(C=2)', "L'accès de l'information est limité à des personnes (internes ou externes à l'entreprise), fonctions ou à un périmètre restreint lié à une activité, une mission ou un projet (usage DOCTEAM : par commodité, il est possible de déclarer le document comme « Restreint UNITEP » directement depuis la FID ; tout autre périmètre de restriction est possible via le choix « Restreint » en association d'une diffusion plus ciblée)"],
    ['CONFIDENTIEL', '(C=3)', "L'information n'est destinée qu'à des personnes (internes/externes à l'entreprise) nommément désignées (C3 non admis DOCTEAM)"],
  ];
  accRows.forEach(([code, level, desc]) => {
    const current = acc.toUpperCase().startsWith(code);
    blocks.push(new Paragraph({
      shading: current ? { type: ShadingType.SOLID, color: STEP_BG, fill: STEP_BG } : undefined,
      spacing: { before: 40, after: 40 },
      children: [
        tx(code, { bold: true, size: 15 }),
        tx(` ${level} ${desc}`, { size: 15 }),
      ],
    }));
  });

  // Liste de diffusion
  blocks.push(new Paragraph({
    shading: { type: ShadingType.SOLID, color: GRAY_HEADER, fill: GRAY_HEADER },
    border: {
      top: { color: '000000', space: 1, style: BorderStyle.SINGLE, size: 4 },
      bottom: { color: '000000', space: 1, style: BorderStyle.SINGLE, size: 4 },
      left: { color: '000000', space: 1, style: BorderStyle.SINGLE, size: 4 },
      right: { color: '000000', space: 1, style: BorderStyle.SINGLE, size: 4 },
    },
    alignment: AlignmentType.CENTER,
    spacing: { before: 200, after: 0 },
    children: [
      tx('Liste de diffusion ', { bold: true, size: 20 }),
      tx('(à remplir en cas de diffusion restreinte)', { italics: true, size: 16 }),
    ],
  }));
  const orgPrefix = (c?.name || 'EDF').split(/[\s-]/)[0];
  blocks.push(new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: allBlackBorders,
    rows: [
      new TableRow({
        children: [
          shadedCell({ width: 50, color: GRAY_HEADER, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [tx(`Destinataire(s) ${orgPrefix} (Nom/Prénom/Entité)`, { bold: true, size: 17 })] })] }),
          shadedCell({ width: 50, color: GRAY_HEADER, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [tx(`Destinataire(s) externes ${orgPrefix} (Nom/Prénom/Société)`, { bold: true, size: 17 })] })] }),
        ],
      }),
      new TableRow({
        height: { value: 800, rule: HeightRule.ATLEAST },
        children: [
          shadedCell({ children: [p(tx(cover.diffusionInternal || ' ', { size: 17 }))] }),
          shadedCell({ children: [p(tx(cover.diffusionExternal || ' ', { size: 17 }))] }),
        ],
      }),
    ],
  }));

  blocks.push(new Paragraph({ children: [new PageBreak()] }));
  return blocks;
}

function buildRevisionTable(indices) {
  const headers = ['Ind.', 'Date', 'Nature des dernières évolutions', 'Rédacteur(s)', 'Vérificateur(s)', 'Approbateur'];
  const widths = [6, 12, 40, 14, 14, 14];
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: allBlackBorders,
    rows: [
      new TableRow({
        tableHeader: true,
        children: headers.map((h, i) => shadedCell({
          width: widths[i],
          color: GRAY_HEADER,
          children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [tx(h, { bold: true, color: '000000', size: 16 })] })],
        })),
      }),
      ...indices.map((r) => new TableRow({
        children: [
          shadedCell({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [tx(r.letter, { bold: true, size: 16 })] })] }),
          shadedCell({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [tx(r.date, { size: 16 })] })] }),
          shadedCell({ children: [p(tx(r.nature, { size: 16 }))] }),
          shadedCell({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [tx(r.writer, { size: 16 })] })] }),
          shadedCell({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [tx(r.verifier, { size: 16 })] })] }),
          shadedCell({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [tx(r.approver, { size: 16 })] })] }),
        ],
      })),
    ],
  });
}

/* ─── Sections + étapes ─── */

function buildSection(section, n) {
  const out = [];
  out.push(new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 240, after: 120 },
    children: [tx(`${n}. ${(section.title || '').toUpperCase()}`, { bold: true, size: 24 })],
  }));
  if (section.body) {
    section.body.split('\n').forEach((line) => {
      out.push(p(tx(line, { size: 20 }), { alignment: AlignmentType.JUSTIFIED }));
    });
  }
  if ((section.steps || []).length > 0) {
    out.push(buildStepsTable(section.steps));
  }
  return out;
}

function composeStepText(step) {
  const parts = [];
  if (step.description) parts.push(step.description);
  if (step.action) parts.push(step.action);
  if (step.expected) parts.push(`Résultat attendu : ${step.expected}`);
  return parts.join('\n');
}

/**
 * Tableau d'étapes au format UNITEP : header (ACTION/ILLUSTRATION) + N lignes.
 * Chaque ligne : N° | Texte | Image | Case à cocher
 */
function buildStepsTable(steps) {
  const headerRow = new TableRow({
    tableHeader: true,
    children: [
      shadedCell({ width: 6, color: GRAY_HEADER, children: [p(tx(' ', { bold: true, size: 18 }))] }),
      shadedCell({ width: 46, color: GRAY_HEADER, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [tx('ACTION À RÉALISER', { bold: true, size: 18 })] })] }),
      shadedCell({ width: 42, color: GRAY_HEADER, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [tx('ILLUSTRATION', { bold: true, size: 18 })] })] }),
      shadedCell({ width: 6, color: GRAY_HEADER, children: [p(tx(' ', { bold: true, size: 18 }))] }),
    ],
  });

  const rows = steps.map((step, si) => {
    const num = si + 1;
    const imgBuf = step.image ? dataUrlToBuffer(step.image) : null;
    const text = composeStepText(step);

    const textParas = text
      ? text.split('\n').map((l) => p(tx(l, { size: 18 })))
      : [p(tx(' ', { size: 18 }))];

    if (step.note?.text) {
      const labels = { info: 'NOTE', warning: 'ATTENTION', danger: 'DANGER' };
      const bgs = { info: INFO_BG, warning: WARN_BG, danger: DANGER_BG };
      textParas.push(new Paragraph({
        shading: { type: ShadingType.SOLID, color: bgs[step.note.type] || INFO_BG, fill: bgs[step.note.type] || INFO_BG },
        children: [tx(`${labels[step.note.type] || 'NOTE'} : `, { bold: true, size: 18 }), tx(step.note.text, { size: 18 })],
        spacing: { before: 80, after: 80 },
      }));
    }

    const imgPara = imgBuf
      ? new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new ImageRun({ data: imgBuf, transformation: { width: 240, height: 160 } })],
        })
      : p(tx("(Capture d'écran)", { italics: true, color: '9AA5B5', size: 16 }), { alignment: AlignmentType.CENTER });

    // Case à cocher Word : caractère vide encadré (rendu via texte ☐)
    const checkbox = p(tx('☐', { size: 28 }), { alignment: AlignmentType.CENTER });

    return new TableRow({
      cantSplit: true,
      children: [
        shadedCell({
          width: 6,
          color: step.critical ? STEP_BG : 'F4F6F8',
          vertical: VerticalAlign.CENTER,
          children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [tx(String(num), { bold: true, color: step.critical ? STEP : NAVY, size: 22 })] })],
        }),
        shadedCell({ width: 46, children: textParas }),
        shadedCell({ width: 42, vertical: VerticalAlign.CENTER, children: [imgPara] }),
        shadedCell({ width: 6, vertical: VerticalAlign.CENTER, children: [checkbox] }),
      ],
    });
  });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: allBlackBorders,
    rows: [headerRow, ...rows],
  });
}

/* ─── Document principal ─── */

export async function buildDocx(doc, settings) {
  const document = new Document({
    creator: settings.company?.name || 'UNITEP',
    title: doc.title,
    description: doc.cover?.summary || doc.title,
    styles: {
      default: {
        document: { run: { font: 'Arial', size: 20 } },
      },
      paragraphStyles: [
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', quickFormat: true, run: { font: 'Arial', size: 24, bold: true, color: '000000' }, paragraph: { spacing: { before: 240, after: 120 } } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', quickFormat: true, run: { font: 'Arial', size: 22, bold: true, color: '000000' }, paragraph: { spacing: { before: 200, after: 80 } } },
      ],
    },
    sections: [
      // Page de garde
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 2200, bottom: 1800, left: 1300, right: 1300, header: 400, footer: 400 },
          },
        },
        headers: { default: buildHeader(doc, settings) },
        footers: { default: buildFooter(settings, true) },
        children: buildCoverPage(doc, settings),
      },
      // Corps + TOC
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 2200, bottom: 1800, left: 1300, right: 1300, header: 400, footer: 400 },
          },
        },
        headers: { default: buildHeader(doc, settings) },
        footers: { default: buildFooter(settings, false) },
        children: [
          new Paragraph({
            shading: { type: ShadingType.SOLID, color: NAVY, fill: NAVY },
            children: [tx('Table des matières', { bold: true, color: 'FFFFFF', size: 22 })],
            spacing: { before: 100, after: 240 },
          }),
          new TableOfContents('Sommaire', {
            hyperlink: true,
            headingStyleRange: '1-3',
          }),
          new Paragraph({ children: [new PageBreak()] }),
          ...((doc.sections || []).flatMap((s, i) => buildSection(s, i + 1))),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(document);
  return blob;
}
