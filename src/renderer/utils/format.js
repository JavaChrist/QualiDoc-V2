export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export function formatDate(d) {
  const date = d ? new Date(d) : new Date();
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function formatDateTime(d) {
  const date = d ? new Date(d) : new Date();
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, '0');
  const mn = String(date.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${mn}`;
}

export function nextIndex(letter) {
  if (!letter) return 'A';
  const code = letter.toUpperCase().charCodeAt(0);
  if (code < 65 || code >= 90) return 'A';
  return String.fromCharCode(code + 1);
}

export function generateReference(type, category) {
  const typeMap = {
    'Procédure': 'PRO',
    'Mode Opératoire': 'MOP',
    'Note technique': 'NOT',
    'Guide installation': 'GUI',
  };
  const catMap = {
    'Caméra': 'CAM',
    'NVR': 'NVR',
    'DVR': 'DVR',
    'Switch PoE': 'SWP',
    'VMS': 'VMS',
    'Accessoire': 'ACC',
  };
  const t = typeMap[type] || 'DOC';
  const c = catMap[category] || 'GEN';
  const yy = String(new Date().getFullYear()).slice(2);
  const seq = Math.floor(Math.random() * 900) + 100;
  return `UNITEP-VID-${t}-${c}-${yy}${seq}`;
}
