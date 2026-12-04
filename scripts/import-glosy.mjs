import {readFileSync} from 'node:fs';
import catalogue from '../data/historie.json' with {type:'json'};

const ids = new Set(catalogue.stories.map(story => story.id));
const keys = JSON.parse(readFileSync(0, 'utf8'));
if (!Array.isArray(keys)) throw new Error('Oczekiwano tablicy kluczy KV z polecenia kv key list.');

const rows = new Set();
for (const key of keys) {
  const match = /^v:([a-z0-9-]+):([a-f0-9]{64})$/.exec(key.name);
  if (!match || !ids.has(match[1])) throw new Error('Znaleziono nieznany wpis głosu. Sprawdź eksport przed migracją.');
  rows.add(`('${match[1]}','${match[2]}','znam')`);
}

// Batches fit D1's SQL statement size limit and can be replayed after interruption.
const entries = [...rows];
for (let offset = 0; offset < entries.length; offset += 400) {
  console.log('INSERT INTO reactions (story_id, stamp, kind) VALUES');
  console.log(entries.slice(offset, offset + 400).join(',\n') + ' ON CONFLICT(story_id,stamp) DO NOTHING;');
}
