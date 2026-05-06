/**
 * Tableau des indices de révision — gabarit UNITEP/EDF.
 * En-têtes : fond gris clair (#E7E6E6), texte noir, conformément au modèle.
 */
export default function RevisionTable({ indices = [] }) {
  const rows = indices.length ? indices : [{ letter: 'A', date: '', nature: '', writer: '', verifier: '', approver: '' }];

  const th = {
    border: '1px solid #000',
    background: '#E7E6E6',
    color: '#000',
    fontWeight: 700,
    padding: '4px 6px',
    fontSize: '8.5pt',
    textAlign: 'center',
  };
  const td = {
    border: '1px solid #000',
    padding: '4px 6px',
    fontSize: '8.5pt',
    background: '#fff',
    textAlign: 'center',
    verticalAlign: 'middle',
  };

  return (
    <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'Arial, sans-serif' }}>
      <thead>
        <tr>
          <th style={{ ...th, width: '6%' }}>Ind.</th>
          <th style={{ ...th, width: '12%' }}>Date</th>
          <th style={{ ...th, width: '40%' }}>Nature des dernières évolutions</th>
          <th style={{ ...th, width: '14%' }}>Rédacteur(s)</th>
          <th style={{ ...th, width: '14%' }}>Vérificateur(s)</th>
          <th style={{ ...th, width: '14%' }}>Approbateur</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            <td style={{ ...td, fontWeight: 700 }}>{r.letter}</td>
            <td style={td}>{r.date}</td>
            <td style={{ ...td, textAlign: 'left' }}>{r.nature}</td>
            <td style={td}>{r.writer}</td>
            <td style={td}>{r.verifier}</td>
            <td style={td}>{r.approver}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
