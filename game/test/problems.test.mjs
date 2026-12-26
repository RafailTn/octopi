import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as P from '../runtime/progress.js';
import * as Bank from '../lib/problems.js';
import { TUNING } from '../lib/battle.js';

const TODAY = '2026-12-26';
const at = iso => new Date(`${iso}T12:00:00`).getTime();
async function load(t, file, date = TODAY) {
  t.mock.timers.enable({ apis: ['Date'], now: at(date) });
  t.mock.method(globalThis, 'fetch', async (url, opts) => (opts?.method === 'PUT' ? {} : { json: async () => structuredClone(file) }));
  await P.initProgress();
}
const ok = { kind: 'numeric', graded: true, firstTry: true };
const banks = async () => {
  const dir = new URL('../problems/foundations/', import.meta.url);
  return Promise.all(fs.readdirSync(dir).filter(f => f.endsWith('.js')).map(async f => (await import(new URL(f, dir))).default));
};

test('a template gives the same problem for the same seed and new numbers for others', async () => {
  for (const bank of await banks()) for (const p of bank.problems.filter(x => x.make)) {
    const a = Bank.instantiate(p, Bank.seedFor(bank.lesson, p.id, 0));
    assert.equal(JSON.stringify(a), JSON.stringify(Bank.instantiate(p, Bank.seedFor(bank.lesson, p.id, 0))), p.id);
    const bodies = new Set(Array.from({ length: 12 }, (_, n) => String(Bank.instantiate(p, Bank.seedFor(bank.lesson, p.id, n)).body)));
    assert.ok(bodies.size > 1, `${p.id} never varies`);
  }
});

test('trial order puts unsettled and least practised problems first', () => {
  const ps = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const st = { a: { n: 4, days: ['x', 'y'] }, b: { n: 2, days: [] }, c: { n: 0, days: [] } };
  assert.deepEqual(Bank.trialOrder(ps, st).map(p => p.id), ['c', 'b', 'a']);
});

test('a problem settles only after right first time on two different days', () => {
  const st = {};
  Bank.record(st, 'a', true, '2026-12-26');
  Bank.record(st, 'a', true, '2026-12-26');
  Bank.record(st, 'a', false, '2026-12-27');
  assert.equal(Bank.settled(st.a), false);
  Bank.record(st, 'a', true, '2026-12-27');
  assert.equal(Bank.settled(st.a), true);
  assert.equal(st.a.n, 4);
  assert.equal(st.a.right, 3);
});

test('a trial problem pays once a day, never touches review, and the mark needs two days', async t => {
  await load(t, { version: 2, lessons: { 'f01-randomness': { done: true, best: 1 } } });
  const reviewBefore = JSON.stringify(P.progress().review || {});
  assert.ok(P.trialAnswer('f01-randomness', 'all-same', ok));
  assert.equal(P.trialAnswer('f01-randomness', 'all-same', ok), null);
  assert.equal(P.trialAnswer('f01-randomness', 'all-same', { ...ok, firstTry: false }), null);
  assert.equal(P.gameView().dealtToday, TUNING.trialAnswer);
  assert.equal(JSON.stringify(P.progress().review || {}), reviewBefore);
  assert.equal(P.trialState('f01-randomness')['all-same'].n, 3);
  assert.notEqual(P.trialSeed('f01-randomness', 'all-same'), Bank.seedFor('f01-randomness', 'all-same', 0));
  assert.equal(Bank.settled(P.trialState('f01-randomness')['all-same']), false);

  const saved = structuredClone(P.progress());
  t.mock.timers.reset();
  await load(t, saved, '2026-12-27');
  assert.ok(P.trialAnswer('f01-randomness', 'all-same', ok));
  assert.equal(Bank.settled(P.trialState('f01-randomness')['all-same']), true);
});
