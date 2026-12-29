import test from 'node:test';
import assert from 'node:assert/strict';
import { tracks, unitEntries } from '../../content/course.js';
import { cases } from '../../content/investigations.js';
import { islandInput } from '../lib/world-data.js';
import { generate, TILE as T } from '../lib/worldgen.js';
import { THEMES } from '../lib/islands.js';
import { treeCell } from '../lib/night.js';
import { groundTile } from '../lib/terrain.js';
import { groundCover } from '../lib/undergrowth.js';
import { engraveGround } from '../lib/engrave.js';

test('the terrain layer leaves tree, rock and reed shadows to the scenery sprites', () => {
  const map={width:3,height:1,tiles:[[T.TREE,T.ROCK,T.REED]]};
  const g={
    translate() {}, fillRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {},
    quadraticCurveTo() {}, save() {}, restore() {}, clip() {},
    ellipse() { assert.fail('an oval was baked into the ground'); },
  };
  engraveGround(map,32,{},()=>({getContext:()=>g}));
});

test('the entire mangrove canopy stays together, with no pixels repeated on other trees', () => {
  const row = new Array(384);
  const sheet = {ownerDocument:{createElement:()=>({getContext:()=>context})}};
  const context = {fillRect() {}, drawImage(image,x,y,w,h,dx,dy,dw,dh) {
    assert.deepEqual([image,y,h,dy,dw,dh],[sheet,192,96,0,w,96]);
    for (let i=x; i<x+w; i++) {
      assert.equal(row[i],undefined,'duplicate column '+i);
      row[i]=dx+i-x;
    }
  }};
  for (let i=0; i<4; i++) {
    const tree = treeCell(sheet,i);
    assert.equal(tree.height,96);
    assert.equal(tree.width,i===2 ? 102 : 96);
  }
  // The actual crown starts on the last column of the spruce cell and
  // ends five columns into the palm cell. All other columns stay in place.
  for (let x=0; x<384; x++) assert.equal(row[x],x>=191 && x<293 ? x-191 : x%96);
});

test('beach boulders retain sand while inland ridge stones retain their soil', () => {
  let beach=0, ridge=0;
  for (const track of tracks) {
    const map=generate(...islandInput(track,{tracks,unitEntries,cases}));
    for (const [y,row] of map.tiles.entries()) for (const [x,t] of row.entries()) {
      if (map.beachRocks.has(y*map.width+x)) {
        assert.equal(t,T.ROCK);
        assert.equal(groundTile(map,x,y),T.SAND);
        beach++;
      } else if (t===T.ROCK || t===T.WALL) {
        assert.equal(THEMES[map.theme].sep,'ridge');
        assert.equal(groundTile(map,x,y),t);
        ridge++;
      }
    }
  }
  assert.ok(beach>0 && ridge>0);
});

test('encounter grass ends in staggered stems with visible ground between roots', () => {
  for (const climate of ['coast','alpine','tropic','arid']) for (let i=0;i<3;i++) {
    const {pixels}=groundCover(climate,i);
    const bottom=pixels.findLastIndex(Boolean)>>5;
    const feet=pixels.slice(bottom*32,(bottom+1)*32);
    const first=feet.findIndex(Boolean), last=feet.findLastIndex(Boolean);
    assert.ok(feet.slice(first,last).includes(0),climate+' '+i+' has a solid base');
    for (let x=first; x<=last; x++) {
      if (feet[x]) assert.ok(pixels[(bottom-1)*32+x],climate+' '+i+' has a loose root');
    }
  }
});

test('every blade and seed head connects to the base of its clump', () => {
  for (const climate of ['coast','alpine','tropic','arid']) for (let i=0;i<3;i++) {
    const {pixels}=groundCover(climate,i);
    const remaining=new Set([...pixels.keys()].filter(j=>pixels[j]));
    const stack=[pixels.findLastIndex(Boolean)];
    while (stack.length) {
      const j=stack.pop();
      if (!remaining.delete(j)) continue;
      for (let dx=-1;dx<=1;dx++) for (let dy=-1;dy<=1;dy++) {
        const x=j%32+dx;
        if (x>=0 && x<32) stack.push(j+dx+32*dy);
      }
    }
    assert.equal(remaining.size,0,climate+' '+i);
  }
});
