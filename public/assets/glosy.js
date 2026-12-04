const labels = {znam: 'Znam to', boli: 'Boli', zasluzyl: 'Zasłużył'};
const prefix = 'wh-v1.';
const busy = new Set();
const mine = new Map();
const messages = new Map();
let counts = {};
let volatileId;

const read = key => { try { return localStorage.getItem(prefix + key); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(prefix + key, value); } catch { /* Keep the in-memory state. */ } };

function update(host) {
  const story = host.dataset.reaction;
  if (!host.firstChild) {
    const group = document.createElement('div');
    group.className = 'reaction-group';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', 'Reakcje na historię');
    for (const [kind, label] of Object.entries(labels)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'reaction';
      button.dataset.kind = kind;
      button.append(document.createTextNode(label + ' '), document.createElement('small'));
      button.addEventListener('click', () => vote(story, kind));
      group.append(button);
    }
    const message = document.createElement('span');
    message.className = 'vote-msg';
    message.setAttribute('role', 'status');
    host.append(group, message);
  }

  const stored = read('v.' + story);
  const selected = mine.get(story) || (stored === '1' ? 'znam' : stored);
  for (const button of host.firstChild.children) {
    const {kind} = button.dataset;
    const pressed = selected === kind;
    button.setAttribute('aria-pressed', String(pressed));
    button.disabled = Boolean(selected) || busy.has(story);
    const count = counts[story]?.[kind];
    button.lastChild.textContent = typeof count === 'number' ? String(pressed ? Math.max(1, count) : count) : '—';
  }
  host.lastChild.textContent = messages.get(story) || '';
}

export function drawReactions() {
  document.querySelectorAll('[data-reaction]').forEach(update);
}

export async function loadCounts() {
  try {
    const res = await fetch('/api/glosy');
    if (!res.ok) throw Error();
    counts = (await res.json()).counts;
  } catch { /* Keep the last confirmed counts. */ }
  drawReactions();
  return counts;
}

async function vote(story, kind) {
  if (busy.has(story) || mine.has(story) || read('v.' + story)) return;
  busy.add(story);
  messages.set(story, 'Zapisuję…');
  drawReactions();
  try {
    const id = read('browser') || volatileId || crypto.randomUUID();
    volatileId = id;
    write('browser', id);
    const res = await fetch('/api/glosy', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({story, kind, browserId:id})
    });
    const data = await res.json();
    if (!res.ok || !data.accepted) throw Error(data.error || 'Spróbuj ponownie.');
    mine.set(story, data.kind);
    write('v.' + story, data.kind);
    messages.set(story, 'Reakcja zapisana.');
    await loadCounts();
  } catch (error) {
    messages.set(story, error.message === 'Failed to fetch' ? 'Brak połączenia. Spróbuj ponownie.' : error.message);
  } finally {
    busy.delete(story);
    drawReactions();
  }
}
window.addEventListener('storage', event => { if (event.key?.startsWith(prefix + 'v.')) drawReactions(); });
