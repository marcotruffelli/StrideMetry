// Voce Gare
import { t, runTitle } from '../../i18n/index.js';
import { app } from '../../core/app.js';
import { S } from '../../core/state.js';
import { sb } from '../../core/supabase.js';
import { load } from '../../data/load.js';
import { chart } from '../../ui/chart.js';
import { ago, diffDays, longDate } from '../../utils/dates.js';
import { esc } from '../../utils/dom.js';
import { fmtClock, fmtNum } from '../../utils/format.js';
import { openRaceForm } from './form.js';
import { advice, predict, stats } from './preparazione.js';

// Sezione Gare: storico, preparazione, riscontri e confronto
const D = [
  [5000, '5 km'],
  [10000, '10 km'],
  [15000, '15 km'],
  [21097, t('Half marathon')],
  [30000, '30 km'],
  [42195, t('Marathon')]
];

const OFFICIAL = [5000, 10000, 15000, 21097, 30000, 42195];

const isDist = (a, b) => Math.abs(a - b) <= b * 0.005;

const dist = (m) => D.find((d) => d[0] === m)?.[1] || `${+(m / 1000).toFixed(2)} km`;

export function races() {
  const V = document.querySelector('#view');
  const R = [...S.races].sort((a, b) => (a.date < b.date ? 1 : -1));
  const next = [...R].reverse().find((r) => r.date >= ago(0) && !r.result_time_s);
  const s = next?.prep_start ? stats(S, next) : null;
  const pred = next ? predict(S, next) : null;
  const pb = {};
  // Record solo sulle distanze ufficiali: risultato finale o intertempo
  R.forEach((r) => {
    const delay = r.gun_time_s && r.result_time_s ? r.gun_time_s - r.result_time_s : 0;
    OFFICIAL.forEach((d) => {
      const found = isDist(r.distance_m, d)
        ? [[r.distance_m, r.result_time_s]]
        : Object.entries(r.splits || {}).map(([x, t]) => [Number(x), t - delay]);
      found.forEach(([x, time]) => {
        if (!time || Math.abs(x - d) > d * 0.06) return;
        const est = !isDist(x, d);
        const value = est ? (time * d) / x : time;
        if (!pb[d] || value < pb[d].t) pb[d] = { t: value, r, est };
      });
    });
  });

  const P = R.filter((r) => r.prep_start);
  const A = P.find((r) => r.id === S.ra) || P[0];
  const same = P.filter((r) => A && r !== A && r.distance_m === A.distance_m);
  const B = same.find((r) => r.id === S.rb) || same[0];
  const opts = (L, sel) =>
    L.map(
      (r) =>
        `<option value="${r.id}" ${r === sel ? 'selected' : ''}>${esc(r.name)} (${longDate(r.date)})</option>`
    ).join('');
  let cmp = '';
  if (A) {
    const a = stats(S, A);
    const b = B && stats(S, B);
    const rows = [
      [t('Result'), (x) => fmtClock(x.r.result_time_s)],
      [t('Total km'), (x) => fmtNum(x.total, 0)],
      [t('Km per week'), (x) => fmtNum(x.avg)],
      [t('Runs per week'), (x) => fmtNum(x.freq)],
      [t('Longest run (km)'), (x) => fmtNum(x.long)],
      [t('Easy km'), (x) => fmtNum(x.easy, 0) + '%'],
      [t('Efficiency (EF)'), (x) => fmtNum(x.ef, 2)]
    ];
    a.r = A;
    if (b) b.r = B;
    cmp = `<div class="card"><h2>${t('Compare training blocks')}</h2><div class="row"><select id="ra" aria-label="${t('Race A')}">${opts(P, A)}</select>${B ? `<select id="rb" aria-label="${t('Race B')}">${opts(same, B)}</select>` : `<span class="hint">${t('You need another training block for the same distance.')}</span>`}</div>
<table><tr><th></th><th>A</th>${b ? `<th>B</th>` : ''}</tr>${rows.map(([n, f]) => `<tr><td>${n}</td><td>${f(a)}</td>${b ? `<td>${f(b)}</td>` : ''}</tr>`).join('')}</table><canvas id="rc"></canvas></div>`;
  }

  V.innerHTML = `<div class="row"><button class="b" id="add">${t('Add race')}</button></div>${
    next
      ? `<section class="today race" data-race="${next.id}"><div class="count"><b>${diffDays(ago(0), next.date)}</b><span>${t('days')}</span></div><div><h2>${esc(next.name)}</h2><p class="hint">${dist(next.distance_m)}, ${longDate(next.date)}. ${t('Goal {goal}', { goal: fmtClock(next.goal_time_s) })}${pred ? ', ' + t('current estimate {t}', { t: fmtClock(pred) }) : ''}.</p></div></section>`
      : `<div class="card empty">${t('Add your next race to follow your training block.')}</div>`
  }
<div class="grid">${
    s
      ? `<div class="card"><h2>${t('Your training block')}</h2><div class="kpis"><div class="kpi"><b>${fmtNum(s.total, 0)}</b><span>km</span></div><div class="kpi"><b>${fmtNum(s.avg)}</b><span>${t('km per week')}</span></div><div class="kpi"><b>${fmtNum(s.long)}</b><span>${t('longest run')}</span></div></div>${advice(S, next, s)}<p class="hint">${t('General guidance, not a substitute for a coach.')}</p></div>
<div class="card"><h2>${t('Runs in this block')}</h2><div class="scroll">${s.all.map((a) => `<label class="pick"><input type="checkbox" data-run="${a.id}" ${a.off_prep ? '' : 'checked'}><span>${longDate(a.date)} ${esc(runTitle(a.title))}</span><b>${fmtNum(a.total_distance_m / 1000)} km</b></label>`).join('') || `<p class="hint">${t('No runs yet.')}</p>`}</div><p class="hint">${t('Untick runs you did just for fun.')}</p></div>`
      : ''
  }${cmp}
<div class="card"><h2>${t('Personal records')}</h2><div class="kpis">${
    OFFICIAL.filter((d) => pb[d])
      .map(
        (d) =>
          `<div class="kpi"><b>${pb[d].est ? '≈' : ''}${fmtClock(pb[d].t)}</b><span>${dist(d)}${pb[d].est ? ' ' + t('(estimated)') : ''}<br>${esc(pb[d].r.name)}, ${pb[d].r.date.slice(0, 4)}</span></div>`
      )
      .join('') || `<p class="hint">${t('They appear after your first result.')}</p>`
  }</div></div>
<div class="card"><h2>${t('Race history')}</h2>${
    R.map(
      (r, i) =>
        `${r.date.slice(0, 4) !== R[i - 1]?.date.slice(0, 4) ? `<h3>${r.date.slice(0, 4)}</h3>` : ''}<div class="pick" data-race="${r.id}" role="button" tabindex="0"><span>${esc(r.name)}<br><small>${longDate(r.date)}, ${dist(r.distance_m)}${r.position ? ', ' + (r.finishers ? t('position {p} of {n}', { p: r.position, n: r.finishers }) : t('position {p}', { p: r.position })) : ''}${Object.entries(
          r.splits || {}
        )
          .map(([d, split]) => `<br>${t('Official split')} ${dist(+d)}: ${fmtClock(split)}`)
          .join(
            ''
          )}</small></span><b>${fmtClock(r.result_time_s)}<br><small>${r.result_time_s ? fmtClock(r.result_time_s / (r.distance_m / 1000)) + '/km' : ''}</small></b></div>`
    ).join('') || `<p class="hint">${t('No saved races.')}</p>`
  }</div></div>`;

  if (A) {
    const series = [A, B].filter(Boolean).map((r) => stats(S, r).wk);
    const n = Math.max(...series.map((w) => w.length));
    chart('rc', {
      type: 'line',
      data: {
        labels: Array.from({ length: n }, (_, i) => `-${n - i}`),
        datasets: series.map((w, j) => ({
          label: j ? 'B' : 'A',
          data: Array.from({ length: n }, (_, i) => w[n - 1 - i] ?? null),
          borderColor: j ? '#8796AB' : '#12A8F0',
          backgroundColor: j ? '#8796AB' : '#12A8F0',
          tension: 0.3
        }))
      },
      options: { scales: { x: { title: { display: true, text: t('Weeks to race') } } } }
    });
  }

  V.querySelector('#add').onclick = () => openRaceForm();
  V.querySelectorAll('[data-race]').forEach((e) => {
    e.onclick = () => openRaceForm(S.races.find((r) => r.id === e.dataset.race));
  });
  V.querySelectorAll('[data-run]').forEach((e) => {
    e.onchange = async () => {
      const { error } = await sb.from('activities').update({ off_prep: !e.checked }).eq('id', e.dataset.run);
      if (error) alert(t('Error:') + ' ' + error.message);
      else {
        await load();
        app.render();
      }
    };
  });
  ['ra', 'rb'].forEach((id) => {
    const e = V.querySelector('#' + id);
    if (e) {
      e.onchange = () => {
        S[id] = e.value;
        races();
      };
    }
  });
}
