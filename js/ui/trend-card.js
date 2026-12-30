// Card con grafico e tendenza
import { t } from '../i18n/index.js';
import { AC, chart } from './chart.js';
import { hbtn } from './help.js';
import { arrow, trend, verdict } from '../utils/stats.js';

// Costruisce una card con sintesi della tendenza e funzione di disegno del grafico lineare
export function tcard(id, title, labels, vals, better, fm, rev, hk, ma) {
  const tr = trend(vals);
  const m7 = vals.map((_, i) => {
    const w = vals.slice(Math.max(0, i - 6), i + 1).filter((v) => v != null);
    return w.length ? w.reduce((s, v) => s + v, 0) / w.length : null;
  });
  const [vt, vc] = tr ? verdict(tr.pct, better) : ['', ''];
  return {
    html: `<div class="card"><h2>${title} ${hbtn(hk)}</h2>${
      tr
        ? `<p><b class="${vc}">${vt}</b> <span class="hint">${arrow(tr.pct)} ${t('over the period')}${vals.filter((v) => v != null).length < 4 ? ' ' + t('(little data: indicative only)') : ''}</span></p>`
        : `<p class="hint">${t('Not enough data for a trend (reference-pace metrics need at least 6 runs in the category).')}</p>`
    }<canvas id="${id}"></canvas></div>`,
    draw: () =>
      chart(id, {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: title,
              data: vals,
              showLine: vals.length <= 15,
              borderWidth: 1.5,
              pointRadius: 4,
              backgroundColor: AC,
              borderColor: AC
            },
            ...(ma
              ? [
                  {
                    label: t('7-day average'),
                    data: m7,
                    borderColor: '#1565C0',
                    pointRadius: 0,
                    tension: 0.3
                  }
                ]
              : []),
            ...(tr
              ? [
                  {
                    label: t('Trend'),
                    data: tr.fit,
                    borderColor: getComputedStyle(document.body).getPropertyValue('--ink'),
                    borderDash: [6, 4],
                    pointRadius: 0,
                    spanGaps: true
                  }
                ]
              : [])
          ]
        },
        options: {
          plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => fm(c.parsed.y) } } },
          scales: { y: { reverse: !!rev, ticks: { callback: (v) => fm(v) } } }
        }
      })
  };
}
