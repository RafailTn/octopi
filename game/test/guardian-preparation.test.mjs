import test from 'node:test';
import assert from 'node:assert/strict';
import { tracks, findLesson, unitEntries } from '../../content/course.js';
import { guardianNote } from '../lib/guardian-notes.js';
import { guardianReading } from '../lib/guardian-exhibits.js';
import { guardians } from '../lib/riddles.js';
import { maths } from '../lib/checkpoints/maths.js';
import { modelling } from '../lib/checkpoints/modelling.js';
import { causal } from '../lib/checkpoints/causal.js';
import { question } from '../lib/checkpoints/questions.js';
import { RNG } from '../../engine/rng.js';
import { grade, solve, stepKey, REVIEWABLE } from '../../app/runtime/steps.js';

test('each final offers a reachable commission and its own discovery', () => {
  const reported = new Set(['maths/0','maths/1','maths/2','modelling/0','causal/2','causal/3']);
  const discoveries = new Set();
  for (const track of tracks) for (const [unit] of track.units.entries()) {
    const note = guardianNote(track.id, unit);
    assert.equal(note.district, track.id + '/' + unit);
    assert.ok(note.commissions.length);
    for (const entry of note.commissions) {
      assert.ok(entry.title && findLesson(entry.id));
      assert.ok(track.units.slice(0,unit+1).some(u => u.lessons.some(l => l.id === entry.id)));
    }
    const {text,action} = guardianReading(note);
    assert.ok(text && action);
    discoveries.add(text);
    if (reported.has(note.district)) {
      const [title,prompt,worked] = note.practice;
      assert.ok(title && prompt.includes('?') && worked);
      assert.notEqual(worked, note.method);
      assert.notEqual(prompt, guardians[track.id][unit][0]);
    }
  }
  assert.equal(discoveries.size, 25);
  assert.deepEqual(guardianNote('maths',2).commissions.map(c=>c.title), ['The Distorting Lens','The Courier’s Narrow Tube']);
  assert.match(guardianNote('maths',0).practice[2], /one free setting/i);
  assert.equal(guardianNote('maths',1).title, 'The Nearest Reflection');
  assert.equal(guardianNote('modelling',0).title, 'Tomorrow’s Replica');
  assert.equal(guardianNote('causal',2).title, 'The Messenger’s Route');
  assert.equal(guardianNote('causal',3).title, 'Weights for the Register');
});

test('the Trail Tender only recognises a rubbing that already exists', () => {
  const reading = done => guardianReading(guardianNote('modelling',4,{stories:{done}})).text;
  assert.doesNotMatch(reading({}),/rubbing/);
  assert.match(reading({'footprints/boot':true}), /your rubbing/);
});

test('the physicians can recover the unnormalised effect from the labelled district returns', () => {
  const [prompt,target,,,table] = guardians.causal[3];
  assert.match(prompt,/unnormalised Horvitz–Thompson/);
  assert.deepEqual(table.columns,['District','Treatment','Outcome','Probability of treatment']);
  const contributions = table.rows.map(([,t,y,e])=>t ? y/e : -y/(1-e));
  assert.deepEqual(contributions,[8,-4,8]);
  assert.equal(contributions.reduce((x,y)=>x+y,0)/table.rows.length,target);
});

test('Snowblind asks for the first sign reversal that preserves magnitude, including rounded choices', () => {
  for (let a=3; a<=9; a++) {
    const record = maths['mm23-gradient-descent'](a,6);
    const step = question(record,2,new RNG('brake'),[1.2/a,2/a]);
    assert.match(step.body,/smallest positive step size.*reverse the sign.*without reducing its magnitude/);
    const answer = Number(step.options[solve(step,{})].text);
    assert.ok(Math.abs(answer-1/a)<=.00005);
    if (a===6) {
      assert.match(step.body,/Choose the nearest value/);
      assert.equal(answer,.1667);
    }
    for (const [i,option] of step.options.entries()) {
      if (!option.correct) assert.ok(!grade(step,{},i).ok);
    }
  }
});

test('the short Quays and Wood routes have eight different tasks even with identical inputs', () => {
  const routes = [
    [
      [causal['c01-confounding'], ['two-correlations','same-table-other-story','exercise-cholesterol']],
      [causal['c02-scm'], ['share-from-recipe','graph-to-model','slope-without-effect','ladder-order','two-worlds']],
    ],
    [
      [modelling['m01-golems'], ['reject-null-meaning','black-swan-rate','neanderthal-models']],
      [modelling['m02-forking-data'], ['plausibility-three-blue','update-fourth-draw','draws-to-half','factory-prior','teabag-tin']],
    ],
  ];
  for (const route of routes) {
    const cards = route.flatMap(([make,ids])=>ids.map(id=>make(6,4,3,id)));
    assert.equal(new Set(cards.map(card=>card.story)).size,8);
    assert.equal(new Set(cards.map(card=>card.method)).size,8);
    assert.ok(cards.some(card=>card.answers) && cards.some(card=>card.tasks));
    assert.ok(cards.filter(card=>/blue tiles|gate drill/i.test(card.story)).length<=1);
  }
  const kiln = modelling['m02-forking-data'];
  assert.equal(kiln(6,4,3,'draws-to-half').tasks[0][1],1/6);
  assert.equal(kiln(6,4,3,'teabag-tin').tasks[0][1],37/70);
  assert.equal(kiln(6,4,3,'update-fourth-draw').tasks[0][1],4.5);
  assert.equal(causal['c02-scm'](6,4,3,'share-from-recipe').tasks[0][1],3);
});

test('alternative commissions at the Wood and Quays also vary the task, including borrowed records', async () => {
  const bank = {...modelling, ...causal};
  for (const track of tracks.filter(t => t.id === 'modelling' || t.id === 'causal')) {
    const stories = new Set(), methods = new Set();
    for (const meta of unitEntries(track, track.units[0])) {
      const {default: lesson} = await import('../../content/lessons/' + meta.track + '/' + meta.id + '.js');
      for (const [i, step] of lesson.steps.entries()) {
        if (!(step.phase === 'transfer' || (step.phase === 'practice' && !step.support)) ||
            !REVIEWABLE.has(step.kind) || step.kind === 'recall') continue;
        const key = stepKey(step,i);
        const {story,method} = bank[meta.id](6,4,3,key);
        assert.ok(!stories.has(story) && !methods.has(method),meta.id+'#'+key);
        stories.add(story);
        methods.add(method);
      }
    }
    assert.equal(stories.size, track.id === 'modelling' ? 33 : 27);
  }
});
