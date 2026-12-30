// Caricamento dati da Supabase
import { S } from '../core/state.js';
import { sb } from '../core/supabase.js';

// Carica in parallelo categorie, attività, metriche giornaliere e stato connessione Garmin
export async function load() {
  sb.from('user_garmin_connections')
    .select('last_sync_at')
    .maybeSingle()
    .then(({ data }) => {
      S.last = data?.last_sync_at;
    });

  const [c, a, d, g] = await Promise.all([
    sb.from('categories').select('*').order('sort_order'),
    sb.from('activities').select('*').order('date', { ascending: false }),
    sb.from('daily_metrics').select('*').order('date'),
    sb.from('races').select('*')
  ]);
  S.cats = c.data || [];
  S.acts = a.data || [];
  S.daily = d.data || [];
  S.races = g.data || [];
}
