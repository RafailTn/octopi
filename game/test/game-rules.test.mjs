import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../lib/battle.js';
import * as G from '../lib/gacha.js';
import { hintFor, strongEffect } from '../lib/hints.js';
import { COMPANIONS, byId } from '../lib/companions.js';
import { frame } from '../lib/story.js';
import { UNIT_TYPES, TYPES } from '../lib/types.js';
import { tracks, unitKey } from '../../content/course.js';
import { RNG } from '../../engine/rng.js';
import { numericTarget } from '../../app/runtime/steps.js';

const D0 = '2026-12-01';
const day = n => B.addDays(D0, n);
const active = (...ns) => Object.fromEntries(ns.map(n => [day(n), 1]));

// A battle that started on day 0 and has been judged up to day `upTo`.
function battleAt(days, upTo) {
  const b = B.fresh(D0);
  B.settle(b, days, day(upTo + 1));
  return b;
}

// ---- battle: settling days -------------------------------------------------

test('a new battle judges nothing on its first day', () => {
  const b = B.fresh(D0);
  assert.equal(B.settle(b, {}, D0), null);
  assert.equal(b.hearts, 3);
  assert.equal(b.report, null);
});

test('missed days before the first active day cost nothing', () => {
  const b = B.fresh(D0);
  const r = B.settle(b, {}, day(10));
  assert.equal(r.hit, false);
  assert.equal(b.hearts, 3);
  assert.equal(b.curse, null);
});

test('active days build the combo and earn shields, at most two', () => {
  const b = battleAt(active(0, 1, 2), 2);
  assert.equal(b.combo, 3);
  assert.equal(b.shields, 0);
  const c = battleAt(active(0, 1, 2, 3), 3);
  assert.equal(c.shields, 1);
  const all = active(...Array.from({ length: 20 }, (_, i) => i));
  const d = battleAt(all, 19);
  assert.equal(d.shields, 2);
  assert.equal(d.combo, 20);
});

test('a shield covers a missed day and the combo survives', () => {
  const b = battleAt(active(0, 1, 2, 3, 5), 5);
  assert.equal(b.shields, 0);
  assert.equal(b.hearts, 3);
  assert.equal(b.combo, 5);
  assert.equal(b.report.shieldsUsed, 1);
  assert.equal(b.report.hit, false);
});

test('a long absence is one hit, after the shields run out', () => {
  const study = active(...Array.from({ length: 8 }, (_, i) => i));   // two shields
  const b = battleAt(study, 7);
  assert.equal(b.shields, 2);
  const r = B.settle(b, study, day(13));                          // days 8 to 12 missed
  assert.equal(r.shieldsUsed, 2);
  assert.equal(r.hit, true);
  assert.equal(b.hearts, 2);
  assert.equal(b.combo, 0);
  assert.ok(b.curse);
});

test('an absence seen over two visits still gives one hit', () => {
  const study = active(0);
  const b = B.fresh(D0);
  B.settle(b, study, day(3));
  assert.equal(b.hearts, 2);
  B.settle(b, study, day(6));
  assert.equal(b.hearts, 2);
  // Back, then away again: a new absence is a new hit.
  study[day(6)] = 1;
  B.settle(b, study, day(9));
  assert.equal(b.hearts, 1);
});

test('a hit while cursed keeps the first curse', () => {
  const study = active(0);
  const b = B.fresh(D0);
  B.settle(b, study, day(3));
  const curse = b.curse;
  study[day(3)] = 1;
  B.settle(b, study, day(6));
  assert.equal(b.hearts, 1);
  assert.equal(b.curse, curse);
});

test('losing the last heart refills hearts without losing solved riddles', () => {
  const b = B.fresh(D0);
  b.engaged = true;
  b.hearts = 1;
  b.foes.foundations.solved = 7;
  b.foes.causal.solved = 3;
  const r = B.settle(b, {}, day(2));
  assert.equal(r.healed, true);
  assert.equal(b.hearts, 3);
  assert.equal(b.foes.foundations.solved, 7);
  assert.equal(b.foes.causal.solved, 3);
});

test('a clock that goes backwards changes nothing', () => {
  const b = battleAt(active(0, 1), 4);
  const before = JSON.stringify(b);
  assert.equal(B.settle(b, {}, day(2)), null);
  assert.equal(JSON.stringify(b), before);
});

// ---- battle: striking --------------------------------------------------------

test('the multiplier grows with the combo, caps at x2 and halves under a curse', () => {
  const b = B.fresh(D0);
  assert.equal(B.multiplier(b), 1);
  b.combo = 5;
  assert.ok(Math.abs(B.multiplier(b) - 1.5) < 1e-9);
  b.combo = 40;
  assert.equal(B.multiplier(b), 2);
  b.curse = { since: D0, options: ['x'] };
  assert.equal(B.multiplier(b), 1);
});

test('damage rounds to whole points', () => {
  const b = B.fresh(D0);
  b.combo = 3;
  b.curse = { since: D0, options: [] };
  assert.equal(B.strike(b, 10, D0).dealt, 7);   // 10 x 1.3 x 0.5 = 6.5
});

test('overflow carries into the next monster of the same island and a defeat restores a heart', () => {
  const b = B.fresh(D0);
  b.hearts = 1;
  b.foes.maths.solved = 9;
  B.visit(b, 'maths', 'keeper:a');
  B.visit(b, 'maths', 'guardian:0');
  const first = B.monsterAt('maths', 0);
  assert.equal(B.defeat(b, 'maths', 0), false);
  const ev = B.strike(b, 25, D0, null, 'maths');
  assert.deepEqual(ev.defeated, []);
  assert.equal(b.hearts, 1);
  assert.ok(ev.opened);
  assert.equal(b.foes.maths.solved, 10);
  B.strike(b, 1000, D0, null, 'maths');
  assert.equal(B.view(B.normalise(b,D0),D0,'maths').pending,true);
  assert.equal(B.defeat(b, 'maths', 0), true);
  assert.equal(B.defeat(b, 'maths', 0), false);
  assert.equal(b.foes.maths.monster, 1);
  assert.equal(b.foes.maths.solved, 1);
  assert.equal(b.foes.foundations.monster, 0, 'other islands untouched');
  assert.equal(b.foes.foundations.solved, 0);
  assert.equal(b.hearts, 2);
  assert.equal(ev.island, 'maths');
  assert.equal(ev.target, first.name);
  assert.equal(ev.monster, first.name);
});

test('each island has its own roster; extra solves bank several duels and the roster loops with more riddles', () => {
  const ids = B.ISLAND_IDS.flatMap(i => B.ROSTERS[i].map(m => m.id));
  assert.equal(new Set(ids).size, ids.length, 'no monster on two islands');
  const b = B.fresh(D0);
  const list = B.ROSTERS.causal;
  const total = list.reduce((s, m) => s + m.riddles, 0);
  const ev = B.strike(b, 10000, D0, null, 'causal');
  assert.equal(B.view(b,D0,'causal').pending, false);
  for (let i=0; i<total; i++) B.strike(b, 10, D0, null, 'causal');
  assert.equal(ev.defeated.length, 0);
  for (let i=0; i<list.length; i++) {
    assert.equal(B.defeat(b,'causal',i), false, 'banked answers alone cannot skip exploration');
    B.visit(b, 'causal', 'keeper:a');
    B.visit(b, 'causal', 'site:b');
    assert.equal(B.defeat(b,'causal',i+1), false);
    assert.equal(B.defeat(b,'causal',i), true);
  }
  assert.equal(b.foes.causal.monster, list.length);
  const lap = B.monsterAt('causal', list.length);
  assert.equal(lap.lap, 1);
  assert.equal(lap.id, list[0].id);
  assert.ok(lap.required > list[0].riddles);
  assert.equal(b.foes.causal.solved, 1);
  assert.equal(b.hearts, 3);
  assert.equal(B.view(b, D0, 'causal').round, 1);
});

test('the daily ledger pays once a day and the lesson ledger once per step', () => {
  const b = B.fresh(D0);
  assert.ok(B.strike(b, 10, D0, 'cp:a'));
  assert.equal(B.strike(b, 10, D0, 'cp:a'), null);
  assert.ok(B.strike(b, 10, day(1), 'cp:a'));
  assert.equal(B.payLessonStep(b, 'f01', 's1'), true);
  assert.equal(B.payLessonStep(b, 'f01', 's1'), false);
  assert.equal(B.payLessonStep(b, 'f01', 's2'), true);
  B.lessonDone(b, 'f01');
  assert.equal(b.paid.f01, undefined);
});

test('damage today resets on a new day', () => {
  const b = B.fresh(D0);
  B.strike(b, 10, D0);
  assert.equal(B.view(b, D0).dealtToday, 10);
  assert.equal(B.view(b, day(1)).dealtToday, 0);
  B.strike(b, 20, day(1));
  assert.equal(B.view(b, day(1)).dealtToday, 20);
  assert.equal(b.total, 30);
});

// ---- battle: the curse ---------------------------------------------------------

test('weakest picks finished lessons by score, then review box', () => {
  const lessons = {
    a: { done: true, best: 0.9 }, b: { done: true, best: 0.5 }, c: { done: true, best: 0.9 },
    d: { done: true }, e: { step: 3 }, f: { done: true, best: 0.2 },
  };
  const review = { 'a#1': { box: 4, due: '2027-01-01' }, 'c#1': { box: 1, due: '2026-11-01' } };
  assert.deepEqual(B.weakest(lessons, review, D0), ['f', 'b', 'c']);
  assert.deepEqual(B.weakest(lessons, review, D0, 3, id => id !== 'f'), ['b', 'c', 'a']);
  assert.deepEqual(B.weakest({ a: { done: true } }, {}, D0), ['a']);
  assert.deepEqual(B.weakest({}, {}, D0), []);
});

test('the curse is dropped when nothing can be redone, and lifted by any offered lesson', () => {
  const b = B.fresh(D0);
  b.curse = { since: D0, options: null };
  assert.equal(B.ensureCurseOptions(b, []), null);
  assert.equal(b.curse, null);
  b.curse = { since: D0, options: null };
  assert.deepEqual(B.ensureCurseOptions(b, ['x', 'y', 'z', 'w']), ['x', 'y', 'z']);
  // A lesson that has left the course is replaced by fresh choices.
  assert.deepEqual(B.ensureCurseOptions(b, ['q'], id => id === 'y'), ['y']);
  assert.equal(B.completeForCurse(b, 'x'), false);
  assert.equal(B.completeForCurse(b, 'y'), true);
  assert.equal(b.curse, null);
});

test('a stored battle with missing fields is filled in', () => {
  const b = B.normalise({ foes: { maths: { monster: 2, hp: 0 } }, day: { date: D0 } }, D0);
  assert.equal(b.foes.maths.solved, 0);
  assert.equal(b.foes.causal.solved, 0);
  assert.deepEqual(b.day.paid, {});
  assert.equal(b.hearts, 3);
});

test('an old single fight carries on in the island its monster now lives on', () => {
  // old roster: ..., index 4 was the Overfit Kraken; 12 = round 2 of it
  const b = B.normalise({ monster: 12, hp: 99, defeated: 12 }, D0);
  const k = B.ROSTERS.modelling.findIndex(m => m.id === 'overfit-kraken');
  assert.equal(b.foes.modelling.monster, B.ROSTERS.modelling.length + k);
  assert.equal(b.foes.modelling.solved, 36);
  assert.equal(b.foes.foundations.monster, 0);
  assert.equal('monster' in b, false);
  assert.equal('hp' in b, false);
});

test('every monster has a look and a painted picture', async () => {
  const fs = await import('node:fs');
  for (const m of B.ROSTER) assert.ok(fs.existsSync(new URL(`../img/monsters/${m.id}.png`, import.meta.url)), m.id);
});

// ---- gacha ---------------------------------------------------------------------

const fixed = u => ({ uniform: () => u, int: n => Math.floor(u * n) });

test('no pull without enough ink', () => {
  const g = G.fresh();
  G.earn(g, 9);
  assert.equal(G.pull(g, fixed(0.5)), null);
  assert.equal(g.ink, 9);
});

test('the first lesson tops ink up to one pull, once', () => {
  const g = G.fresh();
  G.earn(g, 4);
  assert.equal(G.starter(g), 6);
  assert.equal(g.ink, 10);
  assert.equal(G.starter(g), 0);
});

test('the first pull is always Bernoulli and joins the party', () => {
  const g = G.fresh();
  G.earn(g, 10);
  const r = G.pull(g, fixed(0.001));
  assert.equal(r.companion.id, 'bernoulli');
  assert.equal(r.rarity, 'rare');
  assert.equal(r.joined, true);
  assert.deepEqual(g.party, ['bernoulli']);
  assert.equal(g.ink, 0);
});

test('a legendary comes at the latest on the thirtieth pull', () => {
  const g = G.fresh();
  G.earn(g, 10 * 40);
  const got = [];
  for (let i = 0; i < 30; i++) got.push(G.pull(g, fixed(0.99)).rarity);
  assert.equal(got.indexOf('legendary'), 29);
  assert.equal(g.sinceLegendary, 0);
});

test('pull rates over many pulls are close to the stated ones', () => {
  const g = G.fresh();
  const rng = new RNG('rates');
  const n = 20000;
  G.earn(g, 10 * (n + 1));
  G.pull(g, rng);
  const count = { common: 0, rare: 0, legendary: 0 };
  for (let i = 0; i < n; i++) count[G.pull(g, rng).rarity]++;
  // The pity raises the legendary share a little above 5%.
  assert.ok(count.legendary / n > 0.05 && count.legendary / n < 0.075, `legendary ${count.legendary / n}`);
  assert.ok(count.rare / n > 0.22 && count.rare / n < 0.28, `rare ${count.rare / n}`);
});

test('duplicates add daily charges up to two, then refund ink', () => {
  const g = G.fresh();
  G.earn(g, 10);
  G.pull(g, fixed(0.5));                 // Bernoulli
  assert.equal(G.maxCharges(g, 'bernoulli'), 2);
  g.pulls = 0;                           // force Bernoulli again
  const results = [];
  for (let i = 0; i < 3; i++) { G.earn(g, 10); g.pulls = 0; results.push(G.pull(g, fixed(0.5))); }
  assert.deepEqual(results.map(r => [r.duplicate, r.extraCharge, r.refund]), [[true, true, 0], [true, true, 0], [true, false, 3]]);
  assert.equal(G.maxCharges(g, 'bernoulli'), 4);
});

test('charges run out within a day and come back the next', () => {
  const g = G.fresh();
  G.earn(g, 10);
  G.pull(g, fixed(0.5));
  assert.equal(G.spendCharge(g, 'bernoulli', D0), true);
  assert.equal(G.spendCharge(g, 'bernoulli', D0), true);
  assert.equal(G.spendCharge(g, 'bernoulli', D0), false);
  assert.equal(G.chargesLeft(g, 'bernoulli', day(1)), 2);
  assert.equal(G.spendCharge(g, 'laplace', D0), false);   // not owned
});

test('the party holds owned companions only, at most three', () => {
  const g = G.fresh();
  g.owned = { laplace: { n: 1 }, euler: { n: 1 }, gauss: { n: 1 }, snow: { n: 1 } };
  assert.deepEqual(G.setParty(g, ['laplace', 'bayes', 'euler', 'euler', 'gauss', 'snow']), ['laplace', 'euler', 'gauss']);
});

// ---- companions and hints --------------------------------------------------------

test('the roster has three companions of each type, one of each rarity', () => {
  for (const type of Object.keys(TYPES)) {
    const of = COMPANIONS.filter(c => c.type === type).map(c => c.rarity).sort();
    assert.deepEqual(of, ['common', 'legendary', 'rare'], type);
  }
  assert.equal(new Set(COMPANIONS.map(c => c.id)).size, COMPANIONS.length);
  for (const c of COMPANIONS) assert.ok(c.jokes.length >= 2, c.id);
});

test('every unit of the course has a riddle type', () => {
  for (const t of tracks) t.units.forEach((_, i) => assert.ok(TYPES[UNIT_TYPES[unitKey(t, i)]], unitKey(t, i)));
});

const choice = {
  kind: 'choice', id: 'q',
  options: [
    { text: 'a' }, { text: 'b', correct: true }, { text: 'c', misconception: 'm' }, { text: 'd' },
  ],
  hints: ['First hint.', ctx => `Second hint ${ctx.n}.`],
};

test('a companion of another type only jokes', () => {
  const h = hintFor(byId('euler'), choice, { n: 1 }, 'chance', 'k');
  assert.equal(h.tier, 'joke');
  assert.equal(h.useful, false);
  assert.ok(byId('euler').jokes.includes(h.text));
});

test('a common companion gives strategy, a rare one the authored hints', () => {
  assert.equal(hintFor(byId('pascal'), choice, { n: 1 }, 'chance').tier, 'common');
  const rare = hintFor(byId('bernoulli'), choice, { n: 1 }, 'chance');
  assert.equal(rare.tier, 'rare');
  assert.equal(rare.text, 'First hint.\n\nSecond hint 1.');
});

test('a legendary crosses out wrong options but keeps two, one a misconception', () => {
  const h = hintFor(byId('laplace'), choice, { n: 1 }, 'chance', 'k');
  assert.equal(h.tier, 'legendary');
  assert.deepEqual(h.effect.eliminate.sort(), [0, 3]);
});

test('with only two options a legendary gives the authored hints instead', () => {
  const two = { ...choice, options: [{ text: 'a', correct: true }, { text: 'b' }] };
  const h = hintFor(byId('laplace'), two, { n: 1 }, 'chance');
  assert.equal(h.effect, null);
  assert.match(h.text, /First hint/);
});

test('a numeric bracket always holds the answer, and its middle is not the answer', () => {
  const steps = [
    { kind: 'numeric', answer: { value: 0.3, tol: 0.01 } },
    { kind: 'numeric', answer: { value: 1234, rel: 0.01 } },
    { kind: 'numeric', answer: { value: -2.5, tol: 0.05 } },
    { kind: 'numeric', answer: 0 },
    { kind: 'numeric', answer: { min: 10, max: 12 } },
  ];
  for (const step of steps) {
    const t = numericTarget(step, {});
    const lo0 = t.min ?? t.value - t.tol, hi0 = t.max ?? t.value + t.tol;
    for (let s = 0; s < 200; s++) {
      const { effect } = strongEffect(step, {}, new RNG(`n${s}`));
      const [lo, hi] = effect.bracket;
      const mid = (lo + hi) / 2;
      assert.ok(lo <= lo0 && hi >= hi0, `${JSON.stringify(step.answer)} -> [${lo}, ${hi}]`);
      assert.ok(hi - lo >= 6 * (hi0 - lo0));
      assert.ok(mid < lo0 || mid > hi0, `middle of [${lo}, ${hi}] would be accepted for ${JSON.stringify(step.answer)}`);
    }
  }
});

test('a legendary places the first item of an ordering, and fills one table cell', () => {
  const order = { kind: 'order', items: ['one', 'two', 'three'] };
  assert.deepEqual(strongEffect(order, {}, new RNG(1)).effect, { first: 0 });
  assert.equal(strongEffect({ kind: 'order', items: ['a', 'b'] }, {}, new RNG(1)), null);
  const table = { kind: 'table', rows: ['r1', 'r2'], cols: ['c'], cells: [[{ value: 4 }], [{ value: 7 }]] };
  const { effect, text } = strongEffect(table, {}, new RNG(2));
  const [i, j, v] = effect.fill;
  assert.equal(table.cells[i][j].value, v);
  assert.match(text, /is (4|7)/);
  assert.equal(strongEffect({ kind: 'table', cells: [[{ value: 1, given: true }, { value: 2 }]] }, {}, new RNG(1)), null);
});

test('asking the same companion about the same step gives the same hint', () => {
  const a = hintFor(byId('euler'), choice, { n: 1 }, 'chance', 'k1');
  const b = hintFor(byId('euler'), choice, { n: 1 }, 'chance', 'k1');
  assert.equal(a.text, b.text);
});

// ---- story ------------------------------------------------------------------------

test('the story frames riddles but not plain reading', () => {
  const f = frame({ lessonId: 'f01-randomness', stepId: 'after-streak', phase: 'practice', kind: 'choice', district: 'Chance' });
  assert.ok(f.length > 10);
  assert.equal(f, frame({ lessonId: 'f01-randomness', stepId: 'after-streak', phase: 'practice', kind: 'choice', district: 'Chance' }));
  assert.equal(frame({ lessonId: 'f01-randomness', phase: 'name', kind: 'read' }), '');
  assert.doesNotMatch(frame({ mode: 'review', lessonId: 'f01', stepId: 's', district: 'Chance' }), /Chance/);
  assert.doesNotMatch(f, /!|—/);
});

test('every painted companion has its portrait file', async () => {
  const fs = await import('node:fs');
  const { PAINTED } = await import('../lib/companions.js');
  for (const id of PAINTED) assert.ok(fs.existsSync(new URL(`../img/portraits/${id}.png`, import.meta.url)), id);
});

test('legacy saves keep partial progress and already unlocked doors', () => {
  const b = B.normalise({ foes: { foundations: { hp: 200 }, maths: { hp: 0, pending: true, overflow: 975 } } }, D0);
  assert.equal(b.foes.foundations.solved, 5);
  assert.equal(B.defeat(b, 'maths', 0), true);
  assert.equal(B.defeat(b, 'maths', 1), true);
  assert.equal(B.view(b,D0,'maths').solved, 7);
  assert.deepEqual(B.normalise(b,D0).foes,b.foes);
});

test('boss visits are distinct, persistent, island-specific and reset after victory', () => {
  const b = B.fresh(D0);
  assert.ok(B.visit(b, 'maths', 'keeper:a'));
  assert.equal(B.visit(b, 'maths', 'keeper:a'), false);
  B.visit(b, 'causal', 'site:b');
  for (let i=0; i<25; i++) assert.equal(B.strike(b, 10, D0, null, 'maths').opened, false);
  const saved = B.normalise(JSON.parse(JSON.stringify(b)), D0);
  assert.equal(B.view(saved, D0, 'maths').pending, false);
  assert.equal(B.defeat(saved, 'maths', 0), false);
  assert.ok(B.visit(saved, 'maths', 'site:b'));
  assert.equal(B.view(saved, D0, 'maths').pending, true);
  assert.ok(B.defeat(saved, 'maths', 0));
  const next = B.view(saved, D0, 'maths');
  assert.equal(next.solved, 15);
  assert.deepEqual(next.visits, []);
  assert.equal(next.pending, false);
});

test('only full doors earned before the visit rule are exempt', () => {
  const b = B.normalise({foes:{foundations:{solved:24}}}, D0);
  assert.ok(B.defeat(b, 'foundations', 0));
  assert.equal(B.strike(b, 10, D0).opened, false);
  assert.equal(B.normalise(b, D0).foes.foundations.solved, 15);
  assert.equal(B.defeat(b, 'foundations', 1), false);
});
