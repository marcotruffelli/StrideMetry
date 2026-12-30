// Stato globale
import { isoDay } from '../utils/dates.js';

// Stato globale dell'applicazione e registro delle istanze Chart.js
export const S = {
  tab: 'dash',
  cat: '',
  cats: [],
  acts: [],
  daily: [],
  a: '',
  b: ''
};

S.per = 'd7';
S.off = 0;
S.from = isoDay(new Date(Date.now() - 14 * 864e5));
S.to = isoDay(new Date());
