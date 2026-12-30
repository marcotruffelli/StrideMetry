// Statistiche e consigli di preparazione
import { t } from '../../i18n/index.js';
import { isHard } from '../../domain/training.js';
import { ago, diffDays } from '../../utils/dates.js';
import { fmtNum } from '../../utils/format.js';

const sum = (a) => a.reduce((s, v) => s + v, 0);

const km = (L) => sum(L.map((a) => a.total_distance_m)) / 1000;

export function stats(S, r) {
  const all = S.acts
    .filter((a) => a.date >= r.prep_start && a.date < r.date)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  const runs = all.filter((a) => !a.off_prep);
  const end = ago(0) < r.date ? ago(0) : r.date;
  const weeks = Math.max(1, diffDays(r.prep_start, end) / 7);
  const n = Math.ceil(diffDays(r.prep_start, r.date) / 7);
  // Settimane contate a ritroso dal giorno di gara
  const wk = Array.from({ length: n }, (_, i) =>
    km(runs.filter((a) => Math.floor((diffDays(a.date, r.date) - 1) / 7) === i))
  );
  const hard = (a) => isHard(S.cats, a.category_id);
  const total = km(runs);
  const E = runs.filter((a) => a.clean_metrics?.ef);
  return {
    all,
    runs,
    wk,
    total,
    avg: total / weeks,
    freq: runs.length / weeks,
    long: Math.max(0, ...runs.map((a) => a.total_distance_m / 1000)),
    easy: total ? (km(runs.filter((a) => !hard(a))) / total) * 100 : null,
    ef: E.length ? sum(E.map((a) => a.clean_metrics.ef)) / E.length : null
  };
}

// Formula di Riegel dal risultato recente con distanza più vicina
export function predict(S, r) {
  const best = S.races
    .filter((x) => x.result_time_s && diffDays(x.date, ago(0)) <= 365)
    .sort(
      (a, b) =>
        Math.abs(Math.log(a.distance_m / r.distance_m)) - Math.abs(Math.log(b.distance_m / r.distance_m))
    )[0];
  return best ? best.result_time_s * (r.distance_m / best.distance_m) ** 1.06 : null;
}

export function advice(S, r, s) {
  const left = diffDays(ago(0), r.date);
  const last = (a, b) =>
    km(s.runs.filter((x) => diffDays(x.date, ago(0)) >= a && diffDays(x.date, ago(0)) < b));
  const week = last(0, 7);
  const before = last(7, 28) / 3;
  const out = [];
  if (left <= 14) {
    const peak = Math.max(0, ...s.wk);
    const cut = peak ? (1 - week / peak) * 100 : 0;
    out.push([
      cut >= 40 && cut <= 60,
      t(
        'Taper: last 7 days are {cut}% below your peak week. Reference: 40–60% less, keeping some pace work.',
        { cut: fmtNum(cut, 0) }
      )
    ]);
  } else if (before) {
    const up = (week / before - 1) * 100;
    out.push([
      up <= 30,
      up <= 30
        ? t('Load is under control compared with the previous 3 weeks.')
        : t('Volume +{up}% over the previous 3 weeks: do not increase it further.', { up: fmtNum(up, 0) })
    ]);
  }
  if (s.easy != null) {
    out.push([s.easy >= 70, t('{p}% of km are easy. Reference: about 80%.', { p: fmtNum(s.easy, 0) })]);
  }
  const long = Math.max(
    0,
    ...s.runs.filter((a) => diffDays(a.date, ago(0)) < 21).map((a) => a.total_distance_m / 1000)
  );
  if (left > 14) {
    const need = Math.min(r.distance_m / 1000, 30);
    out.push([
      long >= need * 0.8,
      t('Longest run of the last 3 weeks: {long} km. As a guide, gradually build towards {need} km.', {
        long: fmtNum(long),
        need: fmtNum(need, 0)
      })
    ]);
  }
  return out.map(([ok, t]) => `<p class="tip ${ok ? 'good' : 'warn'}">${t}</p>`).join('');
}
