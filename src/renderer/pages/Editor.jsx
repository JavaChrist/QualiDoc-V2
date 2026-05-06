import { useEffect, useMemo, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Eye, Save, Settings as SettingsIcon, History, Lock, FileText,
  ChevronRight, Info, PlusCircle, Sparkles, PanelRightClose, PanelRight,
} from 'lucide-react';
import { useDocumentsStore } from '../store/useDocumentsStore.js';
import { useUiStore } from '../store/useUiStore.js';
import DocumentTree from '../components/editor/DocumentTree.jsx';
import StepEditor from '../components/editor/StepEditor.jsx';
import ProgressBar from '../components/preview/ProgressBar.jsx';
import { formatDateTime } from '../utils/format.js';

export default function Editor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const doc = useDocumentsStore((s) => s.documents.find((d) => d.id === id));
  const update = useDocumentsStore((s) => s.update);
  const addSection = useDocumentsStore((s) => s.addSection);
  const updateSection = useDocumentsStore((s) => s.updateSection);
  const removeSection = useDocumentsStore((s) => s.removeSection);
  const moveSection = useDocumentsStore((s) => s.moveSection);
  const addStep = useDocumentsStore((s) => s.addStep);
  const updateStep = useDocumentsStore((s) => s.updateStep);
  const removeStep = useDocumentsStore((s) => s.removeStep);
  const moveStep = useDocumentsStore((s) => s.moveStep);
  const newRevision = useDocumentsStore((s) => s.newRevision);
  const validate = useDocumentsStore((s) => s.validate);
  const notify = useUiStore((s) => s.notify);

  const [selectedSection, setSelectedSection] = useState(null);
  const [selectedStep, setSelectedStep] = useState(null);
  const [rightOpen, setRightOpen] = useState(true);
  const [lastSaved, setLastSaved] = useState(null);
  const readOnly = doc?.status === 'approved';

  useEffect(() => {
    if (doc && !selectedSection && doc.sections?.length) {
      setSelectedSection(doc.sections[0].id);
    }
  }, [doc, selectedSection]);

  const stats = useMemo(() => {
    if (!doc) return { totalSteps: 0, completedSteps: 0, withImage: 0 };
    const allSteps = (doc.sections || []).flatMap((s) => s.steps || []);
    return {
      totalSteps: allSteps.length,
      completedSteps: allSteps.filter((st) => (st.description || st.action) && (st.description?.length > 5 || st.action)).length,
      withImage: allSteps.filter((st) => st.image).length,
    };
  }, [doc]);

  const onSave = useCallback(async () => {
    if (!doc) return;
    await update(doc.id, { updatedAt: new Date().toISOString() });
    setLastSaved(new Date());
    notify('success', 'Document sauvegardé');
  }, [doc, update, notify]);

  useEffect(() => {
    if (!doc) return;
    const interval = setInterval(() => setLastSaved(new Date()), 30000);
    return () => clearInterval(interval);
  }, [doc]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); onSave(); }
      if ((e.ctrlKey || e.metaKey) && e.key === 'p') { e.preventDefault(); navigate(`/preview/${id}`); }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'N' && selectedSection) {
        e.preventDefault();
        handleAddStep(selectedSection);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!doc) {
    return (
      <div className="p-12 text-center text-slate-500">
        Document introuvable. <button onClick={() => navigate('/dashboard')} className="text-unitep-navy underline">Retour</button>
      </div>
    );
  }

  const selectedSec = doc.sections?.find((s) => s.id === selectedSection);
  const selectedStepObj = selectedSec?.steps?.find((st) => st.id === selectedStep);

  /* ─── Handlers ─── */
  const handleAddSection = async () => {
    const sec = await addSection(doc.id, { title: 'NOUVELLE SECTION' });
    setSelectedSection(sec.id);
    notify('info', 'Section ajoutée');
  };
  const handleAddAnnex = async () => {
    const sec = await addSection(doc.id, { title: `ANNEXE ${(doc.sections.filter((s) => s.title?.startsWith('ANNEXE')).length || 0) + 1}` });
    setSelectedSection(sec.id);
    notify('info', 'Annexe ajoutée');
  };
  const handleAddStep = async (sectionId) => {
    const st = await addStep(doc.id, sectionId, { title: 'Nouvelle étape' });
    setSelectedSection(sectionId);
    setSelectedStep(st.id);
  };
  const handleStepChange = async (sectionId, stepId, patch) => {
    await updateStep(doc.id, sectionId, stepId, patch);
  };
  const handleSectionChange = async (sectionId, patch) => {
    await updateSection(doc.id, sectionId, patch);
  };
  const handleNewRevision = async () => {
    const evolution = prompt("Nature de l'évolution pour ce nouvel indice :", '');
    if (!evolution) return;
    await newRevision(doc.id, evolution);
    notify('success', 'Nouvelle révision créée');
  };
  const handleValidate = async () => {
    if (!confirm("Marquer ce document comme APPROUVÉ ?\nIl ne pourra plus être modifié.")) return;
    await validate(doc.id);
    notify('success', 'Document approuvé — en lecture seule');
  };

  return (
    <div className="h-full flex flex-col">
      {/* ─── Toolbar ─── */}
      <div className="bg-white border-b border-unitep-border px-4 py-2 flex items-center gap-3 shrink-0">
        <button onClick={() => navigate('/dashboard')} className="btn-ghost text-xs">
          <ArrowLeft className="w-3.5 h-3.5" /> Tableau de bord
        </button>
        <div className="border-l border-unitep-border h-6" />

        <div className="flex-1 flex items-center gap-3 min-w-0">
          <div className="min-w-0">
            <input
              type="text"
              value={doc.title}
              onChange={(e) => update(doc.id, { title: e.target.value })}
              disabled={readOnly}
              className="font-bold text-sm text-unitep-navy bg-transparent border-0 outline-none w-full focus:bg-slate-50 px-1 py-0.5 rounded"
            />
            <div className="text-[11px] text-slate-500 font-mono px-1">
              {doc.reference} · Indice {doc.indices?.[doc.indices.length - 1]?.letter || 'A'}
              {readOnly && <span className="ml-2 text-emerald-600 font-bold">· APPROUVÉ</span>}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button onClick={() => setRightOpen(!rightOpen)} className="btn-ghost text-xs" title="Panneau latéral">
            {rightOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRight className="w-4 h-4" />}
          </button>
          <button onClick={onSave} disabled={readOnly} className="btn-secondary text-xs">
            <Save className="w-3.5 h-3.5" /> Enregistrer
          </button>
          <button onClick={() => navigate(`/preview/${id}`)} className="btn-primary text-xs">
            <Eye className="w-3.5 h-3.5" /> Prévisualiser
          </button>
        </div>
      </div>

      {/* ─── 3 colonnes ─── */}
      <div className="flex-1 flex overflow-hidden">
        {/* Colonne gauche */}
        <aside className="w-64 bg-white border-r border-unitep-border flex flex-col shrink-0">
          <DocumentTree
            document={doc}
            selectedSection={selectedSection}
            selectedStep={selectedStep}
            onSelectSection={(id) => { setSelectedSection(id); setSelectedStep(null); }}
            onSelectStep={(secId, stepId) => { setSelectedSection(secId); setSelectedStep(stepId); }}
            onAddSection={handleAddSection}
            onAddStep={handleAddStep}
            onAddAnnex={handleAddAnnex}
            onRemoveSection={(sid) => removeSection(doc.id, sid)}
            onRemoveStep={(sid, stid) => removeStep(doc.id, sid, stid)}
            onMoveSection={(sid, dir) => moveSection(doc.id, sid, dir)}
            onMoveStep={(sid, stid, dir) => moveStep(doc.id, sid, stid, dir)}
            readOnly={readOnly}
          />
        </aside>

        {/* Colonne centrale */}
        <main className="flex-1 overflow-auto bg-unitep-gray">
          <div className="max-w-4xl mx-auto p-6">
            {readOnly && (
              <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 px-4 py-3 rounded-md mb-4 flex items-center gap-2 text-sm">
                <Lock className="w-4 h-4" />
                <span><strong>Document approuvé.</strong> Lecture seule. Créez une nouvelle révision pour modifier.</span>
                <button onClick={handleNewRevision} className="ml-auto text-xs underline font-medium">
                  Créer une révision
                </button>
              </div>
            )}

            {selectedSec && (
              <SectionEditor
                section={selectedSec}
                index={doc.sections.indexOf(selectedSec) + 1}
                readOnly={readOnly}
                onChange={(patch) => handleSectionChange(selectedSec.id, patch)}
              />
            )}

            {selectedSec && (
              <div className="mt-4 space-y-3">
                {(selectedSec.steps || []).map((st, i) => (
                  <div key={st.id} id={`step-${st.id}`}>
                    <StepEditor
                      step={st}
                      number={i + 1}
                      sectionNumber={doc.sections.indexOf(selectedSec) + 1}
                      readOnly={readOnly}
                      onChange={(p) => handleStepChange(selectedSec.id, st.id, p)}
                      onRemove={() => { if (confirm('Supprimer cette étape ?')) removeStep(doc.id, selectedSec.id, st.id); }}
                      onMoveUp={() => moveStep(doc.id, selectedSec.id, st.id, 'up')}
                      onMoveDown={() => moveStep(doc.id, selectedSec.id, st.id, 'down')}
                    />
                  </div>
                ))}

                {!readOnly && (
                  <button
                    onClick={() => handleAddStep(selectedSec.id)}
                    className="w-full py-3 border-2 border-dashed border-unitep-border rounded-md text-slate-500 hover:border-unitep-navy hover:text-unitep-navy hover:bg-white transition-all flex items-center justify-center gap-2 text-sm font-medium"
                  >
                    <PlusCircle className="w-4 h-4" />
                    Ajouter une étape (Ctrl+Shift+N)
                  </button>
                )}
              </div>
            )}

            {!selectedSec && (
              <div className="text-center py-20">
                <FileText className="w-16 h-16 text-slate-300 mx-auto mb-3" />
                <div className="text-slate-500 mb-4">Sélectionnez une section dans l'arborescence</div>
                {!readOnly && (
                  <button onClick={handleAddSection} className="btn-primary">
                    <PlusCircle className="w-4 h-4" /> Créer une section
                  </button>
                )}
              </div>
            )}
          </div>
        </main>

        {/* Colonne droite */}
        {rightOpen && (
          <aside className="w-72 bg-white border-l border-unitep-border flex flex-col shrink-0 overflow-auto">
            <RightPanel
              doc={doc}
              stats={stats}
              lastSaved={lastSaved}
              readOnly={readOnly}
              selectedStep={selectedStepObj}
              onUpdate={(p) => update(doc.id, p)}
              onValidate={handleValidate}
              onNewRevision={handleNewRevision}
            />
          </aside>
        )}
      </div>

      <div className="bg-white border-t border-unitep-border px-4 py-1.5 flex items-center justify-between text-[11px] text-slate-500 shrink-0">
        <div className="flex items-center gap-3">
          <span><strong>{stats.totalSteps}</strong> étapes</span>
          <span>·</span>
          <span><strong>{stats.completedSteps}</strong> complètes</span>
          <span>·</span>
          <span><strong>{stats.withImage}</strong> illustrées</span>
        </div>
        <div className="flex items-center gap-3">
          <span>Dernière sauvegarde : {lastSaved ? formatDateTime(lastSaved) : formatDateTime(doc.updatedAt)}</span>
          <span className="text-emerald-600">● Autosave actif</span>
        </div>
      </div>
    </div>
  );
}

function SectionEditor({ section, index, readOnly, onChange }) {
  return (
    <div className="card p-4 mb-3">
      <div className="flex items-center gap-2 mb-3">
        <div className="badge bg-unitep-navy text-white font-mono">{index}.</div>
        <input
          type="text"
          value={section.title || ''}
          onChange={(e) => onChange({ title: e.target.value })}
          disabled={readOnly}
          className="flex-1 font-bold text-base bg-transparent border-0 outline-none uppercase text-unitep-navy focus:bg-slate-50 px-2 py-1 rounded"
          placeholder="TITRE DE LA SECTION"
        />
      </div>
      <textarea
        value={section.body || ''}
        onChange={(e) => onChange({ body: e.target.value })}
        disabled={readOnly}
        placeholder="Texte introductif de la section (optionnel)..."
        className="input min-h-[80px] text-sm"
      />
    </div>
  );
}

function RightPanel({ doc, stats, lastSaved, readOnly, selectedStep, onUpdate, onValidate, onNewRevision }) {
  const [tab, setTab] = useState('meta');
  return (
    <div className="flex flex-col h-full">
      <div className="border-b border-unitep-border flex">
        {[
          { id: 'meta', label: 'Métadonnées', icon: SettingsIcon },
          { id: 'cover', label: 'Page de garde', icon: FileText },
          { id: 'history', label: 'Historique', icon: History },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 px-2 py-2 text-[11px] font-medium border-b-2 flex items-center justify-center gap-1 ${
              tab === t.id ? 'border-unitep-navy text-unitep-navy' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <t.icon className="w-3.5 h-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-auto p-3 space-y-3">
        {tab === 'meta' && (
          <>
            <div>
              <ProgressBar value={stats.completedSteps} max={Math.max(stats.totalSteps, 1)} label="Étapes complètes" color="success" />
              <ProgressBar value={stats.withImage} max={Math.max(stats.totalSteps, 1)} label="Étapes illustrées" color="navy" />
            </div>

            <div className="card p-3">
              <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-2">Document</div>
              <Mini label="Type" value={doc.type} />
              <Mini label="Catégorie" value={doc.category} />
              <Mini label="Statut" value={doc.status === 'draft' ? 'Brouillon' : doc.status === 'approved' ? 'Approuvé' : 'Archivé'} />
              <Mini label="Sections" value={doc.sections?.length || 0} />
            </div>

            {doc.product?.model && (
              <div className="card p-3">
                <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-2">Produit</div>
                <Mini label="Marque" value={doc.product.brand} />
                <Mini label="Modèle" value={doc.product.model} />
                <Mini label="Version HW" value={doc.product.hwVersion} />
                <Mini label="Firmware" value={doc.product.firmware} />
              </div>
            )}

            {selectedStep && (
              <div className="card p-3 border-unitep-navy/30 bg-unitep-navy/5">
                <div className="text-[10px] uppercase font-bold tracking-wider text-unitep-navy mb-2">Étape sélectionnée</div>
                <div className="text-xs font-semibold mb-1">{selectedStep.title}</div>
                <div className="flex flex-wrap gap-1">
                  {selectedStep.critical && <span className="badge bg-unitep-step text-white">Critique</span>}
                  {selectedStep.image && <span className="badge bg-emerald-100 text-emerald-800">Illustrée</span>}
                  {selectedStep.note && <span className={`badge ${selectedStep.note.type === 'danger' ? 'bg-unitep-danger text-white' : selectedStep.note.type === 'warning' ? 'bg-unitep-warning text-amber-900' : 'bg-unitep-info text-white'}`}>Note {selectedStep.note.type}</span>}
                </div>
              </div>
            )}

            {!readOnly && (
              <div className="space-y-2 pt-2">
                <button onClick={onValidate} className="btn-primary w-full text-xs">
                  <Sparkles className="w-3.5 h-3.5" /> Valider et approuver
                </button>
              </div>
            )}
          </>
        )}

        {tab === 'cover' && (
          <CoverEditor doc={doc} readOnly={readOnly} onUpdate={onUpdate} />
        )}

        {tab === 'history' && (
          <div className="space-y-2">
            <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Indices de révision</div>
            {(doc.indices || []).map((ind, i) => (
              <div key={i} className="card p-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className="badge bg-unitep-navy text-white font-mono">Ind. {ind.letter}</span>
                  <span className="text-xs text-slate-500">{ind.date}</span>
                </div>
                <div className="text-xs text-slate-700 mb-1">{ind.nature}</div>
                <div className="text-[11px] text-slate-500 grid grid-cols-3 gap-1 mt-2">
                  <div><div className="text-[9px] uppercase opacity-70">Réd.</div>{ind.writer || '—'}</div>
                  <div><div className="text-[9px] uppercase opacity-70">Vér.</div>{ind.verifier || '—'}</div>
                  <div><div className="text-[9px] uppercase opacity-70">Appr.</div>{ind.approver || '—'}</div>
                </div>
              </div>
            ))}
            {!readOnly && (
              <button onClick={onNewRevision} className="btn-secondary w-full text-xs mt-2">
                <PlusCircle className="w-3.5 h-3.5" /> Nouvelle révision
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Mini({ label, value }) {
  return (
    <div className="flex justify-between gap-2 text-xs py-0.5">
      <span className="text-slate-500">{label}</span>
      <span className="font-medium text-slate-800 text-right">{value || '—'}</span>
    </div>
  );
}

function CoverEditor({ doc, readOnly, onUpdate }) {
  const cover = doc.cover || {};
  const set = (key, val) => onUpdate({ cover: { ...cover, [key]: val } });
  return (
    <div className="space-y-2">
      <Cf label="Entité émettrice" value={cover.entity} onChange={(v) => set('entity', v)} disabled={readOnly} />
      <Cf label="Résumé" value={cover.summary} onChange={(v) => set('summary', v)} disabled={readOnly} multiline />
      <Cf label="Documents associés" value={cover.associatedDocs} onChange={(v) => set('associatedDocs', v)} disabled={readOnly} />
      <Cf label="Processus" value={cover.process} onChange={(v) => set('process', v)} disabled={readOnly} />
      <Cf label="Périmètre" value={cover.perimeter} onChange={(v) => set('perimeter', v)} disabled={readOnly} multiline />
      <Cf label="Date d'applicabilité" value={cover.applicabilityDate} onChange={(v) => set('applicabilityDate', v)} disabled={readOnly} />
      <div>
        <div className="label">Accessibilité</div>
        <select
          className="input text-xs"
          value={cover.accessibility || 'INTERNE'}
          onChange={(e) => set('accessibility', e.target.value)}
          disabled={readOnly}
        >
          {['LIBRE', 'INTERNE', 'RESTREINT', 'CONFIDENTIEL'].map((a) => <option key={a}>{a}</option>)}
        </select>
      </div>
      <Cf label="Diffusion interne" value={cover.diffusionInternal} onChange={(v) => set('diffusionInternal', v)} disabled={readOnly} multiline />
      <Cf label="Diffusion externe" value={cover.diffusionExternal} onChange={(v) => set('diffusionExternal', v)} disabled={readOnly} multiline />
    </div>
  );
}

function Cf({ label, value, onChange, disabled, multiline }) {
  return (
    <div>
      <div className="label">{label}</div>
      {multiline ? (
        <textarea
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          className="input text-xs min-h-[50px]"
        />
      ) : (
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          className="input text-xs"
        />
      )}
    </div>
  );
}
