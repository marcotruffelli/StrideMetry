// Shell, navigazione ed eventi globali
import { t } from '../i18n/index.js';
import { app } from './app.js';
import { S } from './state.js';
import { runSync } from '../services/sync.js';
import { showHelp } from '../ui/help.js';
import { applyTheme } from '../ui/theme.js';
import { $ } from '../utils/dom.js';
import { cmpView } from '../views/confronto/index.js';
import { presetCmp } from '../views/confronto/periodi.js';
import { openRun } from '../views/corse/dettaglio.js';
import { corse } from '../views/corse/index.js';
import { diary } from '../views/diario.js';
import { races } from '../views/gare/index.js';
import { phys } from '../views/oggi/index.js';
import { settings } from '../views/opzioni.js';

const TITLES = {
  dash: t('Today'),
  runs: t('Runs'),
  diary: t('Calendar'),
  race: t('Races'),
  cmp: t('Compare'),
  set: t('Settings')
};

const ICONS = {
  diary: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',
  race: 'M6 21V4h12l-3 4 3 4H6',
  dash: 'M4 13h6V4H4zM14 20h6V4h-6zM4 20h6v-3H4z',
  runs: 'M5 6h14M5 12h14M5 18h9',
  cmp: 'M7 20V9M17 20V4',
  phy: 'M3 12h4l3-7 4 14 3-7h4',
  set: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4v6M8 14v6'
};

// Monta la shell applicativa una sola volta, associa gli event listener e aggiorna la vista attiva
export function render() {
  if (!$('#view')) {
    $('#app').innerHTML = `<main><h1 id="h"></h1><div id="view"></div></main><nav>${Object.entries(TITLES)
      .map(
        ([k, v]) =>
          `<button data-t="${k}"><svg viewBox="0 0 24 24"><path d="${ICONS[k]}"/></svg>${v}</button>`
      )
      .join('')}</nav>`;

    $('#app').onclick = (e) => {
      const nav = e.target.closest('[data-t]');
      if (nav) {
        S.tab = nav.dataset.t;
        render();
      }
      const pp = e.target.closest('[data-p]');
      if (pp) {
        S.per = pp.dataset.p;
        S.off = 0;
        render();
      }
      const oo = e.target.closest('[data-o]');
      if (oo) {
        S.off += +oo.dataset.o;
        render();
      }
      const sy = e.target.closest('#upd');
      if (sy) {
        sy.disabled = true;
        sy.textContent = t('Syncing…');
        runSync(false).then(render);
      }
      const cp = e.target.closest('[data-pre]');
      if (cp) {
        presetCmp(cp.dataset.pre);
        render();
      }
      const hh = e.target.closest('[data-help]');
      if (hh) {
        showHelp(hh.dataset.help);
        return;
      }
      const r = e.target.closest('.run');
      if (r?.dataset.id) openRun(r.dataset.id);
    };

    $('#app').onchange = (e) => {
      if (e.target.id === 'fm') {
        S.cat = e.target.value;
        render();
      }
      if (e.target.id === 'fs') {
        S.cat = e.target.value || $('#fm').value;
        render();
      }
      const id = e.target.id;
      if (id === 'th') applyTheme(e.target.value);
      if (id === 'pf') {
        S.from = e.target.value;
        render();
      }
      if (id === 'pt') {
        S.to = e.target.value;
        render();
      }
      if (/^c[ft][ab]$/.test(id)) {
        S['c' + id[2]][id[1] === 'f' ? 'a' : 'b'] = e.target.value;
        render();
      }
    };
  }

  $('#h').textContent = TITLES[S.tab];
  document.querySelectorAll('nav button').forEach((b) => {
    b.classList.toggle('on', b.dataset.t === S.tab);
  });
  ({ dash: phys, runs: corse, diary, race: races, cmp: cmpView, set: settings })[S.tab]();
}

app.render = render;
