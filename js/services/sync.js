// Activity synchronization
import { t } from '../i18n/index.js';
import { render } from '../core/router.js';
import { S } from '../core/state.js';
import { sb } from '../core/supabase.js';
import { JSZip } from '../core/vendor.js';
import { load } from '../data/load.js';
import { catFor, detectType } from '../domain/classify.js';
import { saveRun } from './activities.js';
import { seedCats } from './categories.js';
import { parseFit } from './fit.js';
import { arr, gcall, getFit, gl } from './garmin-api.js';
import { syncDaily } from './sync-daily.js';
import { isoDay } from '../utils/dates.js';
import { $ } from '../utils/dom.js';

// Download and save new activities from Garmin, starting from the "since" date.
async function syncActivities(since) {
  const known = new Set(S.acts.map((a) => a.garmin_activity_id));
  const {
    data: { user }
  } = await sb.auth.getUser();
  let start = 0,
    ok = 0,
    skip = 0,
    err = 0,
    stop = false;
  const seen = new Set();

  while (!stop) {
    const page = arr(await gcall('/activitylist-service/activities/search/activities', { start, limit: 50 }));
    const list = page.filter((x) => !seen.has(x.activityId));
    if (!list.length) break;
    list.forEach((x) => seen.add(x.activityId));

    for (const it of list) {
      const id = it.activityId;
      const d = String(it.startTimeLocal || '').slice(0, 10);
      if (since && d && d < since) {
        stop = true;
        break;
      }
      if (!/running|virtual_run|ultra_run|indoor_track/.test(String(it.activityType?.typeKey || ''))) {
        skip++;
        continue;
      }
      if (known.has(String(id))) continue;

      try {
        let fit = await gcall('/download-service/files/activity/' + id, null, true);
        try {
          const z = await JSZip.loadAsync(fit);
          const fe = Object.values(z.files).find((e) => /\.fit$/i.test(e.name));
          if (fe) fit = await fe.async('arraybuffer');
        } catch {}
        const r = await parseFit(fit, id);
        if (r) {
          await saveRun(r, user.id);
          ok++;
        } else {
          skip++;
        }
      } catch (e) {
        err++;
        gl(t('Activity') + ' ' + id + ': ' + e.message);
      }
    }

    start += page.length;
    gl(t('…{n} checked', { n: start }));
  }

  return t('Runs: {ok} new, {skip} not runs, {err} errors', { ok, skip, err });
}

// Coordinates incremental or full historical synchronization with Garmin
async function runSync0(full) {
  if (!S.cats.length) await seedCats();
  if ($('#gl')) $('#gl').textContent = t('Syncing…') + '\n';
  const {
    data: { user }
  } = await sb.auth.getUser();
  const { data: c } = await sb.from('user_garmin_connections').select('last_sync_at').maybeSingle();
  const since = !full && c?.last_sync_at ? isoDay(new Date(new Date(c.last_sync_at) - 3 * 864e5)) : null;
  const from = full ? $('#gfrom').value : since || isoDay(new Date(Date.now() - 90 * 864e5));

  try {
    gl(await syncActivities(since));
    gl(await syncDaily(from));
    await sb
      .from('user_garmin_connections')
      .update({ last_sync_at: new Date().toISOString() })
      .eq('user_id', user.id);
    await load();
    gl(t('Done.'));
  } catch (e) {
    gl(t('Error:') + ' ' + e.message);
  }
}

// Automatic synchronization at startup if connected and not synchronized within the last 3 hours
export async function autoSync() {
  const { data: c } = await sb.from('user_garmin_connections').select('status,last_sync_at').maybeSingle();
  if (c?.status !== 'Collegato') return;
  if (c.last_sync_at && Date.now() - new Date(c.last_sync_at) < 3 * 36e5) return;
  await runSync(false);
  render();
}

// Global lock (window._sy) to prevent concurrent execution of sync or re-analysis processes
const busy = () => {
  if (window._sy) {
    const e = $('#gl');
    if (e) e.textContent += t('Operation already running, please wait…') + '\n';
    return true;
  }
  window._sy = 1;
  return false;
};

export async function runSync(full) {
  if (busy()) return;
  try {
    await runSync0(full);
  } finally {
    window._sy = 0;
  }
}

export async function reanalyze() {
  if (busy()) return;
  try {
    await reanalyze0();
  } finally {
    window._sy = 0;
  }
}

// Re-analyze the laps and metrics for only those runs not yet marked as "Verified"
async function reanalyze0() {
  const {
    data: { user }
  } = await sb.auth.getUser();
  const out = $('#gl');
  const T = S.acts.filter((a) => a.review_status !== 'Verificato' && /^\d{6,12}$/.test(a.garmin_activity_id));
  const E = [];
  let ok = 0;

  for (const [i, a] of T.entries()) {
    out.textContent = t('Re-analysing {i}/{n}…', { i: i + 1, n: T.length });
    try {
      const r = await parseFit(await getFit(a.garmin_activity_id), a.garmin_activity_id);
      if (!r) {
        E.push(a.date + ': ' + t('not a run'));
        continue;
      }
      await saveRun(r, user.id);
      if (!a.category_id) {
        const d = detectType(r.laps);
        const cid = catFor(d);
        if (cid || d.tag) {
          await sb
            .from('activities')
            .update({
              category_id: cid,
              subtype_tag: a.subtype_tag || d.tag || null
            })
            .eq('id', a.id);
        }
      }
      ok++;
    } catch (e) {
      E.push(a.date + ': ' + e.message);
    }
  }

  await load();
  out.textContent = `${t('Done: {ok}/{n} runs re-analysed.', { ok, n: T.length })}${E.length ? '\n' + E.join('\n') : ''}`;
}
