import test from 'node:test';
import assert from 'node:assert/strict';
import { tracks, unitEntries } from '../../content/course.js';
import { cases } from '../../content/investigations.js';
import { residents } from '../lib/remnants.js';
import { islandInput } from '../lib/world-data.js';
import { blockedFn, generate, footprintsOverlap, settleResidents, TILE as T } from '../lib/worldgen.js';
import { noise, sceneryLayout } from '../lib/scenery-layout.js';
import { palette } from '../lib/night.js';
import { rasterGround } from '../lib/terrain.js';

const islands = tracks.map(t=>generate(...islandInput(t,{tracks,unitEntries,cases})));

test('each island uses its six local plants and keeps mature trees at full size', () => {
  const row={coast:0,alpine:1,tropic:2,arid:3};
  for (const map of islands) {
    const layout=wins=>sceneryLayout(map,settleResidents(map,residents,null,wins));
    const first=layout(0), later=layout(4), cells=new Set();
    const biome=row[map.climate];
    for (const [y,line] of map.tiles.entries()) for (const [x,t] of line.entries()) {
      const p=first[y][x];
      assert.equal(!!p?.plant,t===T.TREE);
      if (!p?.plant) continue;
      const {plant}=p;
      assert.equal(p.size,plant.size,plant.name+' at '+[x,y]);
      assert.deepEqual(later[y][x].plant,plant);
      cells.add((plant.sheet ?? 'flora')+'/'+plant.cell);
    }
    const expected=Array.from({length:6},(_,i)=>'flora/'+(biome*6+i));
    expected.push('places/'+(8+biome));
    if (map.climate==='tropic') expected.push('relics/2');
    assert.deepEqual(cells,new Set(expected),map.track);
  }
});

test('every district has tall canopy without crowding other crowns or local landmarks', () => {
  for (const map of islands) {
    const rows=sceneryLayout(map,settleResidents(map,residents,null));
    const groves=new Set();
    for (const p of rows.flat()) {
      if (!p.plant) continue;
      const x=Math.floor(p.x), y=Math.floor(p.y);
      const where=map.track+' '+p.plant.name+' at '+[x,y];
      assert.ok(!map.occupiedArt.some(s=>footprintsOverlap(p,s)),where);
      if (p.size<2.4) continue;
      groves.add(map.region[y][x]);
      for (let j=y-3;j<=y+3;j++) for (let i=x-3;i<=x+3;i++) {
        if ((x===i && y===j) || (x-i)**2+(y-j)**2>10) continue;
        assert.notEqual(rows[j]?.[i]?.plant,p.plant,where);
      }
    }
    for (const room of map.rooms) if (room.kind==='district')
      assert.ok(groves.has(room.index),map.track+' '+room.key);
  }
});

test('large plants clear reserved review slots and the open verges used for encounters', () => {
  for (const map of islands) {
    const locals=settleResidents(map,residents,null);
    const rows=sceneryLayout(map,locals), blocked=blockedFn(map,locals);
    function checkSpot({x,y}) {
      const actor={x:x+.5,y:y+.86,size:1};
      for (let j=y-1;j<=y+3;j++) for (let i=x-2;i<=x+2;i++) {
        const p=rows[j]?.[i];
        if (p?.plant) assert.ok(!footprintsOverlap(p,actor),map.track+' at '+[x,y]);
      }
    }
    checkSpot(map.harbourSlot);
    for (const o of map.objects) if (o.slot) checkSpot(o.slot);
    // Test the whole pool of clear 3×3 verges before a save picks a watcher.
    for (let y=1;y<map.height-2;y++) for (let x=1;x<map.width-1;x++) {
      if ([-1,0,1].some(dx=>map.tiles[y+2][x+dx]===T.TREE ||
        [-1,0,1].some(dy=>blocked(x+dx,y+dy) || map.tiles[y+dy][x+dx]===T.REED))) continue;
      checkSpot({x,y});
    }
  }
});

test('every tree, crag, reed and ridge stone fits its neighbours and leaves a walking lane', () => {
  for (const map of islands) for (const wins of [0,4]) {
    const locals=settleResidents(map,residents,null,wins);
    const rows=sceneryLayout(map,locals);
    const seen=[];
    for (const [y,row] of map.tiles.entries()) for (const [x,t] of row.entries()) {
      const p=rows[y][x], where=map.track+' '+[x,y];
      assert.equal(!!p,[T.TREE,T.ROCK,T.REED,T.WALL].includes(t),where);
      if (!p) continue;
      assert.ok(p.size>=(t===T.REED ? .35 : .6),where);
      assert.equal(Math.floor(p.x),x,where);
      assert.equal(Math.floor(p.y),y,where);
      assert.ok(!seen.some(q=>footprintsOverlap(p,q)),where);
      seen.push(p);
      for (let j=y-Math.ceil(p.size);j<=y;j++) for (let i=x-2;i<=x+2;i++) {
        if ([T.PATH,T.FLOOR,T.PLANK].includes(map.tiles[j]?.[i]))
          assert.ok(!footprintsOverlap(p,{x:i+.5,y:j+.9,size:.8}),where);
      }
    }
    for (const o of locals) {
      const actor={x:o.x+.5,y:o.y+.86,size:o.id==='fern' ? .81 : 1.28};
      assert.ok(!seen.some(p=>footprintsOverlap(p,actor)),o.id);
      if (!o.station && o.id!=='fen') continue;
      const side=o.cell%2 ? 1 : -1;
      const bench={x:actor.x+(o.id==='fen' ? -.70 : side*.56),y:o.y+.81,size:o.id==='fen' ? .96 : .78};
      assert.ok(!seen.some(p=>footprintsOverlap(p,bench)),o.id);
    }
  }
});

test('the painted shoreline stays clear of scenery contact points', () => {
  // Render the actual beach and pond contours with light land and dark water.
  const layers=[250,250,250,0,0].map(v=>new Uint8ClampedArray(192*192*4).fill(v));
  const pixels=new Uint8ClampedArray(32*32*4);
  for (const map of islands) {
    const col={...palette(map.climate),wave:'#000000',waveHi:'#000000',shallow:'#000000'};
    for (const p of sceneryLayout(map).flat()) {
      const x=Math.floor(p.x), y=Math.floor(p.y);
      if (!map.tiles.slice(y-1,y+2).some(row=>row.slice(x-1,x+2)
        .some(t=>[T.WATER,T.SHALLOW,T.PLANK].includes(t)))) continue;
      pixels.fill(0);
      rasterGround(map,col,x,y,1,noise,layers,pixels);
      for (const offset of [-.12,0,.12]) {
        const i=Math.floor((p.y-y)*32)*32+Math.floor((p.x-x+offset)*32);
        assert.ok(pixels[4*i]>135,map.track+' at '+[x,y]);
      }
    }
  }
});
