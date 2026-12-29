import test from 'node:test';
import assert from 'node:assert/strict';
import { tracks, unitEntries } from '../../content/course.js';
import { cases } from '../../content/investigations.js';
import { residents } from '../lib/remnants.js';
import { islandInput } from '../lib/world-data.js';
import { around, blockedFn, distances, encounterSpot, footprintsOverlap, generate,
  settleResidents, TILE } from '../lib/worldgen.js';

const islands = tracks.map(t=>generate(...islandInput(t,{tracks,unitEntries,cases})));

test('trees leave lanes visible and scenery clears the final keeper plots and field desks', () => {
  const extents = {[TILE.TREE]:2.5,[TILE.ROCK]:1.4,[TILE.REED]:1.35,[TILE.WALL]:.96};
  for (const map of islands) {
    const people = map.objects.filter(o=>o.kind==='keeper' || o.kind==='scout')
      .map(o=>({x:o.x+.5,y:o.y+.86,size:1.2}));
    for (const [y,row] of map.tiles.entries()) for (const [x,t] of row.entries()) {
      if (!extents[t]) continue;
      const location = map.track+' '+[x,y];
      if (t===TILE.TREE)
        assert.ok(![TILE.PATH,TILE.FLOOR,TILE.PLANK].includes(map.tiles[y-1][x]),location);
      const plant = {x:x+.5,y:y+1,size:extents[t]};
      assert.ok(!people.some(p=>footprintsOverlap(p,plant)),location);
    }
  }
});

test('resident workbenches stay dry and encounter grass stays clear of people', () => {
  for (const map of islands) {
    for (const wins of [0,4]) {
      const actors = settleResidents(map,residents,null,wins);
      for (const o of actors) {
        assert.notEqual(map.tiles[o.y-1][o.x],TILE.REED,o.id);
        if (o.station) {
          const x = o.x+(o.cell%2 ? 1 : -1);
          assert.ok(![TILE.REED,TILE.SHALLOW,TILE.WATER].includes(map.tiles[o.y][x]),o.id);
        }
      }
      const anchor = map.objects.find(o=>o.kind==='keeper');
      const p = encounterSpot(map,anchor,actors,null,true);
      assert.ok(p,map.track);
      for (let x=p.x-1;x<=p.x+1;x++) {
        assert.notEqual(map.tiles[p.y+2][x],TILE.TREE);
        for (let y=p.y-1;y<=p.y+1;y++) assert.notEqual(map.tiles[y][x],TILE.REED);
      }
    }
  }
});

test('the Gauge House still has room when a saved traveller occupies a resident clearing', () => {
  const map = islands.find(m=>m.track==='modelling');
  const locals = settleResidents(map,residents,null);
  const house = locals.filter(o=>map.rooms[o.room].key==='x0');
  assert.ok(house.length);
  for (const saved of house) {
    const actors = settleResidents(map,residents,saved);
    assert.equal(actors.length,locals.length);
    assert.ok(!actors.some(o=>o.x===saved.x && o.y===saved.y));
    const reach = distances(map,blockedFn(map,actors),[map.spawn]);
    for (const o of [...actors,...map.objects])
      assert.ok(around(o.x,o.y).some(p=>reach[p.y*map.width+p.x]>=0),o.id || o.kind);
  }
});
