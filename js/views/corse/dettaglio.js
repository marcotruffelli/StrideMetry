// Modale di revisione di una corsa
import { t, dbText, runTitle } from '../../i18n/index.js';
import { app } from '../../core/app.js';
import { S } from '../../core/state.js';
import { sb } from '../../core/supabase.js';
import { metrics } from '../../domain/metrics.js';
import { longDate } from '../../utils/dates.js';
import { $, esc } from '../../utils/dom.js';
import { fmtNum, fmtPace } from '../../utils/format.js';
import { detail } from './fit-chart.js';

// Etichette dei ruoli assegnabili ai singoli lap e helper di formattazione
const ROLES = {
  warmup: t('Warm-up'),
  work: t('Work'),
  rest: t('Recovery'),
  cooldown: t('Cool-down'),
  excluded: t('Excluded')
};

// Modale di dettaglio e revisione dei singoli lap di una corsa
export async function openRun(id) {
  const a = S.acts.find((x) => x.id === id);
  const { data: L } = await sb.from('activity_laps').select('*').eq('activity_id', id).order('lap_index');
  const c0 = S.cats.find((c) => c.id === a.category_id);
  let dm = c0 ? c0.parent_id || c0.id : '';
  let ds = c0 && c0.parent_id ? c0.id : '';
  let dt = a.subtype_tag || '';
  let dn = a.notes || '';

  const m = $('#modal');
  m.hidden = false;
  m.onclick = null;

  const cap = () => {
    dm = $('#cm').value;
    ds = $('#cs') ? $('#cs').value : '';
    dt = $('#tag').value;
    dn = $('#nt').value;
  };

  const save = async (v) => {
    cap();
    const cm = metrics(L);
    const upd = {
      category_id: ds || dm || null,
      subtype_tag: dt || null,
      notes: dn || null,
      clean_metrics: cm
    };
    if (v) upd.review_status = 'Verificato';

    const { error } = await sb.from('activities').update(upd).eq('id', id);
    if (error) {
      alert(t('Error:') + ' ' + error.message);
      return;
    }
    Object.assign(a, upd);
    await Promise.all(
      L.map((l) => sb.from('activity_laps').update({ user_role: l.user_role }).eq('id', l.id))
    );
    m.hidden = true;
    app.render();
  };

  const draw = () => {
    const old = m.querySelector('.sheet');
    const st = old ? old.scrollTop : 0;
    const cm = metrics(L);
    const subs = dm ? S.cats.filter((c) => c.parent_id === dm) : [];

    m.innerHTML = `<div class="sheet"><div class="row"><h2 style="flex:1;margin:0">${esc(runTitle(a.title))} · ${longDate(a.date)} · ${dbText(a.review_status)}</h2><button class="b g" id="x">${t('Close')}</button></div>
<div class="row"><select id="cm"><option value="">${t('Main category…')}</option>${S.cats
      .filter((c) => !c.parent_id)
      .map((c) => `<option value="${c.id}" ${dm === c.id ? 'selected' : ''}>${esc(dbText(c.name))}</option>`)
      .join('')}</select>
${subs.length ? `<select id="cs"><option value="">${t('Subcategory…')}</option>${subs.map((c) => `<option value="${c.id}" ${ds === c.id ? 'selected' : ''}>${esc(dbText(c.name))}</option>`).join('')}</select>` : ''}
<input id="tag" placeholder="${t('Subtype (e.g. 10x400m)')}" value="${esc(dt)}"></div>
<div class="row"><button class="b g" id="ex">${t('First 2 laps warm-up, last one cool-down')}</button><button class="b g" id="alt">${t('Alternate work/recovery')}</button></div>
<div class="kpis"><div class="kpi"><b>${fmtNum((cm?.dist || 0) / 1000, 2)} km</b><span>${t('Work')}</span></div><div class="kpi"><b>${fmtPace(cm?.pace)}</b><span>${t('Net pace')}</span></div><div class="kpi"><b>${fmtNum(cm?.hr, 0)}</b><span>${t('HR')}</span></div><div class="kpi"><b>${fmtNum(cm?.ef, 2)}</b><span>EF</span></div><div class="kpi"><b>${fmtNum(cm?.stride, 2)} m</b><span>${t('Stride')}</span></div><div class="kpi"><b>${fmtNum(cm?.drift)}%</b><span>${t('Drift')}</span></div></div>
<div id="det"></div>
${lapChart(L)}
<table><tr><th>#</th><th>Km</th><th>${t('Pace')}</th><th>${t('HR')}</th><th>Cad</th><th>${t('Role')}</th></tr>${L.map(
      (
        l,
        i
      ) => `<tr class="lap-${l.user_role}"><td>${i + 1}</td><td>${fmtNum(l.distance_m / 1000, 2)}</td><td>${fmtPace(l.avg_pace_sec_km)}</td><td>${fmtNum(l.avg_hr, 0)}</td><td>${fmtNum(l.avg_cadence_spm, 0)}</td>
<td><select data-i="${i}">${Object.entries(ROLES)
        .map(([k, v]) => `<option value="${k}" ${l.user_role === k ? 'selected' : ''}>${v}</option>`)
        .join('')}</select></td></tr>`
    ).join('')}</table>
<textarea id="nt" rows="3" placeholder="${t('Notes (optional)')}" style="width:100%;margin-top:12px">${esc(dn)}</textarea>
<div class="row" style="margin-top:12px"><button class="b" id="ok">${t('Save and verify')}</button><button class="b g" id="sv">${t('Save without verifying')}</button></div></div>`;

    detail(a);
    m.querySelector('.sheet').scrollTop = st;
    m.querySelectorAll('select[data-i]').forEach((s) => {
      s.onchange = () => {
        cap();
        L[s.dataset.i].user_role = s.value;
        draw();
      };
    });
    $('#cm').onchange = () => {
      cap();
      ds = '';
      draw();
    };
    $('#x').onclick = () => {
      m.hidden = true;
    };
    $('#ex').onclick = () => {
      cap();
      L.forEach((l, i) => {
        if (i === 0 || i === 1) l.user_role = 'warmup';
        if (i === L.length - 1) l.user_role = 'cooldown';
      });
      draw();
    };
    $('#alt').onclick = () => {
      cap();
      let k = 0;
      L.forEach((l) => {
        if (!['warmup', 'cooldown', 'excluded'].includes(l.user_role)) {
          l.user_role = k++ % 2 ? 'rest' : 'work';
        }
      });
      draw();
    };
    $('#ok').onclick = () => save(true);
    $('#sv').onclick = () => save(false);
  };

  draw();
}

function lapChart(L) {
  const v = L.map((l) => (l.duration_s ? l.distance_m / l.duration_s : 0));
  const hi = Math.max(...v);
  const lo = Math.min(...v.filter(Boolean)) * 0.7;
  return `<div class="laps">${L.map((l, i) => `<i class="${l.user_role}" style="flex-grow:${Math.round(l.duration_s) || 1};height:${Math.max(6, ((v[i] - lo) / (hi - lo || 1)) * 100)}%" title="Lap ${i + 1}"></i>`).join('')}</div><p class="hint">${t('The taller the bar, the faster the lap. Work is in light blue.')}</p>`;
}
