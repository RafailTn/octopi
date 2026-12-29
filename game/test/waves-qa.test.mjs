import test from 'node:test';
import assert from 'node:assert/strict';
import { loadLesson } from '../../app/runtime/lessons.js';
import { studyRecord,prepareStudy } from '../lib/campaign-study.js';

// Check the meaning of the two demonstrations independently of their labels.
// Different valid slider settings need not illustrate the intended comparison.
async function readings(island,id) {
  const loaded=await loadLesson(island,id);
  const {spec,positions}=prepareStudy(studyRecord(id,island),loaded);
  return {ctx:loaded.ctx,positions,values:positions.map(pos=>spec.def.derive(spec.params,structuredClone(pos)))};
}

test('the Academy changes coordinates while preserving the physical target',async()=>{
  const {ctx,positions,values}=await readings('maths','mm06-linear-maps');
  assert.notDeepEqual(positions[0].w,positions[1].w);
  assert.notDeepEqual(positions[0].matrix,positions[1].matrix);
  for(const v of values) assert.deepEqual(v.images.w,ctx.xT);
});

test('exchanging lens order keeps the incident beam fixed and applies the named products',async()=>{
  const {ctx,positions,values}=await readings('maths','mm02-matrices');
  assert.deepEqual(positions[0].w,positions[1].w);
  const apply=(m,v)=>m.map(row=>row[0]*v[0]+row[1]*v[1]);
  const beam=positions[0].w;
  assert.deepEqual(values[0].images.w,apply(ctx.F,apply(ctx.G,beam)));
  assert.deepEqual(values[1].images.w,apply(ctx.G,apply(ctx.F,beam)));
  assert.notDeepEqual(values[0].images.w,values[1].images.w);
});

test('the first globe toss is already evidence, and the ninth restores the original six water landings',async()=>{
  const {values}=await readings('modelling','m03-globe');
  assert.deepEqual(values.map(v=>[v.w,v.l]),[[1,0],[6,3]]);
});
