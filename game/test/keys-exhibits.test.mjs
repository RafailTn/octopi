import test from 'node:test';
import assert from 'node:assert/strict';
import { readExhibit } from '../lib/keys-exhibits.js';

test('the treated records in either ward represent five under reciprocal weighting',()=>{
  for (const [stop,k] of [1,4].entries()) {
    const reading=readExhibit('causal/3',stop);
    assert.ok(reading.includes('share '+k+'/5'));
    assert.ok(reading.includes('5/'+k+' = '+(5/k)));
    assert.match(reading,/represent[s]? five/);
  }
});

test('each court stop distinguishes the available record from the missing comparison',()=>{
  for (const [id,last] of [
    ['foundations/1',/unknown delay/i],
    ['causal/0',/Observing quiet/],
    ['causal/1',/only a strike/],
    ['causal/2',/no untreated/],
    ['causal/4',/further assumptions/]
  ]) {
    const readings=[0,1,2].map(n=>readExhibit(id,n));
    assert.equal(new Set(readings).size,3);
    assert.match(readings[2],last);
  }
});
