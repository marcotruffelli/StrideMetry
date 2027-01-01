// Comparison between two periods
import { t } from '../../i18n/index.js';
import { S } from '../../core/state.js';
import { runsIn } from '../../data/queries.js';
import { MET } from '../../domain/metric-defs.js';
import { buildModels, metricValue } from '../../domain/models.js';
import { catPick } from '../../ui/categories.js';
import { AC, chart } from '../../ui/chart.js';
import { hbtn } from '../../ui/help.js';
import { range } from '../../utils/dates.js';
import { $ } from '../../utils/dom.js';
import { fmtDuration, fmtNum, fmtPace } from '../../utils/format.js';
import { arrow, verdict } from '../../utils/stats.js';

// Comparison view between two time intervals (A vs B)
export function presetCmp(k) {
  S.ca = range(k, 0);
  S.cb = range(k, -1);
}

export function compare() {
  if (!S.ca) presetCmp('d30');
  buildModels(S.cat);
  const A = runsIn(S.ca, S.cat);
  const B = runsIn(S.cb, S.cat);
  const hom = !!S.cat;

  const sm = (L, fn) => L.reduce((s, a) => s + (fn(a) || 0), 0);
  const wa = (L, k) => {
    let w = 0,
      t = 0;
    L.forEach((a) => {
      const c = a.clean_metrics;
      const v = metricValue(a, k);
      if (c && v != null) {
        w += c.time;
        t += v * c.time;
      }
    });
    return w ? t / w : null;
  };

  const rows = [
    [
      t('Total km'),
      sm(A, (a) => a.total_distance_m) / 1e3,
      sm(B, (a) => a.total_distance_m) / 1e3,
      0,
      (v) => fmtNum(v, 1) + ' km'
    ],
    [t('Outings'), A.length, B.length, 0, (v) => fmtNum(v, 0)],
    [
      t('Running time'),
      sm(A, (a) => a.total_time_s) / 3600,
      sm(B, (a) => a.total_time_s) / 3600,
      0,
      (v) => fmtDuration(v)
    ]
  ];
  ['vol', 'uscite', t('hours')].forEach((k, i) => {
    rows[i][5] = k;
  });
  if (hom) MET.forEach((m) => rows.push([m[1], wa(A, m[0]), wa(B, m[0]), m[2], m[3], m[0]]));

  const cards = rows
    .map((r, i) => {
      const pct = r[1] != null && r[2] ? ((r[1] - r[2]) / Math.abs(r[2])) * 100 : null;
      const [vt, vc] = pct == null ? [t('Not enough data'), ''] : verdict(pct, r[3]);
      return `<div class="card"><h2>${r[0]} ${hbtn(r[5])}</h2><p><b class="${vc}">${vt}</b> ${pct == null ? '' : `<span class="hint">${arrow(pct)}</span>`}</p><canvas id="cm${i}" style="max-height:110px"></canvas></div>`;
    })
    .join('');

  const di = (id, v) => `<input type="date" id="${id}" value="${v}">`;

  $('#view').innerHTML =
    `<div class="row">${t('Compare:')}<button class="b g" data-pre="d7">${t('Last 7 days vs previous 7')}</button><button class="b g" data-pre="d30">${t('Last 30 days vs previous 30')}</button><button class="b g" data-pre="d365">${t('Last 365 days vs previous 365')}</button></div>
<div class="row"><b style="color:var(--acc)">A</b>${di('cfa', S.ca.a)}${di('cta', S.ca.b)}<b>B</b>${di('cfb', S.cb.a)}${di('ctb', S.cb.b)}${catPick()}</div>
<p class="hint">${t('A (blue) is the period being assessed, B (grey) the reference. Green = improving, red = declining.')} ${hom ? t('Pace, HR and EF are averages over runs in the selected category only.') : t('Pick a category to compare pace, HR, EF, stride and cadence on similar runs: mixing different types makes no sense.')}</p>
${hom ? `<div class="card"><h2>${t('Pace run by run (A vs B)')}</h2><canvas id="cpace"></canvas></div>` : ''}<div class="grid">${cards}</div>`;

  rows.forEach((r, i) =>
    chart('cm' + i, {
      type: 'bar',
      data: { labels: ['A', 'B'], datasets: [{ data: [r[1], r[2]], backgroundColor: [AC, '#8A929E'] }] },
      options: {
        indexAxis: 'y',
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => r[4](c.parsed.x) } } },
        scales: { x: { ticks: { callback: (v) => r[4](v) } } }
      }
    })
  );

  if (hom) {
    const mx = Math.max(A.length, B.length);
    chart('cpace', {
      type: 'line',
      data: {
        labels: Array.from({ length: mx }, (_, i) => '#' + (i + 1)),
        datasets: [
          { label: 'A', data: A.map((a) => a.clean_metrics?.pace), borderColor: AC, backgroundColor: AC },
          {
            label: 'B',
            data: B.map((a) => a.clean_metrics?.pace),
            borderColor: '#8A929E',
            backgroundColor: '#8A929E'
          }
        ]
      },
      options: {
        scales: { y: { reverse: true, ticks: { callback: (v) => fmtPace(v) } } },
        plugins: { tooltip: { callbacks: { label: (c) => c.dataset.label + ': ' + fmtPace(c.parsed.y) } } }
      }
    });
  }
}
