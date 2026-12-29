import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectionReading, stampRelease } from '../lib/customs-lamp.js';
import { puzzles, initialBoard } from '../lib/puzzles.js';

const id='base-rate-basilisk';
test('the lamp can gather both flag sources without changing the saved dials',()=>{
  const solved=Object.freeze([20,18,49]);
  assert.equal(puzzles[id].solved(solved),true);
  const view=inspectionReading(solved);
  assert.equal(view.sources,'18 of 20 marked · 49 of 980 unmarked');
  assert.equal(view.flags,67);
  assert.match(view.tray,/18\/67/);
  assert.equal(puzzles[id].solved([20,18,50]),false);
});

test('zero or impossible flag selections never infer a share',()=>{
  assert.match(inspectionReading(initialBoard(id)).tray,/No flags/);
  for(const n of [0,10,20,90]) {
    const over=inspectionReading([n,n+1,100]);
    assert.equal(over.valid,false);
    assert.doesNotMatch(over.tray,/share|%|NaN|Infinity|\//);
  }
  assert.match(inspectionReading([0,0,50]).tray,/0\/50/);
  assert.match(inspectionReading([100,100,0]).tray,/100\/100/);
});

test('the catalogue fragment does not invent an appeal',()=>{
  assert.match(stampRelease(false),/specimen/);
  assert.doesNotMatch(stampRelease(false),/Sella|maker|boots/);
  assert.match(stampRelease(true),/Sella.*maker/);
  for(const heard of [true,false]) assert.match(stampRelease(heard),/Saltstone Customs → The second stamp/);
});
