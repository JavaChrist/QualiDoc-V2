import StepPreview, { StepTableHeader } from './StepPreview.jsx';

/**
 * Page complète UNITEP : header + zone contenu + footer.
 * Utilisée à la fois par la prévisualisation et par l'export PDF.
 */
export default function UnitepPage({ children, pageNumber, totalPages, document, header, footer, accessibility }) {
  return (
    <div className="unitep-page" data-page={pageNumber}>
      <div style={{ position: 'absolute', top: '6mm', left: '6mm', right: '6mm' }}>
        {header}
      </div>
      <div className="unitep-page-content" style={{ marginTop: '14mm' }}>
        {children}
      </div>
      <div style={{ position: 'absolute', bottom: '6mm', left: '6mm', right: '6mm' }}>
        {footer}
      </div>
    </div>
  );
}

/**
 * Rendu d'une section (chapitre niveau 1) avec ses sous-sections et étapes.
 */
export function SectionRender({ section, n }) {
  return (
    <div style={{ marginBottom: '8pt' }}>
      <h2 className="unitep-h1">
        {n}. &nbsp;{section.title?.toUpperCase()}
      </h2>
      {section.body && (
        <div style={{ whiteSpace: 'pre-wrap', fontSize: '10pt', lineHeight: 1.45, textAlign: 'justify', marginBottom: 6 }}>
          {section.body}
        </div>
      )}
      {Array.isArray(section.children) && section.children.map((child, ci) => (
        <div key={child.id} style={{ marginTop: 8 }}>
          <h3 className="unitep-h2">
            {n}.{ci + 1}. &nbsp;{child.title?.toUpperCase()}
          </h3>
          {child.body && (
            <div style={{ whiteSpace: 'pre-wrap', fontSize: '10pt', lineHeight: 1.45, textAlign: 'justify' }}>
              {child.body}
            </div>
          )}
        </div>
      ))}
      {(section.steps || []).length > 0 && (
        <div style={{ marginTop: 8 }}>
          <StepTableHeader />
          {section.steps.map((step, si) => (
            <StepPreview key={step.id} step={step} number={si + 1} />
          ))}
        </div>
      )}
    </div>
  );
}
