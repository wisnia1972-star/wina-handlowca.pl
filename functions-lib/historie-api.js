import {json, readPost} from './http.js';
import {categories, kinds, published, readStory} from './historie.js';
import {browserKey, identify, limit, stamp} from './ochrona.js';

export async function catalogue({env}) {
  const stories = await published(env.STORIES);
  return json({categories, stories});
}

export async function submission({request, env}) {
  const {body, error} = await readPost(request);
  if (error) return error;
  if (body._gotcha) return json({received:true}, 202);
  const story = readStory(body);
  if (!story || body.accept !== true) return json({error:'Sprawdź tytuł, szczep, tekst i akceptację dokumentów.'}, 422);

  const id = typeof body.submissionId === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(body.submissionId)
    ? body.submissionId : crypto.randomUUID();
  if (await env.STORIES.prepare('SELECT id FROM stories WHERE id = ?').bind(id).first('id')) return json({received:true}, 202);
  const key = await browserKey(env);
  const limited = await limit(env.STORIES, key, request, 'submission', 5, 3600);
  if (limited) return limited;
  await env.STORIES.batch([
    env.STORIES.prepare("INSERT INTO stories (id,category,title,body,author,status) VALUES (?,?,?,?,?,'pending') ON CONFLICT(id) DO NOTHING")
      .bind(id, story.category, story.title, story.body, story.author),
    env.STORIES.prepare("DELETE FROM stories WHERE status = 'pending' AND submitted_at < strftime('%Y-%m-%dT%H:%M:%fZ','now','-90 days')")
  ]);
  return json({received:true}, 202);
}

export async function votes({request, env}) {
  if (request.method === 'GET') {
    const stories = await published(env.STORIES);
    return json({counts: Object.fromEntries(stories.map(s => [s.id, {znam:s.znam, boli:s.boli, zasluzyl:s.zasluzyl}]))});
  }

  const {body, error} = await readPost(request);
  if (error) return error;
  if (typeof body.story !== 'string' || !kinds.includes(body.kind)) return json({error:'Niepoprawna reakcja.'}, 422);

  const key = await browserKey(env);
  const browser = await identify(key, request, body.browserId);
  if (!browser) return json({error:'Niepoprawny identyfikator przeglądarki.'}, 422);
  const receipt = await stamp(key, `vote:${body.story}:${browser}`);
  const db = env.STORIES;
  const existing = await db.prepare('SELECT kind FROM reactions WHERE story_id = ? AND stamp = ?').bind(body.story, receipt).first('kind');
  if (!existing) {
    const limited = await limit(db, key, request, 'vote', 40, 600);
    if (limited) return limited;
    await db.prepare(`INSERT INTO reactions (story_id, stamp, kind)
      SELECT id, ?, ? FROM stories WHERE id = ? AND status = 'published'
      ON CONFLICT(story_id,stamp) DO NOTHING`).bind(receipt, body.kind, body.story).run();
  }
  const kind = existing || await db.prepare('SELECT kind FROM reactions WHERE story_id = ? AND stamp = ?').bind(body.story, receipt).first('kind');
  if (!kind) return json({error:'Historia jest niedostępna.'}, 404);
  const cookie = '__Host-wh_vote=' + browser + '.' + await stamp(key, 'cookie:' + browser) + '; Max-Age=31536000; Path=/; HttpOnly; Secure; SameSite=Strict';
  return json({accepted:true, kind}, 200, {'Set-Cookie':cookie});
}
