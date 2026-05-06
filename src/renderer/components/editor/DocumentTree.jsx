import { useState } from 'react';
import {
  ChevronRight, ChevronDown, FileText, ListOrdered, Plus, MoreVertical,
  Trash2, ArrowUp, ArrowDown, BookOpen,
} from 'lucide-react';

/**
 * Arborescence du document : sections (chapitres niveau 1) + leurs étapes.
 * Permet la sélection, l'ajout, la suppression et le déplacement.
 */
export default function DocumentTree({
  document, selectedSection, selectedStep, onSelectSection, onSelectStep,
  onAddSection, onAddStep, onAddAnnex, onRemoveSection, onRemoveStep,
  onMoveSection, onMoveStep, readOnly = false,
}) {
  const [expanded, setExpanded] = useState(() => {
    const init = {};
    document.sections?.forEach((s) => { init[s.id] = true; });
    return init;
  });
  const [menu, setMenu] = useState(null);

  const toggle = (id) => setExpanded((e) => ({ ...e, [id]: !e[id] }));

  return (
    <div className="flex flex-col h-full" onClick={() => setMenu(null)}>
      <div className="px-3 py-2 border-b border-unitep-border flex items-center gap-2">
        <BookOpen className="w-4 h-4 text-unitep-navy" />
        <div className="font-bold text-sm text-unitep-navy uppercase tracking-wide">Structure</div>
      </div>

      <div className="flex-1 overflow-auto py-2">
        {(document.sections || []).map((s, i) => (
          <div key={s.id} className="mb-0.5">
            <div
              className={`group flex items-center gap-1 pl-2 pr-1 py-1.5 rounded mx-1 cursor-pointer text-sm transition-colors ${
                selectedSection === s.id && !selectedStep
                  ? 'bg-unitep-navy text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
              onClick={() => onSelectSection(s.id)}
            >
              <button
                onClick={(e) => { e.stopPropagation(); toggle(s.id); }}
                className="p-0.5 hover:bg-black/10 rounded"
              >
                {expanded[s.id] ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
              </button>
              <span className="font-mono text-xs opacity-70">{i + 1}.</span>
              <span className="flex-1 truncate font-semibold uppercase">{s.title || 'Sans titre'}</span>
              {!readOnly && (
                <div className="relative" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => setMenu(menu === s.id ? null : s.id)}
                    className={`p-0.5 rounded ${selectedSection === s.id && !selectedStep ? 'hover:bg-white/20' : 'hover:bg-slate-200 opacity-0 group-hover:opacity-100'}`}
                  >
                    <MoreVertical className="w-3.5 h-3.5" />
                  </button>
                  {menu === s.id && (
                    <div className="absolute right-0 mt-1 w-44 bg-white border border-unitep-border rounded-md shadow-unitep-lg z-30 py-1">
                      <Mi icon={Plus} onClick={() => { onAddStep(s.id); setMenu(null); }}>Ajouter une étape</Mi>
                      <Mi icon={ArrowUp} onClick={() => { onMoveSection(s.id, 'up'); setMenu(null); }} disabled={i === 0}>Monter</Mi>
                      <Mi icon={ArrowDown} onClick={() => { onMoveSection(s.id, 'down'); setMenu(null); }} disabled={i === document.sections.length - 1}>Descendre</Mi>
                      <div className="border-t border-slate-100 my-1" />
                      <Mi icon={Trash2} danger onClick={() => { if (confirm('Supprimer cette section ?')) { onRemoveSection(s.id); } setMenu(null); }}>
                        Supprimer
                      </Mi>
                    </div>
                  )}
                </div>
              )}
            </div>

            {expanded[s.id] && (
              <div className="pl-7 mt-0.5 space-y-0.5">
                {(s.steps || []).map((st, j) => (
                  <div
                    key={st.id}
                    className={`group flex items-center gap-1.5 py-1 px-2 rounded mx-1 cursor-pointer text-xs transition-colors ${
                      selectedStep === st.id
                        ? 'bg-unitep-navy/10 text-unitep-navy font-medium'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                    onClick={() => onSelectStep(s.id, st.id)}
                  >
                    {st.critical && <span className="w-1 h-3 bg-unitep-step rounded-sm shrink-0" />}
                    <ListOrdered className="w-3 h-3 shrink-0 opacity-60" />
                    <span className="font-mono opacity-60 shrink-0">{i + 1}.{j + 1}</span>
                    <span className="flex-1 truncate">{st.title || '(sans titre)'}</span>
                    {st.image && <FileText className="w-3 h-3 text-emerald-500 shrink-0" title="Image" />}
                    {!readOnly && (
                      <button
                        onClick={(e) => { e.stopPropagation(); if (confirm('Supprimer cette étape ?')) onRemoveStep(s.id, st.id); }}
                        className="opacity-0 group-hover:opacity-100 hover:text-unitep-danger"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => onAddStep(s.id)}
                    className="w-full text-left text-xs text-slate-400 hover:text-unitep-navy hover:bg-slate-50 px-2 py-1 rounded mx-1 flex items-center gap-1.5"
                  >
                    <Plus className="w-3 h-3" />
                    Ajouter étape
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {!readOnly && (
        <div className="border-t border-unitep-border p-2 space-y-1">
          <button onClick={onAddSection} className="btn-secondary w-full text-xs justify-start">
            <Plus className="w-3.5 h-3.5" /> Ajouter une section
          </button>
          <button onClick={onAddAnnex} className="btn-ghost w-full text-xs justify-start">
            <Plus className="w-3.5 h-3.5" /> Ajouter une annexe
          </button>
        </div>
      )}
    </div>
  );
}

function Mi({ icon: Icon, onClick, danger, disabled, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`w-full flex items-center gap-2 px-3 py-1.5 text-xs text-left disabled:opacity-30 disabled:cursor-not-allowed ${
        danger ? 'text-unitep-danger hover:bg-red-50' : 'text-slate-700 hover:bg-slate-50'
      }`}
    >
      <Icon className="w-3.5 h-3.5" />
      {children}
    </button>
  );
}
