import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { configure, loadLesson } from '../../app/runtime/lessons.js';
import { grade, val } from '../../app/runtime/steps.js';
import { present } from '../lib/records.js';
import { instantiate } from '../lib/problems.js';
import { puzzles, alarmMass } from '../lib/puzzles.js';
import { guardians } from '../lib/riddles.js';
import { fieldProblem } from '../lib/territories.js';
import coin from '../problems/foundations/f01-randomness.js';
import continuous from '../problems/foundations/f04-continuous.js';

test('Driftwood keeps source progression, question keys and solution functions',async()=>{
  configure({fetchJson:async path=>JSON.parse(await readFile(new URL('../../content/'+path,import.meta.url)))});
  const files=(await readdir(new URL('../../content/lessons/foundations/',import.meta.url))).filter(f=>/^f\d\d-.*\.js$/.test(f));
  assert.equal(files.length,12);
  for(const file of files) {
    const {lesson,ctx}=await loadLesson('foundations',file.slice(0,-3));
    const {steps}=present(lesson,'foundations');
    assert.deepEqual([...new Set(steps.map(s=>s.phase))],['hook','explore','name','example','practice','transfer','recap']);
    assert.ok(steps.findIndex(s=>s.kind==='predict')>=0 && steps.findIndex(s=>s.kind==='predict')<steps.findIndex(s=>s.phase==='explore'));
    assert.equal(steps.at(-2).kind,'recall');
    assert.equal(steps.length,lesson.steps.length);
    for(const [i,s] of steps.entries()){
      const src=lesson.steps[i];
      for(const k of ['id','phase','kind','answer','solution','done','support','check','cells'])assert.equal(s[k],src[k],file+' '+k);
      if(src.options) {
        const keys=step=>val(step.options,ctx).map(o=>[o.correct,o.misconception]);
        assert.deepEqual(keys(s),keys(src),file);
      }
    }
  }
});

test('early excess always has a possible history and grades its conditional expectation',()=>{
  const trial=coin.problems.find(p=>p.id==='diluted-excess');
  for(let i=0;i<512;i++){
    const step=instantiate(trial,'watch'+i);
    const [,heads,first,next]=step.body.match(/heads \*\*(\d+) times in its first (\d+) flips.*?\*\*(\d+) more/).map(Number);
    assert.ok(heads<=first);
    assert.ok(grade(step,{},((heads+next/2)/(first+next)).toFixed(3)).ok);
    assert.ok(!grade(step,{},.5).ok);
  }
});

test('the density trial infers unit area without inferring dispersion from a peak',()=>{
  const options=continuous.problems.find(p=>p.id==='tall-density').step.options;
  assert.match(options.find(o=>o.correct).text,/total area must still be 1/);
  assert.match(options.at(-1).why,/cannot determine variability/);
});

test('Driftwood mechanisms rule out empty and impossible pools and incomplete alarm counts',()=>{
  const lamp=puzzles['base-rate-basilisk'];
  assert.match(lamp.read([10,11,0]),/cannot take/);
  assert.match(lamp.read([0,0,0]),/undefined/);
  assert.match(lamp.read([20,18,49]),/18\/67/);
  assert.match(puzzles['noise-gremlin'].read(Array(16).fill(2)),/No patterns/);
  const hydra=puzzles['forking-paths-hydra'];
  for(let n=1;n<=25;n++) if(n!==20) assert.match(hydra.read([n,0,0,1]),/Draft/);
  assert.ok(Math.abs(alarmMass(20)[2]-(1-.95**20-20*.05*.95**19))<1e-12);
  assert.match(hydra.read([20,0,0,1]),/0\.2642/);
});

test('both guardian denominators and all sixteen initial field prompts',()=>{
  const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12);
  close(guardians.foundations[0][1],3/(3+1));
  close(guardians.foundations[1][1],(.9*.05)/(.9*.05+.1*.8));
  const keys=[[3/5,4/25,7/12,2/5],[6,5,9/5,4],[2/7,7,5/7,5/7],[.4,.025,.19,6/8]];
  keys.forEach((group,boss)=>group.forEach((x,i)=>close(fieldProblem('foundations',boss,i)[1],x)));
});
