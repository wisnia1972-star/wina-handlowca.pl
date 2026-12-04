export const siteOrigin = 'https://winahandlowca.pl';

function xml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&apos;'
  })[char]);
}

export async function storyLinks(db) {
  const {results} = await db.prepare("SELECT id, title FROM stories WHERE status = 'published' ORDER BY published_at DESC, rowid DESC").all();
  return results;
}

export async function sitemap(db) {
  const stories = await storyLinks(db);
  const paths = ['/', '/zabawy/', ...stories.map(story => '/historia/' + encodeURIComponent(story.id) + '/')];
  const entries = paths.map(path => '<url><loc>' + xml(siteOrigin + path) + '</loc></url>');
  return new Response('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + entries.join('\n') + '\n</urlset>\n', {
    headers:{'Content-Type':'application/xml; charset=utf-8', 'Cache-Control':'public, max-age=300'}
  });
}

export function robots() {
  return new Response('User-agent: *\nDisallow: /api/\nDisallow: /redakcja/\n\nSitemap: ' + siteOrigin + '/sitemap.xml\n', {
    headers:{'Content-Type':'text/plain; charset=utf-8', 'Cache-Control':'public, max-age=300'}
  });
}

export async function renderStoryLinks(response, db) {
  const stories = await storyLinks(db);
  const list = '<ul class="story-index">' + stories.map(story =>
    '<li><a href="/historia/' + encodeURIComponent(story.id) + '/">' + xml(story.title) + '</a></li>'
  ).join('') + '</ul>';
  return new HTMLRewriter().on('#stories', {element(node) {node.setInnerContent(list, {html:true});}}).transform(response);
}

export function markRobots(request, response, path) {
  const preview = new URL(request.url).origin !== siteOrigin;
  if (!preview && !path.startsWith('/zglos-naruszenie') && !path.startsWith('/redakcja') && !path.startsWith('/api/')) return response;
  const marked = new Response(response.body, response);
  marked.headers.set('X-Robots-Tag', 'noindex');
  return marked;
}
