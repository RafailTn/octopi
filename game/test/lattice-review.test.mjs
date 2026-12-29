import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { configure, loadLesson } from '../../app/runtime/lessons.js';
import { findLesson } from '../../content/course.js';
import { plates } from '../lib/campaign-plates.js';
import { prepareStudy, studyRecord } from '../lib/campaign-study.js';
import { present } from '../lib/records.js';
import { latticeReading } from '../lib/lattice-exhibits.js';
import { guardians } from '../lib/riddles.js';
import { puzzles, beam } from '../lib/puzzles.js';

const shelf=async id=>{
  const loaded=await loadLesson(findLesson(id).track,id);
  const record=studyRecord(id,'maths');
  return {record,...prepareStudy(record,loaded)};
};

test('all Academy comparisons retain the source teaching sequence, assessments and engine',async()=>{
  configure({fetchJson:async path=>JSON.parse(await readFile(new URL('../../content/'+path,import.meta.url)))});
  const audit=await readFile(new URL('../docs/review-maths.md',import.meta.url),'utf8');
  const keys=Object.keys(plates).filter(k=>k.startsWith('maths/'));
  assert.equal(keys.length,48);
  for (const key of keys) {
    const id=key.split('/')[1];
    assert.ok(audit.includes('| '+id+' |'),id);
    const {lesson}=await loadLesson(findLesson(id).track,id);
    const field=present(lesson,'maths');
    assert.equal(field.steps.length,lesson.steps.length);
    assert.deepEqual([...new Set(field.steps.map(step=>step.phase))],['hook','explore','name','example','practice','transfer','recap']);
    assert.ok(field.steps.slice(0,2).some(s=>s.kind==='predict'),id);
    assert.ok(field.steps.some(s=>s.phase==='practice'&&!s.support),id);
    assert.ok(field.steps.some(s=>s.kind==='recall') && field.steps.at(-1).kind==='recap',id);
    for(const [i,s] of field.steps.entries()) {
      for(const field of ['phase','kind','answer','solution','done','support','check'])
        assert.equal(s[field],lesson.steps[i][field],id+' '+i+' '+field);
      assert.equal(s.hints?.length,lesson.steps[i].hints?.length,id+' '+i+' hint count');
    }
  }
});

test('the Academy prior and posterior draw the same number of lines and both uncertainty bands',async()=>{
  const {positions,spec}=await shelf('mm38-bayesian-linear-regression');
  assert.deepEqual(positions.map(s=>s.n),[0,8]);
  for(const s of positions) {
    const {curves}=spec.params.view(s);
    assert.equal(curves.filter(c=>c.band).length,2);
    assert.equal(curves.filter(c=>c.color===3).length,8);
  }
});

test('the hinge uses a range of subgradients only exactly at the corner, independent of drag tolerance',async()=>{
  const {spec}=await shelf('mm39-svm-numerical');
  for(const [t,value] of [[.98,'-1'],[1,'any value from -1 to 0'],[1.02,'0']]) {
    const {readout,out}=spec.params.view({t});
    assert.ok(readout.includes('**'+value+'**'),readout);
    assert.equal(out.atCorner,true);
  }
  assert.equal(spec.params.view({t:1.1}).out.atCorner,false);
});

test('the compressed axis of the sky exhibit is the actual leading PC, with paired marks collapsed',()=>{
  const chart=i=>latticeReading('maths/7',i).pairs;
  const rows=chart(0).flatMap(({x,north,south})=>[[x,north],[x,south]]);
  const sum=f=>rows.reduce((a,[x,y])=>a+f(x,y),0);
  const x0=sum(x=>x)/rows.length, y0=sum((x,y)=>y)/rows.length;
  assert.equal(sum((x,y)=>(x-x0)*(y-y0)),0);
  assert.ok(sum(x=>(x-x0)**2)>sum((x,y)=>(y-y0)**2));
  assert.ok(chart(1).every(row=>row.north===row.south && row.south===y0));
  assert.deepEqual(chart(0),chart(2));
});

test('the four optical chambers and ten guardians use independent mathematical checks',()=>{
  assert.deepEqual(beam(2,1),[8,6]);
  assert.deepEqual(beam(1,2),[5,6]);
  for(let x=-5;x<=5;x++)for(let y=-5;y<=5;y++)
    assert.equal(puzzles['singular-shade'].solved([x,y]),x===1&&y===2);
  for(const [i,[x,y]] of [[1,0],[1,1],[-1,1],[0,1]].entries())
    assert.equal(puzzles['saddle-wyvern'].solved([2,6,8,i]),x*x+6*x*y+4*y*y<0);
  for(let i=0;i<8;i++){
    const slots=Array(8).fill(1);
    slots[i]=2;
    assert.ok(puzzles['dimension-leviathan'].solved([...slots,7]));
    assert.ok(!puzzles['dimension-leviathan'].solved([...slots,8]));
  }
  assert.match(guardians.maths[7][0],/2 × 2/);
  const values=[3-2,2**2+(-1)**2,Math.sqrt((25-Math.sqrt(25**2-4*12**2))/2),
    (4*3+1*4)/5,4*4+9+4*(-.5*2*3),20/72,(2+2*5)/(1+4+3),(5+3)/10,
    (.2*6)/(.2*6+.8),2/Math.hypot(3,4)];
  for(const [i,value] of values.entries())assert.ok(Math.abs(value-guardians.maths[i][1])<1e-10);
});
