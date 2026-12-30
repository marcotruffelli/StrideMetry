// Grafico carico e ACWR
import { t } from '../../i18n/index.js';
import { ago, shortDate } from '../../utils/dates.js';

export function loadConfig(acts) {
  const sum = (end, days) =>
    acts
      .filter((a) => a.date <= ago(end) && a.date > ago(end + days))
      .reduce((s, a) => s + a.total_distance_m / 1000, 0);
  const W = Array.from({ length: 12 }, (_, i) => (11 - i) * 7);
  const line = (v) => ({
    type: 'line',
    data: W.map(() => v),
    yAxisID: 'y1',
    pointRadius: 0,
    borderWidth: 0,
    label: t('zone')
  });
  return {
    type: 'bar',
    data: {
      labels: W.map((e) => shortDate(ago(e))),
      datasets: [
        {
          type: 'line',
          label: 'ACWR',
          data: W.map((e) => (sum(e, 28) ? sum(e, 7) / (sum(e, 28) / 4) : null)),
          yAxisID: 'y1',
          borderColor: '#7FD4FF',
          backgroundColor: '#7FD4FF',
          tension: 0.3
        },
        line(0.8),
        { ...line(1.3), fill: '-1', backgroundColor: '#12A8F026' },
        {
          label: 'km',
          data: W.map((e) => +sum(e, 7).toFixed(1)),
          backgroundColor: '#1565C0',
          borderRadius: 4
        }
      ]
    },
    options: {
      interaction: { mode: 'index', intersect: false },
      plugins: { legend: { display: false }, tooltip: { filter: (c) => c.dataset.label !== t('zone') } },
      scales: {
        y: { title: { display: true, text: 'km' } },
        y1: { position: 'right', min: 0, suggestedMax: 2, grid: { display: false } }
      }
    }
  };
}
