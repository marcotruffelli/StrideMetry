// Statistiche di base
import { t } from '../i18n/index.js';
import { fmtNum } from './format.js';

// Mediana e coefficiente di variazione per analisi euristica di lap e andature
export const med = (a) => {
  const s = [...a].sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)];
};

export const cvar = (a) => {
  const m = a.reduce((x, y) => x + y, 0) / a.length;
  return m ? Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length) / m : 0;
};

// Regressione lineare sui valori non nulli per tracciare la linea di tendenza e la variazione %
export function trend(v) {
  const p = v.map((y, i) => [i, y]).filter((q) => q[1] != null);
  if (p.length < 2) return null;
  const n = p.length;
  const sx = p.reduce((s, q) => s + q[0], 0);
  const sy = p.reduce((s, q) => s + q[1], 0);
  const sxx = p.reduce((s, q) => s + q[0] * q[0], 0);
  const sxy = p.reduce((s, q) => s + q[0] * q[1], 0);
  const den = n * sxx - sx * sx;
  if (!den) return null;

  const m = (n * sxy - sx * sy) / den;
  const b = (sy - m * sx) / n;
  const i0 = p[0][0];
  const i1 = p.at(-1)[0];
  const y0 = b + m * i0;
  const y1 = b + m * i1;
  return {
    fit: v.map((_, i) => (i >= i0 && i <= i1 ? b + m * i : null)),
    pct: y0 ? ((y1 - y0) / Math.abs(y0)) * 100 : 0
  };
}

// Restituisce etichetta e classe CSS del giudizio in base alla direzione desiderata (better: 1, -1, 0)
export const verdict = (pct, better) =>
  Math.abs(pct) < 1
    ? [t('Stable'), 'mid']
    : better === 0
      ? [pct > 0 ? t('Rising') : t('Falling'), '']
      : pct * better > 0
        ? [t('Improving'), 'up']
        : [t('Declining'), 'hot'];

export const arrow = (p) => (p > 0 ? '▲ +' : p < 0 ? '▼ ' : '') + fmtNum(p, 1) + '%';
