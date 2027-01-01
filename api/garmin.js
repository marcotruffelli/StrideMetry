// Vercel proxy to the Garmin Connect Personal API (read-only).
const BASE = 'https://personal.connectapi.garmin.com';

// Whitelist of permitted API paths (prevents path traversal and unauthorized endpoints)
const OK =
  /^\/(activitylist-service|activity-service|download-service|metrics-service|hrv-service|usersummary-service|sleep-service|wellness-service|biometric-service|userprofile-service|fitnessage-service)\/[A-Za-z0-9\/_\-.]*$/;

// In-memory cache of Garmin tokens per user: Map<uid, { t: token, e: timestampScadenza }>
const cache = new Map();

// Retrieves or generates (and caches for 20 hours) the Bearer token using a Personal API Key
async function tok(uid, key, force) {
  const c = cache.get(uid);
  if (c && !force && c.e > Date.now()) return c.t;

  const r = await fetch(BASE + '/personalapitoken-service/personal-api/personal-api-key/token', {
    method: 'POST',
    headers: {
      Authorization: 'ApiKey ' + key,
      Accept: '*/*'
    }
  });

  if (!r.ok) throw new Error('token HTTP ' + r.status + ' ' + (await r.text()).slice(0, 120));

  const t = (await r.text()).trim();
  cache.set(uid, { t, e: Date.now() + 20 * 3600e3 });
  return t;
}

// Handler serverless Vercel
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).send('method not allowed');

  try {
    // Check for the presence of the necessary environment variables
    const SB = process.env.SUPABASE_URL,
      SR = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!SB || !SR) return res.status(500).send('missing Vercel environment variables');

    // Validate the calling user's JWT via Supabase Auth
    const jwt = (req.headers.authorization || '').replace(/^Bearer /, '');
    const u = await fetch(SB + '/auth/v1/user', {
      headers: {
        Authorization: 'Bearer ' + jwt,
        apikey: SR
      }
    });
    if (!u.ok) return res.status(401).send('not authenticated');
    const user = await u.json();

    // Validate the path requested in the body
    const { path, query, binary } = req.body || {};
    if (typeof path !== 'string' || path.includes('..') || !OK.test(path)) {
      return res.status(400).send('path not allowed');
    }

    // Retrieve the encrypted/saved Garmin API key for the user via Supabase RPC
    const k = await fetch(SB + '/rest/v1/rpc/get_garmin_key', {
      method: 'POST',
      headers: {
        apikey: SR,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ uid: user.id })
    });
    const key = k.ok ? await k.json() : null;
    if (!key) return res.status(412).send('Garmin not connected (' + k.status + ')');

    // Constructs the query string and forwards the request to Garmin (with a retry triggered by a 401 token error)
    const qs = query ? '?' + new URLSearchParams(Object.entries(query).map(([a, b]) => [a, String(b)])) : '';
    const go = async (f) =>
      fetch(BASE + path + qs, {
        headers: {
          Authorization: 'Bearer ' + (await tok(user.id, key, f)),
          Accept: binary ? '*/*' : 'application/json'
        }
      });

    let r = await go(false);
    if (r.status === 401) r = await go(true);

    // Sets the appropriate Content-Type header and returns the binary/textual payload
    res
      .status(r.status)
      .setHeader(
        'Content-Type',
        binary && r.ok ? 'application/octet-stream' : r.headers.get('content-type') || 'application/json'
      );
    res.send(Buffer.from(await r.arrayBuffer()));
  } catch (e) {
    res.status(500).send(String(e.message || e));
  }
};
