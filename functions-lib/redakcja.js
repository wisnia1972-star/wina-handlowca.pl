import {json, readPost} from './http.js';
import {categories, readStory} from './historie.js';
import {isEditor} from './ochrona.js';
import {html} from './strony.js';

export async function editorial({request, env}, page) {
  const headers = {'WWW-Authenticate':'Basic realm="Redakcja"', 'Cache-Control':'no-store'};
  if (!await isEditor(request, env)) return new Response('Wymagane logowanie redakcji.', {status:401, headers});

  const db = env.STORIES;
  if (!db) return json({error:'Baza jest niedostępna.'}, 503);
  if (page && request.method === 'GET') {
    return html('Panel redakcji', `<h1>Panel redakcji</h1>
      <details open><summary>Historie</summary><p role="status" id="editor-status"></p><div id="editor-queue"></div></details>
      <details><summary>Propozycje tłumaczeń</summary><p role="status" id="translation-editor-status"></p><div id="translation-editor-queue"></div></details>
      <script type="module" src="/assets/redakcja-tlumaczenia.js"></script>
      <script type="module" src="/assets/redakcja.js"></script>`);
  }

  if (!page && request.method === 'GET') {
    const {results} = await db.prepare(`SELECT s.id,s.category,s.title,s.body,s.author,s.status,s.revision,
      s.submitted_at AS date, s.id = (SELECT value FROM settings WHERE key = 'featured') AS featured
      FROM stories s ORDER BY s.status = 'pending' DESC, s.submitted_at DESC`).all();
    return json({categories, stories:results});
  }
  if (page || request.method !== 'POST') return json({error:'Niedozwolona metoda.'}, 405);
  const {body, error} = await readPost(request);
  if (error) return error;
  if (typeof body.id !== 'string' || !Number.isInteger(body.revision)) return json({error:'Niepoprawny wpis.'}, 422);

  let result;
  if (body.action === 'reject' || body.action === 'withdraw') {
    const status = body.action === 'reject' ? 'pending' : 'published';
    [result] = await db.batch([
      db.prepare('DELETE FROM stories WHERE id = ? AND revision = ? AND status = ?')
        .bind(body.id, body.revision, status),
      db.prepare("DELETE FROM settings WHERE key = 'featured' AND value = ? AND NOT EXISTS (SELECT 1 FROM stories WHERE id = ?)")
        .bind(body.id, body.id)
    ]);
  } else if (body.action === 'feature') {
    result = await db.prepare(`INSERT INTO settings (key,value)
      SELECT 'featured', id FROM stories WHERE id = ? AND revision = ? AND status = 'published'
      ON CONFLICT(key) DO UPDATE SET value = excluded.value`).bind(body.id, body.revision).run();
  } else if (body.action === 'publish' || body.action === 'edit') {
    const story = readStory(body);
    if (!story) return json({error:'Sprawdź tytuł, szczep i długość tekstu.'}, 422);
    const publish = body.action === 'publish' ? 1 : 0;
    result = await db.prepare(`UPDATE stories SET category=?,title=?,body=?,author=?,revision=revision+1,
      published_at=CASE WHEN ?=1 AND status='pending' THEN strftime('%Y-%m-%dT%H:%M:%fZ','now') ELSE published_at END,
      status=CASE WHEN ?=1 THEN 'published' ELSE status END
      WHERE id=? AND revision=?`).bind(story.category, story.title, story.body, story.author, publish, publish, body.id, body.revision).run();
  } else {
    return json({error:'Nieznana akcja.'}, 422);
  }
  if (!result.meta.changes) return json({error:'Wpis się zmienił. Odśwież panel.'}, 409);
  return json({ok:true});
}
