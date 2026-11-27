import catalogue from '../../public/data/historie.json' with {type:'json'};
import {json, readPost} from '../../functions-lib/http.js';

const validIds = new Set(catalogue.stories.map(story => story.id));
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const encoder = new TextEncoder();

async function hmac(key, value) {
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(value));
  return Array.from(new Uint8Array(signature), byte => byte.toString(16).padStart(2,'0')).join('');
}

async function browserId(key, request, candidate) {
  const match = request.headers.get('cookie')?.match(/(?:^|;\s*)__Host-wh_vote=([a-f0-9-]{36})\.([a-f0-9]{64})(?:;|$)/i);
  if (match && uuid.test(match[1])) {
    const bytes = Uint8Array.from(match[2].match(/../g), pair => parseInt(pair,16));
    if (await crypto.subtle.verify('HMAC',key,bytes,encoder.encode('cookie:'+match[1]))) return match[1];
  }
  return candidate;
}

// Paged counts read distinct receipts. Different visitors never compete for the same total.
async function readTotals(kv) {
  const counts = Object.fromEntries([...validIds].map(id=>[id,0]));
  let cursor;
  do {
    const page = await kv.list({prefix:'v:',cursor,limit:1000});
    for (const entry of page.keys) {
      const id = entry.name.split(':')[1];
      if (validIds.has(id)) counts[id]++;
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return counts;
}

async function getTotals({request,env,waitUntil}) {
  const url = new URL(request.url);
  url.search = '';
  const cache = globalThis.caches?.default;
  const cacheKey = new Request(url, {method:'GET'});
  const cached = await cache?.match(cacheKey);
  if (cached) return cached;
  const totals = await readTotals(env.VOTES);
  const response = json({counts:totals},200,{'Cache-Control':'public, max-age=20, s-maxage=120'});
  if (cache) waitUntil(cache.put(cacheKey,response.clone()).catch(()=>{}));
  return response;
}

async function addVote(request, env) {
  const {body,error} = await readPost(request);
  if (error) return error;
  if (!validIds.has(body.story) || typeof body.browserId!=='string' || !uuid.test(body.browserId)) return json({error:'Niepoprawna historia lub identyfikator.'},400);
  const secret = await crypto.subtle.importKey('raw',encoder.encode(env.VOTE_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
  const id = await browserId(secret,request,body.browserId.toLowerCase());
  const stamp = await hmac(secret,'vote:'+body.story+':'+id);
  const receipt = 'v:'+body.story+':'+stamp;
  const cookie = '__Host-wh_vote='+id+'.'+await hmac(secret,'cookie:'+id)+'; Max-Age=31536000; Path=/; HttpOnly; Secure; SameSite=Strict';
  const accepted = () => json({accepted:true},200,{'Set-Cookie':cookie});
  if (await env.VOTES.get(receipt)) return accepted();

  // Short-lived network quota. KV is eventually consistent; the receipt enforces deduplication independently.
  const slot = Math.floor(Date.now()/600000);
  const network = request.headers.get('CF-Connecting-IP') || 'local-test';
  const prefix = 'r:'+slot+':'+await hmac(secret,slot+':'+network)+':';
  const recent = await env.VOTES.list({prefix,limit:40});
  if (recent.keys.length >= 40) return json({error:'Za dużo reakcji z tej sieci. Spróbuj za 10 minut.'},429,{'Retry-After':'600'});
  try {
    await env.VOTES.put(prefix+stamp,'1',{expirationTtl:660});
    await env.VOTES.put(receipt,'1');
  } catch (err) {
    if (!(await env.VOTES.get(receipt))) throw err;
  }
  return accepted();
}

export async function onRequest(context) {
  const {request,env} = context;
  if (!['GET','POST'].includes(request.method)) return json({error:'Niedozwolona metoda.'},405,{Allow:'GET, POST'});
  if (!env.VOTES || (request.method==='POST' && (!env.VOTE_SECRET || env.VOTE_SECRET.length<32))) return json({error:'Głosy są chwilowo niedostępne.'},503);
  try {
    return request.method==='GET' ? await getTotals(context) : await addVote(request,env);
  } catch {
    return json({error:'Nie udało się połączyć z licznikiem. Spróbuj ponownie.'},503);
  }
}
