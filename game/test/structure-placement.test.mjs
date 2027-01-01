import test from 'node:test';
import assert from 'node:assert/strict';
import { tracks, unitEntries } from '../../content/course.js';
import { cases } from '../../content/investigations.js';
import { islandInput } from '../lib/world-data.js';
import { generate, footprintsOverlap, walkable, TILE } from '../lib/worldgen.js';
import { districtLandmark } from '../lib/landmarks.js';
import { landmarkArt } from '../lib/landmark-art.js';
import { FACADE_SIZE, LANDMARKS, LAMPS, lampOpacity, landmarkSize } from '../lib/props.js';
import { berth } from '../lib/berth.js';
import { skiffBerth } from '../lib/driftwood-watch.js';

const maps=tracks.map(t=>generate(...islandInput(t,{tracks,unitEntries,cases})));

test('the customs stones stand on grass east of the Strand square, clear of the paths',()=>{
  const map=maps.find(m=>m.track==='foundations');
  const room=map.rooms.find(r=>r.key==='0');
  const stones=map.props.find(p=>p.landmark && p.room===room.index);
  const {facade,display}=stones;
  assert.ok(facade.x-facade.size/2>room.centre.x+2);
  assert.equal(map.tiles[room.centre.y-1][room.centre.x+1],TILE.PATH);
  for(const {x,y,size} of [facade,display]){
    for(let i=Math.floor(x-size/2);i<x+size/2;i++)
      for(let j=Math.floor(y-size);j<y;j++)
        assert.equal(map.tiles[j][i],TILE.GRASS,'customs plot at '+[i,j]);
  }
});

test('road lamps avoid the entire guardian, including the row behind the head',()=>{
  for(const map of maps)for(const p of map.props.filter(p=>p.lamp)){
    const lamp={x:p.x+.5,y:p.y+.95,size:LAMPS[p.kind][2]};
    for(const o of map.objects.filter(o=>o.kind==='guardian')){
      assert.ok(!footprintsOverlap(lamp,{x:o.x+.5,y:o.y+.86,size:1.6}), map.track+' '+o.unit);
    }
  }
});

test('trees, reeds and crags leave the full structure and roadside sprites clear',()=>{
  const sizes={[TILE.TREE]:2.5,[TILE.ROCK]:1.4,[TILE.REED]:1.35};
  const small={sign:1.05,pool:1.85,find:.85,guardian:1.6};
  for(const map of maps){
    const protectedArt=[...map.structures,
      ...map.props.filter(p=>p.lamp).map(p=>({x:p.x+.5,y:p.y+.95,size:LAMPS[p.kind][2]})),
      ...map.objects.filter(o=>small[o.kind]).map(o=>({x:o.x+.5,y:o.y+.86,size:small[o.kind]}))];
    for(const [y,row] of map.tiles.entries())for(const [x,t] of row.entries()){
      if(t===TILE.WALL)assert.ok(!walkable(map,x,y),'ridge gap at '+[x,y]);
      const size=sizes[t];
      if(!size)continue;
      const scenery={x:x+.5,y:y+1,size};
      assert.ok(!protectedArt.some(s=>footprintsOverlap(s,scenery)),map.track+' at '+[x,y]);
    }
  }
});

test('pond edges stay clear of all foundations and freestanding quest rewards',()=>{
  for(const map of maps)for(const s of map.structures){
    for(let x=Math.floor(s.x-s.size/2);x<s.x+s.size/2;x++){
      assert.notEqual(map.tiles[Math.floor(s.y)][x],TILE.SHALLOW,map.track+' at '+[x,s.y]);
    }
  }
  const locations=[];
  for(const map of maps)for(const p of map.props.filter(p=>p.display)){
    const key=map.rooms[p.room].key;
    locations.push(map.track+'/'+key);
    const d=p.display, size=landmarkSize(p.kind,districtLandmark(map.track,key));
    assert.ok(map.structures.includes(d));
    assert.ok(d.x-d.size/2>p.x+.5+size/2);
    for(let x=Math.floor(d.x-d.size/2);x<=Math.floor(d.x+d.size/2);x++){
      const ground=map.tiles[Math.floor(d.y)][x];
      assert.ok([TILE.GRASS,TILE.FLOWER,TILE.PATH,TILE.FLOOR,TILE.SAND].includes(ground),map.track+'/'+key);
    }
  }
  assert.equal(locations.length,12);
});

test('both outer wings of all 16 boss doors stand on dry ground clear of crags',()=>{
  const radius=Math.ceil((FACADE_SIZE-1)/2);
  for(const map of maps)for(const door of map.objects.filter(o=>o.kind==='monster')){
    for(let x=door.x-radius;x<=door.x+radius;x++){
      for(let y=door.y-1;y<=door.y;y++){
        assert.ok([TILE.GRASS,TILE.SAND,TILE.PATH,TILE.FLOOR,TILE.REED,TILE.FLOWER].includes(map.tiles[y][x]), door.id);
      }
      assert.notEqual(map.tiles[door.y+1][x],TILE.ROCK,door.id);
    }
  }
});

test('all four ferries and the restored skiff keep sails, hull and reflection over water',()=>{
  for(const map of maps){
    const ferry=berth(map.objects.find(o=>o.kind==='dock'),map.spawn);
    for(const boat of [ferry,skiffBerth(map)?.boat].filter(Boolean)){
      const {x,y,size}=boat;
      for(let i=Math.floor(x-size/2);i<=Math.floor(x+size/2);i++)
        for(let j=Math.floor(y-size*.91-.04);j<=Math.floor(y+size*11/65+.04);j++)
          assert.equal(map.tiles[j]?.[i],TILE.WATER,map.track+' '+i+','+j);
    }
  }
});

// Record the actual drawing commands rather than comparing artwork ids.
// Reject additional scenery even when it fits inside the same canvas.
test('25 district tableaux and 16 chamber entrances are distinct, bounded and cached',()=>{
  const ownerDocument={createElement(){
    const layers=[];
    const canvas={layers};
    function record(source,x,y,w,h){
      assert.ok(x>=0 && y>=0 && x+w<=canvas.width && y+h<=canvas.height,JSON.stringify([source,x,y,w,h]));
      layers.push([source,x,y,w,h]);
    }
    const ctx={drawImage:(s,...rect)=>record(s.name,...rect),fillRect(...rect){record(this.fillStyle,...rect);}};
    // Sample a gold detail, cool stone and a transparent pixel.
    ctx.getImageData=()=>({data:new Uint8ClampedArray([220,162,71,255, 54,60,78,255, 201,150,60,0])});
    ctx.putImageData=({data})=>{
      assert.deepEqual([...data.slice(3)],[255, 54,60,78,255, 201,150,60,0]);
      canvas.trim=[...data.slice(0,3)];
    };
    canvas.getContext=()=>ctx;
    return canvas;
  }};
  const art={};
  for(const [sheet,n] of Object.entries({keepers:16,places:16,structures:6,traces:16,relics:8,strongholds:4})){
    art[sheet]=Array.from({length:n},(_,i)=>({name:sheet+i,ownerDocument,width:192}));
  }
  const signatures=new Set();
  function inspect(base,key,hall=false){
    const rendered=landmarkArt(art,base,key,hall);
    assert.equal(rendered,landmarkArt(art,base,key,hall));
    if(rendered!==base){
      const images=rendered.layers.filter(([name])=>!name.startsWith('#'));
      assert.ok(images.length<=1,'stacked scenery at '+key);
      if(images.length)assert.equal(images[0][0],base.name,key);
    }
    if(hall && rendered!==base){
      assert.deepEqual(rendered.layers,[[base.name,0,0,base.width,base.width]],'foreground prop on '+key);
      assert.ok(rendered.trim,key);
      assert.notDeepEqual(rendered.trim,[220,162,71],key);
    }
    const signature=JSON.stringify([rendered.layers||base.name,rendered.trim]);
    assert.ok(!signatures.has(signature),key);
    signatures.add(signature);
    for(const [name] of rendered.layers||[])assert.notEqual(name,'relics0','wreck on land at '+key);
  }
  for(const [i,map] of maps.entries()){
    for(const p of map.props.filter(p=>p.landmark)){
      const site=districtLandmark(map.track,map.rooms[p.room].key);
      const [sheet,cell]=site?.sprite??LANDMARKS[p.kind];
      if(site)inspect(art[sheet][cell],site.design);
      else assert.equal(landmarkArt(art,art[sheet][cell]),art[sheet][cell]);
      const size=landmarkSize(p.kind,site);
      assert.ok(map.structures.some(s=>s.x===p.x+.5 && s.y===p.y+.86 && s.size===size),site?.name??p.kind);
    }
    for(const o of map.objects.filter(o=>o.kind==='monster'))inspect(art.strongholds[i],map.track+'/'+o.index,true);
  }
  assert.equal(signatures.size,41);
});

test('lit and unlit roadside posts clear the traveller at every approach',()=>{
  for(const kind of Object.keys(LAMPS)){
    const post={x:7,y:8,kind};
    for(const lit of [false,true]){
      const normal=lampOpacity(post,8.5,7.88,lit);
      assert.equal(normal,lit?1:.55);
      assert.ok(lampOpacity(post,7.5,7.88,lit)<normal*.25);
      assert.equal(lampOpacity(post,7.5,6.88,lit),normal);
      assert.equal(lampOpacity(post,7.5,9.88,lit),normal);
    }
  }
});
