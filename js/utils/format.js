// Formatting of numbers, pace, and timing

export const fmtNum = (v, d = 1) => (v == null || isNaN(v) ? '–' : (+v).toFixed(d));

export const fix = (v, d = 0) => (v == null || !isFinite(v) ? '–' : (+v).toFixed(d));

export const fmtPace = (s) => {
  if (!s) return '–';
  const t = Math.round(s);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};

// Decimal hours to hours and minutes: 9.3 -> "9h 18m"; compact: "9h18"
export const fmtDuration = (hours, compact = false) => {
  if (hours == null || !isFinite(hours)) return '–';
  const t = Math.round(Math.abs(hours) * 60);
  const sign = hours < 0 && t ? '-' : '';
  const h = Math.floor(t / 60);
  const m = String(t % 60).padStart(2, '0');
  if (!h) return `${sign}${t}m`;
  return compact ? `${sign}${h}h${m}` : `${sign}${h}h ${m}m`;
};

export const fmtShortDuration = (hours) => fmtDuration(hours, true);

export const fmtClock = (s) => {
  if (!s) return '–';
  s = Math.round(s);
  const p = (n) => String(n).padStart(2, '0');
  const h = Math.floor(s / 3600);
  return `${h ? h + ':' : ''}${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
};
