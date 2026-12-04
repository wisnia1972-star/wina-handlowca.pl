import catalogue from '../data/historie.json' with {type:'json'};

export const categories = catalogue.categories;
export const kinds = ['znam', 'boli', 'zasluzyl'];
const categoryIds = new Set(categories.map(category => category.id));

export function readStory(body) {
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const text = typeof body.story === 'string' ? body.story.trim() : '';
  const author = typeof body.author === 'string' ? body.author.trim() : '';
  if (!categoryIds.has(body.category) || !title || title.length > 120 || text.length < 15 || text.length > 1600 || author.length > 40) return null;
  return {category: body.category, title, body: text, author: author || null};
}

export async function published(db, id) {
  const query = `
    SELECT s.id, s.category, s.title, s.body, s.author, s.published_at AS date,
      SUM(CASE WHEN r.kind = 'znam' THEN 1 ELSE 0 END) AS znam,
      SUM(CASE WHEN r.kind = 'boli' THEN 1 ELSE 0 END) AS boli,
      SUM(CASE WHEN r.kind = 'zasluzyl' THEN 1 ELSE 0 END) AS zasluzyl,
      CASE WHEN s.id = (SELECT value FROM settings WHERE key = 'featured') THEN 1 ELSE 0 END AS featured
    FROM stories s LEFT JOIN reactions r ON r.story_id = s.id
    WHERE s.status = 'published'`;
  if (id) return db.prepare(query + ' AND s.id = ? GROUP BY s.id').bind(id).first();
  const {results} = await db.prepare(query + ' GROUP BY s.id ORDER BY s.published_at DESC, s.rowid DESC').all();
  return results;
}
