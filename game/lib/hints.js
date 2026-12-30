// The same question key restores a paid reply after a reload. Only the public
// identity and, for guardians, the live prompt enter the writing layer.
import { RNG } from '../../engine/rng.js';
import { foundations, investigations, trials } from './hint-foundations.js';
import { maths } from './hint-maths.js';
import { modelling } from './hint-modelling.js';
import { causal } from './hint-causal.js';
import { opening, scenes } from './hint-voices.js';

const books = { ...foundations, ...maths, ...modelling, ...causal };
const readings = new Map();
for (const [lesson, book] of Object.entries(books)) {
  for (const [group, card] of Object.entries(book.steps || {})) {
    for (const id of group.split(/\s+/)) readings.set(lesson + '#' + id, card);
  }
}

// A checkpoint borrows a step ID for an entirely new problem. Never fall
// through from it to an original scene, even for an identical control type.
export function topicFor(step, key, mode) {
  const [lesson, id] = key.split('#');
  if (mode === 'trial') return trials[id];
  if (lesson.startsWith('case-')) {
    const name = lesson.slice(5).replace(/-\d+$/, '');
    return investigations[name === 'tutoring' && id === 's1' ? 'tutoring-transfer' : name];
  }
  const book = books[lesson];
  if (!book) return null;
  if (mode === 'checkpoint') {
    const topic = book.checkpoint ?? book.base;
    return typeof topic === 'function' ? topic({ id, body: step.body, kind: step.kind }) : topic;
  }
  return readings.get(key) ?? book.base;
}

export function hintFor(c, step, _ctx, type, key = '', mode = 'lesson') {
  const rng = new RNG(`${c.id}#${key}`);
  if (c.type !== type) return { tier: 'joke', useful: false, text: c.jokes[rng.int(c.jokes.length)], effect: null };
  const card = topicFor(step, key, mode);
  if (!card) return null;
  const [idea, insight, question, example, transfer] = card;
  const scene = (mode === 'lesson' || mode === 'review') && scenes[key]?.[c.id];
  const tier = c.rarity;
  const [voice, explanation, direction, slate] = scene || [
    opening(c.id, rng),
    tier === 'common' ? idea : idea + ' ' + insight,
    tier === 'legendary' ? transfer : question,
  ];
  const text = [voice, explanation, direction].join('\n\n');
  const reply = { tier, text, useful: true, effect: null };
  if (tier === 'legendary') reply.slate = slate ?? { text: example };
  return reply;
}
