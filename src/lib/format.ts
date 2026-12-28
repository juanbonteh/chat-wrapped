export const MEMBER_COLORS = [
  '#1ed760', // verde spotify
  '#ff3d81', // rosa neón
  '#22d3ee', // cian
  '#facc15', // amarillo ácido
  '#a855f7', // morado
  '#ff6b2b', // naranja solar
  '#38bdf8', // celeste
  '#fb7185', // coral
  '#4ade80', // menta
  '#f472b6', // fucsia suave
  '#c084fc', // lavanda
  '#fbbf24', // ámbar
];

export const MONTHS_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export const MONTHS_SHORT_ES = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

// Ordenados de Domingo (0) a Sábado (6) para JS getDay()
export const DAYS_ES = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];

// Ordenados de Lunes (0) a Domingo (6) para el heatmap
export const DAYS_SHORT_MON_ES = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

export function fmtNum(n: number): string {
  return Math.round(n).toLocaleString('es-ES');
}

export function fmtHour(hour: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const suffix = hour < 12 ? 'am' : 'pm';
  return `${h12}:00 ${suffix}`;
}

export function fmtHourCompact(hour: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const suffix = hour < 12 ? 'a' : 'p';
  return `${h12}${suffix}`;
}

export function fmtDurationMs(ms: number): string {
  const secs = Math.max(1, Math.round(ms / 1000));
  if (secs < 60) return `${secs} seg`;
  const mins = ms / 60000;
  if (mins < 60) return `${Math.round(mins)} min`;
  const hours = mins / 60;
  if (hours < 24) {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return m > 0 && h < 6 ? `${h}h ${m}m` : `${h} ${h === 1 ? 'hora' : 'horas'}`;
  }
  const days = Math.round(hours / 24);
  return `${days} ${days === 1 ? 'día' : 'días'}`;
}

export function fmtDateKeyLong(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  return `${d} de ${MONTHS_ES[m - 1].toLowerCase()}`;
}

export function fmtDateShort(ts: number): string {
  const d = new Date(ts);
  return `${d.getDate()} ${MONTHS_SHORT_ES[d.getMonth()].toLowerCase()} ${d.getFullYear()}`;
}

export function getInitials(name: string): string {
  const cleaned = name.replace(/[^\p{L}\p{N}\s]/gu, ' ').trim();
  if (!cleaned) return '?';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function shortName(name: string, maxLen = 16): string {
  const trimmed = name.trim();
  if (trimmed.length <= maxLen) return trimmed;
  const first = trimmed.split(/\s+/)[0];
  if (first.length >= 2 && first.length <= maxLen) return first;
  return trimmed.slice(0, maxLen - 1) + '…';
}

export function bookComparison(words: number): string {
  const principito = 16000;
  const harryPotter1 = 77000;
  const quijote = 380000;
  if (words >= quijote) {
    const times = (words / quijote).toFixed(1).replace('.0', '');
    return `equivale a ${times}× Don Quijote entero`;
  }
  if (words >= harryPotter1 * 1.4) {
    const times = (words / harryPotter1).toFixed(1).replace('.0', '');
    return `equivale a ${times}× Harry Potter y la Piedra Filosofal`;
  }
  if (words >= principito) {
    const times = (words / principito).toFixed(1).replace('.0', '');
    return `equivale a leer El Principito ${times} ${times === '1' ? 'vez' : 'veces'}`;
  }
  const pages = Math.max(1, Math.round(words / 250));
  return `llena unas ${fmtNum(pages)} páginas de un libro`;
}
