// Spiegazioni delle metriche
import { t } from '../i18n/index.js';
import { $ } from '../utils/dom.js';

// Testi esplicativi consultabili tramite pulsante "?"
const HELP = {
  vol: [
    t('Km in period'),
    t(
      'Total km in the period, per day or week. Use it to check consistency and progression: gradual increases (about +10% a week) are safer than sudden spikes.'
    )
  ],
  uscite: [
    t('Outings'),
    t('Number of runs in the period. The more consistent it is, the easier it is to adapt to the load.')
  ],
  ore: [t('Running time'), t('Total running time in the period. Together with km it shows overall volume.')],
  cat: [
    t('Split by category'),
    t(
      'How km are divided between workout types. With the 80/20 approach, about 80% of km should be easy and 20% hard.'
    )
  ],
  acwr: [
    t('Weekly ACWR (acute:chronic workload)'),
    t(
      'Km of the last 7 days divided by the weekly average of the last 28 days. 1.0 means you are running as usual. 0.8 to 1.3 is considered ideal; above 1.5 load rises too fast and injury risk grows; below 0.8 you are tapering or losing consistency. It is an estimate, not a guarantee, and unreliable with little data.'
    )
  ],
  pace: [
    t('Net pace'),
    t(
      'Average pace of work segments only, without warm-up, recoveries and cool-down. Within a category, a lower (faster) pace over time is progress, but it only counts if HR at reference pace does not rise.'
    )
  ],
  ef: [
    t('Efficiency Factor'),
    t(
      'Speed (m/min) divided by average HR: how much speed you produce per beat. A rise over time means better aerobic efficiency. Compare runs of the same category: heat and fatigue lower it.'
    )
  ],
  hr_adj: [
    t('HR at reference pace'),
    t(
      'Average HR depends on pace, so it is corrected here: it estimates the HR you would have had at the typical pace of the category, using the pace/HR relationship of your runs (at least 6 runs needed). A drop over time means less cardiac effort at the same speed. A long rise may indicate fatigue, heat or lower fitness.'
    )
  ],
  stride_adj: [
    t('Stride at reference pace'),
    t(
      'Stride length in metres, corrected for speed (it grows when you run faster). An increase at the same speed means more push; a steady drop may signal fatigue. Read it together with cadence.'
    )
  ],
  cad_adj: [
    t('Cadence at reference pace'),
    t(
      'Steps per minute corrected for speed. There is no right value for everyone: stability matters. Sudden changes may indicate fatigue or a change in technique.'
    )
  ],
  drift: [
    t('Cardiac drift'),
    t(
      'Percentage drop in efficiency between the first and second half of the work segments. Below about 5% shows good aerobic endurance; high values mean HR rises at the same pace (fatigue, heat, dehydration). Meaningful on long, steady runs. Lower is better.'
    )
  ],
  rec_drop: [
    t('HR recovery'),
    t(
      'Difference between the maximum HR of a repeat and the average HR of the following rest. The higher it is, the faster HR drops: progress. Compare only the same workout with rests of equal length.'
    )
  ],
  rec_hr: [
    t('Average HR in recoveries'),
    t(
      'Average HR during rests. A drop for the same workout means better recovery. Compare identical sessions only.'
    )
  ],
  hrpace: [
    t('Pace vs HR'),
    t(
      'Each point is a run. The dashed line is the usual pace/HR relationship of the category. Recent points below the line: lower HR at the same pace (progress). Above the line: higher HR.'
    )
  ],
  vo2_max: [
    t('VO2 max'),
    t(
      'Garmin estimate of maximal aerobic capacity. A rise over time means fitness is improving. It changes slowly: look at weeks, not single days.'
    )
  ],
  resting_hr: [
    t('Resting HR'),
    t(
      'Beats per minute at rest. A downward trend indicates good fitness and recovery. A rise of several beats over several days may indicate fatigue, illness or stress.'
    )
  ],
  hrv_ms: [
    t('Overnight HRV'),
    t(
      'Heart rate variability during the night (ms). Stable or rising values indicate good recovery; long drops below your norm suggest fatigue or stress. Everyone has their own values: the trend matters.'
    )
  ],
  stress_avg: [
    t('Average stress'),
    t(
      'Average daily stress level estimated by Garmin (0–100) from heart rate variability. Lower is better. High values for several days may indicate poor recovery.'
    )
  ],
  sleep_h: [
    t('Sleep time'),
    t('Time slept during the night. For many adults 7–9 hours is a good reference: consistency matters.')
  ],
  sleep_score: [
    t('Sleep score'),
    t('Sleep quality estimated by Garmin (0–100). Watch the trend more than a single night.')
  ],
  daily_min_hr: [
    t('Daily minimum HR'),
    t('Lowest HR recorded in the day, usually at night. Like resting HR, a drop over time is positive.')
  ],
  calories: [
    t('Total calories'),
    t('Estimated total calories for the day (resting and active). It follows training and activity load.')
  ],
  intensity_min: [
    t('Intensity time'),
    t(
      'Moderate and vigorous activity time for the day according to Garmin. Useful to see overall load, not just running.'
    )
  ]
};

export const hbtn = (k) =>
  HELP[k] ? `<button class="q" data-help="${k}" aria-label="${t('Explanation')}">?</button>` : '';

// Mostra la modale con la spiegazione della metrica richiesta
export function showHelp(k) {
  const h = HELP[k];
  if (!h) return;
  const m = $('#modal');
  m.hidden = false;
  m.innerHTML = `<div class="sheet" style="max-width:520px"><div class="row"><h2 style="flex:1;margin:0;color:var(--ink)">${h[0]}</h2><button class="b g" id="hx">${t('Close')}</button></div><p>${h[1]}</p></div>`;
  m.onclick = (e) => {
    if (e.target === m) m.hidden = true;
  };
  $('#hx').onclick = () => {
    m.hidden = true;
  };
}
