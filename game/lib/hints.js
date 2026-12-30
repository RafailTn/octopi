// What a companion says when asked about a step. Pure: the step, its lesson
// context and a seed in, a hint out. Nothing here grades or reveals a full
// answer; the strongest hints narrow the problem down.
//
//   joke       companion of another type: an unhelpful remark
//   common     a general strategy line for that kind of question
//   rare       the step's own authored hints
//   legendary  a mechanical narrowing (cross out options, bracket a number,
//              place the first item, fill one cell), else the authored hints

import { optionsOf, numericTarget, val } from '../../app/runtime/steps.js';
import { RNG } from '../../engine/rng.js';
import { STRATEGY } from './companions.js';

const KIND = { example: 'choice', choice: 'choice', numeric: 'numeric', order: 'order', table: 'table', interact: 'interact', explore: 'interact' };

export const nice = x => {
  if (!Number.isFinite(x)) return String(x);
  const r = Number(x.toPrecision(6));
  return Object.is(r, -0) ? '0' : String(r);
};

function strategy(c, step) {
  const lines = STRATEGY[c.type] || STRATEGY.inference;
  return lines.steps?.[step.id] || lines[KIND[step.kind]] || lines.choice;
}

function authored(step, ctx) {
  return (step.hints || []).map(h => val(h, ctx)).filter(Boolean);
}

// The strong narrowing, when one is possible without giving the answer away.
export function strongEffect(step, ctx, rng) {
  switch (KIND[step.kind]) {
    case 'choice': {
      const opts = optionsOf(step, ctx);
      if (opts.length < 3) return null;
      const wrong = opts.map((o, i) => (o.correct ? -1 : i)).filter(i => i >= 0);
      if (!wrong.length || wrong.length === opts.length) return null;
      // Keep one wrong option, preferably one tied to a misconception: telling it
      // apart from the right one is the part worth doing.
      const keep = wrong.find(i => opts[i].misconception) ?? wrong[rng.int(wrong.length)];
      const eliminate = wrong.filter(i => i !== keep);
      return { effect: { eliminate }, text: `Crosses out ${eliminate.length === 1 ? 'one option' : `${eliminate.length} options`}. Of the two left, one is right.` };
    }
    case 'numeric': {
      const t = numericTarget(step, ctx);
      if (!Number.isFinite(t.value) && t.min === undefined) return null;
      const lo0 = t.min ?? t.value - t.tol, hi0 = t.max ?? t.value + t.tol;
      const centre = (lo0 + hi0) / 2;
      const width = Math.max(8 * (hi0 - lo0), 0.25 * Math.abs(centre), centre === 0 ? 1 : 0);
      // Place the accepted region well off-centre, in the first or last third, so
      // that guessing the middle of the bracket is never accepted.
      const u = rng.uniform();
      const p = u < 0.5 ? 0.1 + 0.5 * u : 0.65 + 0.5 * (u - 0.5);
      let lo = lo0 - p * (width - (hi0 - lo0)), hi = lo + width;
      const unit = 10 ** (Math.floor(Math.log10(width)) - 1);
      lo = Math.floor(lo / unit) * unit;
      hi = Math.ceil(hi / unit) * unit;
      // A bracket for a positive answer starts at 0 at the lowest; pushing the top
      // out keeps its middle above the accepted region.
      if (lo0 >= 0 && lo < 0) {
        lo = 0;
        if (hi / 2 <= hi0) hi = Math.ceil((2 * hi0) / unit + 2) * unit;
      }
      return { effect: { bracket: [Number(nice(lo)), Number(nice(hi))] }, text: `The answer lies between ${nice(lo)} and ${nice(hi)}.` };
    }
    case 'order': {
      const items = val(step.items, ctx) || [];
      if (items.length < 3) return null;
      return { effect: { first: 0 }, text: `This one comes first: ${items[0]}` };
    }
    case 'table': {
      const cells = val(step.cells, ctx) || [];
      const open = [];
      cells.forEach((row, i) => row.forEach((c, j) => { if (c && !c.given) open.push([i, j, c.value]); }));
      if (open.length < 2) return null;
      const [i, j, value] = open[rng.int(open.length)];
      const rows = val(step.rows, ctx) || [], cols = val(step.cols, ctx) || [];
      const where = rows[i] !== undefined && cols[j] !== undefined ? `${rows[i]}, ${cols[j]}` : `row ${i + 1}, column ${j + 1}`;
      return { effect: { fill: [i, j, value] }, text: `Fills in one cell: ${where} is ${nice(value)}.` };
    }
    default:
      return null;
  }
}

// c: a companion from companions.js; type: the riddle type of the step's lesson;
// seed: anything stable for this step (the review key, say), so asking twice
// gives the same answer.
export function hintFor(c, step, ctx, type, seed = '') {
  const rng = new RNG(`${c.id}#${seed}`);
  if (c.type !== type) return { tier: 'joke', useful: false, text: c.jokes[rng.int(c.jokes.length)], effect: null };
  const own = authored(step, ctx);
  if (c.rarity === 'common') return { tier: 'common', useful: true, text: strategy(c, step), effect: null };
  if (c.rarity === 'legendary') {
    const strong = strongEffect(step, ctx, rng);
    if (strong) return { tier: 'legendary', useful: true, text: strong.text, effect: strong.effect };
  }
  if (own.length) return { tier: c.rarity, useful: true, text: own.join('\n\n'), effect: null };
  return { tier: c.rarity, useful: true, text: strategy(c, step), effect: null };
}
