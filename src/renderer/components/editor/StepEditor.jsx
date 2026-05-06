import { useState } from 'react';
import { GripVertical, AlertTriangle, Info, OctagonAlert, Trash2, ArrowUp, ArrowDown, Edit3 } from 'lucide-react';
import StepNumber from '../preview/StepNumber.jsx';
import ImageDropzone from './ImageDropzone.jsx';
import AnnotationCanvas from './AnnotationCanvas.jsx';

const NOTE_TYPES = [
  { id: 'info', label: 'Note', icon: Info, color: 'bg-unitep-info-bg border-unitep-info text-cyan-900' },
  { id: 'warning', label: 'Attention', icon: AlertTriangle, color: 'bg-unitep-warning-bg border-unitep-warning text-amber-900' },
  { id: 'danger', label: 'Danger', icon: OctagonAlert, color: 'bg-unitep-danger-bg border-unitep-danger text-red-900' },
];

/**
 * Éditeur d'une étape technique simplifié au gabarit UNITEP :
 * Numéro · Texte de l'action · Illustration · Case à cocher de validation.
 *
 * Champs :
 *  - title          : titre de l'étape (apparaît au-dessus dans l'éditeur, pas dans le rendu UNITEP)
 *  - description    : texte unique multiligne contenant l'action à réaliser
 *  - image          : capture d'écran (avec annotations optionnelles)
 *  - critical       : marque l'étape comme critique (bordure orange)
 *  - note           : encadré optionnel { type: info|warning|danger, text }
 */
export default function StepEditor({
  step,
  number,
  sectionNumber,
  readOnly = false,
  onChange,
  onRemove,
  onMoveUp,
  onMoveDown,
}) {
  const [annotating, setAnnotating] = useState(false);
  const update = (patch) => onChange?.({ ...step, ...patch });

  const setNoteType = (type) => {
    if (step.note?.type === type) {
      update({ note: null });
    } else {
      update({ note: { type, text: step.note?.text || '' } });
    }
  };

  return (
    <div
      className={`bg-white border rounded-md transition-all ${
        step.critical
          ? 'border-l-4 border-l-unitep-step border-y border-r border-unitep-border bg-unitep-step-bg/30'
          : 'border-unitep-border'
      }`}
    >
      {/* Header : numéro · titre · actions */}
      <div className="flex items-center gap-3 p-3 border-b border-unitep-border bg-slate-50/60">
        <GripVertical className="w-4 h-4 text-slate-300 cursor-grab" />
        <StepNumber n={number} critical={step.critical} size="sm" />
        <input
          type="text"
          value={step.title || ''}
          onChange={(e) => update({ title: e.target.value })}
          disabled={readOnly}
          placeholder="Titre de l'étape (optionnel)"
          className="flex-1 bg-transparent border-0 outline-none font-semibold text-sm text-slate-900 focus:ring-0"
        />
        <span className="text-xs text-slate-400 font-mono whitespace-nowrap">
          {sectionNumber}.{number}
        </span>
        {!readOnly && (
          <div className="flex items-center gap-0.5">
            <IconBtn title="Monter" icon={ArrowUp} onClick={onMoveUp} />
            <IconBtn title="Descendre" icon={ArrowDown} onClick={onMoveDown} />
            <IconBtn title="Supprimer" icon={Trash2} onClick={onRemove} danger />
          </div>
        )}
      </div>

      {/* Body : texte + illustration */}
      <div className="p-4 grid grid-cols-2 gap-4">
        {/* Colonne gauche : texte unique */}
        <div className="space-y-3">
          <div>
            <label className="label">Action à réaliser</label>
            <textarea
              className="input min-h-[160px] text-sm leading-relaxed"
              value={step.description || ''}
              onChange={(e) => update({ description: e.target.value })}
              disabled={readOnly}
              placeholder={`-Cliquez sur [Maintenance] puis sur [Mise à niveau] à droite\n-Vous pouvez aussi voir la version actuelle du firmware de la caméra`}
            />
            <div className="text-xs text-slate-500 mt-1">
              Astuce : commencez chaque action par <code className="bg-slate-100 px-1 rounded">-</code>, mettez les <strong>boutons entre crochets</strong> <code className="bg-slate-100 px-1 rounded">[Maintenance]</code>.
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-xs cursor-pointer text-slate-700">
              <input
                type="checkbox"
                checked={!!step.critical}
                onChange={(e) => update({ critical: e.target.checked })}
                disabled={readOnly}
                className="rounded border-unitep-border text-unitep-step focus:ring-unitep-step"
              />
              <span>Étape <strong className="text-unitep-step">critique</strong></span>
            </label>

            <div className="flex items-center gap-1">
              <span className="text-xs text-slate-400 mr-1">Encadré :</span>
              {NOTE_TYPES.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setNoteType(id)}
                  disabled={readOnly}
                  title={label}
                  className={`p-1.5 rounded transition-colors text-xs ${
                    step.note?.type === id
                      ? id === 'info' ? 'bg-unitep-info text-white'
                        : id === 'warning' ? 'bg-unitep-warning text-amber-900'
                        : 'bg-unitep-danger text-white'
                      : 'text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
          </div>

          {step.note && (
            <div className={`border-l-4 px-3 py-2 rounded ${NOTE_TYPES.find((n) => n.id === step.note.type)?.color}`}>
              <textarea
                className="w-full bg-transparent border-0 outline-none text-xs resize-none"
                rows={2}
                value={step.note.text || ''}
                onChange={(e) => update({ note: { ...step.note, text: e.target.value } })}
                disabled={readOnly}
                placeholder={`Texte de la note ${NOTE_TYPES.find((n) => n.id === step.note.type)?.label.toLowerCase()}...`}
              />
            </div>
          )}
        </div>

        {/* Colonne droite : illustration */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="label mb-0">Illustration</label>
            {step.image && !readOnly && (
              <button
                type="button"
                onClick={() => setAnnotating(true)}
                className="text-xs text-unitep-navy hover:underline flex items-center gap-1"
              >
                <Edit3 className="w-3 h-3" /> Annoter ({step.annotations?.length || 0})
              </button>
            )}
          </div>
          <ImageDropzone
            value={step.image}
            onChange={(img) => update({ image: img, annotations: img ? step.annotations : [] })}
            onAnnotate={() => setAnnotating(true)}
            height={220}
          />
        </div>
      </div>

      {annotating && step.image && (
        <AnnotationCanvas
          image={step.image}
          annotations={step.annotations || []}
          onSave={(items) => { update({ annotations: items }); setAnnotating(false); }}
          onClose={() => setAnnotating(false)}
        />
      )}
    </div>
  );
}

function IconBtn({ icon: Icon, onClick, title, danger }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`p-1.5 rounded transition-colors ${
        danger ? 'text-slate-400 hover:bg-red-50 hover:text-unitep-danger' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
      }`}
    >
      <Icon className="w-3.5 h-3.5" />
    </button>
  );
}
