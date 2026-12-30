// Selettore del periodo e stato sincronizzazione
import { t, locale } from '../i18n/index.js';
import { S } from '../core/state.js';
import { rlabel } from '../utils/dates.js';

export function periodNav(r) {
  const nav =
    S.per !== 'custom'
      ? `<button class="b g" data-o="-1">◀</button><b>${rlabel(S.per, r)}</b><button class="b g" data-o="1" ${S.off >= 0 ? 'disabled' : ''}>▶</button>`
      : `<input type="date" id="pf" value="${S.from}"><input type="date" id="pt" value="${S.to}">`;
  const tabs = [
    ['d7', t('7 days')],
    ['d30', t('30 days')],
    ['d365', t('365 days')],
    ['custom', t('Custom')]
  ]
    .map(([k, l]) => `<button data-p="${k}" class="${S.per === k ? 'on' : ''}">${l}</button>`)
    .join('');
  return `<div class="row"><div class="seg">${tabs}</div>${nav}</div>`;
}

export const syncControls = () =>
  `<button class="b g" id="upd">${t('Sync Garmin')}</button><span class="hint">${S.last ? t('Last sync: {date}', { date: new Date(S.last).toLocaleString(locale) }) : ''}</span>`;
