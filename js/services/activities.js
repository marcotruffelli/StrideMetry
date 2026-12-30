// Salvataggio delle corse
import { sb } from '../core/supabase.js';
import { catFor, detectType } from '../domain/classify.js';
import { metrics } from '../domain/metrics.js';

// Salva o aggiorna attività e relativi lap su Supabase
export async function saveRun(r, uid) {
  const { data: ex } = await sb
    .from('activities')
    .select('garmin_activity_id')
    .eq('start_time', r.start_time)
    .maybeSingle();
  if (ex) r.garmin_activity_id = ex.garmin_activity_id;

  const cm = metrics(r.laps);
  const tot = r.laps.reduce((s, l) => ({ d: s.d + l.distance_m, t: s.t + l.duration_s }), { d: 0, t: 0 });
  const det = detectType(r.laps);

  const { data, error } = await sb
    .from('activities')
    .upsert(
      {
        user_id: uid,
        garmin_activity_id: r.garmin_activity_id,
        date: r.date,
        start_time: r.start_time,
        title: r.title,
        sub_sport: r.sub_sport,
        total_distance_m: tot.d,
        total_time_s: tot.t,
        clean_metrics: cm,
        ...(ex ? {} : { category_id: catFor(det), subtype_tag: det.tag || null })
      },
      { onConflict: 'user_id,garmin_activity_id', ignoreDuplicates: false }
    )
    .select('id,review_status')
    .single();
  if (error) throw error;

  await sb.from('activity_laps').delete().eq('activity_id', data.id);
  await sb.from('activity_laps').insert(
    r.laps.map(({ step, st, ...l }) => ({
      ...l,
      user_role: l.user_role,
      activity_id: data.id,
      user_id: uid
    }))
  );
}
