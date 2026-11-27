export function json(body, status = 200, headers = {}) {
  return Response.json(body, {status, headers: {'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers}});
}

export async function readPost(request) {
  if (request.headers.get('Origin') !== new URL(request.url).origin) return {error: json({error:'Niepoprawne źródło żądania.'}, 403)};
  if (!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) return {error:json({error:'Wymagany format JSON.'},415)};
  const reader = request.body?.getReader();
  if (!reader) return {error:json({error:'Brak danych.'},400)};
  const decoder = new TextDecoder();
  let size = 0, raw = '';
  while (true) {
    const {done, value} = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 10000) {
      await reader.cancel();
      return {error:json({error:'Treść jest zbyt długa.'},413)};
    }
    raw += decoder.decode(value,{stream:true});
  }
  try {
    const body = JSON.parse(raw + decoder.decode());
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw Error();
    return {body};
  } catch {
    return {error:json({error:'Niepoprawne dane.'},400)};
  }
}
