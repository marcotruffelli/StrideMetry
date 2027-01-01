// Call at proxy /api/garmin
import { sb } from '../core/supabase.js';
import { JSZip } from '../core/vendor.js';
import { $ } from '../utils/dom.js';

// Call the endpoint proxy /api/garmin making authentication with the token JWT on Supabase
export async function gcall(path, query, binary) {
  const {
    data: { session }
  } = await sb.auth.getSession();
  const r = await fetch('/api/garmin', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + session.access_token
    },
    body: JSON.stringify({ path, query, binary: !!binary })
  });
  if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + (await r.text()).slice(0, 140));
  if (binary) return r.arrayBuffer();
  const t = await r.text();
  return t ? JSON.parse(t) : [];
}

// Download the file .FIT original of a Garmin activity (by decompressing it if it is encapsulated in a ZIP file)
export async function getFit(id) {
  let fit = await gcall('/download-service/files/activity/' + id, null, true);
  try {
    const z = await JSZip.loadAsync(fit);
    const fe = Object.values(z.files).find((e) => /\.fit$/i.test(e.name));
    if (fe) fit = await fe.async('arraybuffer');
  } catch {}
  return fit;
}

export const arr = (x) => (Array.isArray(x) ? x : (x && Object.values(x).find(Array.isArray)) || []);

export const gl = (m) => {
  const e = $('#gl');
  if (e) e.textContent += m + '\n';
};
