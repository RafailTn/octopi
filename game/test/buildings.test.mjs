import test from 'node:test';
import assert from 'node:assert/strict';
import { tracks, unitEntries } from '../../content/course.js';
import { cases } from '../../content/investigations.js';
import { buildings, buildingFor, facadeSprite } from '../lib/buildings.js';
import { floor, roomLayout } from '../lib/interior.js';
import { residents } from '../lib/remnants.js';
import { islandInput } from '../lib/world-data.js';
import { generate, blockedFn, distances, around, settleResidents, roomAt, tileAt, TILE } from '../lib/worldgen.js';

const maps = tracks.map(t=>generate(...islandInput(t,{tracks,unitEntries,cases})));
const doors = map => [...map.objects.filter(o=>o.kind==='building'), ...map.props.filter(o=>o.buildingId)];
const buildingId = door => door.buildingId ?? door.id;

test('all interiors have a walkable route to the host and worktable before and after each change',()=>{
  for(const {id,name,exhibit,interior} of buildings) for(const changed of id==='clerk'||exhibit ? [false,true] : [false]) {
    const done=changed && id==='clerk' ? {'plans/outside':'pavement'} : {};
    const {person,station,tables,blocked}=roomLayout(id,done,!exhibit||changed);
    const reach=distances(floor,blocked,[{x:7,y:9}]);
    const accessible=(x,y)=>!blocked(x,y) && reach[y*floor.width+x]>=0;
    assert.ok(accessible(7,8) && accessible(7,9),name);
    assert.equal(!!person,!exhibit||changed,name);
    if(person) {
      assert.ok(blocked(person.x,person.y),name);
      assert.ok(around(person.x,person.y).some(p=>accessible(p.x,p.y)),name);
    } else {
      assert.ok(accessible(interior.left ? 5 : 9,interior.row),name+' has an invisible host');
    }
    assert.ok(accessible(station.x,station.y+1),name);
    for (const t of tables) for (const dx of t.tea?[0]:[-1,0,1]) assert.ok(blocked(t.x+dx,t.y),name);
    if(id==='clerk') assert.equal(tables.length,done['plans/outside'] ? 2 : 1);
    for(let y=0;y<floor.height;y++) for(let x=0;x<floor.width;x++)
      assert.ok(blocked(x,y) || accessible(x,y),name+' has an isolated floor tile at '+x+','+y);
  }
});

test('every region has a civilian or boss door, with at most one civilian building per region',()=>{
  const expected={foundations:5,maths:10,modelling:9,causal:5};
  assert.equal(maps.reduce((n,map)=>n+map.rooms.length,0),35);
  for(const map of maps) {
    const entrances=doors(map);
    assert.equal(entrances.length,expected[map.track],map.track);
    const regions=new Set(entrances.map(o=>roomAt(map,o.x,o.y).key));
    assert.equal(regions.size,entrances.length,map.track+' has two civilian doors in a region');
    for(const o of map.objects.filter(o=>o.kind==='monster')) regions.add(roomAt(map,o.x,o.y).key);
    for(const r of map.rooms) assert.ok(regions.has(r.key),map.track+'/'+r.key+' has no door');
  }
});

test('new facades use the nine annex cells without sampling spare cells on the original sheet',()=>{
  const art={
    exteriors:['net','post','bottle','widow','apprentice','neris','cartographer','prism',
      'mould','nurse','scribe','village','rain'],
    annexes:['astronomer','miner','pilgrim','pockets','snow','name','bellpress','archive','casting'],
  };
  for(const b of buildings.filter(b=>!b.existing)) assert.equal(facadeSprite(art,b.id),b.id,b.name);
});

test('seven reused landmarks and 22 new facades start with 26 hosts and three self-guided exhibits',()=>{
  assert.equal(buildings.length,29);
  assert.equal(new Set(buildings.map(b=>b.id)).size,buildings.length);
  assert.equal(buildings.filter(b=>b.existing).length,7);
  assert.deepEqual(buildings.filter(b=>!b.existing).map(b=>b.cell).sort((a,b)=>a-b),
    Array.from({length:22},(_,i)=>i));
  assert.deepEqual(buildings.filter(b=>b.exhibit).map(b=>b.id).sort(),['archive','bellpress','casting']);
  assert.deepEqual(maps.flatMap(doors).map(buildingId).sort(),buildings.map(b=>b.id).sort());
  const cast=[];
  for(const map of maps) {
    for(const door of doors(map)) {
      const id=buildingId(door), b=buildingFor(id), person=residents.find(p=>p.id===id);
      assert.equal(b.existing,!!door.landmark,b.name);
      assert.equal(!!person,!b.exhibit,b.name);
      if(person) {
        assert.deepEqual([b.island,b.key],[person.island,person.room],b.name);
        cast.push(id);
      }
      const room=roomAt(map,door.x,door.y);
      assert.deepEqual([map.track,room.key,room.index],[b.island,b.key,door.room],b.name);
      for(const hall of map.objects.filter(o=>o.kind==='monster'))
        assert.ok(Math.abs(door.x-hall.x)>=5 || Math.abs(door.y-hall.y)>=6,b.name+' overlaps '+hall.title+' sign');
      if(!b.existing) {
        assert.equal(door.unit,room.unit);
        assert.ok(map.structures.some(s=>s.x===door.x+.5 && s.y===door.y+.86 && s.size===door.size),b.name);
      }
    }
    cast.push(...settleResidents(map,residents,null).map(p=>p.id));
  }
  assert.equal(cast.length,48);
  assert.deepEqual(cast.sort(),residents.map(p=>p.id).sort());
});

for(const map of maps) test(map.track+' doors stay on their original side of each gate and have a dry return tile',()=>{
  const entrances=doors(map);
  for(let last=0;last<map.districts.length;last++) {
    const gates=map.districts.filter(d=>d.unit>last).flatMap(d=>d.gate);
    const actors=settleResidents(map,residents,null,4,i=>i<=last);
    const blocked=blockedFn(map,[...gates,...actors]);
    const reach=distances(map,blocked,[map.spawn]);
    for(const door of entrances) {
      const id=buildingId(door);
      const open=map.rooms[door.room].unit<=last;
      assert.ok(blocked(door.x,door.y),id);
      const adjacent=around(door.x,door.y).filter(p=>reach[p.y*map.width+p.x]>=0);
      assert.equal(adjacent.length>0,open,id+' through district '+last);
      if(!open) continue;
      // Old saves may put the player on the newly occupied tile. The first
      // adjacent fallback in the world must remain in this room, at the door.
      assert.deepEqual(adjacent[0],{x:door.x,y:door.y+1},id);
      assert.equal(roomAt(map,door.x,door.y+1),map.rooms[door.room],id);
      assert.ok(![TILE.SHALLOW,TILE.REED].includes(tileAt(map,door.x,door.y+1)),id);
    }
  }
});
