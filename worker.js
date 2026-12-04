import {catalogue, submission, votes} from './functions-lib/historie-api.js';
import {editorial} from './functions-lib/redakcja.js';
import {editTranslations, translations} from './functions-lib/tlumaczenia.js';
import {storyPage} from './functions-lib/strony.js';
import {json} from './functions-lib/http.js';
import {markRobots, renderStoryLinks, robots, sitemap} from './functions-lib/seo.js';

const routes = new Map([
  ['/api/tlumaczenia', {GET:translations, POST:translations}],
  ['/api/historie', {GET:catalogue}],
  ['/api/glosy', {GET:votes, POST:votes}],
  ['/api/zgloszenie', {POST:submission}]
]);

export default {
  async fetch(request, env) {
    const {pathname} = new URL(request.url);
    return markRobots(request, await serve(request, env, pathname), pathname);
  },
  async scheduled(_event, env) {
    await env.STORIES.batch([
      env.STORIES.prepare("DELETE FROM stories WHERE status='pending' AND submitted_at < strftime('%Y-%m-%dT%H:%M:%fZ','now','-90 days')"),
      env.STORIES.prepare("DELETE FROM translations WHERE status='pending' AND submitted_at < strftime('%Y-%m-%dT%H:%M:%fZ','now','-90 days')"),
      env.STORIES.prepare("DELETE FROM request_limits WHERE expires <= unixepoch()")
    ]);
  }
};

async function serve(request, env, pathname) {
  const context = {request, env};
  const story = pathname.match(/^\/historia\/([a-z0-9-]{1,80})\/?$/);
  try {
    if (pathname === '/robots.txt' && request.method === 'GET') return robots();
    if (pathname === '/sitemap.xml' && request.method === 'GET') {
      if (!env.STORIES) return json({error:'Baza jest chwilowo niedostępna.'}, 503);
      return await sitemap(env.STORIES);
    }
    if (pathname === '/redakcja' || pathname === '/redakcja/') return await editorial(context, true);
    if (pathname === '/redakcja/tlumaczenia') return await editTranslations(context);
    if (pathname === '/redakcja/api' || pathname === '/api/redakcja') return await editorial(context, false);
    const route = routes.get(pathname);
    if (route || story) {
      if (!env.STORIES) return json({error:'Baza jest chwilowo niedostępna.'}, 503);
      if (story && request.method === 'GET') {
        if (!pathname.endsWith('/')) return Response.redirect(new URL(pathname + '/' + new URL(request.url).search, request.url), 301);
        return await storyPage(context, story[1]);
      }
      if (route && Object.hasOwn(route, request.method)) return await route[request.method](context);
      return json({error:'Niedozwolona metoda.'}, 405, {Allow:route ? Object.keys(route).join(', ') : 'GET'});
    }
    if (pathname.startsWith('/api/')) return json({error:'Nieobsługiwana ścieżka.'}, 404);
    const response = await env.ASSETS.fetch(request);
    if (response.ok && request.method === 'GET' && pathname === '/' && env.STORIES) {
      try {
        return await renderStoryLinks(response, env.STORIES);
      } catch {
        return response;
      }
    }
    return response;
  } catch (error) {
    console.error('Request failed', pathname, error.message);
    return json({error:'Chwilowy problem z serwisem. Spróbuj ponownie.'}, 503);
  }
}
