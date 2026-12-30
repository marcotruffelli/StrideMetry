// Sincronizzazione dati giornalieri
import { t } from '../i18n/index.js';
import { S } from '../core/state.js';
import { sb } from '../core/supabase.js';
import { arr, gcall, gl } from './garmin-api.js';
import { isoDay } from '../utils/dates.js';

const pick = (o, re) => {
  for (const [k, v] of Object.entries(o || {})) {
    if (re.test(k) && typeof v === 'number') return v;
  }
};

// Scarica i parametri fisiologici giornalieri a blocchi di 28 giorni e li salva in daily_metrics
export async function syncDaily(from) {
  const {
    data: { user }
  } = await sb.auth.getUser();
  const M = {};
  const put = (d, o) => {
    if (d) {
      M[d] = {
        ...(M[d] || {}),
        ...Object.fromEntries(Object.entries(o).filter(([, v]) => v != null && !isNaN(v)))
      };
    }
  };

  const end = isoDay(new Date());
  for (let a = new Date(from + 'T00:00'); isoDay(a) <= end; a.setDate(a.getDate() + 28)) {
    const b = new Date(a);
    b.setDate(b.getDate() + 27);
    const A = isoDay(a);
    const B = isoDay(b) > end ? end : isoDay(b);

    const jobs = [
      [
        'VO2',
        `/metrics-service/metrics/maxmet/daily/${A}/${B}`,
        null,
        (o) => {
          const g = o.generic || {};
          put(g.calendarDate || o.calendarDate, {
            vo2_max: g.vo2MaxPreciseValue ?? g.vo2MaxValue ?? pick(g, /vo2/i)
          });
        }
      ],
      [
        'HRV',
        `/hrv-service/hrv/daily/${A}/${B}`,
        null,
        (o) => {
          const h = o.hrvSummary || o;
          put(h.calendarDate, { hrv_ms: h.lastNightAvg ?? h.weeklyAvg });
        }
      ],
      [
        t('Sleep'),
        '/sleep-service/sleep/dailySleepSummariesByDate',
        { startDate: A, endDate: B },
        (o) => {
          const v = o.dailySleepDTO || o;
          put(v.calendarDate, {
            sleep_h: v.sleepTimeSeconds / 3600,
            sleep_score: v.sleepScores?.overall?.value
          });
        }
      ],
      [
        t('Summaries'),
        '/usersummary-service/v2/dailysummaries',
        { startDate: A, endDate: B },
        (o) =>
          put(o.calendarDate, {
            resting_hr: pick(o.heartRate, /rest/i) ?? o.restingHeartRate,
            daily_max_hr: pick(o.heartRate, /^max|highest/i) ?? o.maxHeartRate,
            stress_avg: pick(o.stress, /avg|average/i) ?? o.averageStressLevel,
            daily_min_hr: o.heartRate?.minValue,
            calories: o.calories?.burnedTotal,
            intensity_min: o.intensityMinutes
              ? (o.intensityMinutes.moderate || 0) + (o.intensityMinutes.vigorous || 0)
              : null
          })
      ]
    ];

    for (const [n, p, q, fn] of jobs) {
      try {
        arr(await gcall(p, q)).forEach(fn);
      } catch (e) {
        gl(n + ' ' + A + ': ' + e.message);
      }
    }
  }

  const rows = Object.entries(M).map(([date, o]) => ({
    ...(S.daily.find((x) => x.date === date) || {}),
    ...o,
    user_id: user.id,
    date
  }));

  for (let i = 0; i < rows.length; i += 400) {
    const { error } = await sb
      .from('daily_metrics')
      .upsert(rows.slice(i, i + 400), { onConflict: 'user_id,date' });
    if (error) gl(t('Saving:') + ' ' + error.message);
  }

  return t('Days updated: {n}', { n: rows.length });
}
