import test from 'node:test';
import assert from 'node:assert/strict';
import { tracks, unitEntries } from '../../content/course.js';
import { cases } from '../../content/investigations.js';
import { buildings, buildingFor } from '../lib/buildings.js';
import { floor, roomLayout } from '../lib/interior.js';
import { residents } from '../lib/remnants.js';
import { islandInput } from '../lib/world-data.js';
import { generate, blockedFn, distances, around, settleResidents, roomAt, tileAt, TILE } from '../lib/worldgen.js';

const maps = tracks.map(t=>generate(...islandInput(t,{tracks,unitEntries,cases})));
const doors = map => [...map.objects.filter(o=>o.kind==='building'), ...map.props.filter(o=>o.buildingId)];
const resident = door => door.buildingId ?? door.id;

test('every room has a continuous walk from the entrance to its resident and worktable',()=>{
  for(const {id,name} of buildings) for(const done of id==='clerk' ? [{},{'plans/outside':'pavement'}] : [{}]) {
    const {person,station,tables,blocked}=roomLayout(id,done);
    const reach=distances(floor,blocked,[{x:7,y:9}]);
    const accessible=(x,y)=>!blocked(x,y) && reach[y*floor.width+x]>=0;
    assert.ok(accessible(7,8) && accessible(7,9),name);
    assert.ok(blocked(person.x,person.y),name);
    assert.ok(around(person.x,person.y).some(p=>accessible(p.x,p.y)),name);
    assert.ok(accessible(station.x,station.y+1),name);
    for (const t of tables) for (const dx of t.tea?[0]:[-1,0,1]) assert.ok(blocked(t.x+dx,t.y),name);
    if(id==='clerk') assert.equal(tables.length,done['plans/outside'] ? 2 : 1);
    for(let y=0;y<floor.height;y++) for(let x=0;x<floor.width;x++)
      assert.ok(blocked(x,y) || accessible(x,y),name+' has an isolated floor tile at '+x+','+y);
  }
});

test('seven reused landmarks and thirteen new facades house exactly twenty of the original 48 residents',()=>{
  assert.equal(buildings.length,20);
  assert.equal(buildings.filter(b=>b.existing).length,7);
  assert.deepEqual(buildings.filter(b=>!b.existing).map(b=>b.cell).sort((a,b)=>a-b),
    Array.from({length:13},(_,i)=>i));
  const cast=[];
  for(const map of maps) {
    const entrances=doors(map);
    assert.equal(entrances.length,5,map.track);
    for(const door of entrances) {
      const id=resident(door), b=buildingFor(id), person=residents.find(p=>p.id===id);
      assert.equal(b.existing,!!door.landmark,b.name);
      assert.deepEqual([b.island,b.key],[person.island,person.room],b.name);
      const room=roomAt(map,door.x,door.y);
      assert.deepEqual([map.track,room.key,room.index],[b.island,b.key,door.room],b.name);
      if(!b.existing) {
        assert.equal(door.unit,room.unit);
        for(const hall of map.objects.filter(o=>o.kind==='monster'))
          assert.ok(Math.abs(door.x-hall.x)>=5 || Math.abs(door.y-hall.y)>=6,b.name+' overlaps '+hall.title+' sign');
        assert.ok(map.structures.some(s=>s.x===door.x+.5 && s.y===door.y+.86 && s.size===door.size),b.name);
      }
      cast.push(id);
    }
    cast.push(...settleResidents(map,residents,null).map(p=>p.id));
  }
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
      const id=resident(door);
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
