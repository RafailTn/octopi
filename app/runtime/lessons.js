// Loading lessons and their data. The fetcher is injectable so the validator
// can run the same code against the filesystem.

import E from '../../engine/index.js';

const cache = new Map();
let fetchJson = async path => {
  const r = await fetch(`/octopi/content/${path}`);
  if (!r.ok) throw new Error(`could not load ${path}`);
  return r.json();
};
let importLesson = (track, id) => import(`../../content/lessons/${track}/${id}.js`);

export function configure({ fetchJson: f, importLesson: i } = {}) { if (f) fetchJson = f; if (i) importLesson = i; }

// Tables are stored column-oriented: { columns: [...], rows: [[...]] } -> array of row objects.
export function toRows(json) {
  if (json && Array.isArray(json.columns) && Array.isArray(json.rows)) return json.rows.map(r => Object.fromEntries(json.columns.map((c, i) => [c, r[i]])));
  return json;
}

export async function loadData(spec = {}) {
  const out = {};
  await Promise.all(Object.entries(spec).map(async ([key, name]) => {
    const path = `${name.startsWith('precomputed/') ? '' : 'data/'}${name}.json`;
    if (!cache.has(path)) {
      // Share pending and successful reads. A transport or decoding error
      // must leave the next visit free to try again.
      cache.set(path, fetchJson(path).then(toRows).catch(error => {
        cache.delete(path);
        throw error;
      }));
    }
    out[key] = await cache.get(path);
  }));
  return out;
}

export async function loadLesson(track, id) {
  const mod = await importLesson(track, id);
  const lesson = mod.default;
  const data = await loadData(lesson.data);
  const ctx = lesson.setup ? (await lesson.setup({ data, E })) || {} : {};
  return { lesson, ctx, data };
}
