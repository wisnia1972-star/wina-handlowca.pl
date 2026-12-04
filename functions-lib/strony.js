import {published} from './historie.js';
import {siteOrigin} from './seo.js';

export const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[char]);

export function html(title, content, metadata = '', status = 200) {
  return new Response(`<!doctype html><html lang="pl"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${escape(title)} · Wina Handlowca</title>${metadata}
    <link rel="icon" href="/assets/sygnet.svg" type="image/svg+xml">
    <link rel="stylesheet" href="/assets/style.css"></head>
    <body class="legal-page"><header class="wrap"><a class="brand" href="/">Wina Handlowca</a></header>
    <main class="wrap">${content}</main><footer class="wrap"><a href="/#piwniczka">Wróć do Piwniczki</a></footer>
    </body></html>`, {status, headers:{
      'Content-Type':'text/html; charset=utf-8',
      'Cache-Control':'no-store',
      'X-Content-Type-Options':'nosniff',
      'Referrer-Policy':'strict-origin-when-cross-origin',
      'Content-Security-Policy':"default-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
    }});
}

export async function storyPage({env}, id) {
  const story = await published(env.STORIES, id);
  if (!story) return html('Historia niedostępna', '<h1>Historia niedostępna</h1>', '', 404);
  const title = escape(story.title);
  const description = escape(story.body.length > 220 ? story.body.slice(0, 217) + '…' : story.body);
  const origin = siteOrigin;
  const url = escape(origin + '/historia/' + story.id + '/');
  const date = story.date ? `<time datetime="${escape(story.date)}">${new Intl.DateTimeFormat('pl-PL', {timeZone:'Europe/Warsaw', dateStyle:'long'}).format(new Date(story.date))}</time>` : '';
  const attribution = [story.author ? escape(story.author) : '', date].filter(Boolean).join(' · ');
  return html(story.title, `<article id="shared-story" data-story="${escape(story.id)}">
    <h1>${title}</h1>${attribution ? `<p class="meta">${attribution}</p>` : ''}
    <p id="shared-story-text">${escape(story.body)}</p>
    <div data-reaction="${escape(story.id)}"></div>
    <p><button class="button wine" id="story-png" type="button">Pobierz PNG</button> <a class="button ghost" href="/zabawy/?historia=${encodeURIComponent(story.id)}#etykieta">Zrób etykietę z tej historii</a></p>
    <p><a href="/zglos-naruszenie/?historia=${escape(story.id)}">Zgłoś wpis</a></p>
    </article><script type="module" src="/assets/historia.js"></script>`, `
    <meta name="description" content="${description}">
    <link rel="canonical" href="${url}">
    <meta property="og:url" content="${url}">
    <meta property="og:type" content="article">
    <meta property="og:locale" content="pl_PL">
    <meta property="og:title" content="${title}">
    <meta property="og:description" content="${description}">
    <meta property="og:image" content="${escape(origin)}/assets/karta-udostepniania.png">
    <meta name="twitter:card" content="summary_large_image">`);
}
