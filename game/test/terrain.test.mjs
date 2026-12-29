import test from 'node:test';
import assert from 'node:assert/strict';
import { palette, harbourView, vista } from '../lib/night.js';
import { groundCover } from '../lib/undergrowth.js';
import { readFileSync } from 'node:fs';
import { rasterGround } from '../lib/terrain.js';
import { TILE as T } from '../lib/worldgen.js';

const layers=[25,210,90,120,40].map(value=>new Uint8ClampedArray(192*192*4).fill(value));
const noise=(x,y,k)=>((Math.imul(x,9973)^Math.imul(y,65521)^Math.imul(k,1237))&255)/256;
function paint(map,x,y,size) {
  const pixels=new Uint8ClampedArray(size*size*32*32*4);
  rasterGround(map,palette(map.climate),x,y,size,noise,layers,pixels);
  return pixels;
}

test('terrain keeps the same material, surf and grain across every cache boundary',()=>{
  const material=[T.GRASS,T.SAND,T.PATH,T.SHALLOW,T.WATER,T.PLANK,T.FLOOR,T.ROCK];
  const tiles=Array.from({length:12},(_,y)=>Array.from({length:12},(_,x)=>material[(x*3+y*5)%8]));
  for(const climate of ['coast','alpine','tropic','arid']){
    const map={tiles,climate,spawn:{face:[0,-1]}};
    const together=paint(map,0,0,12);
    for(const x of [0,6]) for(const y of [0,6]) {
      const chunk=paint(map,x,y,6);
      for(let row=0;row<192;row++){
        const start=((32*y+row)*384+32*x)*4;
        assert.deepEqual(chunk.subarray(row*768,(row+1)*768),together.subarray(start,start+768));
      }
    }
  }
});

test('the beach has a varied transition band while tile centres retain their identity',()=>{
  const map={tiles:Array.from({length:4},()=>[T.GRASS,T.GRASS,T.SAND,T.SAND]),climate:'coast',spawn:{face:[0,-1]}};
  const pixels=paint(map,0,0,4);
  const shore=new Set();
  for(let y=16;y<112;y++) {
    const red=x=>pixels[(128*y+x)*4];
    assert.ok(red(48)<50 && red(80)>185);
    const band=Array.from({length:32},(_,i)=>red(48+i));
    assert.ok(band.filter(v=>v>55 && v<180).length>=2);
    shore.add(band.findIndex(v=>v>120));
  }
  assert.ok(shore.size>=4);
});

test('the horizon remains visible through open water above the jetty',()=>{
  const map={tiles:Array.from({length:4},()=>Array(4).fill(T.WATER)),climate:'coast',spawn:{y:3,face:[0,1]}};
  const pixels=paint(map,0,0,4);
  assert.equal(pixels[(128*63+10)*4+3],0);
  assert.equal(pixels[(128*64+10)*4+3],255);
});

test('each harbour uses its own 3:1 panorama and encounter grass',()=>{
  const sheets=new Set(), plants=new Set();
  for(const climate of ['coast','alpine','tropic','arid']){
    const src=harbourView(climate);
    const png=readFileSync(new URL(src.replace('/octopi/game/','../'),import.meta.url));
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[660,220]);
    sheets.add(png.toString('base64'));
    for(let i=0;i<3;i++){
      const {tones,pixels}=groundCover(climate,i);
      assert.ok(pixels.every(code=>code<=tones.length));
      assert.ok(pixels.filter(Boolean).length>100);
      plants.add(pixels.join(''));
    }
  }
  assert.equal(sheets.size,4);
  assert.equal(plants.size,12);
});

test('the jetty ends in the sea at every zoom, including narrow windows',()=>{
  for(const t of [34,58,77,84]){
    const calls=[];
    const g={drawImage(...args){calls.push(args)},createLinearGradient:()=>({addColorStop(){}}),fillRect(){}};
    const map={spawn:{face:[0,1],y:6},climate:'alpine'};
    vista(g,{height:220,width:660},1152,640,0,0,t,map);
    const [,sea]=calls;
    assert.ok(sea[6] < (map.spawn.y-2)*t);
    assert.equal(sea[6]+sea[8],(map.spawn.y-1)*t);
  }
});
