// Voce Corse
import { t, dbText, runTitle } from '../../i18n/index.js';
import { S } from '../../core/state.js';
import { acwr, runsIn } from '../../data/queries.js';
import { MET } from '../../domain/metric-defs.js';
import { buildModels, metricValue } from '../../domain/models.js';
import { isHard } from '../../domain/training.js';
import { catLabel, catPick } from '../../ui/categories.js';
import { AC, chart } from '../../ui/chart.js';
import { hbtn } from '../../ui/help.js';
import { periodNav, syncControls } from '../../ui/period-nav.js';
import { tcard } from '../../ui/trend-card.js';
import { ago, isoDay, longDate, periodKey, range, shortDate } from '../../utils/dates.js';
import { $, esc } from '../../utils/dom.js';
import { fmtDuration, fmtNum, fmtPace } from '../../utils/format.js';
import { trend } from '../../utils/stats.js';
import { loadConfig } from './load-chart.js';

// Riga riassuntiva di una singola corsa
const runRow = (a) => {
  const c = S.cats.find((c) => c.id === a.category_id);
  const m = a.clean_metrics;
  return `<div class="run" data-id="${a.id}"><div class="d"><b>${esc(runTitle(a.title))}</b><br><small>${longDate(a.date)} · ${fmtNum(a.total_distance_m / 1000)} km · ${fmtPace(m?.pace)}/km ${t('net')} · ${t('HR')} ${fmtNum(m?.hr, 0)}${a.subtype_tag ? ' · ' + esc(a.subtype_tag) : ''}</small></div><span class="pill" style="${c ? 'border-color:' + c.color_hex : ''}">${esc(c ? catLabel(c) : '—')}</span><span class="pill ${a.review_status === 'Verificato' ? 'ok' : 'rev'}">${dbText(a.review_status)}</span></div>`;
};

// Vista principale: KPI, volumi, ripartizione 80/20, andamenti e scatter passo/FC
function dash() {
  const per = S.per;
  const r = range(per, S.off, S.from, S.to);
  const V = $('#view');
  const days = Math.round((new Date(r.b) - new Date(r.a)) / 864e5) + 1;

  const head = `${periodNav(r)}<div class="row">${catPick()}${syncControls()}</div>`;

  if (!(days > 0)) {
    V.innerHTML = head + `<div class="card empty">${t('Invalid date range.')}</div>`;
    return;
  }

  const R = runsIn(r, S.cat);
  const pr = per === 'custom' ? null : range(per, S.off - 1);
  const P = pr ? runsIn(pr, S.cat) : [];
  const sm = (L, fn) => L.reduce((s, a) => s + (fn(a) || 0), 0);
  const km = sm(R, (a) => a.total_distance_m) / 1e3;
  const kmw = sm(R, (a) => a.clean_metrics?.dist) / 1e3;
  const kmP = sm(P, (a) => a.total_distance_m) / 1e3;
  const dl = kmP ? ((km - kmP) / kmP) * 100 : null;
  const dc = dl == null ? '' : dl > 15 ? 'hot' : dl > 10 ? 'mid' : 'up';
  const ac = acwr();
  const acc = ac == null ? '' : ac > 1.5 ? 'hot' : ac > 1.3 ? 'mid' : ac >= 0.8 ? 'up' : 'mid';

  const kp = `<div class="kpis"><div class="kpi"><b>${fmtNum(km)}</b><span>${t('total km')}</span></div><div class="kpi"><b>${R.length}</b><span>${t('runs')}</span></div><div class="kpi"><b>${fmtDuration(sm(R, (a) => a.total_time_s) / 3600)}</b><span>${t('time')}</span></div><div class="kpi"><b>${fmtNum(kmw)}</b><span>${t('work km')}</span></div>
<div class="kpi"><b class="${dc}">${dl == null ? '–' : (dl > 0 ? '+' : '') + fmtNum(dl, 0) + '%'}</b><span>${t('volume vs previous period')}</span></div><div class="kpi"><b class="${acc}">${fmtNum(ac, 2)}</b><span>${t('Weekly ACWR')}${hbtn('acwr')}</span></div></div>`;

  if (!R.length) {
    V.innerHTML =
      head +
      kp +
      `<div class="card empty">${S.cat ? t('No runs in this period for this category.') : t('No runs in this period.')}</div>`;
    return;
  }

  const mode = days <= 62 ? 'day' : days > 366 || per === 'year' ? 'month' : 'week';
  const bk = (d) => (mode === 'day' ? d : mode === 'month' ? d.slice(0, 7) : periodKey(d, 'week'));
  const keys = [];
  const VL = {};
  for (let x = new Date(r.a + 'T00:00'); isoDay(x) <= r.b; x.setDate(x.getDate() + 1)) {
    const k = bk(isoDay(x));
    if (!(k in VL)) {
      VL[k] = 0;
      keys.push(k);
    }
  }
  R.forEach((a) => {
    VL[bk(a.date)] += a.total_distance_m / 1e3;
  });

  const lab = (k) =>
    mode === 'day'
      ? shortDate(k)
      : mode === 'month'
        ? k.slice(5) + '/' + k.slice(2, 4)
        : t('wk') + ' ' + shortDate(k);
  const lb = R.map((a) => shortDate(a.date));

  const T = {};
  R.forEach((a) => {
    const c0 = S.cats.find((c) => c.id === a.category_id);
    const c = c0 && (S.cats.find((x) => x.id === c0.parent_id) || c0);
    const n = c ? dbText(c.name) : t('Uncategorised');
    (T[n] ??= { v: 0, col: c?.color_hex || '#9aa7b8' }).v += a.total_distance_m / 1000;
  });

  const names = Object.keys(T);
  const tot = names.reduce((s, n) => s + T[n].v, 0);
  const q = R.reduce((s, a) => s + (isHard(S.cats, a.category_id) ? a.total_distance_m / 1000 : 0), 0);

  const models = buildModels(S.cat);
  const tc = MET.map((m, i) =>
    tcard(
      't' + i,
      m[1],
      lb,
      R.map((a) => metricValue(a, m[0])),
      m[2],
      m[3],
      m[0] === 'pace',
      m[0]
    )
  );

  // Grafico a dispersione ${t('Pace vs HR')} con retta di riferimento e confronto prime/recenti uscite
  let hp = { html: '', draw: () => {} };
  const mh = models.hr;
  const Q = R.filter((a) => a.clean_metrics?.pace && a.clean_metrics.hr).map((a) => ({
    x: a.clean_metrics.pace,
    y: a.clean_metrics.hr
  }));

  if (mh && Q.length >= 3) {
    const res = R.filter((a) => a.clean_metrics?.pace && a.clean_metrics.hr).map(
      (a) => a.clean_metrics.hr - (mh.a + mh.b * (1000 / a.clean_metrics.pace))
    );
    const tr = trend(res);
    let vtxt = '';
    if (tr) {
      const f1 = tr.fit.filter((v) => v != null);
      const dl2 = f1.at(-1) - f1[0];
      const [vt, vc] =
        Math.abs(dl2) < 1 ? [t('Stable'), 'mid'] : dl2 < 0 ? [t('Improving'), 'up'] : [t('Declining'), 'hot'];
      vtxt = `<p><b class="${vc}">${vt}</b> <span class="hint">${t('at the same pace HR changed by {d} bpm from start to end of the period', { d: (dl2 > 0 ? '+' : '') + fmtNum(dl2, 0) })}</span></p>`;
    }
    const h = Math.ceil(Q.length / 2);
    const xs = Q.map((q2) => q2.x);
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const ln = Array.from({ length: 12 }, (_, i) => {
      const p = x0 + ((x1 - x0) * i) / 11;
      return { x: p, y: mh.a + mh.b * (1000 / p) };
    });

    hp = {
      html: `<div class="card"><h2>${t('Pace vs HR')} ${hbtn('hrpace')}</h2>${vtxt}<canvas id="hp"></canvas></div>`,
      draw: () =>
        chart('hp', {
          type: 'scatter',
          data: {
            datasets: [
              { label: t('Earlier runs'), data: Q.slice(0, h), backgroundColor: '#8A929E' },
              { label: t('Recent runs'), data: Q.slice(h), backgroundColor: AC },
              {
                label: t('Usual relationship'),
                data: ln,
                type: 'line',
                showLine: true,
                pointRadius: 0,
                borderColor: getComputedStyle(document.body).getPropertyValue('--ink'),
                borderDash: [6, 4]
              }
            ]
          },
          options: {
            scales: {
              x: {
                reverse: true,
                title: { display: true, text: t('Pace (min/km)') },
                ticks: { callback: (v) => fmtPace(v) }
              },
              y: { title: { display: true, text: t('Average HR (bpm)') } }
            },
            plugins: {
              tooltip: {
                callbacks: { label: (c) => fmtPace(c.parsed.x) + '/km · ' + fmtNum(c.parsed.y, 0) + ' bpm' }
              }
            }
          }
        })
    };
  }

  const mixed = !S.cat && new Set(R.map((a) => a.category_id).filter(Boolean)).size > 1;
  V.innerHTML =
    head +
    kp +
    `<div class="grid"><div class="card"><h2>${t('Km per')} ${mode === 'day' ? t('day') : mode === 'week' ? t('week') : t('month')} ${hbtn('vol')}</h2><canvas id="c1"></canvas></div>
  <div class="card"><h2>${t('Km by category')} ${hbtn('cat')}</h2><canvas id="c2"></canvas><p class="hint" style="margin-top:8px">${tot ? `<span class="split"><i style="width:${100 - (q / tot) * 100}%"></i></span>${t('Hard sessions {hard}% · easy {easy}%', { hard: fmtNum((q / tot) * 100, 0), easy: fmtNum(100 - (q / tot) * 100, 0) })}` : ''}</p></div><div class="card"><h2>${t('Load: km and ACWR, 12 weeks')} ${hbtn('acwr')}</h2><canvas id="c3"></canvas><p class="hint">${t('The line should stay inside the blue band.')}</p></div></div>
  <h2 style="margin-top:20px">${t('Run-by-run trends')}</h2><p class="hint">${
    mixed
      ? `<div class="hot"><strong>${t('Filter by category!')}</strong>${t(': comparing runs from different categories makes no sense.')}</div>`
      : t('Each point is a run (work segments only); the dashed line is the trend.')
  }</p><div class="grid">${hp.html}${tc.map((t) => t.html).join('')}</div>`;

  chart('c1', {
    type: 'bar',
    data: {
      labels: keys.map(lab),
      datasets: [{ label: 'km', data: keys.map((k) => VL[k]), backgroundColor: AC }]
    },
    options: { plugins: { legend: { display: false } } }
  });
  chart('c2', {
    type: 'doughnut',
    data: {
      labels: names,
      datasets: [{ data: names.map((n) => T[n].v), backgroundColor: names.map((n) => T[n].col) }]
    }
  });
  chart('c3', loadConfig(S.acts));
  [hp, ...tc].forEach((t) => t.draw());
}

export function corse() {
  const n = S.acts.filter((a) => a.date >= ago(13)).length;
  $('#h').textContent = n === 1 ? t('1 run in two weeks.') : t('{n} runs in two weeks.', { n });
  dash();
  $('#view').insertAdjacentHTML(
    'beforeend',
    `<div class="card"><h2>${t('All runs')}</h2><div class="scroll">${S.acts.map(runRow).join('') || `<p class="hint">${t('No runs imported.')}</p>`}</div></div>`
  );
}
