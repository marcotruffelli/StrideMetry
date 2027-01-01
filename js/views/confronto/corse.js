// Comparison between N runs of the same category
import { t, runTitle } from '../../i18n/index.js';
import { S } from '../../core/state.js';
import { sb } from '../../core/supabase.js';
import { catOptions } from '../../ui/categories.js';
import { chart } from '../../ui/chart.js';
import { longDate } from '../../utils/dates.js';
import { esc } from '../../utils/dom.js';
import { fix, fmtPace } from '../../utils/format.js';
import { modeToggle } from './mode-toggle.js';

export async function runCompare() {
  const V = document.querySelector('#view');
  const inCat = (a, id) => {
    const c = S.cats.find((x) => x.id === a.category_id);
    return !!c && (c.id === id || c.parent_id === id);
  };
  S.rcat ||= S.cats.find((c) => S.acts.filter((a) => inCat(a, c.id)).length > 1)?.id || S.cats[0]?.id;
  const all = S.acts.filter((a) => inCat(a, S.rcat));
  const tags = [...new Set(all.map((a) => a.subtype_tag).filter(Boolean))].sort();
  if (!tags.includes(S.rtag)) S.rtag = '';
  const list = all.filter((a) => !S.rtag || a.subtype_tag === S.rtag);
  // When you first open it, select the last three
  const key = S.rcat + S.rtag;
  if (S.rkey !== key) {
    S.rkey = key;
    S.rsel = new Set(list.slice(0, 3).map((a) => a.id));
  }
  const sel = list.filter((a) => S.rsel.has(a.id)).reverse();

  const M = [
    ['Km', (a) => fix(a.total_distance_m / 1000, 1)],
    [t('Pace'), (a) => fmtPace(a.clean_metrics?.pace)],
    [t('HR'), (a) => fix(a.clean_metrics?.hr)],
    ['EF', (a) => fix(a.clean_metrics?.ef, 2)],
    [t('Cadence'), (a) => fix(a.clean_metrics?.cad)],
    [t('Stride (m)'), (a) => fix(a.clean_metrics?.stride, 2)],
    [t('Drift %'), (a) => fix(a.clean_metrics?.drift, 1)]
  ];

  V.innerHTML = `<div class="row"><select id="rc1" aria-label="${t('Category')}">${catOptions(S.rcat, true)}</select>${tags.length ? `<select id="rt" aria-label="${t('Subtype')}"><option value="">${t('All subtypes')}</option>${tags.map((t) => `<option ${t === S.rtag ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>` : ''}</div>
<div class="card"><h2>${t('Choose runs ({n})', { n: sel.length })}</h2><div class="scroll">${list.map((a) => `<label class="pick"><input type="checkbox" value="${a.id}" ${S.rsel.has(a.id) ? 'checked' : ''}><span>${longDate(a.date)} ${esc(a.subtype_tag || runTitle(a.title))}</span><b>${fmtPace(a.clean_metrics?.pace)}/km</b></label>`).join('') || `<p class="hint">${t('No runs in this category.')}</p>`}</div></div>
${
  sel.length < 2
    ? `<div class="card empty">${t('Select at least two runs.')}</div>`
    : `<div class="card"><h2>${t('Oldest to newest')}</h2><div class="wide-table"><table><tr><th>${t('Date')}</th>${M.map(([n]) => `<th>${n}</th>`).join('')}</tr>${sel.map((a) => `<tr><td><button class="chip run" data-id="${a.id}">${longDate(a.date)}</button></td>${M.map(([, f]) => `<td>${f(a)}</td>`).join('')}</tr>`).join('')}</table></div></div>
<div class="grid"><div class="card"><h2>${t('Pace per work lap')}</h2><canvas id="lp"></canvas></div><div class="card"><h2>${t('HR per work lap')}</h2><canvas id="lh"></canvas></div></div>`
}`;

  const again = () => runCompare();
  V.querySelector('#rc1').onchange = (e) => {
    S.rcat = e.target.value;
    again();
  };
  const rt = V.querySelector('#rt');
  if (rt) {
    rt.onchange = () => {
      S.rtag = rt.value;
      again();
    };
  }
  V.querySelectorAll('.pick input').forEach((c) => {
    c.onchange = () => {
      S.rsel[c.checked ? 'add' : 'delete'](c.value);
      const top = V.querySelector('.scroll').scrollTop;
      again();
      V.querySelector('.scroll').scrollTop = top;
    };
  });
  // The Periods / Runs selector is re-inserted after every redraw
  modeToggle();
  if (sel.length < 2) return;

  const canvas = V.querySelector('#lp');
  const { data, error } = await sb
    .from('activity_laps')
    .select('activity_id,lap_index,avg_pace_sec_km,avg_hr')
    .in(
      'activity_id',
      sel.map((a) => a.id)
    )
    .eq('user_role', 'work')
    .order('lap_index');
  if (error || !canvas.isConnected) return;

  const L = sel.map((a) => data.filter((l) => l.activity_id === a.id));
  const n = Math.max(0, ...L.map((l) => l.length));
  const draw = (id, field, fm, reverse) =>
    chart(id, {
      type: 'line',
      data: {
        labels: Array.from({ length: n }, (_, i) => i + 1),
        datasets: sel.map((a, j) => {
          const color = `hsl(${(200 + j * 67) % 360} 80% 55%)`;
          return {
            label: longDate(a.date),
            data: L[j].map((l) => l[field]),
            borderColor: color,
            backgroundColor: color,
            pointRadius: 3
          };
        })
      },
      options: {
        interaction: { mode: 'index', intersect: false },
        plugins: { tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${fm(c.parsed.y)}` } } },
        scales: { y: { reverse, ticks: { callback: (v) => fm(v) } } }
      }
    });
  draw('lp', 'avg_pace_sec_km', fmtPace, true);
  draw('lh', 'avg_hr', fix, false);
}
