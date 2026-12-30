// Selettore Periodi / Corse
import { t } from '../../i18n/index.js';
import { app } from '../../core/app.js';
import { S } from '../../core/state.js';
import { $ } from '../../utils/dom.js';

export function modeToggle() {
  $('#h').textContent = S.cmode === 'runs' ? t('The same workout over time.') : t('Two periods compared.');
  $('#view').insertAdjacentHTML(
    'afterbegin',
    `<div class="row"><div class="seg">${[
      ['per', t('Periods')],
      ['runs', t('Runs')]
    ]
      .map(([k, l]) => `<button data-cm="${k}" class="${(S.cmode || 'per') === k ? 'on' : ''}">${l}</button>`)
      .join('')}</div></div>`
  );
  document.querySelectorAll('[data-cm]').forEach((b) => {
    b.onclick = () => {
      S.cmode = b.dataset.cm;
      app.render();
    };
  });
}
