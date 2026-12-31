import test from 'node:test';
import assert from 'node:assert/strict';
import { tracks, unitEntries } from '../../content/course.js';
import { cases } from '../../content/investigations.js';
import { islandInput } from '../lib/world-data.js';
import { residents } from '../lib/remnants.js';
import { blockedFn, findPath, generate, settleResidents, TILE } from '../lib/worldgen.js';
import { makeApproachPlanner, connectBuildingApproaches } from '../lib/building-approaches.js';
import { THEMES } from '../lib/islands.js';
import { buildings } from '../lib/buildings.js';

test('all front steps have a paved walk to their own square, even with review slots filled',()=>{
  let count=0;
  for(const track of tracks) {
    const map=generate(...islandInput(track,{tracks,unitEntries,cases}));
    const surface=TILE[THEMES[map.theme].road];
    const slots=map.objects.filter(o=>o.slot).map(o=>o.slot);
    const blocked=blockedFn(map,[...slots,map.harbourSlot,...settleResidents(map,residents,null)]);
    for(const door of [...map.objects.filter(o=>o.kind==='building'),...map.props.filter(o=>o.buildingId)]) {
      const step={x:door.x,y:door.y+1}, id=door.buildingId ?? door.id;
      const square=map.rooms[door.room].centre;
      const offRoad=(x,y)=>blocked(x,y) || map.region[y][x]!==door.room || map.tiles[y][x]!==surface;
      assert.ok(!offRoad(step.x,step.y),id+' doorstep');
      assert.ok(findPath(map,step,(x,y)=>x===square.x && y===square.y,offRoad),id+' approach');
      count++;
    }
  }
  assert.equal(count,buildings.length);
});

test('a spur bypasses reserved ground and connects past isolated paving without filling a pond',()=>{
  const width=13, height=10;
  const matrix=t=>Array.from({length:height},()=>Array(width).fill(t));
  const door={kind:'building',x:5,y:3};
  const keeper={kind:'keeper',x:6,y:6,slot:{x:5,y:6}};
  const map={width,height,theme:'lattice',region:matrix(0),tiles:matrix(TILE.GRASS),
    rooms:[{centre:{x:5,y:7}}],objects:[door,keeper],props:[],structures:[],districts:[],
    spawn:{x:0,y:0},harbourSlot:{x:1,y:0}};
  map.tiles[7].fill(TILE.FLOOR);
  map.tiles[5][5]=TILE.FLOOR;
  map.tiles[4][4]=TILE.SHALLOW;
  const before=structuredClone(map.tiles);
  const plan=makeApproachPlanner(map)(door);
  assert.deepEqual(map.tiles,before);
  assert.deepEqual(plan,[{x:5,y:4},{x:4,y:5},{x:4,y:6}]);
  connectBuildingApproaches(map);
  for(const p of plan) before[p.y][p.x]=TILE.FLOOR;
  assert.deepEqual(map.tiles,before);
  assert.deepEqual(makeApproachPlanner(map)(door),[]);
});
