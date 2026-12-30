// Selettori ed etichette delle categorie
import { t, dbText } from '../i18n/index.js';
import { S } from '../core/state.js';
import { esc } from '../utils/dom.js';

// Selettori a cascata per macrocategoria e sottocategoria
export const catPick = () => {
  const c = S.cats.find((x) => x.id === S.cat);
  const mid = c ? c.parent_id || c.id : '';
  const sid = c && c.parent_id ? c.id : '';
  const subs = mid ? S.cats.filter((x) => x.parent_id === mid) : [];

  return `<select id="fm"><option value="">${t('All categories')}</option>${S.cats
    .filter((x) => !x.parent_id)
    .map((m) => `<option value="${m.id}" ${m.id === mid ? 'selected' : ''}>${esc(dbText(m.name))}</option>`)
    .join('')}</select>${
    subs.length
      ? `<select id="fs"><option value="">${t('All subcategories')}</option>${subs
          .map(
            (x) => `<option value="${x.id}" ${x.id === sid ? 'selected' : ''}>${esc(dbText(x.name))}</option>`
          )
          .join('')}</select>`
      : ''
  }`;
};

// Restituisce l'etichetta completa di una categoria (eventualmente preceduta dal genitore)
export const catLabel = (c) => {
  const p = S.cats.find((x) => x.id === c.parent_id);
  return p ? `${dbText(p.name)} · ${dbText(c.name)}` : dbText(c.name);
};

// Genera le <option> e <optgroup> per la scelta di una categoria
export const catOptions = (sel, all) => {
  const o = (c, l) =>
    `<option value="${c.id}" ${sel === c.id ? 'selected' : ''}>${esc(l || dbText(c.name))}</option>`;
  return S.cats
    .filter((c) => !c.parent_id)
    .map((m) => {
      const k = S.cats.filter((c) => c.parent_id === m.id);
      return k.length
        ? `<optgroup label="${esc(dbText(m.name))}">${o(m, dbText(m.name) + (all ? ' ' + t('(all)') : ' ' + t('(general)')))}${k.map((c) => o(c)).join('')}</optgroup>`
        : o(m);
    })
    .join('');
};
