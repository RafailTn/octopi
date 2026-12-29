import test from 'node:test';
import assert from 'node:assert/strict';
import { latticeExhibit,latticeReading } from '../lib/lattice-exhibits.js';
import { reports } from '../lib/district-report.js';

const read=(i,n)=>latticeReading('maths/'+i,n);

test('the ten Academy instruments follow the district cards and leave other islands to their own desks',()=>{
  const keys=Object.keys(reports).filter(k=>k.startsWith('maths/'));
  assert.equal(keys.length,10);
  for(const key of keys) {
    const rest=latticeReading(key,0),moved=latticeReading(key,1);
    assert.ok(rest.text && moved.text);
    assert.notEqual(rest.text,moved.text);
    assert.deepEqual(rest,latticeReading(key,0));
  }
  for(const key of ['foundations/0','modelling/1','causal/0','maths/10','constructor'])
    assert.equal(latticeExhibit(key),null);
});

test('optics, a Euclidean rail and the loss of depth use their original coordinates',()=>{
  assert.deepEqual(read(0,2).first,[2,0]);
  assert.deepEqual(read(0,2).last,[0,2]);
  assert.deepEqual(read(0,4).last,[0,1]);
  assert.equal(read(1,0).distance,5);
  for(let n=0;n<=6;n+=.25)assert.equal(read(1,n).distance===4,n===3);
  assert.deepEqual([1,2,3].map(n=>{const {x,y}=read(2,n);return [x,y];}),[[1,0],[0,1],[0,0]]);
});

test('one dial at a time, nonlinear paired needles and constrained costs',()=>{
  assert.deepEqual([1,2,3,4].map(n=>read(3,n).delta),[3,-3,-4,4]);
  for(let n=1;n<=3;n++)assert.equal(read(4,-n).square,read(4,n).square);
  assert.notEqual(read(4,0).square,read(4,1).square);
  for(let x=0;x<=4;x+=.25)assert.equal(read(5,x).cost,(6-x)**2);
  assert.equal(read(5,4).cost,4);
});

test('holdout comparison, omitted chart direction, mixture ratio and nearest margins',()=>{
  assert.match(read(6,1).text,/simpler ruler has lower/);
  assert.deepEqual([0,1,2].map(n=>read(7,n).flat),[false,true,false]);
  assert.match(read(8,1).text,/3\/4/);
  assert.deepEqual([0,1].map(n=>read(9,n).margin),[1,3]);
});
