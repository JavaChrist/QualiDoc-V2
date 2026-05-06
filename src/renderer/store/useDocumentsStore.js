import { create } from 'zustand';
import { storage } from '../utils/storage.js';
import { uid, formatDate, nextIndex } from '../utils/format.js';
import { buildDemoDocument } from '../utils/demo.js';

const STORE_KEY = 'documents';

export const useDocumentsStore = create((set, get) => ({
  documents: [],
  loaded: false,
  selectedId: null,

  hydrate: async () => {
    let docs = (await storage.get(STORE_KEY)) || [];
    if (!docs || docs.length === 0) {
      docs = [buildDemoDocument()];
      await storage.set(STORE_KEY, docs);
    }
    set({ documents: docs, loaded: true });
  },

  persist: async () => {
    await storage.set(STORE_KEY, get().documents);
  },

  getById: (id) => get().documents.find((d) => d.id === id),

  create: async (data) => {
    const now = new Date().toISOString();
    const doc = {
      id: uid('doc'),
      title: data.title || 'Nouveau document',
      reference: data.reference || '',
      type: data.type || 'Procédure',
      category: data.category || 'Caméra',
      product: data.product || { brand: '', model: '', hwVersion: '', firmware: '' },
      status: 'draft',
      indices: [{
        letter: 'A', date: formatDate(), nature: 'Création du document',
        writer: data.writer || '', verifier: '', approver: '',
      }],
      cover: {
        entity: data.entity || '',
        summary: data.summary || data.title || '',
        associatedDocs: data.associatedDocs || '',
        process: data.process || '',
        perimeter: data.perimeter || '',
        applicabilityDate: data.applicabilityDate || 'dès approbation',
        accessibility: data.accessibility || 'INTERNE',
        diffusionInternal: '',
        diffusionExternal: '',
      },
      writer: data.writer || '',
      verifier: data.verifier || '',
      approver: data.approver || '',
      createdAt: now,
      updatedAt: now,
      sections: data.sections || [],
    };
    set({ documents: [doc, ...get().documents] });
    await get().persist();
    return doc;
  },

  update: async (id, patch) => {
    set({
      documents: get().documents.map((d) => d.id === id ? { ...d, ...patch, updatedAt: new Date().toISOString() } : d),
    });
    await get().persist();
  },

  remove: async (id) => {
    set({ documents: get().documents.filter((d) => d.id !== id) });
    await get().persist();
  },

  duplicate: async (id) => {
    const src = get().getById(id);
    if (!src) return null;
    const copy = JSON.parse(JSON.stringify(src));
    copy.id = uid('doc');
    copy.title = `${src.title} (copie)`;
    copy.reference = `${src.reference}-COPY`;
    copy.status = 'draft';
    copy.createdAt = new Date().toISOString();
    copy.updatedAt = new Date().toISOString();
    set({ documents: [copy, ...get().documents] });
    await get().persist();
    return copy;
  },

  /**
   * Sérialise un document en chaîne JSON .qdoc (format d'échange Qualidoc).
   * Le fichier embarque tout (texte, structure, images base64, annotations).
   */
  exportToJson: (id) => {
    const doc = get().getById(id);
    if (!doc) return null;
    const payload = {
      __qualidoc: true,
      version: 1,
      exportedAt: new Date().toISOString(),
      document: doc,
    };
    return JSON.stringify(payload, null, 2);
  },

  /**
   * Importe un document depuis une chaîne JSON .qdoc.
   * - Si l'id existe déjà → nouvel id pour éviter d'écraser
   * - Statut forcé à 'draft' (le repreneur doit re-valider)
   * - Référence suffixée " - IMPORT" pour la distinguer
   */
  importFromJson: async (jsonStr) => {
    let data;
    try {
      data = JSON.parse(jsonStr);
    } catch {
      throw new Error('Fichier illisible (JSON invalide).');
    }
    const src = data?.document || data; // accepte aussi un doc brut
    if (!src || typeof src !== 'object' || !src.title) {
      throw new Error('Format Qualidoc non reconnu.');
    }
    const now = new Date().toISOString();
    const existingIds = new Set(get().documents.map((d) => d.id));
    const imported = JSON.parse(JSON.stringify(src));
    if (existingIds.has(imported.id)) {
      imported.id = uid('doc');
      imported.reference = `${imported.reference || ''} - IMPORT`.trim();
    }
    imported.status = 'draft';
    imported.updatedAt = now;
    if (!imported.createdAt) imported.createdAt = now;
    set({ documents: [imported, ...get().documents] });
    await get().persist();
    return imported;
  },

  archive: async (id) => {
    await get().update(id, { status: 'archived' });
  },

  validate: async (id) => {
    await get().update(id, { status: 'approved' });
  },

  newRevision: async (id, evolution, writer = '', verifier = '', approver = '') => {
    const doc = get().getById(id);
    if (!doc) return;
    const last = doc.indices[doc.indices.length - 1];
    const newLetter = nextIndex(last?.letter || '');
    const indices = [
      ...doc.indices.slice(-2),
      { letter: newLetter, date: formatDate(), nature: evolution, writer, verifier, approver },
    ];
    await get().update(id, { indices, status: 'draft' });
  },

  /* ─── Sections ─── */
  addSection: async (docId, section) => {
    const doc = get().getById(docId);
    if (!doc) return;
    const newSection = {
      id: uid('sec'), level: 1, type: 'section', title: 'Nouvelle section', body: '', steps: [],
      ...section,
    };
    await get().update(docId, { sections: [...doc.sections, newSection] });
    return newSection;
  },

  updateSection: async (docId, sectionId, patch) => {
    const doc = get().getById(docId);
    if (!doc) return;
    const sections = doc.sections.map((s) => s.id === sectionId ? { ...s, ...patch } : s);
    await get().update(docId, { sections });
  },

  removeSection: async (docId, sectionId) => {
    const doc = get().getById(docId);
    if (!doc) return;
    await get().update(docId, { sections: doc.sections.filter((s) => s.id !== sectionId) });
  },

  moveSection: async (docId, sectionId, direction) => {
    const doc = get().getById(docId);
    if (!doc) return;
    const idx = doc.sections.findIndex((s) => s.id === sectionId);
    if (idx === -1) return;
    const target = direction === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= doc.sections.length) return;
    const sections = [...doc.sections];
    [sections[idx], sections[target]] = [sections[target], sections[idx]];
    await get().update(docId, { sections });
  },

  /* ─── Steps ─── */
  addStep: async (docId, sectionId, step) => {
    const doc = get().getById(docId);
    if (!doc) return;
    const newStep = {
      id: uid('step'), title: '', description: '',
      image: null, annotations: [], note: null, critical: false,
      ...step,
    };
    const sections = doc.sections.map((s) =>
      s.id === sectionId ? { ...s, steps: [...(s.steps || []), newStep] } : s
    );
    await get().update(docId, { sections });
    return newStep;
  },

  updateStep: async (docId, sectionId, stepId, patch) => {
    const doc = get().getById(docId);
    if (!doc) return;
    const sections = doc.sections.map((s) => {
      if (s.id !== sectionId) return s;
      return { ...s, steps: s.steps.map((st) => st.id === stepId ? { ...st, ...patch } : st) };
    });
    await get().update(docId, { sections });
  },

  removeStep: async (docId, sectionId, stepId) => {
    const doc = get().getById(docId);
    if (!doc) return;
    const sections = doc.sections.map((s) => {
      if (s.id !== sectionId) return s;
      return { ...s, steps: s.steps.filter((st) => st.id !== stepId) };
    });
    await get().update(docId, { sections });
  },

  moveStep: async (docId, sectionId, stepId, direction) => {
    const doc = get().getById(docId);
    if (!doc) return;
    const sections = doc.sections.map((s) => {
      if (s.id !== sectionId) return s;
      const idx = s.steps.findIndex((st) => st.id === stepId);
      const target = direction === 'up' ? idx - 1 : idx + 1;
      if (idx === -1 || target < 0 || target >= s.steps.length) return s;
      const steps = [...s.steps];
      [steps[idx], steps[target]] = [steps[target], steps[idx]];
      return { ...s, steps };
    });
    await get().update(docId, { sections });
  },

  setSelected: (id) => set({ selectedId: id }),
}));
