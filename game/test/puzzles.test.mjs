import { clearTerritory } from './clear-territory.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { puzzles, initialBoard, validBoard } from '../lib/puzzles.js';
import * as B from '../lib/battle.js';

const answers=JSON.parse(readFileSync(new URL('./boards.json',import.meta.url)));
const day='2026-01-01';

for (const {id,island} of B.ROSTER) test(id+' has a playable, resumable machine',()=>{
  const puzzle=puzzles[id], solution=answers[id], start=initialBoard(id);
  assert.ok(puzzle.line && puzzle.hint && puzzle.task && puzzle.result);
  assert.ok(validBoard(id,start) && validBoard(id,solution));
  assert.ok(!puzzle.solved(start) && puzzle.solved(solution));
  const b=B.fresh(day), f=b.foes[island];
  const index=f.monster=B.ROSTERS[island].findIndex(m=>m.id===id);
  assert.equal(B.setPuzzle(b,island,index,start),false);
  f.solved=B.monsterAt(island,index).required;
  f.visits=['a','b'];
  assert.equal(B.setPuzzle(b,island,index,start),false);
  clearTerritory(b,island);
  assert.equal(B.completePuzzle(b,island,index),false);
  for (const [i,c] of puzzle.controls.entries()) {
    for(let n=c.min;n<=c.max;n+=c.step) {
      const trial=solution.slice();
      trial[i]=n;
      assert.doesNotMatch(puzzle.read(trial),/NaN|undefined|Infinity/);
      assert.equal(puzzle.solved(trial),n===solution[i],c.label+' '+n);
    }
  }
  assert.ok(B.setPuzzle(b,island,index,start));
  assert.equal(B.completePuzzle(b,island,index),false);
  assert.ok(B.setPuzzle(b,island,index,solution));
  const copy=B.normalise(JSON.parse(JSON.stringify(b)),day);
  assert.deepEqual(B.view(copy,day,island).puzzle,solution);
  assert.ok(B.completePuzzle(copy,island,index));
  assert.equal(B.view(copy,day,island).puzzle,null);
  assert.equal(B.completePuzzle(copy,island,index),false);
  assert.equal(copy.defeated,1);
});

test('one board per island, independent across islands and safe across laps',()=>{
  const b=B.fresh(day);
  for (const i of B.ISLAND_IDS) {
    const f=b.foes[i];
    f.solved=f.legacyCredit=300;
    clearTerritory(b,i);
    assert.ok(B.setPuzzle(b,i,0,answers[B.monsterAt(i,0).id]));
    assert.equal(B.setPuzzle(b,i,1,answers[B.monsterAt(i,1).id]),false);
    assert.equal(B.setPuzzle(b,i,0,[999]),false);
  }
  const i='foundations', stale=b.foes[i].puzzle;
  for(let n=0;n<4;n++) {
    clearTerritory(b,i);
    assert.ok(B.setPuzzle(b,i,n,answers[B.monsterAt(i,n).id]));
    assert.ok(B.completePuzzle(b,i,n));
  }
  b.foes[i].puzzle=stale;
  const copy=B.normalise(b,day);
  assert.equal(B.view(copy,day,i).puzzle,null);
  assert.equal(B.completePuzzle(copy,i,4),false);
  assert.ok(B.completePuzzle(copy,'maths',0));
});
