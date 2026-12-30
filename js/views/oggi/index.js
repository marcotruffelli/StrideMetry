// Voce Oggi: parametri giornalieri
import { t } from '../../i18n/index.js';
import { S } from '../../core/state.js';
import { dailyIn } from '../../data/queries.js';
import { PH } from '../../domain/metric-defs.js';
import { chart } from '../../ui/chart.js';
import { periodNav, syncControls } from '../../ui/period-nav.js';
import { tcard } from '../../ui/trend-card.js';
import { isoDay, range, shortDate } from '../../utils/dates.js';
import { $ } from '../../utils/dom.js';
import { oggi } from './recovery.js';

// Vista parametri fisiologici giornalieri (sonno/HRV/stress/Body Battery/attività)
export function phys() {
  const today = oggi(S, chart);
  const per = S.per;
  const r = range(per, S.off, S.from, S.to);
  const days = Math.round((new Date(r.b) - new Date(r.a)) / 864e5) + 1;

  const head = `${periodNav(r)}<div class="row">${syncControls()}</div>`;

  if (!(days > 0)) {
    $('#view').innerHTML = head + `<div class="card empty">${t('Invalid date range.')}</div>`;
    return;
  }

  const cs = PH.map((m, i) => {
    // Valori che si accumulano durante il giorno: oggi è incompleto
    const partial = ['stress_avg', 'calories', 'intensity_min'].includes(m[0]);
    const D = dailyIn(r, m[0]).filter((d) => !partial || d.date < isoDay(new Date()));
    return tcard(
      'q' + i,
      m[1],
      D.map((d) => shortDate(d.date)),
      D.map((d) => d[m[0]]),
      m[2],
      m[3],
      false,
      m[0],
      true
    );
  });

  $('#view').innerHTML =
    head +
    `<p class="hint">${t('Daily values from Garmin. The dashed line is the trend over the period.')}</p>` +
    `<div class="grid">${cs.map((t) => t.html).join('')}</div>`;
  cs.forEach((t) => t.draw());
  $('#view').insertAdjacentHTML('afterbegin', today.html);
  today.draw();
}
