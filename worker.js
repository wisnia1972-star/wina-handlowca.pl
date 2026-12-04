import {catalogue, submission, votes} from './functions-lib/historie-api.js';
import {editorial} from './functions-lib/redakcja.js';
import {storyPage} from './functions-lib/strony.js';
import {json} from './functions-lib/http.js';

const routes = new Map([
  ['/api/historie', {GET:catalogue}],
  ['/api/glosy', {GET:votes, POST:votes}],
  ['/api/zgloszenie', {POST:submission}]
]);

export default {
  async fetch(request, env) {
    const {pathname} = new URL(request.url);
    const context = {request, env};
    const story = pathname.match(/^\/historia\/([a-z0-9-]{1,80})\/?$/);
    try {
      if (pathname === '/redakcja' || pathname === '/redakcja/') return await editorial(context, true);
      if (pathname === '/redakcja/api' || pathname === '/api/redakcja') return await editorial(context, false);
      const route = routes.get(pathname);
      if (route || story) {
        if (!env.STORIES) return json({error:'Baza jest chwilowo niedostępna.'}, 503);
        if (story && request.method === 'GET') return await storyPage(context, story[1]);
        if (route && Object.hasOwn(route, request.method)) return await route[request.method](context);
        return json({error:'Niedozwolona metoda.'}, 405, {Allow:route ? Object.keys(route).join(', ') : 'GET'});
      }
      if (pathname.startsWith('/api/')) return json({error:'Nieobsługiwana ścieżka.'}, 404);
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
