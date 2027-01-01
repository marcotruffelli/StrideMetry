// Graph, splits, and zones from the FIT file
import { t } from '../../i18n/index.js';
import { S } from '../../core/state.js';
import { Decoder, Stream } from '../../core/vendor.js';
import { getFit } from '../../services/garmin-api.js';
import { chart } from '../../ui/chart.js';
import { fix, fmtPace, fmtShortDuration } from '../../utils/format.js';
import { bars } from '../shared.js';

const cache = new Map();

// Heart rate, pace, and elevation graphs, splits, and zones: read from the FIT file, never saved
export async function detail(a) {
  const el = document.querySelector('#det');
  if (!/^\d{6,12}$/.test(a.garmin_activity_id)) {
    el.innerHTML = `<p class="hint">${t('The detailed chart is available for runs synced from Garmin.')}</p>`;
    return;
  }
  el.innerHTML = `<p class="hint">${t('Loading details from Garmin…')}</p>`;
  try {
    if (!cache.has(a.id)) {
      const buf = await getFit(a.garmin_activity_id);
      cache.set(a.id, new Decoder(Stream.fromArrayBuffer(buf)).read().messages.recordMesgs || []);
    }
  } catch (e) {
    el.textContent = t('Details unavailable:') + ' ' + e.message;
    return;
  }
  const R = cache.get(a.id).filter((r) => r.distance != null && r.timestamp);
  if (!el.isConnected) return;
  if (R.length < 2) {
    el.textContent = t('The file has no detailed data.');
    return;
  }

  const max = Math.max(
    160,
    ...S.daily.map((d) => d.daily_max_hr).filter((v) => v < 220),
    ...R.map((r) => r.heartRate || 0)
  );
  const zones = [0, 0, 0, 0, 0];
  const splits = [];
  let mark = R[0];
  R.forEach((r, i) => {
    const dt = i ? Math.min(30, (r.timestamp - R[i - 1].timestamp) / 1000) : 0;
    if (r.heartRate) {
      zones[Math.max(0, Math.min(4, Math.floor((r.heartRate / max - 0.5) * 10)))] += dt / 60;
    }
    if (r.distance - mark.distance >= 1000) {
      splits.push((r.timestamp - mark.timestamp) / (r.distance - mark.distance));
      mark = r;
    }
  });
  const fast = Math.min(...splits);
  const P = R.filter((_, i) => i % Math.ceil(R.length / 200) === 0);
  const drift = a.clean_metrics?.drift;

  el.innerHTML = `<div class="chartbox"><canvas id="dc"></canvas></div><div class="grid">
<div><h2>${t('Kilometre splits')}</h2>${splits.map((s, i) => `<div class="split-row"><span>${i + 1}</span><i style="width:${(fast / s) * 70}%"></i><b>${fmtPace(s)}</b></div>`).join('') || `<p class="hint">${t('Less than 1 km.')}</p>`}</div>
<div><h2>${t('Time in zones')}</h2>${bars(
    zones.map((z, i) => ['Z' + (i + 1), z, ['#9E9E9E', '#3B97F3', '#82C91E', '#F98925', '#D32F2F'][i]]),
    (m) => fmtShortDuration(m / 60)
  )}<p class="hint">${t('Zones estimated from a max HR of {max}.', { max: fix(max) })}</p>${drift != null ? `<p class="big">${fix(drift, 1)}<em>${t('% drift')}</em></p><p class="hint">${drift < 5 ? t('Below 5%: steady, aerobic effort.') : t('Above 5%: heart rate rose at the same pace (fatigue, heat or hydration).')}</p>` : ''}</div></div>`;

  const line = (label, data, color, axis) => ({
    label,
    data,
    borderColor: color,
    yAxisID: axis,
    pointRadius: 0,
    borderWidth: 2,
    tension: 0.3
  });
  chart('dc', {
    type: 'line',
    data: {
      labels: P.map((r) => (r.distance / 1000).toFixed(1)),
      datasets: [
        line(
          t('HR'),
          P.map((r) => r.heartRate),
          '#FF6B72',
          'h'
        ),
        line(
          t('Pace'),
          P.map((r) => ((r.enhancedSpeed || r.speed) > 1.5 ? 1000 / (r.enhancedSpeed || r.speed) : null)),
          '#12A8F0',
          'p'
        ),
        {
          ...line(
            t('Elevation (m)'),
            P.map((r) => r.enhancedAltitude ?? r.altitude),
            '#8FA3BF55',
            'q'
          ),
          fill: true,
          backgroundColor: '#8FA3BF33'
        }
      ]
    },
    options: {
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        tooltip: {
          callbacks: {
            label: (c) =>
              `${c.dataset.label}: ${c.dataset.yAxisID === 'p' ? fmtPace(c.parsed.y) : fix(c.parsed.y)}`
          }
        }
      },
      scales: {
        x: { title: { display: true, text: 'km' }, ticks: { maxTicksLimit: 8 } },
        h: { position: 'left' },
        p: { position: 'right', reverse: true, grid: { display: false }, ticks: { callback: fmtPace } },
        q: { display: false }
      }
    }
  });
}
