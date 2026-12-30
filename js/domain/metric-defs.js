// Elenco delle metriche mostrate
import { t } from '../i18n/index.js';
import { fmtDuration, fmtNum, fmtPace } from '../utils/format.js';

// Definizioni delle metriche di corsa e dei parametri fisiologici principali
export const MET = [
  ['pace', t('Net pace'), -1, fmtPace],
  ['ef', t('Efficiency Factor'), 1, (v) => fmtNum(v, 2)],
  ['hr_adj', t('HR at reference pace (bpm)'), -1, (v) => fmtNum(v, 0)],
  ['stride_adj', t('Stride at reference pace (m)'), 0, (v) => fmtNum(v, 2)],
  ['cad_adj', t('Cadence at reference pace (spm)'), 0, (v) => fmtNum(v, 0)],
  ['drift', t('Cardiac drift (%)'), -1, (v) => fmtNum(v, 1)],
  ['rec_drop', t('HR recovery: drop from end of repeat to rest (bpm)'), 1, (v) => fmtNum(v, 0)],
  ['rec_hr', t('Average HR in recoveries (bpm)'), -1, (v) => fmtNum(v, 0)]
];

const PHY = [
  ['vo2_max', t('VO2 max'), 1, (v) => fmtNum(v, 1)],
  ['resting_hr', t('Resting HR (bpm)'), -1, (v) => fmtNum(v, 0)],
  ['hrv_ms', t('Overnight HRV (ms)'), 1, (v) => fmtNum(v, 0)]
];

// Elenco completo dei parametri fisiologici giornalieri Garmin
export const PH = [
  ...PHY,
  ['stress_avg', t('Average stress'), -1, (v) => fmtNum(v, 0)],
  ['sleep_h', t('Sleep time'), 1, (v) => fmtDuration(v)],
  ['sleep_score', t('Sleep score'), 1, (v) => fmtNum(v, 0)],
  ['daily_min_hr', t('Daily minimum HR (bpm)'), -1, (v) => fmtNum(v, 0)],
  ['calories', t('Total calories (kcal)'), 0, (v) => fmtNum(v, 0)],
  ['intensity_min', t('Intensity time'), 0, (v) => fmtDuration(v == null ? v : v / 60)]
];
