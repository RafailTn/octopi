import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../runtime/progress.js';
import { TUNING, ROSTERS, creditCommission } from '../lib/battle.js';
import { bossArea } from '../lib/clearance.js';
import { readFileSync } from 'node:fs';

const boards = JSON.parse(readFileSync(new URL('./boards.json',import.meta.url)));

const TODAY = '2026-12-26';
const at = iso => new Date(`${iso}T12:00:00`).getTime();

// Load `file` as the saved progress on `date`; returns the list of saved bodies.
async function load(t, file, date = TODAY) {
  t.mock.timers.enable({ apis: ['Date'], now: at(date) });
  const puts = [];
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    if (opts?.method === 'PUT') { puts.push(JSON.parse(opts.body)); return {}; }
    if (file instanceof Error) throw file;
    return { json: async () => structuredClone(file) };
  });
  await P.initProgress();
  t.after(() => P.flushProgress());
  return puts;
}
const flush = () => new Promise(r => setTimeout(r, 200));
const answer = (id, firstTry = true, extra = {}) => ({ id, kind: 'choice', graded: true, reviewable: true, firstTry, ...extra });

test('a voyage chosen after startup reads and writes only the selected slot', async t => {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    requests.push([opts?.method || 'GET', url]);
    return {ok:true, json:async () => ({version:2, game:{traveller:'female'}})};
  });
  await P.initProgress({slot:'3'});
  assert.equal(P.slot, '3');
  assert.equal(P.traveller(), 'female');
  assert.ok(await P.saveNow());
  assert.deepEqual(requests, [['GET', '/api/progress?slot=3'], ['PUT', '/api/progress?slot=3']]);
});

test('a saved file from before the game gets a fresh battle, with no xp key', async t => {
  await load(t, { version: 2, lessons: { a: { done: true, best: 1 } }, days: { '2026-12-20': 1 } });
  const s = P.progress();
  assert.ok(s.game?.battle);
  assert.equal(s.game.battle.since, TODAY);
  assert.equal(s.game.battle.hearts, 3);
  assert.equal(s.game.battle.curse, null);
  assert.equal('xp' in s, false);
  assert.equal(P.gameView().ink, 0);
});

test('lesson answers pay once per step; the first completion pays a bonus and ink for a pull', async t => {
  await load(t, { version: 2 });
  const events = [];
  P.onGame(ev => events.push(ev));
  assert.equal(P.lessonAnswer('f01', answer('s1')).dealt, TUNING.lessonAnswer);
  assert.equal(P.lessonAnswer('f01', answer('s1')), null);           // stepped back and answered again
  const correction = P.lessonAnswer('f01', answer('s2', false));
  assert.equal(correction.ink, 1);
  assert.equal(correction.solved, false);
  assert.equal(P.lessonAnswer('f01', answer('s2', true)), null);
  assert.equal(P.lessonAnswer('f01', answer('s3', false, {revealed:true})), null);
  assert.equal(P.lessonAnswer('f01', { id: 'r', kind: 'read', graded: false }), null);
  assert.ok(P.progress().days[TODAY]);
  const sum = P.completeLesson('f01', [answer('s1'), answer('s2', false)]);
  assert.equal(sum.game.repeat, false);
  assert.equal(P.gameView().solved, 1, 'completion bonus is not an answer');
  assert.equal(sum.game.bonus.dealt, TUNING.lessonFirstDone);
  assert.ok(sum.game.starterInk > 0);
  assert.equal(P.gameView().ink, 10);
  assert.equal(P.gameView().dealtToday, 2 * TUNING.lessonAnswer + TUNING.lessonFirstDone);
  assert.deepEqual(events.map(e => e.type), ['strike', 'strike', 'strike']);
  P.onGame(null);
});

test('a repeat run of a finished lesson pays nothing', async t => {
  await load(t, { version: 2, lessons: { f01: { done: true, best: 1, runs: 1 } } });
  assert.equal(P.lessonAnswer('f01', answer('s1')), null);
  const sum = P.completeLesson('f01', [answer('s1')]);
  assert.equal(sum.game.repeat, true);
  assert.equal(sum.game.bonus, null);
  assert.equal(P.gameView().dealtToday, 0);
});

test('review damage uses the box the item was in before the answer; recall pays flat', async t => {
  await load(t, { version: 2, review: { 'a#q': { box: 2, due: TODAY, n: 3 }, 'a#r': { box: 4, due: TODAY, n: 3 }, 'a#m': { box: 3, due: TODAY, n: 1 } } });
  P.recordReview('a#q', answer('q'));
  assert.equal(P.gameView().dealtToday, TUNING.reviewBase * 3);
  assert.equal(P.gameView().ink, 3);
  P.recordReview('a#r', { id: 'r', kind: 'recall', reviewable: true, firstTry: false, rating: 'missed' });
  assert.equal(P.gameView().dealtToday, TUNING.reviewBase * 3 + TUNING.recallFlat);
  P.recordReview('a#m', answer('m', false));
  assert.equal(P.gameView().dealtToday, TUNING.reviewBase * 3 + TUNING.recallFlat);
  assert.equal(P.gameView().solved, 1, 'missed recall earns no riddle credit');
  // The schedule itself is unchanged by the game.
  assert.equal(P.progress().review['a#q'].box, 3);
});

test('checkpoint and investigation rewards pay once a day', async t => {
  await load(t, { version: 2 });
  assert.ok(P.checkpointAnswer('a#q', answer('q')));
  assert.equal(P.checkpointAnswer('a#q', answer('q')), null);
  P.recordCase('case-x', [{ graded: true, firstTry: true }]);
  P.recordCase('case-x', [{ graded: true, firstTry: true }]);
  assert.equal(P.gameView().dealtToday, TUNING.checkpointAnswer + TUNING.caseSolved);
});

test('a companion assist adds its bonus only for an owned companion and a useful hint', async t => {
  await load(t, { version: 2, game: { gacha: { owned: { laplace: { n: 1 } }, party: ['laplace'] } } });
  const ev = P.lessonAnswer('f01', answer('s1', true, { assist: { companion: 'laplace', tier: 'legendary' } }));
  assert.equal(ev.dealt, TUNING.lessonAnswer + TUNING.assist.legendary);
  assert.equal(ev.assist.name, 'Laplace');
  assert.equal(P.lessonAnswer('f01', answer('s2', true, { assist: { companion: 'laplace', tier: 'joke' } })).assist, null);
  assert.equal(P.lessonAnswer('f01', answer('s3', true, { assist: { companion: 'euler', tier: 'legendary' } })).assist, null);
});

test('an absence never reduces earned points or requires a repeat commission', async t => {
  await load(t, { version:2, days:{'2026-12-21':1}, game:{battle:{
    since:'2026-12-20', settled:'2026-12-20', curse:{since:'2026-12-20'}, report:{hit:true}
  }}});
  const v = P.gameView();
  assert.equal(v.combo, 1);
  assert.equal(v.curse, null);
  assert.equal(v.report, null);
  assert.equal(P.checkpointAnswer('z#1', answer('1')).dealt, 11);
});

test('when the saved file cannot be read, nothing is saved on its own', async t => {
  await flush();   // let saves still pending from earlier tests go first
  const puts = await load(t, new Error('server down'));
  P.settle();
  P.quests();
  await flush();
  assert.equal(puts.length, 0);
});

test('a summon spends 10 ink and the companion joins the party', async t => {
  await load(t, { version: 2, game: { gacha: { ink: 20 } } });
  const r = P.pullCompanion();
  assert.equal(r.companion.id, 'bernoulli');
  assert.equal(P.gameView().cost, 10);
  assert.equal(P.gameView().ink, 10);
  assert.deepEqual(P.gameView().party, ['bernoulli']);
  assert.equal(P.chargesLeft('bernoulli'), 2);
  assert.equal(P.spendHint('bernoulli'), true);
  assert.equal(P.chargesLeft('bernoulli'), 1);
  const next = P.pullCompanion({ uniform: () => .01, int: () => 0 });
  assert.equal(next.companion.id, 'laplace');
  assert.equal(P.gameView().ink, 0);
  assert.equal(P.gameView().sinceLegendary, 0);
  assert.equal(P.pullCompanion(), null);
  assert.equal(P.gameView().pulls, 2);
});

test('an answer hits the monster of its own island; a passed checkpoint opens the next district', async t => {
  const { tracks } = await import('../../content/course.js');
  const maths = tracks.find(x => x.id === 'maths');
  const first = maths.units[0].lessons.find(l => l.id).id, second = maths.units[1].lessons.find(l => l.id).id;
  await load(t, { version: 2, checkpoints: { 'maths/0': { best: 0.75, runs: 1 } } });
  const ev = P.lessonAnswer(first, answer('q1'));
  assert.equal(ev.island, 'maths');
  assert.ok(P.gameView('maths').solved === 1);
  assert.equal(P.gameView('foundations').solved, 0);
  assert.ok(P.lessonGate(second), 'locked below 80%');
  P.recordCheckpoint('maths/0', 9, 10);
  assert.ok(P.lessonGate(second), 'unfinished local commissions still bar passage');
  for (const lesson of maths.units[0].lessons.filter(l=>l.id))
    P.completeLesson(lesson.id,[answer('q1')]);
  P.recordCheckpoint('maths/0', 9, 10);
  assert.equal(P.lessonGate(second), null);
});

test('the journal is additive: an old save loads unchanged, and exploring touches nothing else', async t => {
  const old = { version: 2, lessons: { a: { done: true, best: 1 } }, review: { 'a#3': { box: 2, due: '2027-01-02' } }, days: { '2026-12-20': 1 } };
  await load(t, old);
  const before = structuredClone(P.progress());
  assert.deepEqual(before.lessons, old.lessons); assert.deepEqual(before.review, old.review); assert.deepEqual(before.days, old.days);
  assert.deepEqual(P.journalView(), { seen: {}, found: {}, field: {} });
  P.markSeen('foundations', 'h'); P.markSeen('foundations', 'h'); P.markFound('kolmogorov-1933'); P.recordField('long-run', { runs: 1, applied: false });
  const after = P.progress(), j = P.journalView();
  assert.deepEqual(j.seen, { foundations: ['h'] });
  assert.ok(j.found['kolmogorov-1933']); assert.equal(j.field['long-run'].runs, 1);
  const strip = s => { const c = structuredClone(s); delete c.game.journal; return c; };
  assert.deepEqual(strip(after), strip(before));                         // no ink, damage, mastery, review or day was touched
});

test('failed loads prevent even explicit changes from overwriting the save', async t => {
  const puts = await load(t, new Error('offline'));
  P.setWorldPos({ island: 'maths', x: 2, y: 1 });
  await P.flushProgress();
  assert.equal(puts.length, 0);
});

test('a failed write warns and retries the latest snapshot', async t => {
  const messages = [], puts = [];
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    if (!options) return { ok: true, json: async () => ({ version: 2 }) };
    puts.push(JSON.parse(options.body));
    return { ok: puts.length > 1, status: puts.length > 1 ? 200 : 503 };
  });
  await P.initProgress({ onSaveError: message => messages.push(message) });
  P.markFound('one');
  await P.flushProgress();
  assert.match(messages.at(-1), /unsaved/);
  P.markFound('two');
  await P.flushProgress();
  assert.equal(messages.at(-1), '');
  assert.deepEqual(Object.keys(puts.at(-1).game.journal.found), ['one','two']);
});

test('lesson completion and the first summon are sent without waiting for the timer', async t => {
  const puts = await load(t, { version: 2 });
  P.completeLesson('f01-randomness', [answer('five-heads')]);
  assert.ok(puts.at(-1).lessons['f01-randomness'].done);
  P.pullCompanion();
  assert.deepEqual(puts.at(-1).game.gacha.party, ['bernoulli']);
  assert.equal(puts.at(-1).game.gacha.ink, 0);
  assert.equal(puts.at(-1).game.gacha.sinceLegendary, 1);
  assert.ok(puts[1]._save.seq > puts[0]._save.seq);
});

test('Save & Quit waits for an in-flight write and reports its failure', async t => {
  let finish;
  const messages = [];
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    if (!options) return { json: async () => ({ version: 2 }) };
    return new Promise(resolve => { finish = resolve; });
  });
  await P.initProgress({ onSaveError: m => messages.push(m) });
  P.markFound('waiting');
  const writing = P.flushProgress(true);
  let settled = false;
  const manual = P.saveNow().then(ok => { settled = true; return ok; });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(settled, false);
  finish({ ok: false, status: 503 });
  assert.equal(await writing, false);
  assert.equal(await manual, false);
  assert.match(messages.at(-1), /503/);
  const retry = P.saveNow();
  finish({ ok: true });
  assert.equal(await retry, true);
  assert.equal(messages.at(-1), '');
});

test('a transient autosave failure retries the latest state without a false alarm', async t => {
  const messages = [], puts = [];
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    if (!options) return { json: async () => ({ version: 2 }) };
    puts.push(JSON.parse(options.body));
    if (puts.length === 1) throw new Error('disconnected');
    return { ok: true };
  });
  await P.initProgress({ onSaveError: m => messages.push(m) });
  P.markFound('first');
  await P.flushProgress(true);
  P.markFound('second');
  await new Promise(resolve => setTimeout(resolve, 450));
  assert.deepEqual(messages.filter(Boolean), []);
  assert.ok(puts[1].game.journal.found.second);
  assert.equal(await P.saveNow(), true);
  assert.equal(puts.length, 3);
});

test('a stale window cannot save and quit over a newer game', async t => {
  let writes = 0;
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    if (!options) return { json: async () => ({ version: 2 }) };
    writes++;
    return { ok: false, status: 409 };
  });
  await P.initProgress();
  assert.equal(await P.saveNow(), false);
  assert.equal(await P.saveNow(), false);
  assert.equal(writes, 1);
});

test('leaving during a foreground write resends once with the latest voices and learning history', async t => {
  const requests=[];
  let finish;
  t.mock.method(globalThis,'fetch',async (_,opts)=>{
    if(!opts) return {json:async()=>({version:2,lessons:{old:{done:true}},review:{item:{box:3}}})};
    requests.push(opts);
    if(requests.length===1) return new Promise(resolve=>{finish=resolve;});
    return {ok:true};
  });
  await P.initProgress();
  P.hear('fen',['Tea?']);
  const writing=P.flushProgress(true);
  const leaving=P.flushProgress(false,true);
  P.flushProgress(false,true);
  assert.deepEqual(requests.map(r=>r.keepalive),[false,true]);
  finish({ok:false});
  assert.ok(await leaving);
  assert.ok(await writing);
  const saved=JSON.parse(requests[1].body);
  assert.equal(saved.game.memories.voices.fen.count,1);
  assert.ok(saved.lessons.old.done);
  assert.equal(saved.review.item.box,3);
});

test('territory visits and field attempts survive saves, misses and stale submissions',async t=>{
  const puts=await load(t,{version:2,game:{battle:{foes:{foundations:{monster:0,solved:8,visits:['find:old']}}}}});
  const island='foundations', keeper='foundations-post-x0';
  assert.equal(P.visitBossPlace(island,'keeper:other',1),false);
  assert.equal(P.visitBossPlace(island,'scout:'+keeper,0),true);
  const old=P.gameView();
  assert.ok(P.fieldAnswer(old,keeper,false));
  assert.equal(P.fieldAnswer(old,keeper,true),false);
  assert.equal(P.gameView().solved,8);
  assert.ok(P.fieldAnswer(P.gameView(),keeper,true));
  assert.ok(P.fieldAnswer(P.gameView(),keeper,false));
  await P.saveNow();
  const saved=puts.at(-1);
  assert.equal(saved.game.battle.foes.foundations.field.attempt,3);
  assert.equal(saved.game.gacha.ink, 1);
  assert.equal(P.fieldAnswer(P.gameView(),keeper,true),false);
  assert.deepEqual(saved.game.battle.foes.foundations.field.cleared,[keeper]);
  assert.equal(P.fieldAnswer(P.gameView(),'f03-discrete',true),false);
  assert.ok(P.fieldAnswer(P.gameView(),'f01-randomness',true));
  assert.equal(P.gameView().pending,false);
  assert.equal(P.fieldAnswer(P.gameView(),keeper,true),false);
  assert.equal(P.gameView().ink,old.ink+1);
  assert.deepEqual(P.progress().lessons,{});
});

test('seven speaking tubes and sixteen bosses award 87 ink once across the voyage', async t=>{
  const puts = await load(t,{version:2});
  const {battle} = P.progress().game;
  let ink = 0;
  for (const [island, bosses] of Object.entries(ROSTERS)) {
    const view = () => P.gameView(island);
    for (const [index, boss] of bosses.entries()) {
      const {lessons, posts} = bossArea(island, index);
      for (const id of lessons) creditCommission(battle, island, id);
      for (const {id} of posts) {
        assert.ok(P.fieldAnswer(view(), id, false));
        assert.equal(view().ink, ink);
        const prompt = view();
        assert.ok(P.fieldAnswer(prompt, id, true));
        assert.equal(P.fieldAnswer(prompt, id, true), false);
        assert.ok(P.fieldAnswer(view(), id, true));
        assert.equal(view().ink, ++ink);
      }
      assert.ok(P.visitBossPlace(island, 'a', index));
      assert.ok(P.visitBossPlace(island, 'b', index));
      assert.equal(P.finishBoss(island, index), false);
      assert.equal(view().ink, ink);
      assert.ok(P.savePuzzle(island, index, boards[boss.id]));
      assert.ok(P.finishBoss(island, index));
      assert.equal(P.finishBoss(island, index), false);
      ink += 5;
      assert.equal(view().ink, ink);
    }
    // On a rematch a tube can still advance the counter, without paying again.
    const post = bossArea(island, 0).posts[0];
    if (post) assert.ok(P.fieldAnswer(view(), post.id, true));
    battle.foes[island].solved = view().required;
    assert.ok(P.visitBossPlace(island, 'a', 0));
    assert.ok(P.visitBossPlace(island, 'b', 0));
    assert.ok(P.savePuzzle(island, bosses.length, boards[bosses[0].id]));
    assert.ok(P.finishBoss(island, bosses.length));
    assert.equal(view().ink, ink);
  }
  await P.saveNow();
  assert.equal(ink, 87);
  assert.equal(puts.at(-1).game.gacha.earned, 87);
  assert.equal(puts.at(-1).game.gacha.ink, 87);
});

test('a saved final waits for all local work and both Driftwood victories, without losing the score', async t=>{
  const key='foundations/0', island='foundations', score={right:7,total:8};
  const puts=await load(t,{version:2,game:{finals:{[key]:score},battle:{foes:{
    foundations:{monster:1,solved:80,visits:['keeper:a','keeper:b']},
  }}},lessons:{'f03-discrete':{done:true},'f04-continuous':{done:true},'f05-summaries':{done:true}}});
  const guard=()=>P.guardianProgress(island,0);
  assert.deepEqual(guard().missing,['f01-randomness','f02-conditional']);
  assert.deepEqual(guard().posts.map(p=>p.title),['Net Survey','Catch Ledger']);
  assert.deepEqual(guard().opponents,['The Outlier']);
  assert.equal(guard().pending,false);
  assert.equal(P.investigations()[0].pending,false);
  P.finishCheckpoint(key);
  P.bankCheckpoint(key,8,8);
  assert.deepEqual(P.pendingCheckpoint(key),score);
  assert.equal(P.checkpointState(key),null);
  for (const id of guard().missing) P.completeLesson(id,[answer('q1')]);
  for (const {id} of guard().posts) {
    assert.equal(P.gameView().pending,false);
    assert.ok(P.fieldAnswer(P.gameView(),id,true));
  }
  assert.equal(P.gameView().pending,true);
  assert.equal(guard().ready,false);
  assert.ok(P.savePuzzle(island,1,boards.outlier));
  assert.ok(P.finishBoss(island,1));
  assert.equal(guard().pending,true);
  assert.equal(P.investigations()[0].pending,true);
  P.finishCheckpoint(key);
  await P.saveNow();
  assert.equal(puts.at(-1).checkpoints[key].best,7/8);
  assert.equal(P.lessonGate('f06-sampling-variation'),null);
});

test('older passed guardians keep their gates open while an unfinished boss still needs its whole territory',async t=>{
  await load(t,{version:2,checkpoints:{'foundations/0':{best:.8}},game:{battle:{foes:{
    foundations:{monster:0,solved:10,visits:['keeper:a','keeper:b'],field:{attempt:3,last:'foundations-post-x0',run:3}},
  }}},lessons:{'f01-randomness':{done:true},'f02-conditional':{done:true}}});
  assert.equal(P.guardianProgress('foundations',0).passed,true);
  assert.equal(P.lessonGate('f06-sampling-variation'),null);
  assert.equal(P.gameView().pending,false);
  assert.equal(P.fieldAnswer(P.gameView(),'foundations-post-x0',true),false);
  assert.ok(P.fieldAnswer(P.gameView(),'f01-randomness',false));
  assert.equal(P.gameView().pending,false);
  assert.ok(P.fieldAnswer(P.gameView(),'foundations-post-x0',true));
  assert.equal(P.gameView().pending,true);
});
