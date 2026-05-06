/**
 * Table des matières automatique reproduisant le style UNITEP avec
 * lignes pointillées et numéros de page.
 */
export default function TableOfContents({ sections = [], pageMap = {} }) {
  let n1 = 0;
  return (
    <div style={{ fontFamily: 'Arial, sans-serif' }}>
      <div style={{
        background: '#003366', color: 'white', padding: '4px 8px',
        fontWeight: 700, fontSize: '10pt', textTransform: 'uppercase', marginBottom: '8pt',
      }}>
        Table des matières
      </div>
      {sections.map((s) => {
        n1 += 1;
        const num = `${n1}.`;
        const page = pageMap[s.id] || '';
        return (
          <div key={s.id}>
            <TocLine label={`${num} ${s.title?.toUpperCase() || ''}`} page={page} bold />
            {Array.isArray(s.children) && s.children.map((c, ci) => (
              <TocLine
                key={c.id}
                label={`${n1}.${ci + 1}. ${c.title?.toUpperCase() || ''}`}
                page={pageMap[c.id] || ''}
                indent={1}
              />
            ))}
            {(s.steps || []).map((st, si) => (
              <TocLine
                key={st.id}
                label={`${n1}.${si + 1}. ${st.title || ''}`}
                page={pageMap[st.id] || ''}
                indent={1}
                muted
              />
            ))}
          </div>
        );
      })}
    </div>
  );
}

function TocLine({ label, page, indent = 0, bold = false, muted = false }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'baseline',
      paddingLeft: `${indent * 16}px`,
      fontSize: bold ? '10pt' : '9pt',
      fontWeight: bold ? 700 : 400,
      color: muted ? '#444' : '#000',
      marginBottom: 2,
    }}>
      <span style={{ whiteSpace: 'nowrap' }}>{label}</span>
      <span style={{
        flex: 1,
        borderBottom: '1px dotted #888',
        margin: '0 4px',
        position: 'relative',
        top: '-3px',
      }} />
      <span>{page}</span>
    </div>
  );
}
