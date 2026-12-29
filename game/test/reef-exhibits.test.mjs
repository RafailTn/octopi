import test from 'node:test';
import assert from 'node:assert/strict';
import { kilnLoad,priorWeight,reefExhibit } from '../lib/reef-exhibits.js';

test('Reef kiln keeps every impossible crack outside its twelve-vessel tray',()=>{
  for(let n=0;n<=14;n++){
    const {cracked,intact,excess}=kilnLoad(n);
    assert.equal(cracked+intact,12);
    assert.equal(cracked+excess,n);
    assert.equal(!!excess,n>12);
    assert.ok(cracked>=0 && intact>=0 && excess>=0);
  }
  assert.deepEqual(kilnLoad(13),{cracked:12,intact:0,excess:1});
});

test('the practice loom reproduces the posterior mean without fabricating a village observation',()=>{
  for(let k=1;k<=40;k++){
    assert.ok(priorWeight(k,4)>priorWeight(k,400));
    for(const n of [4,400]){
      const weight=priorWeight(k,n);
      assert.ok(weight>0 && weight<1);
      const alpha=k/4;
      for(const successes of [0,n/2,n]){
        const mixed=weight*alpha/k+(1-weight)*successes/n;
        assert.ok(Math.abs((alpha+successes)/(k+n)-mixed)<1e-12);
      }
    }
  }
});

test('a foreign or missing district gets no Reef exhibit',()=>{
  for(const key of ['maths/2','modelling/8','foundations/1','causal/0','constructor',null])assert.equal(reefExhibit(key),null);
});
