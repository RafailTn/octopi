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

test('study days still build a capped bonus and missed days never take it away', () => {
  const b = battleAt(active(0, 1, 2, 4), 5);
  assert.equal(b.combo, 4);
  const study = active(0, 1, 2, 4);
  b.shields = 2;
  b.foes.causal.solved = 3;
  const r = B.settle(b, study, day(60));
  assert.equal(r.hit, false);
  assert.equal(b.hearts, 3);
  assert.equal(b.shields, 2);
  assert.equal(b.combo, 4);
  assert.equal(b.foes.causal.solved, 3);
  assert.equal(b.report, null);
  assert.equal(b.curse, null);
  assert.equal(B.settle(b, study, day(60)), null);
});

test('legacy penalties retire without damaging stored points, visits or answers', () => {
  const b = B.normalise({hearts:1, combo:3, total:90, curse:{since:D0}, report:{hit:true},
    foes:{maths:{solved:6, visits:['keeper:a']}}}, D0);
  assert.equal(b.report, null);
  assert.equal(b.curse, null);
  assert.equal(b.total, 90);
  assert.equal(B.multiplier(b), 1.3);
  assert.equal(b.foes.maths.solved, 6);
  assert.deepEqual(b.foes.maths.visits, ['keeper:a']);
});

test('a clock that goes backwards changes nothing', () => {
  const b = battleAt(active(0, 1), 4);
  const before = JSON.stringify(b);
  assert.equal(B.settle(b, {}, day(2)), null);
  assert.equal(JSON.stringify(b), before);
});

// ---- battle: striking --------------------------------------------------------

test('the multiplier grows with the combo, caps at x2 even on old saves', () => {
  const b = B.fresh(D0);
  assert.equal(B.multiplier(b), 1);
  b.combo = 5;
  assert.ok(Math.abs(B.multiplier(b) - 1.5) < 1e-9);
  b.combo = 40;
  assert.equal(B.multiplier(b), 2);
  b.curse = { since: D0, options: ['x'] };
  assert.equal(B.multiplier(b), 2);
});

test('damage rounds to whole points', () => {
  const b = B.fresh(D0);
  b.combo = 3;
  b.curse = { since: D0, options: [] };
  assert.equal(B.strike(b, 10, D0).dealt, 13);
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

const draw = (u, index = 0) => ({ uniform: () => u, int: () => index });

test('a short balance is untouched and the first commission tops it up to one summon', () => {
  const g = G.fresh();
  G.earn(g, 7);
  const before = structuredClone(g);
  assert.equal(G.pull(g, draw(.5)), null);
  assert.deepEqual(g, before);
  assert.equal(G.starter(g), 1);
  assert.equal(g.ink, 8);
  const r = G.pull(g, draw(0));
  assert.equal(r.companion.id, 'bernoulli');
  assert.equal(r.rarity, 'rare');
  assert.equal(r.joined, true);
  assert.deepEqual(g.party, ['bernoulli']);
  assert.equal(g.ink, 0);
  assert.equal(G.starter(g), 0);
});

test('a summon costs 8 ink for every rarity, and a fourth scientist waits at camp', () => {
  const g = G.fresh();
  for (const [u,index,id] of [[.9,0,'bernoulli'],[.049,0,'laplace'],[.05,1,'gosset'],[.30,1,'wald']]) {
    G.earn(g, 8);
    const r = G.pull(g, draw(u,index));
    assert.equal(r.companion.id, id);
    assert.equal(r.joined, id !== 'wald');
    assert.equal(g.ink, 0);
  }
  assert.deepEqual(g.party, ['bernoulli','laplace','gosset']);
  assert.equal(g.owned.wald.n, 1);
  assert.equal(g.pulls, 4);
});

test('all scientists can appear at the advertised rates on an ordinary summon', () => {
  const counts = { common:0, rare:0, legendary:0 };
  const found = new Set();
  for (let i=0; i<100; i++) {
    for (let index=0; index<6; index++) {
      const g = G.normalise({ ink:8, pulls:1 });
      const r = G.pull(g, draw(i/100,index));
      counts[r.rarity]++;
      found.add(r.companion.id);
    }
  }
  assert.deepEqual(counts, { common:420, rare:150, legendary:30 });
  assert.equal(found.size, COMPANIONS.length);
});

test('the 30th draw guarantees a legendary, even after reloading, and resets the counter', () => {
  const g = G.fresh();
  G.earn(g, 8 * 31);
  for (let i=0; i<29; i++) assert.notEqual(G.pull(g, draw(.99)).rarity, 'legendary');
  const saved = G.normalise(structuredClone(g));
  assert.equal(saved.sinceLegendary, 29);
  assert.equal(G.pull(saved, draw(.99)).rarity, 'legendary');
  assert.equal(saved.sinceLegendary, 0);
  assert.equal(G.pull(saved, draw(.99)).rarity, 'common');
  assert.equal(saved.sinceLegendary, 1);
});

test('two duplicates add daily hints, then further copies refund 3 ink', () => {
  const g = G.fresh();
  G.earn(g, 32);
  G.pull(g, draw(.1));
  assert.equal(G.spendCharge(g, 'bernoulli', D0), true);
  const results = Array.from({length:3}, () => G.pull(g, draw(.1)));
  assert.deepEqual(results.map(r => [r.duplicate, r.extraCharge, r.refund]),
    [[true,true,0], [true,true,0], [true,false,3]]);
  assert.equal(g.ink, 3);
  assert.deepEqual(g.party, ['bernoulli']);
  assert.equal(G.chargesLeft(g, 'bernoulli', D0), 3);
  assert.equal(G.chargesLeft(g, 'bernoulli', day(1)), 4);
});

test('existing scientists, party, ink and used hints survive the return to summons', () => {
  const old = {ink:20, owned:{bernoulli:{n:7}, pascal:{n:1}}, party:['bernoulli'], pulls:8,
    charges:{date:D0,used:{bernoulli:1}}};
  const g = G.normalise(old);
  assert.equal(G.maxCharges(g, 'bernoulli'), 4);
  assert.equal(G.chargesLeft(g, 'bernoulli', D0), 3);
  G.pull(g, draw(0,1));
  assert.equal(g.ink, 12);
  assert.equal(g.owned.pascal.n, 1);
  assert.deepEqual(g.party, ['bernoulli','bayes']);
  const partial = G.normalise({ink:8, owned:{pascal:{n:1}}, party:['pascal']});
  assert.equal(G.pull(partial, draw(.8)).duplicate, true);
  assert.deepEqual(partial.party, ['pascal']);
});

test('charges run out within a day and come back the next', () => {
  const g = G.fresh();
  G.earn(g, 8);
  G.pull(g, draw(.5));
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

test('carried answers survive reload separately from new work and local visits',()=>{
  let battle=B.fresh(D0);
  const island='foundations', current=()=>B.view(battle,D0,island);
  const first=current().required;
  B.visit(battle,island,'keeper:one');
  B.visit(battle,island,'keeper:two');
  for(let n=0;n<first+4;n++) B.strike(battle,10,D0,null,island);
  assert.equal(current().carried,0);
  assert.ok(B.defeat(battle,island,0));
  assert.equal(current().carried,4);
  B.strike(battle,10,D0,null,island);
  battle=B.normalise(JSON.parse(JSON.stringify(battle)),D0);
  assert.equal(current().solved,5);
  assert.equal(current().carried,4);
  assert.deepEqual(current().visits,[]);
  assert.equal(current().pending,false);
  delete battle.foes[island].carried;
  battle=B.normalise(battle,D0);
  assert.equal(current().solved,5);
  assert.equal(current().carried,0);
});
