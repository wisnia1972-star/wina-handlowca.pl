import {json} from './http.js';

const encoder = new TextEncoder();
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

export async function browserKey(env) {
  const secret = env.VOTE_SECRET || await env.STORIES.prepare("SELECT value FROM settings WHERE key = 'browser_secret'").first('value');
  if (typeof secret !== 'string' || secret.length < 32) throw new Error('Missing browser key');
  return crypto.subtle.importKey('raw', encoder.encode(secret), {name:'HMAC', hash:'SHA-256'}, false, ['sign','verify']);
}

export async function stamp(key, value) {
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(value));
  return new Uint8Array(signature).toHex();
}

export async function identify(key, request, candidate) {
  const match = request.headers.get('Cookie')?.match(/(?:^|;\s*)__Host-wh_vote=([a-f0-9-]{36})\.([a-f0-9]{64})(?:;|$)/i);
  if (match && uuid.test(match[1]) && await crypto.subtle.verify('HMAC', key, Uint8Array.fromHex(match[2]), encoder.encode('cookie:' + match[1]))) return match[1];
  return typeof candidate === 'string' && uuid.test(candidate) ? candidate.toLowerCase() : null;
}

export async function limit(db, key, request, scope, maximum, seconds) {
  const now = Math.floor(Date.now() / 1000);
  const slot = Math.floor(now / seconds);
  const network = request.headers.get('CF-Connecting-IP') || 'local';
  const fingerprint = await stamp(key, `${scope}:${slot}:${network}`);
  const expires = (slot + 1) * seconds;
  const [result] = await db.batch([
    db.prepare(`INSERT INTO request_limits (key, expires, count) VALUES (?, ?, 1)
      ON CONFLICT(key) DO UPDATE SET count = count + 1 WHERE count < ? RETURNING count`).bind(fingerprint, expires, maximum),
    db.prepare('DELETE FROM request_limits WHERE expires <= ?').bind(now)
  ]);
  if (result.results.length === 0) return json({error: 'Za dużo prób. Spróbuj później.'}, 429, {'Retry-After': String(expires - now)});
}

export async function isEditor(request, env) {
  if (typeof env.EDITOR_PASSWORD !== 'string' || env.EDITOR_PASSWORD.length < 32) return false;
  const header = request.headers.get('Authorization') || '';
  if (!header.startsWith('Basic ') || header.length > 1024) return false;
  try {
    const input = atob(header.slice(6));
    const key = await crypto.subtle.importKey('raw', encoder.encode(env.EDITOR_PASSWORD), {name:'HMAC', hash:'SHA-256'}, false, ['sign','verify']);
    const expected = await crypto.subtle.sign('HMAC', key, encoder.encode('redakcja:' + env.EDITOR_PASSWORD));
    return crypto.subtle.verify('HMAC', key, expected, encoder.encode(input));
  } catch {
    return false;
  }
}
