// Parsing FIT files
import { Decoder, Stream } from '../core/vendor.js';
import { classify } from '../domain/classify.js';
import { isoDay } from '../utils/dates.js';

// Decodes a .FIT file and returns the structured workout if it is of the "running" type
export async function parseFit(buf, gid) {
  const s = Stream.fromArrayBuffer(buf);
  const d = new Decoder(s);
  if (!d.isFIT() || !d.checkIntegrity()) return null;

  const { messages: m } = d.read();
  const ses = (m.sessionMesgs || [])[0];
  if (!ses || String(ses.sport).toLowerCase() !== 'running') return null;

  // Normalize and sort the laps chronologically
  const laps = (m.lapMesgs || []).map((l, i) => {
    const dist = l.totalDistance || 0;
    const dur = l.totalTimerTime || l.totalElapsedTime || 0;
    const v = l.enhancedAvgSpeed || l.avgSpeed || (dur ? dist / dur : 0);
    return {
      lap_index: i,
      distance_m: dist,
      duration_s: dur,
      avg_pace_sec_km: v ? 1000 / v : null,
      avg_hr: l.avgHeartRate || null,
      max_hr: l.maxHeartRate || null,
      avg_cadence_spm: l.avgRunningCadence ? l.avgRunningCadence * 2 : null,
      ascent_m: l.totalAscent || 0,
      trigger: String(l.lapTrigger || ''),
      original_intensity: l.intensity ? String(l.intensity) : null,
      step: l.wktStepIndex,
      st: l.startTime?.getTime?.() || 0
    };
  });
  laps
    .sort((x, y) => x.st - y.st || x.lap_index - y.lap_index)
    .forEach((l, i) => {
      l.lap_index = i;
    });

  const st = ses.startTime instanceof Date ? ses.startTime : new Date();
  return {
    garmin_activity_id: gid ? String(gid) : String(ses.startTime?.getTime?.() || Date.now()),
    date: isoDay(st),
    start_time: st.toISOString(),
    sub_sport: String(ses.subSport || 'generic'),
    title: `Corsa ${isoDay(st)}`,
    laps: classify(laps)
  };
}
