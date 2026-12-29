// Exhaust the integer detents, independently comparing accepted positions
// to the fixtures used for the browser route. Answers stay out of the report.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { puzzles, validBoard } from '../lib/puzzles.js';
import { ROSTER } from '../lib/battle.js';

const answers = JSON.parse(readFileSync(new URL('../test/boards.json',import.meta.url)));
let total = 0;
for (const {id,island,name} of ROSTER) {
  const {controls,solved} = puzzles[id];
  const board = controls.map(c => c.min);
  const expected = new Set([answers[id].join(',')]);
  // One arbitrary sighting represents the linear constraint. All eight
  // placements have the same mathematical meaning.
  if (id === 'dimension-leviathan') for (let i=0;i<8;i++) {
    const alternate = answers[id].slice();
    [alternate[i],alternate[0]] = [alternate[0],alternate[i]];
    expected.add(alternate.join(','));
  }
  for (const [i,c] of controls.entries()) {
    for (const bad of [NaN,null,c.min-1,c.max+1,c.min+c.step/2]) {
      const trial = board.slice();
      trial[i] = bad;
      assert.equal(validBoard(id,trial),false,id);
    }
  }
  let visited=0, accepted=0;
  function walk(i) {
    if (i===controls.length) {
      visited++;
      if (solved(board)) {
        accepted++;
        assert.ok(validBoard(id,board) && expected.delete(board.join(',')),id+' unexpected solution');
      }
      return;
    }
    const {min,max,step} = controls[i];
    for (let x=min;x<=max;x+=step) { board[i]=x; walk(i+1); }
  }
  walk(0);
  assert.equal(expected.size,0,id+' missing solution');
  total+=visited;
  console.log([island,name,visited,accepted].join(' | '));
}
console.log('Total boards',total);
