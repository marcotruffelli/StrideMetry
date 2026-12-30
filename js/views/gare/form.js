// Modale nuova/modifica gara
import { t } from '../../i18n/index.js';
import { app } from '../../core/app.js';
import { sb } from '../../core/supabase.js';
import { load } from '../../data/load.js';
import { esc } from '../../utils/dom.js';

export function openRaceForm(r = {}) {
  const m = document.querySelector('#modal');
  const field = (id, label, type, v, extra = '') =>
    `<label>${label}<input id="${id}" type="${type}" ${extra} value="${esc(v ?? '')}"></label>`;
  const time = (id, label, v) => {
    const parts = v ? [Math.floor(v / 3600), Math.floor(v / 60) % 60, Math.round(v) % 60] : ['', '', ''];
    return `<fieldset><legend>${label}</legend>${[t('hours'), 'min', 'sec'].map((u, i) => field(id + i, u, 'number', parts[i], 'min="0" inputmode="numeric"')).join('')}</fieldset>`;
  };
  const saved = Object.entries(r.splits || {}).map(([x, t]) => [Number(x), t]);
  const splitRows = [...saved, []];
  const splitRow = (i, x, split) =>
    `<div class="form" data-split="${i}">${field('sk' + i, t('Split at km'), 'text', x ? x / 1000 : '', 'inputmode="decimal"')}${time('s' + i + '_', t('Official time'), split)}</div>`;
  m.hidden = false;
  m.onclick = null;
  m.innerHTML = `<div class="sheet"><h2>${r.id ? t('Edit race') : t('New race')}</h2><div class="form">
${field('gn', t('Name'), 'text', r.name)}${field('gd', t('Date'), 'date', r.date)}${field('gk', t('Distance (km)'), 'text', r.distance_m ? r.distance_m / 1000 : '', 'inputmode="decimal"')}${field('gp', t('Training block start'), 'date', r.prep_start)}
${time('gg', t('Goal'), r.goal_time_s)}${time('gu', t('Official time (gun time)'), r.gun_time_s)}${time('gr', t('Net time (from your start line crossing)'), r.result_time_s)}${field('go', t('Position'), 'number', r.position)}${field('gf', t('Total finishers'), 'number', r.finishers)}
</div><p class="hint">${t('Optional splits: enter the km marked by the race (e.g. 10.5) and the official time, without subtracting anything.')}</p><div id="sl">${splitRows.map(([x, t], i) => splitRow(i, x, t)).join('')}</div><div class="row"><button type="button" class="b g" id="sa">${t('+ Add split')}</button></div><p class="hot" id="ge"></p><div class="row"><button class="b" id="gs">${t('Save race')}</button><button class="b g" id="gx">${t('Close')}</button>${r.id ? `<button class="b g" id="gdel">${t('Delete')}</button>` : ''}</div></div>`;
  const val = (id) => m.querySelector('#' + id).value.trim();
  const finish = async ({ data, error }) => {
    if (error || !data?.length) {
      m.querySelector('#ge').textContent = t('Error:') + ' ' + (error?.message || t('no race was changed.'));
      return;
    }
    m.hidden = true;
    await load();
    app.render();
  };
  m.querySelector('#sa').onclick = () => {
    const i = m.querySelectorAll('[data-split]').length;
    m.querySelector('#sl').insertAdjacentHTML('beforeend', splitRow(i));
    m.querySelector('#sk' + i).focus();
  };
  m.querySelector('#gx').onclick = () => {
    m.hidden = true;
  };
  m.querySelector('#gs').onclick = () => {
    const km = Number(val('gk').replace(',', '.'));
    const read = (id) => val(id + 0) * 3600 + val(id + 1) * 60 + Number(val(id + 2)) || null;
    const row = {
      name: val('gn'),
      date: val('gd'),
      distance_m: Math.abs(km - 21.1) < 0.05 ? 21097 : Math.abs(km - 42.2) < 0.05 ? 42195 : km * 1000,
      prep_start: val('gp') || null,
      goal_time_s: read('gg'),
      gun_time_s: read('gu'),
      result_time_s: read('gr'),
      position: Number(val('go')) || null,
      finishers: Number(val('gf')) || null
    };
    const splits = {};
    let wrong = false;
    m.querySelectorAll('[data-split]').forEach((e) => {
      const i = e.dataset.split;
      const x = Math.round(Number(val('sk' + i).replace(',', '.')) * 1000);
      const secs = read(`s${i}_`);
      if (!x && !secs) return;
      if (x > 0 && x < row.distance_m && secs) splits[x] = secs;
      else wrong = true;
    });
    if (wrong) {
      m.querySelector('#ge').textContent = t('Each split needs a time and a distance shorter than the race.');
      return;
    }
    row.splits = Object.keys(splits).length ? splits : null;
    if (row.gun_time_s && row.result_time_s > row.gun_time_s) {
      m.querySelector('#ge').textContent = t('Net time cannot exceed official time.');
      return;
    }
    const end = row.gun_time_s || row.result_time_s;
    if (end && Object.values(splits).some((t) => t >= end)) {
      m.querySelector('#ge').textContent = t('A split must be shorter than the finish time.');
      return;
    }
    if (!row.name || !row.date || !(row.distance_m > 0)) {
      m.querySelector('#ge').textContent = t('Enter name, date and distance.');
      return;
    }
    (r.id ? sb.from('races').update(row).eq('id', r.id) : sb.from('races').insert(row))
      .select('id')
      .then(finish);
  };
  if (r.id) {
    m.querySelector('#gdel').onclick = () => {
      if (confirm(t('Delete this race?'))) sb.from('races').delete().eq('id', r.id).select('id').then(finish);
    };
  }
}
