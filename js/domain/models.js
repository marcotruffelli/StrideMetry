// Normalizzazione al passo di riferimento
import { S } from '../core/state.js';
import { catOk } from '../data/queries.js';
import { med } from '../utils/stats.js';

// Modelli di regressione lineare (velocità vs FC / falcata / cadenza) per normalizzare al passo di riferimento
let MODELS = {};

export function buildModels(cat) {
  const H = S.acts.filter((a) => catOk(a, cat) && a.clean_metrics?.pace && a.clean_metrics.time >= 300);
  const out = {};

  for (const k of ['hr', 'stride', 'cad']) {
    const P = H.filter((a) => a.clean_metrics[k] != null).map((a) => [
      1000 / a.clean_metrics.pace,
      a.clean_metrics[k]
    ]);
    if (P.length < 6) {
      out[k] = null;
      continue;
    }
    const n = P.length;
    const mx = P.reduce((s, p) => s + p[0], 0) / n;
    const my = P.reduce((s, p) => s + p[1], 0) / n;
    const sxx = P.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
    const sxy = P.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0);
    out[k] = sxx > 0.01 ? { b: sxy / sxx, a: my - (sxy / sxx) * mx, vref: med(P.map((p) => p[0])) } : null;
  }
  MODELS = out;
  return out;
}

// Recupera il valore di una metrica (anche corretta al passo di riferimento se suffissata con "_adj")
export const metricValue = (a, k) => {
  const c = a.clean_metrics;
  if (!c) return null;
  if (k.endsWith('_adj')) {
    const b = k.slice(0, -4);
    const m = MODELS[b];
    return m && c[b] != null && c.pace ? c[b] - m.b * (1000 / c.pace - m.vref) : null;
  }
  return c[k] ?? null;
};
