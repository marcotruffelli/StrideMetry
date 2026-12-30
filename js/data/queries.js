// Filtri su corse e dati giornalieri
import { S } from '../core/state.js';
import { isoDay } from '../utils/dates.js';

export const catOk = (a, cat) => {
  if (!cat) return true;
  const c = S.cats.find((x) => x.id === a.category_id);
  return !!c && (c.id === cat || c.parent_id === cat);
};

export const runsIn = (r, cat) =>
  S.acts
    .filter((a) => a.date >= r.a && a.date <= r.b && catOk(a, cat))
    .sort((x, y) => ((x.start_time || x.date) < (y.start_time || y.date) ? -1 : 1));

export const dailyIn = (r, k) => S.daily.filter((d) => d.date >= r.a && d.date <= r.b && d[k] != null);

export const acwr = () => {
  const now = new Date();
  const day = (n) => isoDay(new Date(now - n * 864e5));
  const v = (a, b) =>
    S.acts
      .filter((x) => x.date <= day(a) && x.date > day(b))
      .reduce((s, x) => s + x.total_distance_m / 1000, 0);
  const ac = v(0, 7);
  const ch = v(0, 28) / 4;
  return ch ? ac / ch : null;
};
