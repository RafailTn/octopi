import assert from 'node:assert/strict';
import * as B from '../lib/battle.js';
import { bossArea } from '../lib/clearance.js';

// Satisfy the local requirements for tests of independent mechanics such as
// puzzle persistence, visits and overflow. Each post also banks one answer.
export function clearTerritory(b, island) {
  const f = b.foes[island], area = bossArea(island, f.monster);
  for (const id of area.lessons) B.creditCommission(b, island, id);
  for (const {id} of area.posts) {
    if (!f.field.cleared.includes(id))
      assert.ok(B.attemptField(b, island, f.monster, f.field.attempt, id, true), id);
  }
}
