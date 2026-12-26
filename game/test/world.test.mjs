import test from 'node:test';
import assert from 'node:assert/strict';
import { tracks, unitEntries } from '../../content/course.js';
import { cases } from '../../content/investigations.js';
import { generate, findPath, blockedFn, walkable, around, TILE } from '../lib/worldgen.js';
import { islandInput } from '../lib/world-data.js';

const maps = tracks.map(t => generate(...islandInput(t, { tracks, unitEntries, cases })));

test('the same course gives the same map', () => {
  const again = tracks.map(t => generate(...islandInput(t, { tracks, unitEntries, cases })));
  assert.equal(JSON.stringify(again), JSON.stringify(maps));
});

test('every lesson, checkpoint and investigation is placed', () => {
  for (const [i, t] of tracks.entries()) {
    const m = maps[i];
    t.units.forEach((u, ui) => {
      for (const e of unitEntries(t, u).filter(Boolean)) assert.ok(m.objects.some(o => o.kind === 'keeper' && o.id === e.id && o.unit === ui), `${t.id}: keeper of ${e.id}`);
      assert.ok(m.objects.some(o => o.kind === 'guardian' && o.unit === ui), `${t.id}: guardian ${ui}`);
    });
  }
  const placed = maps.flatMap(m => m.objects.filter(o => o.kind === 'case').map(o => o.id));
  assert.deepEqual(placed.sort(), Object.keys(cases).sort());
});

test('everything can be reached from the spawn point, even with every slot taken', () => {
  for (const m of maps) {
    assert.ok(walkable(m, m.spawn.x, m.spawn.y));
    const slots = m.objects.filter(o => o.slot).map(o => o.slot);
    for (const s of slots) assert.ok(walkable(m, s.x, s.y), 'slot on a walkable tile');
    const blocked = blockedFn(m, [...slots, m.harbourSlot]);
    for (const o of [...m.objects, ...slots.map(s => ({ ...s, kind: 'slot' })), { ...m.harbourSlot, kind: 'slot' }]) {
      const near = new Set(around(o.x, o.y).map(p => `${p.x},${p.y}`));
      const path = findPath(m, m.spawn, (x, y) => near.has(`${x},${y}`), blocked);
      assert.ok(path, `${m.track}: cannot reach ${o.kind} ${o.id ?? o.unit ?? ''} at ${o.x},${o.y}`);
    }
  }
});

test('objects stand on land and never on top of each other', () => {
  for (const m of maps) {
    const seen = new Set();
    for (const o of m.objects) {
      const k = `${o.x},${o.y}`;
      assert.ok(!seen.has(k), `${m.track}: two objects at ${k}`);
      seen.add(k);
      if (o.kind !== 'dock') assert.notEqual(m.tiles[o.y][o.x], TILE.WATER);
    }
  }
});

test('a path steps one tile at a time and avoids blocked tiles', () => {
  const m = maps[0], blocked = blockedFn(m);
  const g = m.objects.find(o => o.kind === 'guardian');
  const path = findPath(m, m.spawn, (x, y) => x === g.x - 1 && y === g.y, blocked);
  let at = m.spawn;
  for (const p of path) {
    assert.equal(Math.abs(p.x - at.x) + Math.abs(p.y - at.y), 1);
    assert.ok(!blocked(p.x, p.y));
    at = p;
  }
});

test('a district can only be entered through its gate', () => {
  for (const m of maps) for (const d of m.districts.slice(1)) {
    const blocked = blockedFn(m, d.gate);
    const inside = m.objects.filter(o => o.unit === d.unit && o.kind === 'keeper');
    for (const o of inside) {
      const near = new Set(around(o.x, o.y).map(p => `${p.x},${p.y}`));
      assert.equal(findPath(m, m.spawn, (x, y) => near.has(`${x},${y}`), blocked), null, `${m.track}: ${o.id} reachable past a closed gate`);
    }
  }
});
