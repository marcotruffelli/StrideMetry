// Voce Opzioni
import { t, dbText } from '../i18n/index.js';
import { S } from '../core/state.js';
import { sb } from '../core/supabase.js';
import { load } from '../data/load.js';
import { seedCats } from '../services/categories.js';
import { reanalyze, runSync } from '../services/sync.js';
import { applyTheme } from '../ui/theme.js';
import { isoDay } from '../utils/dates.js';
import { $, esc } from '../utils/dom.js';

// Riga UI di una categoria nelle impostazioni con pulsante di eliminazione
const crow = (c, sub) =>
  `<div class="row" style="${sub ? 'margin-left:22px' : ''}"><span class="pill" style="border-color:${c.color_hex}">${esc(dbText(c.name))}</span><button class="b g" data-dc="${c.id}">${t('Delete')}</button></div>`;

// Vista impostazioni: categorie, collegamento/sincronizzazione Garmin, export e eliminazione account
export function settings() {
  $('#view').innerHTML = `<div class="grid">${
    !S.cats.length || !S.acts.length
      ? `<div class="card"><h2>${t('Getting started')}</h2><p class="hint">${t('1. Paste your Garmin key (Garmin connection) and save it.')}<br>${t('2. Create categories: you can use the default ones.')}<br>${t('3. Press “Full history”: runs are downloaded and analysed automatically.')}</p><button class="b g" id="seed">${t('Create default categories')}</button></div>`
      : ''
  }
<div class="card"><h2>${t('Categories')}</h2><p class="hint">${t('A main category (e.g. Intervals) can have subcategories (400 m, 800 m…). In the 80/20 ratio, Easy run and Long run without variations count as easy, all others as hard. Deleting a main category also deletes its subcategories.')}</p>${S.cats
    .filter((c) => !c.parent_id)
    .map(
      (m) =>
        crow(m, false) +
        S.cats
          .filter((c) => c.parent_id === m.id)
          .map((c) => crow(c, true))
          .join('')
    )
    .join('')}
<div class="row"><select id="cp"><option value="">${t('New main category')}</option>${S.cats
    .filter((c) => !c.parent_id)
    .map(
      (m) => `<option value="${m.id}">${t('Subcategory of {name}', { name: esc(dbText(m.name)) })}</option>`
    )
    .join(
      ''
    )}</select><input id="cn" name="categoria_nome" autocomplete="off" placeholder="${t('Name')}"><input type="color" id="cc" value="#FF5A1F"><button class="b" id="ca">${t('Add')}</button></div><p id="ce" class="hot"></p></div>

<div class="card"><h2>${t('Garmin connection')}</h2><p id="gs">${t('Status: …')}</p><p><small><a href="https://developer.garmin.com/gc-developer-program/personal/personal-api/" target="_blank" rel="noopener noreferrer">${t('How to get your personal API key')}</a><br>${t('When the key expires, just create a new one and enter it here.')}</small></p><div class="row"><input id="gu" name="garmin_api_key" type="password" autocomplete="new-password" placeholder="Personal API key"><button class="b" id="gb">${t('Save key')}</button></div>
<div class="row"><button class="b" id="gsy">${t('Sync')}</button></div><div class="row"><input type="date" id="gfrom" value="${isoDay(new Date(Date.now() - 365 * 864e5))}"><button class="b g" id="gfull">${t('Full history')}</button></div><div class="row"><button class="b g" id="gre">${t('Re-analyse runs to review')}</button></div><p class="hint">${t('Re-analysis downloads the laps of unverified runs only and applies automatic detection again; verified runs are never touched.')}</p><pre id="gl" style="white-space:pre-wrap;font-size:12px;color:var(--mut)"></pre></div>
<div class="card"><h2>${t('Account')}</h2><div class="row"><button class="b g" id="exp">${t('Export data as JSON')}</button><button class="b g" id="out">${t('Sign out')}</button><select id="th" aria-label="${t('Theme')}">${[
    ['auto', t('Automatic theme')],
    ['light', t('Light theme')],
    ['dark', t('Dark theme')]
  ]
    .map(([k, l]) => `<option value="${k}" ${applyTheme() === k ? 'selected' : ''}>${l}</option>`)
    .join(
      ''
    )}</select></div></div><div class="card danger"><h2>${t('Delete account')}</h2><p class="hint">${t('Permanently deletes your account and all data. Export a copy first. To continue, enter your password and type DELETE.')}</p><div class="row"><input id="dp" name="conferma_password" type="password" placeholder="Password" autocomplete="new-password"><input id="dc" name="conferma_eliminazione" autocomplete="off" placeholder="${t('Type DELETE')}"><button class="b" id="del" disabled>${t('Delete permanently')}</button></div><p id="de" class="hot"></p></div></div>`;

  $('#ca').onclick = async () => {
    const n = $('#cn').value.trim();
    if (!n) return;
    const p = $('#cp').value || null;
    const {
      data: { user }
    } = await sb.auth.getUser();
    const { error } = await sb.from('categories').insert({
      user_id: user.id,
      name: n,
      color_hex: $('#cc').value,
      parent_id: p,
      sort_order: S.cats.length
    });
    if (error) {
      $('#ce').textContent = t('Error:') + ' ' + error.message;
      return;
    }
    await load();
    settings();
  };

  document.querySelectorAll('[data-dc]').forEach((b) => {
    b.onclick = async () => {
      await sb.from('categories').delete().eq('id', b.dataset.dc);
      await load();
      settings();
    };
  });

  sb.from('user_garmin_connections')
    .select('status,last_sync_at')
    .maybeSingle()
    .then(({ data }) => {
      $('#gs').textContent = t('Status: {s}', { s: dbText(data?.status || 'Non collegato') });
    });

  $('#gb').onclick = async () => {
    const { error } = await sb.rpc('save_garmin', {
      mode: 'personal_api_key',
      secret: $('#gu').value.trim()
    });
    $('#gu').value = '';
    $('#gs').textContent = error
      ? t('Error:') + ' ' + error.message
      : t('Status: {s}', { s: dbText('Collegato') });
  };

  $('#gsy').onclick = () => runSync(false);
  $('#gfull').onclick = () => runSync(true);
  if ($('#seed')) {
    $('#seed').onclick = async () => {
      await seedCats();
      settings();
    };
  }

  // Pulisce eventuali autofill contenenti email nei campi di input
  setTimeout(() => {
    ['cn', 'dc', 'gu'].forEach((i) => {
      const e = $('#' + i);
      if (e && /@/.test(e.value)) e.value = '';
    });
  }, 500);

  $('#gre').onclick = () => {
    if (
      confirm(
        t(
          'Laps of UNVERIFIED runs will be re-analysed: lap roles you edited by hand on these runs will be replaced. Verified runs, notes and assigned categories stay as they are. Continue?'
        )
      )
    ) {
      reanalyze();
    }
  };

  $('#exp').onclick = async () => {
    const { data: l } = await sb.from('activity_laps').select('*');
    const b = new Blob(
      [
        JSON.stringify(
          { categories: S.cats, activities: S.acts, laps: l, daily: S.daily, races: S.races },
          null,
          1
        )
      ],
      { type: 'application/json' }
    );
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = 'StrideMetry-export.json';
    a.click();
  };

  $('#out').onclick = () => sb.auth.signOut();

  const toggleDel = () => {
    $('#del').disabled = $('#dc').value !== t('DELETE') || !$('#dp').value;
  };
  $('#dc').oninput = toggleDel;
  $('#dp').oninput = toggleDel;

  $('#del').onclick = async () => {
    const {
      data: { user }
    } = await sb.auth.getUser();
    const { error } = await sb.auth.signInWithPassword({ email: user.email, password: $('#dp').value });
    if (error) {
      $('#de').textContent = t('Wrong password.');
      return;
    }
    const r = await sb.rpc('delete_me');
    if (r.error) {
      $('#de').textContent = r.error.message;
      return;
    }
    await sb.auth.signOut();
  };
}
