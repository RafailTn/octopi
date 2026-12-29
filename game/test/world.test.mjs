import test from 'node:test';
import assert from 'node:assert/strict';
import { tracks, unitEntries } from '../../content/course.js';
import { cases } from '../../content/investigations.js';
import { footprintsOverlap, generate, findPath, blockedFn, walkable, around, roomAt, TILE } from '../lib/worldgen.js';
import { fresh, view, ROSTERS } from '../lib/battle.js';
import { islandInput } from '../lib/world-data.js';
import { hitsGate } from '../lib/gatehouse.js';
import { LANDMARKS, LAMPS } from '../lib/props.js';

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

test('a district, and every district after it, can only be entered through gates', () => {
  // as in the game: when a district is barred so is every later one, and their gates are all shut
  for (const m of maps) for (const d of m.districts.slice(1)) {
    const shut = m.districts.filter(q => q.unit >= d.unit).flatMap(q => q.gate);
    const blocked = blockedFn(m, shut);
    const inside = m.objects.filter(o => (o.unit ?? m.rooms[o.room]?.unit ?? -1) >= d.unit);
    assert.ok(inside.length > 0);
    for (const o of inside) {
      const near = new Set(around(o.x, o.y).map(p => `${p.x},${p.y}`));
      assert.equal(findPath(m, m.spawn, (x, y) => near.has(`${x},${y}`), blocked), null, `${m.track}: ${o.kind} ${o.id ?? o.unit} reachable past closed gates`);
    }
    // and everything before it still is
    const before = m.objects.filter(o => o.kind === 'keeper' && o.unit < d.unit);
    for (const o of before) {
      const near = new Set(around(o.x, o.y).map(p => `${p.x},${p.y}`));
      assert.ok(findPath(m, m.spawn, (x, y) => near.has(`${x},${y}`), blocked), `${m.track}: ${o.id} cut off by a later district's gates`);
    }
  }
});

test('every district has a gate, shortcuts are gates of the later district, and gates are walkable', () => {
  for (const m of maps) for (const d of m.districts) {
    assert.ok(d.gate.some(g => !g.shortcut), `${m.track}: district ${d.unit} has no main gate`);
    for (const g of d.gate) assert.ok(walkable(m, g.x, g.y));
  }
  assert.ok(maps.some(m => m.districts.some(d => d.gate.some(g => g.shortcut))), 'some island has a shortcut');
});

test('roads loop: most districts with four or more lessons have two ways through', () => {
  // closing any single road tile of the way from the entrance leaves the guardian reachable
  let looped = 0, tried = 0;
  for (const m of maps) for (const d of m.districts) {
    const keepers = m.objects.filter(o => o.kind === 'keeper' && o.unit === d.unit);
    if (keepers.length < 4 || d.unit === m.districts.length - 1) continue;
    tried++;
    const g = m.objects.find(o => o.kind === 'guardian' && o.unit === d.unit), near = new Set(around(g.x, g.y).map(p => `${p.x},${p.y}`));
    const goal = (x, y) => near.has(`${x},${y}`), from = d.gate.find(q => !q.shortcut);
    const way = findPath(m, from, goal, blockedFn(m));
    const mid = way[Math.floor(way.length / 2)];
    if (findPath(m, from, goal, blockedFn(m, [mid]))) looped++;
  }
  assert.ok(looped >= tried * 0.8, `${looped} of ${tried}`);
});

test('places to find and fieldwork sites stand in the room the layout names, and mobs have room beside every keeper', () => {
  for (const m of maps) {
    for (const o of m.objects.filter(q => q.kind === 'find' || q.kind === 'site')) assert.equal(roomAt(m, o.x, o.y), m.rooms[o.room]);
    for (const k of m.objects.filter(q => q.kind === 'keeper')) {
      assert.equal(Math.abs(k.slot.x - k.x), 1); assert.equal(k.slot.y, k.y);
      assert.equal(Math.max(0,roomAt(m, k.x, k.y).unit), k.unit);
    }
  }
  const ids = maps.flatMap(m => m.objects.filter(o => o.kind === 'find').map(o => o.id));
  assert.equal(new Set(ids).size, ids.length, 'each find is placed once');
});

test('a track with no layout, or more units than its layout, is still laid out whole', () => {
  const t = { id: 'unknown', units: Array.from({ length: 4 }, (_, i) => ({ title: `U${i}`, entries: [{ id: `a${i}` }, { id: `b${i}` }] })) };
  const m = generate(t);
  assert.equal(m.objects.filter(o => o.kind === 'keeper').length, 8);
  const f = tracks[0], more = { id: f.id, units: [...islandInput(f, { tracks, unitEntries, cases })[0].units, { title: 'Extra', entries: [{ id: 'zz' }] }] };
  assert.ok(generate(more).objects.some(o => o.id === 'zz'));
});

test('every island has a climate of its own', async () => {
  const { THEMES, LAYOUTS } = await import('../lib/islands.js');
  const climates = Object.values(LAYOUTS).map(L => THEMES[L.theme].climate);
  assert.ok(climates.every(Boolean));
  assert.equal(new Set(climates).size, climates.length);
});

test('gate art spans the blocked tiles and leaves the approaches clear', () => {
  for (const map of maps) for (const { gate } of map.districts) {
    for (const [i, g] of gate.entries()) {
      if (g.part) continue;
      assert.equal(g.span, g.shortcut ? 1 : 2);
      for (let k = 0; k < g.span; k++) {
        const x = g.x + (g.vertical ? 0 : k), y = g.y + (g.vertical ? k : 0);
        assert.deepEqual([gate[i+k].x, gate[i+k].y], [x, y]);
        assert.ok(hitsGate(g, x+.5, y+.5));
      }
      if (g.vertical) {
        assert.ok(!hitsGate(g, g.x-.5, g.y+.5));
        assert.ok(!hitsGate(g, g.x+1.5, g.y+.5));
      } else {
        assert.ok(!hitsGate(g, g.x+.5, g.y+1.5));
      }
    }
  }
});

test('every island landmark and road light has a sprite on a night sheet', () => {
  const cells = { places: 16, keepers: 16, structures: 6 };
  for (const map of maps) for (const p of map.props) {
    const [sheet, cell, size] = (p.landmark ? LANDMARKS : LAMPS)[p.kind] ?? [];
    assert.ok(cell >= 0 && cell < cells[sheet] && size > 0, map.track + ' ' + p.kind);
  }
});

test('every boss has a distinct permanent door beyond the landing, including later laps', () => {
  const battle = fresh('2026-01-01');
  for (const map of maps) {
    const doors = map.objects.filter(o=>o.kind==='monster');
    assert.deepEqual(doors.map(o=>o.id), ROSTERS[map.track].map(b=>b.id));
    assert.equal(new Set(doors.map(o=>o.key)).size,4);
    assert.equal(new Set(doors.map(o=>o.title)).size,4);
    for (const door of doors) {
      const room=roomAt(map,door.x,door.y);
      assert.equal(room.key,door.key);
      assert.notEqual(room.kind,'harbour');
      assert.ok(Math.hypot(map.spawn.x-door.x,map.spawn.y-door.y)>12);
      if (!door.index) assert.ok(room.unit<=0);
      for (const lap of [0,1]) {
        battle.foes[map.track].monster=door.index+lap*doors.length;
        const v=view(battle,'2026-01-01',map.track);
        assert.equal(v.hall,door.title);
        assert.equal(v.monsterId,door.id);
      }
    }
  }
});

test('each district keeps a guide on the road and most keepers are off the road', () => {
  for (const map of maps) {
    const keepers=map.objects.filter(o=>o.kind==='keeper');
    const onRoad=keepers.filter(o=>around(o.x,o.y).some(p=>[TILE.PATH,TILE.FLOOR].includes(map.tiles[p.y][p.x])));
    assert.ok(onRoad.length<keepers.length/2);
    for (const district of map.districts) {
      assert.ok(onRoad.some(k=>roomAt(map,k.x,k.y).index===district.room));
    }
    assert.ok(keepers.some(k=>roomAt(map,k.x,k.y).kind!=='district'));
  }
});

import { berth, aboard } from '../lib/berth.js';
test('each ferry floats clear of the pier, with its boarding point reachable from land',()=>{
  for(const map of maps){
    const dock=map.objects.find(o=>o.kind==='dock');
    const boat=berth(dock,map.spawn);
    assert.ok(boat.size>=4);
    assert.ok(boat.x+boat.size/2<dock.x);
    assert.equal(map.tiles[dock.y][dock.x],TILE.PLANK);
    for(let i=-2;i<=2;i++){
      const x=boat.x+i*.66;
      assert.equal(map.tiles[Math.floor(boat.y)][Math.floor(x)],TILE.WATER,map.track);
      assert.ok(aboard(boat,x,boat.y-.4));
    }
    assert.ok(!aboard(boat,map.spawn.x+.5,map.spawn.y+.5));
    const {x,y}=map.lodge;
    for(const offset of [-1.5,-.5,.5,1.5]){
      assert.notEqual(map.tiles[Math.floor(y)][Math.floor(x+offset)],TILE.WATER,map.track);
    }
    assert.ok(findPath(map,map.spawn,(x,y)=>Math.abs(x-dock.x)+Math.abs(y-dock.y)===1,blockedFn(map,[])));
  }
});

import {wrecksFor} from '../lib/wrecks.js';
import {districtLandmark} from '../lib/landmarks.js';
test('the four wrecks sit in deep water, clear of the shore and crossings',()=>{
  for(const map of maps){
    const wrecks=wrecksFor(map);
    assert.equal(wrecks.length,map.track==='foundations'?4:0);
    for(const room of map.rooms) assert.notDeepEqual(districtLandmark(map.track,room.key)?.sprite,['relics',0]);
    for(const {x,y,size,exposed} of wrecks){
      assert.ok(size>5 && exposed<.9);
      for(let j=Math.floor(y-size*exposed);j<=Math.floor(y+.8);j++)
        for(let i=Math.floor(x-size/2);i<=Math.floor(x+size/2);i++)
          assert.equal(map.tiles[j][i],TILE.WATER);
    }
  }
});

test('buildings, gates, instruments and road lights have separate visible footprints',()=>{
  for(const map of maps) {
    const boxes=[...map.structures,
      ...map.props.filter(p=>p.lamp).map(p=>({x:p.x+.5,y:p.y+.95,size:LAMPS[p.kind][2]})),
      ...map.objects.filter(o=>['sign','pool','scout','find'].includes(o.kind))
        .map(o=>({x:o.x+.5,y:o.y+.86,size:({pool:1.85,sign:1.05,scout:1.2,find:.85})[o.kind]}))];
    for(const [i,a] of boxes.entries()) for(const b of boxes.slice(0,i)){
      assert.ok(!footprintsOverlap(a,b),map.track+' '+JSON.stringify([a,b]));
    }
  }
});
