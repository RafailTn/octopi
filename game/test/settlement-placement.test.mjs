import test from 'node:test';
import assert from 'node:assert/strict';
import { tracks, unitEntries } from '../../content/course.js';
import { cases } from '../../content/investigations.js';
import { residents } from '../lib/remnants.js';
import { islandInput } from '../lib/world-data.js';
import { blockedFn, distances, footprintsOverlap, generate, roomAt, settleResidents, TILE } from '../lib/worldgen.js';

const maps = tracks.map(t=>generate(...islandInput(t,{tracks,unitEntries,cases})));
const doors = map => [...map.objects.filter(o=>o.kind==='building'), ...map.props.filter(o=>o.buildingId)];
const facade = (map,door) => map.structures.find(s=>s.x===door.x+.5 && s.y===door.y+.86);
const slots = map => [map.harbourSlot,...map.objects.filter(o=>o.slot).map(o=>o.slot)];

// Before the village layout changes (ec18b5b). Each row records a boss,
// room, guardian tier, door coordinates and the three rows around the door.
// The eight approaches must stay open, with the original ground underfoot.
const ground = {[TILE.GRASS]:'.', [TILE.FLOWER]:'*', [TILE.SAND]:'s'};
const sites = {
  foundations: [
    ['noise-gremlin','x0',-1,22,11,'sss/*#./*..'],
    ['outlier','x1',0,13,51,'.../.#s/ss.'],
    ['base-rate-basilisk','x2',1,69,23,'.**/.#s/ss*'],
    ['forking-paths-hydra','1',1,82,51,'.../.#s/sss'],
  ],
  maths: [
    ['commutator-imp','0',0,40,24,'.../.#./...'],
    ['singular-shade','3',3,99,50,'.**/.#./...'],
    ['saddle-wyvern','6',6,33,50,'.../.#./...'],
    ['dimension-leviathan','x0',9,118,69,'.../.#./...'],
  ],
  modelling: [
    ['flat-prior-phantom','0',0,52,24,'*../.#./...'],
    ['overdispersion-ogre','x0',1,121,26,'.../.#./...'],
    ['divergence-djinn','4',4,37,39,'..*/.#./...'],
    ['overfit-kraken','7',7,80,65,'.../.#./...'],
  ],
  causal: [
    ['confounder','x0',0,70,73,'sss/.#s/.ss'],
    ['mediator-mimic','1',1,35,58,'s.s/s#s/sss'],
    ['collider-golem','3',3,69,13,'s.s/.#s/..s'],
    ['simpsons-chimera','4',4,69,60,'.ss/s#s/sss'],
  ],
};

test('all 16 boss facades keep their sites, dimensions and unobstructed approaches',()=>{
  for (const map of maps) {
    const blocked=blockedFn(map,[...slots(map),...settleResidents(map,residents,null)]);
    const actual=map.objects.filter(o=>o.kind==='monster').map(door=>{
      const {id,x,y,unit}=door;
      const room=roomAt(map,x,y);
      assert.equal(unit,room.unit,id);
      assert.equal(facade(map,door)?.size,3.85,id);
      const rows=[y-1,y,y+1].map(j=>[x-1,x,x+1].map(i=>
        blocked(i,j) ? '#' : ground[map.tiles[j][i]] ?? '?').join(''));
      return [id,room.key,unit,x,y,rows.join('/')];
    });
    assert.deepEqual(actual,sites[map.track],map.track);
  }
});

test('civilian roofs clear the keepers, field desks and reserved review slots',()=>{
  for (const map of maps) {
    const desks=map.objects.filter(o=>o.kind==='keeper' || o.kind==='scout');
    const people=[...desks.map(p=>({...p,size:1.2})),...slots(map).map(p=>({...p,size:1}))];
    for (const door of doors(map)) {
      const roof=facade(map,door);
      assert.ok(roof,door.buildingId ?? door.id);
      for (const {x,y,size} of people)
        assert.ok(!footprintsOverlap(roof,{x:x+.5,y:y+.86,size}),
          (door.buildingId ?? door.id)+' covers a post at '+[x,y]);
    }
  }
});

test('street approaches stay visible past each civilian roof',()=>{
  for(const map of maps) for(const door of doors(map)) {
    // A wing may edge over a flagstone, but a three-tile stretch of
    // street must not disappear behind the same roof.
    for(let x=door.x-1;x<=door.x+1;x++) {
      let run=0;
      for(let y=door.y-3;y<=door.y;y++) {
        run=[TILE.PATH,TILE.FLOOR].includes(map.tiles[y][x]) ? run+1 : 0;
        assert.ok(run<3,(door.buildingId ?? door.id)+' hides the street at '+[x,y]);
      }
    }
  }
});

test('each newly open doorway has room for the traveller and a companion on either side',()=>{
  for (const map of maps) for (const {unit} of map.districts) {
    const opening=doors(map).filter(o=>Math.max(0,map.rooms[o.room].unit)===unit);
    if (!opening.length) continue;
    const gates=map.districts.filter(d=>d.unit>unit).flatMap(d=>d.gate);
    const locals=settleResidents(map,residents,null,4,i=>i<=unit);
    const blocked=blockedFn(map,[...gates,...locals,...slots(map)]);
    const reach=distances(map,blocked,[map.spawn]);
    for (const door of opening) {
      const roof=facade(map,door);
      for (const dx of [-1,0,1]) {
        const x=door.x+dx, y=door.y+1;
        const where=(door.buildingId ?? door.id)+' at '+[x,y];
        assert.equal(roomAt(map,x,y),map.rooms[door.room],where);
        assert.ok(reach[y*map.width+x]>=0,where);
        const traveller={x:x+.5,y:y+.86,size:1.48};
        assert.ok(!map.structures.some(s=>s!==roof && footprintsOverlap(s,traveller)),where);
      }
    }
  }
});
