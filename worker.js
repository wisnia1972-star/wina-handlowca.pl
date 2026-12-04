import {catalogue, submission, votes} from './functions-lib/historie-api.js';
import {editorial} from './functions-lib/redakcja.js';
import {storyPage} from './functions-lib/strony.js';
import {json} from './functions-lib/http.js';

export default {
  async fetch(request, env) {
    const {pathname} = new URL(request.url);
    const context = {request, env};
    const story = pathname.match(/^\/historia\/([a-z0-9-]{1,80})\/?$/);
    try {
      if (pathname === '/redakcja' || pathname === '/redakcja/') return await editorial(context, true);
      if (pathname === '/redakcja/api' || pathname === '/api/redakcja') return await editorial(context, false);
      if (pathname.startsWith('/api/') || story) {
        if (!env.STORIES) return json({error:'Baza jest chwilowo niedostępna.'}, 503);
        if (pathname === '/api/historie' && request.method === 'GET') return await catalogue(context);
        if (pathname === '/api/glosy' && ['GET', 'POST'].includes(request.method)) return await votes(context);
        if (pathname === '/api/zgloszenie' && request.method === 'POST') return await submission(context);
        if (story && request.method === 'GET') return await storyPage(context, story[1]);
        return json({error:'Nieobsługiwana ścieżka lub metoda.'}, 404);
      }
      return env.ASSETS.fetch(request);
    } catch (error) {
      console.error('Request failed', pathname, error.message);
      return json({error:'Chwilowy problem z serwisem. Spróbuj ponownie.'}, 503);
    }
  },
  async scheduled(_event, env) {
    await env.STORIES.batch([
      env.STORIES.prepare("DELETE FROM stories WHERE status='pending' AND submitted_at < strftime('%Y-%m-%dT%H:%M:%fZ','now','-90 days')"),
      env.STORIES.prepare("DELETE FROM request_limits WHERE expires <= unixepoch()")
    ]);
  }
};
