// Riquadri di recupero, carico e settimana
import { t, weekday } from '../../i18n/index.js';
import { ago, shortDate } from '../../utils/dates.js';
import { fix, fmtDuration, fmtShortDuration } from '../../utils/format.js';
import { area, bars, head, hours, km, sum } from '../shared.js';

const weekDays = () => {
  const n = (new Date().getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => ago(n - i));
};

// Carico di Banister semplificato: durata per intensità cardiaca
function trainingLoad(S) {
  const max = Math.max(160, ...S.daily.map((d) => d.daily_max_hr).filter((v) => v < 220));
  const rest = S.daily.filter((d) => d.resting_hr).at(-1)?.resting_hr || 55;
  const load = {};
  S.acts.forEach((a) => {
    const hr = a.clean_metrics?.hr;
    const k = hr ? Math.max(0, (hr - rest) / (max - rest)) : 0.6;
    load[a.date] = (load[a.date] || 0) + (a.total_time_s / 60) * k;
  });
  const out = [];
  let fit = 0;
  let fat = 0;
  for (let i = 180; i >= 0; i--) {
    const l = load[ago(i)] || 0;
    fit += (l - fit) / 42;
    fat += (l - fat) / 7;
    out.push({ d: ago(i), fit, fat });
  }
  return out.slice(-42);
}

export function oggi(S, chart) {
  // Lo stress di oggi è ancora parziale
  const series = (k) =>
    S.daily.filter((d) => d[k] != null && d.date >= ago(35) && (k !== 'stress_avg' || d.date < ago(0)));
  let score = 70;
  let n = 0;
  const M = [
    ['hrv_ms', 150, 1],
    ['resting_hr', 250, -1],
    ['sleep_h', 30, 1]
  ];
  M.forEach(([k, w, dir]) => {
    const D = series(k);
    const base = D.slice(-29, -1).map((d) => d[k]);
    if (base.length >= 7 && D.at(-1).date >= ago(2)) {
      const m = sum(base) / base.length;
      score += ((D.at(-1)[k] - m) / m) * w * dir;
      n++;
    }
  });
  const s = n >= 2 ? Math.round(Math.max(1, Math.min(100, score))) : null;
  const advice =
    s >= 75 ? t('You can push.') : s >= 55 ? t('Train as planned.') : t('Better take an easy day.');
  head(s == null ? t('Sync to see how you are doing.') : t('Recovery {s}. {advice}', { s, advice }));

  const last = (k) => series(k).at(-1)?.[k];
  const F = trainingLoad(S);
  const now = F.at(-1);
  const bal = now.fit - now.fat;
  const week = weekDays();
  const run = S.acts[0];
  const race = (S.races || [])
    .filter((r) => r.date >= ago(0) && !r.result_time_s)
    .sort((a, b) => (a.date > b.date ? 1 : -1))[0];
  const metric = (title, k, unit, d = 0) =>
    `<div class="card"><h2>${title}</h2><p class="big">${fix(last(k), d)}<em>${unit}</em></p>${area(
      series(k)
        .slice(-28)
        .map((x) => x[k])
    )}</div>`;

  const html = `<div class="bento">
<div class="card tall"><h2>${t('Recovery')}</h2><div class="ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52"/><circle class="v" cx="60" cy="60" r="52" pathLength="100" stroke-dasharray="${s || 0} 100"/></svg><b>${s ?? '–'}</b><span>${t('out of 100')}</span></div>
<dl><dt>HRV</dt><dd>${fix(last('hrv_ms'))} ms</dd><dt>${t('Resting HR')}</dt><dd>${fix(last('resting_hr'))} bpm</dd><dt>${t('Sleep')}</dt><dd>${fmtDuration(last('sleep_h'))}</dd><dt>${t('Stress')}</dt><dd>${fix(last('stress_avg'))}</dd><dt>VO2 max</dt><dd>${fix(last('vo2_max'))}</dd></dl><small>${t('Rough estimate, not medical advice.')}</small></div>
<div class="card"><h2>${t('This week')}</h2><p class="big">${fmtDuration(hours(S.acts.filter((a) => a.date >= week[0])))}</p>${bars(week.map((d, i) => [weekday(d, 'narrow'), km(S.acts.filter((a) => a.date === d))]))}</div>
<div class="card ${run ? 'run' : ''}" data-id="${run?.id || ''}"><h2>${t('Last run')}</h2><p class="big">${run ? fix(run.total_distance_m / 1000, 1) : '–'}<em>km</em></p><p class="hint">${run ? `${shortDate(run.date)}, ${t('HR')} ${fix(run.clean_metrics?.hr)}` : t('No runs')}</p>${area(
    S.acts
      .slice(0, 12)
      .map((a) => a.total_distance_m)
      .reverse()
  )}</div>
<div class="card" data-t="race"><h2>${race ? t('Next race') : t('Races')}</h2><p class="big">${race ? Math.round((Date.parse(race.date) - Date.parse(ago(0))) / 864e5) : '+'}<em>${race ? t('days') : ''}</em></p><p class="hint" id="rn"></p></div>
<div class="card wide"><h2>${t('Training load')}</h2><p class="big">${bal > 0 ? '+' : ''}${fix(bal)}<em>${t('form:')} ${bal > 5 ? t('fresh') : bal < -10 ? t('fatigued') : t('balanced')}</em></p><canvas id="ff"></canvas></div>
<div class="card"><h2>${t('Sleep, last 7 nights')}</h2><p class="big">${fmtDuration(last('sleep_h'))}</p>${bars(
    series('sleep_h')
      .slice(-7)
      .map((d) => [shortDate(d.date).slice(0, 2), d.sleep_h]),
    fmtShortDuration
  )}</div>
${metric(t('Heart rate variability'), 'hrv_ms', 'ms')}${metric(t('Resting HR'), 'resting_hr', 'bpm')}${metric(t('Stress'), 'stress_avg', t('out of 100'))}
</div><h2 class="section">${t('Trends over time')}</h2>`;

  const draw = () => {
    document.querySelector('#rn').textContent = race ? race.name : t('Add your goal');
    const line = (label, k, color) => ({
      label,
      data: F.map((x) => +x[k].toFixed(1)),
      borderColor: color,
      pointRadius: 0,
      tension: 0.35
    });
    chart('ff', {
      type: 'line',
      data: {
        labels: F.map((x) => shortDate(x.d)),
        datasets: [line(t('Fitness'), 'fit', '#12A8F0'), line(t('Fatigue'), 'fat', '#8FA3BF')]
      },
      options: {
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        scales: { x: { ticks: { maxTicksLimit: 6 } } }
      }
    });
  };
  return { html, draw };
}
