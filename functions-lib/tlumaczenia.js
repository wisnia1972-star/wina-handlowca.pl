import {json, readPost} from './http.js';
import {browserKey, isEditor, limit} from './ochrona.js';

function validate(data) {
  const {speaker} = data;
  const phrase = typeof data.phrase === 'string' ? data.phrase.trim() : '';
  const meaning = typeof data.meaning === 'string' ? data.meaning.trim() : '';
  if (!['Klient','Szef'].includes(speaker) || !phrase || phrase.length > 180 || !meaning || meaning.length > 400) return null;
  return {speaker, phrase, meaning};
}

export async function translations({request, env}) {
  const db = env.STORIES;
  if (request.method === 'GET') {
    const {results} = await db.prepare("SELECT speaker,phrase,meaning FROM translations WHERE status='published' ORDER BY submitted_at,id").all();
    return json({translations:results});
  }
  const {body,error} = await readPost(request);
  if (error) return error;
  if (body._gotcha) return json({received:true}, 202);
  const entry = validate(body);
  if (!entry || body.accept !== true) return json({error:'Sprawdź zdanie, tłumaczenie i akceptację dokumentów.'},422);
  const key = await browserKey(env);
  const restricted = await limit(db,key,request,'translation',5,3600);
  if (restricted) return restricted;
  await db.prepare("INSERT INTO translations(id,speaker,phrase,meaning,status) VALUES(?,?,?,?,'pending')")
    .bind(crypto.randomUUID(),entry.speaker,entry.phrase,entry.meaning).run();
  return json({received:true},202);
}

export async function editTranslations({request, env}) {
  if (!await isEditor(request, env)) return new Response('Wymagane logowanie redakcji.', {
    status:401, headers:{'WWW-Authenticate':'Basic realm="Redakcja"','Cache-Control':'no-store'}
  });
  const db = env.STORIES;
  if (!db) return json({error:'Baza jest niedostępna.'},503);
  if (request.method === 'GET') {
    const {results} = await db.prepare("SELECT id,speaker,phrase,meaning,status,revision FROM translations ORDER BY status='pending' DESC,submitted_at DESC").all();
    return json({translations:results});
  }
  if (request.method !== 'POST') return json({error:'Niedozwolona metoda.'},405,{Allow:'GET, POST'});
  const {body,error} = await readPost(request);
  if (error) return error;
  if (typeof body.id !== 'string' || !Number.isInteger(body.revision)) return json({error:'Niepoprawna propozycja.'},422);
  let result;
  if (body.action === 'reject') {
    result = await db.prepare('DELETE FROM translations WHERE id=? AND revision=?').bind(body.id,body.revision).run();
  } else if (['edit','publish'].includes(body.action)) {
    const entry = validate(body);
    if (!entry) return json({error:'Sprawdź zdanie i tłumaczenie.'},422);
    result = await db.prepare(`UPDATE translations SET speaker=?, phrase=?, meaning=?,
      status=CASE WHEN ?='publish' THEN 'published' ELSE status END, revision=revision+1 WHERE id=? AND revision=?`)
      .bind(entry.speaker,entry.phrase,entry.meaning,body.action,body.id,body.revision).run();
  } else {
    return json({error:'Nieznana akcja.'},422);
  }
  if (!result.meta.changes) return json({error:'Propozycja się zmieniła. Odśwież panel.'},409);
  return json({ok:true});
}
