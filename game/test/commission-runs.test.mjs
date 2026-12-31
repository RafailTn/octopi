import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tracks, unitEntries } from '../../content/course.js';
import { cases } from '../../content/investigations.js';
import { islandInput } from '../lib/world-data.js';
import { generate } from '../lib/worldgen.js';
import * as B from '../lib/battle.js';
import * as P from '../runtime/progress.js';
import { districtCase, assignment } from '../lib/districts.js';
import { sampleSettings } from '../lib/lesson-instruments.js';
import { reports } from '../lib/district-report.js';

const day = '2026-03-01';
const answers = JSON.parse(readFileSync(new URL('./boards.json',import.meta.url)));
const lesson = {id:'f01-randomness', steps:[{kind:'read'}, {id:'one',kind:'choice', support:true},
  {id:'two',kind:'numeric'}, {id:'three',kind:'interact'}, {id:'recall',kind:'recall'}, {kind:'recap'}]};
const answer = (id, opts={}) => ({id,kind:'choice',graded:true,reviewable:true,firstTry:true,...opts});
const helper = {tier:'rare',companion:'bernoulli'};

test('all 25 investigations include the 140 home and 11 visiting records exactly where taught', () => {
  const home = new Set(), titles = new Set();
  let visiting = 0;
  for (const track of tracks) for (const i of track.units.keys()) {
    const file = districtCase(track.id, i);
    titles.add(file.title);
    assert.ok(file.question && file.instrument);
    assert.ok(file.total >= 2);
    const report = reports[file.id];
    assert.equal(report.length,4);
    assert.equal(new Set(report).size,4);
    assert.ok(report.every(s=>s.trim()));
    assert.equal(file.found, 0);
    assert.equal(file.total, track.units[i].lessons.length);
    for (const e of file.evidence) {
      assert.ok(e.title && e.outcome);
      if (e.linked) visiting++; else home.add(e.id);
      const played = assignment(e.id,track.id,x=>x===e.id);
      assert.equal(played.title,file.title);
      assert.equal(played.found,1);
    }
  }
  assert.equal(titles.size,25);
  assert.equal(Object.keys(reports).length,25);
  assert.equal(home.size,140);
  assert.equal(visiting,11);
});

for (const track of tracks) test(track.id+' requires every local record, speaking tube and two visits per chamber', () => {
  const map = generate(...islandInput(track,{tracks,unitEntries,cases}));
  const keepers = map.objects.filter(k=>k.kind==='keeper' && !k.linked);
  for (const k of keepers) assert.equal(B.commissionTerritory(track.id,k.id),k.territory,k.id);
  let b = B.fresh(day);
  const view = () => B.view(b,day,track.id);
  for (let i=0;i<4;i++) {
    const [a,c,...rest] = keepers.filter(k=>k.territory===i);
    const posts = map.objects.filter(o=>o.kind==='scout' && o.territory===i);
    assert.equal(view().commissionsRequired,2+rest.length);
    assert.equal(view().postsRequired,posts.length);
    assert.ok(a && c);
    assert.ok(B.creditCommission(b,track.id,a.id));
    assert.equal(B.creditCommission(b,track.id,a.id),false);
    assert.equal(B.creditCommission(b,track.id,'bad-id'),false);
    assert.equal(view().commissions,1);
    assert.ok(B.visit(b,track.id,'keeper:'+a.id));
    assert.ok(B.creditCommission(b,track.id,c.id));
    assert.equal(view().pending,false);
    assert.equal(B.setPuzzle(b,track.id,i,answers[view().monsterId]),false);
    assert.ok(B.visit(b,track.id,'keeper:'+c.id));
    for (const k of rest) {
      assert.equal(view().pending,false);
      assert.equal(B.defeat(b,track.id,i),false);
      assert.ok(B.creditCommission(b,track.id,k.id));
    }
    for (const post of posts) {
      assert.ok(B.attemptField(b,track.id,i,view().field.attempt,post.id,false));
      assert.equal(view().pending,false);
      assert.equal(B.setPuzzle(b,track.id,i,answers[view().monsterId]),false);
      assert.ok(B.attemptField(b,track.id,i,view().field.attempt,post.id,true));
      b = B.normalise(structuredClone(b),day);
      assert.ok(view().field.cleared.includes(post.id));
    }
    assert.ok(view().pending);
    assert.equal(view().solved,posts.length);
    assert.ok(B.setPuzzle(b,track.id,i,answers[view().monsterId]));
    b = B.normalise(structuredClone(b),day);
    assert.ok(view().pending);
    assert.ok(B.completePuzzle(b,track.id,i));
    assert.equal(view().solved,0);
    assert.equal(view().pending,false);
  }
  assert.equal(view().commissionsRequired,0);
  assert.ok(!B.creditCommission(b,track.id,keepers[0].id));
});

test('legacy completed commissions count without replaying or rewarding them',async t=>{
  t.mock.method(globalThis,'fetch',async()=>({json:async()=>({version:2,lessons:{
    'f01-randomness':{done:true}, 'f02-conditional':{done:true},'f07-clt':{done:true},'f08-pvalue':{done:true}
  }})}));
  await P.initProgress();
  assert.equal(P.gameView().commissions,2);
  assert.equal(P.gameView().ink,0);
  assert.equal(P.gameView().pending,false);
  await P.flushProgress();
});

test('interrupted attempts retain original credit, errors, skipped steps and review, without drafts',async t=>{
  let file = {version:2};
  t.mock.method(globalThis,'fetch',async(_,opts)=>{
    if (opts?.method==='PUT') file = JSON.parse(opts.body);
    return {ok:true,json:async()=>structuredClone(file)};
  });
  await P.initProgress();
  const id = lesson.id;
  P.beginCommission(lesson,new Set([1]));
  P.lessonAnswer(id,answer('two',{firstTry:false,confidence:'certain',misconceptions:['wrong-group'],draft:'PRIVATE'}));
  P.saveAttempt(id,'three',{tries:1,missed:['slip'],hintsShown:1,asked:['bernoulli'],draft:'PRIVATE'});
  P.saveResume(id,3);
  await P.flushProgress();
  assert.doesNotMatch(JSON.stringify(file),/PRIVATE/);
  await P.initProgress();
  const next = P.beginCommission(lesson);
  assert.deepEqual(next.included,[0,2,3,4,5]);
  assert.equal(next.startAt,3);
  assert.deepEqual(next.run.attempts.three.missed,['slip']);
  assert.equal(P.lessonAnswer(id,answer('two')),null);
  assert.equal(P.completeLesson(id,[]),null);
  P.lessonAnswer(id,answer('three',{firstTry:false}));
  P.lessonAnswer(id,answer('recall',{graded:false,kind:'recall',rating:'got'}));
  P.saveResume(id,5);
  await P.flushProgress();
  await P.initProgress();
  assert.equal(P.beginCommission(lesson).startAt,5);
  const summary = P.completeLesson(id,[]);
  assert.equal(summary.graded,2);
  assert.equal(summary.right,0);
  assert.equal(summary.queued,3);
  assert.equal(P.lessonStatus(id).status,'practised');
  assert.equal(P.progress().review[id+'#two'].box,0);
  assert.equal(P.progress().review[id+'#recall'].box,1);
  assert.equal(P.progress().misconceptions['wrong-group'].n,1);
  assert.equal(P.progress().game.battle.foes.foundations.solved,0);
  assert.equal(P.lessonState(id).run,undefined);
  await P.flushProgress();
});

test('an index-only legacy resume backs up to the earliest missing assessment',async()=>{
  await P.initProgress({ephemeral:true});
  P.saveResume(lesson.id,5);
  assert.equal(P.beginCommission(lesson).startAt,1);
  assert.equal(P.completeLesson(lesson.id,[]),null);
  assert.equal(P.completeLesson('other',[]),null);
  assert.equal(P.isDone(lesson.id),false);
});

test('assisted answers do not certify learning, review, trials, checkpoints or delayed transfer',async()=>{
  await P.initProgress({ephemeral:true});
  const result = answer('one',{assist:helper});
  const id = lesson.id;
  const ev = P.lessonAnswer(id,result);
  assert.equal(ev.solved,false);
  assert.equal(ev.ink,1);
  assert.equal(P.completeLesson(id,[result]).right,0);
  assert.equal(P.lessonStatus(id).status,'practised');
  assert.equal(P.recordReview(id+'#one',result).box,0);
  assert.equal(P.checkpointAnswer(id+'#one',result),null);
  P.trialAnswer(id,'one',result);
  assert.equal(P.trialState(id).one.days.length,0);
  P.progress().cases[id]={runs:1,due:'2000-01-01'};
  const r = P.recordCase(id,[result]);
  assert.equal(r.independent,false);
  assert.equal(r.delayed,false);
  assert.equal(P.gameView().solved,0);
});

test('reading swap is a copy of raw widget controls, with no derived answers',()=>{
  const spec = {def:{defaults:()=>({conditioned:[]})},params:{}};
  const state = {conditioned:['Z'],validBackdoor:true};
  const patch = sampleSettings(spec,state);
  state.conditioned.push('M');
  assert.deepEqual(patch,{conditioned:['Z']});
  const selectors = {def:{defaults:()=>({x:'T3',y:'T4'})},params:{controls:
    ['x','y'].map(id=>({id,options:['T1','T2','T3','T4']}))}};
  assert.deepEqual(sampleSettings(selectors,{x:2,y:3}),{x:'T3',y:'T4'});
});

test('a positive self-rating schedules retrieval without becoming a verified solve',async()=>{
  await P.initProgress({ephemeral:true});
  const recall={kind:'recall',firstTry:true,rating:'got',graded:false};
  const item=P.recordReview('f01-randomness#recall',recall);
  assert.equal(item.box,1);
  assert.equal(P.gameView().solved,0);
  assert.match(P.reviewSummary([recall]),/^1 self-rated/);
  assert.match(P.reviewSummary([recall,answer('a'),answer('b',{assist:helper})]),/^1 of 2 questions.*1 self-rated/);
});

test('interrupted assessments isolate same-named steps and consume marks at the right boundary',async()=>{
  await P.initProgress({ephemeral:true});
  for (const [scope,retain] of [['review',false],['trial/f01',false],['checkpoint/maths/0',true],['case-tutoring-0',true]]) {
    const run=P.assessmentRun(scope,retain);
    const key='one#same';
    run.onAttempt(key,{tries:1,missed:['slip'],asked:[],draft:'private',response:'private'});
    run.onAttempt('two#same',{tries:0,hintsShown:1,asked:[]});
    const again=P.assessmentRun(scope,retain);
    assert.equal(again.run.attempts[key].tries,1);
    assert.equal(again.run.attempts['two#same'].hintsShown,1);
    again.answer(key,answer('same',{assist:helper,response:'private'}));
    assert.ok(!JSON.stringify(P.progress()).includes('private'));
    assert.equal(again.run.attempts[key],undefined);
    assert.equal(Boolean(again.run.results[key]),retain);
    if(retain) assert.equal(P.independent(again.run.results[key]),false);
    again.finish();
    assert.equal(P.progress().game.assessments[scope],undefined);
  }
});

test('finishing an old calculation on the due date is not delayed transfer',async()=>{
  await P.initProgress({ephemeral:true});
  P.progress().cases.tutoring={runs:1,due:P.today()};
  const result=P.recordCase('tutoring',[answer('s0',{answeredOn:'2000-01-01'}),answer('s1')]);
  assert.equal(result.independent,true);
  assert.equal(result.delayed,false);
});

test('arrival-only saves start the council at the first hearing and keep signed minutes',async()=>{
  await P.initProgress({ephemeral:true});
  const save=P.progress().game;
  save.memories={arrival:'foundations',voices:{fen:{count:1,lines:['A knock']}}};
  assert.equal(P.memories().council,0);
  assert.equal(P.memories().sunrise,false);
  assert.equal(P.memories().arrival,'foundations');
  P.remember({council:3});
  assert.equal(P.memories().council,3);
  assert.deepEqual(P.memories().voices.fen.lines,['A knock']);
  P.remember({council:6,sunrise:true});
  assert.equal(P.memories().council,6);
  assert.equal(P.memories().sunrise,true);
});

test('a perfect graded score can still queue free recall for tomorrow',async()=>{
  await P.initProgress({ephemeral:true});
  const results=[answer('one'),answer('recall',{graded:false,kind:'recall',firstTry:false})];
  const first=P.completeLesson(lesson.id,results);
  assert.equal(first.score,1);
  assert.equal(first.firstReview,1);
  const repeat=P.completeLesson(lesson.id,results);
  assert.equal(repeat.queued,0);
  assert.equal(repeat.firstReview,null);
});
