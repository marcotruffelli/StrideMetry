// Date e periodi
import { locale } from '../i18n/index.js';
export const isoDay = (x) =>
  `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;

export const ago = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return isoDay(d);
};

const format = (iso, options) => new Date(`${iso}T00:00`).toLocaleDateString(locale, options);

export const shortDate = (d) => format(d, { day: '2-digit', month: '2-digit' });

export const longDate = (d) => format(d, { day: '2-digit', month: '2-digit', year: 'numeric' });

export const diffDays = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

// Chiave di raggruppamento temporale (anno, mese o inizio settimana di lunedì) ed etichetta
export const periodKey = (d, g) => {
  if (g === 'year') return d.slice(0, 4);
  if (g === 'month') return d.slice(0, 7);
  const x = new Date(d + 'T00:00');
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return isoDay(x);
};

// Calcola l'intervallo { a, b } per periodi predefiniti o date personalizzate
export function range(per, off, from, to) {
  const N = { d7: 7, d30: 30, d365: 365 }[per];
  if (!N) return { a: from, b: to };
  const b = new Date();
  b.setHours(0, 0, 0, 0);
  b.setDate(b.getDate() + N * off);
  const a = new Date(b);
  a.setDate(a.getDate() - (N - 1));
  return { a: isoDay(a), b: isoDay(b) };
}

export const rlabel = (per, r) => `${longDate(r.a)} – ${longDate(r.b)}`;
