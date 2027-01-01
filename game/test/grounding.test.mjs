import test from 'node:test';
import assert from 'node:assert/strict';
import { drawStructure, plantOpacity, travellerSole } from '../lib/grounding.js';
import { drawAftermath } from '../lib/quest-traces.js';
import { copyPropCell, treeCell } from '../lib/night.js';

function cell(w,h) {
  const data = new Uint8ClampedArray(w*h*4);
  const contacts = new Map(), layer = {};
  const ink = {
    fillRect(x,y,width,height) {
      if (layer.source) return;
      for (let i=x;i<x+width;i++) {
        if (!contacts.has(i)) contacts.set(i,new Set());
        for (let row=y;row<y+height;row++) contacts.get(i).add(row);
      }
    },
    drawImage(source,...args) { layer.source=source; layer.crop=args; },
  };
  layer.getContext=()=>ink;
  return {
    width:w, height:h, reads:0, contacts, layer,
    ownerDocument:{createElement:()=>layer},
    row(y,start,end,alpha=255) {
      for (let x=start; x<end; x++) data[(y*w+x)*4+3]=alpha;
    },
    getContext() {
      return {drawImage() {}, getImageData:(x,y,width,height) => {
        this.reads++;
        const crop=new Uint8ClampedArray(width*height*4);
        for (let j=0;j<height;j++) {
          const i=((y+j)*w+x)*4;
          crop.set(data.subarray(i,i+width*4),j*width*4);
        }
        return {data:crop};
      }};
    },
  };
}

function context() {
  return {
    globalAlpha:.4,
    ellipse() { assert.fail('an oval was drawn under stationary art'); },
    drawImage(sprite,...args) { this.layer=sprite; this.image=args; },
  };
}

test('only painted branches over the traveller fade, including mirrored canopies', () => {
  const tree=cell(96,96), plot={x:5,y:5,size:3,flip:false};
  for (let y=6;y<52;y++) tree.row(y,10,49);
  for (let y=52;y<90;y++) tree.row(y,44,52);
  assert.equal(plantOpacity(tree,plot,4.2,5.1),1); // In front.
  assert.equal(plantOpacity(tree,plot,5.8,4),1); // Empty side of the crown.
  assert.equal(plantOpacity(tree,plot,4.2,4),.35);
  const tips=plantOpacity(tree,plot,4.2,2.5);
  assert.ok(tips>.35 && tips<1);
  plot.flip=true;
  assert.equal(plantOpacity(tree,plot,4.2,4),1);
  assert.equal(plantOpacity(tree,plot,5.8,4),.35);
  for (const tile of [26,60,84]) drawStructure(context(),tree,0,0,tile,[3,3]);
  assert.equal(tree.reads,1);
});

test('the planted boot sets each traveller pose’s ground line, independent of padding and zoom', () => {
  for (const bottom of [88, 89, 90, 92, 93]) {
    const pose = cell(96,96);
    pose.row(80,30,40); // Raised boot.
    pose.row(bottom-1,58,60); // The heel can touch down on just two pixels.
    pose.row(94,59,62,60);
    pose.row(95,63,64);
    assert.equal(travellerSole(pose), bottom);
    assert.equal(travellerSole(pose), bottom);
    assert.equal(pose.reads,1);
  }
});

test('padded facade and attached door move together without resizing or rescanning at zoom', () => {
  const sprite = cell(100,100);
  sprite.row(90,10,90);
  sprite.row(94,8,92,60); // soft fringe
  sprite.row(99,47,48);   // stray pixel
  for (const tile of [25,50,100]) {
    const g = context();
    const {top,w,baseline} = drawStructure(g,sprite,120,204,tile,[4,4]);
    const k = tile/25;
    assert.equal(w,100*k);
    assert.equal(top,204-91*k);
    assert.equal(baseline,204+9*k);
    assert.equal(g.layer,sprite.layer);
    assert.deepEqual(g.layer.crop,[0,0,100,91,0,0,100,91]);
    assert.deepEqual(g.image,[120-w/2,top,w,100*k]);
    assert.equal(sprite.contacts.size,80);
    assert.equal(g.globalAlpha,.4);
  }
  assert.equal(sprite.reads,1);
});

test('separate feet leave clear ground between them and under the canopy', () => {
  const sprite = cell(100,100), g = context();
  sprite.row(10,0,100); // wide canopy
  sprite.row(85,10,20);
  sprite.row(89,55,65);
  drawStructure(g,sprite,50,100,100,[1,1]);
  assert.equal(sprite.contacts.size,20);
  for (let x=10;x<20;x++) assert.ok(sprite.contacts.get(x).has(86));
  for (let x=55;x<65;x++) assert.ok(sprite.contacts.get(x).has(90));
});

test('the spruce shades its roots without grounding the two lowest boughs', () => {
  const sheet={ownerDocument:{createElement:()=>cell(96,96)}};
  const spruce=treeCell(sheet,1);
  spruce.row(84,27,30);
  spruce.row(82,70,72);
  spruce.row(88,38,59);
  spruce.row(91,52,54);
  drawStructure(context(),spruce,48,92,96,[1,1]);
  assert.equal(spruce.contacts.size,21);
  assert.ok(spruce.contacts.get(38).has(89));
  assert.ok(spruce.contacts.get(52).has(92));
});

test('trimmed fallback art has room for a shadow outside the source box', () => {
  const sprite=cell(36,36), g=context();
  sprite.box={x:7,y:3,w:20,h:30};
  sprite.row(32,10,19);
  drawStructure(g,sprite,40,90,30,[1,1]);
  assert.deepEqual(g.layer.crop,[7,3,20,30,0,0,20,30]);
  assert.deepEqual(g.image,[30,60,20,33]);
  assert.ok(sprite.contacts.get(3).has(30));
});

test('tent hems, snowy wings and buildings stay in contact along their stepped edges at every zoom', () => {
  for (const footing of ['camp','observatory','building']) {
    const sprite=cell(96,96), {contacts}=sprite;
    sprite.dataset={footing};
    sprite.row(79,6,24);
    sprite.row(88,24,64);
    sprite.row(83,64,90);
    for (const tile of [34,60,84]) {
      const g=context();
      const {top,baseline}=drawStructure(g,sprite,120,204,tile,[3,3]);
      assert.equal(top,204-89*tile/32);
      assert.equal(baseline,top+3*tile);
      assert.equal(g.layer.source,sprite);
      assert.equal(g.layer.height,96,'draw the ground detail below the original base');
    }
    assert.equal(sprite.reads,1);
    assert.equal(contacts.size,84);
    for (let x=6;x<90;x++) {
      const base=x<24 ? 80 : x<64 ? 89 : 84;
      assert.ok(contacts.get(x).has(base),footing+' gap at '+x);
      assert.ok(Math.max(...contacts.get(x))<=base+2);
    }
  }
});

test('details that cross a sheet boundary belong to just one structure', () => {
  // Follow a painted source pixel through the atlas crop and any cleanup.
  function contains(sheet,n,index,px,py) {
    let point;
    const canvas={width:n,height:n};
    copyPropCell({
      canvas,
      drawImage(img,...args) {
        const [sx,sy,w,h,x,y]=args.length===2 ? [0,0,n*4,n*4,...args] : args;
        if (px>=sx && px<sx+w && py>=sy && py<sy+h) point=[px-sx+x,py-sy+y];
      },
      clearRect(x,y,w,h) {
        if (point && point[0]>=x && point[0]<x+w && point[1]>=y && point[1]<y+h) point=null;
      },
    },null,sheet,index,4,n);
    return !!point && point[0]>=0 && point[0]<canvas.width && point[1]>=0 && point[1]<n;
  }
  for (const [sheet,n,x,y,owner,neighbour] of [
    ['traces',128,312,381,14,10], // cabinet crest above the boots
    ['traces',128,254,451,14,13], // shelf beside the courier chest
    ['relics',144,287,240,6,5],   // stone face beside the mirror
  ]) {
    assert.ok(contains(sheet,n,owner,x,y));
    assert.ok(!contains(sheet,n,neighbour,x,y));
  }
});

test('suspended nets, the lens ring and bell rope leave the ground between their posts clear', () => {
  for (const i of [1,4,12]) {
    const sprite=cell(128,128);
    copyPropCell({canvas:sprite,drawImage(){}},null,'traces',i,4,128);
    sprite.row(108,11,30);
    sprite.row(108,90,112);
    sprite.row(i===12 ? 110 : i===1 ? 102 : 98,58,74);
    drawStructure(context(),sprite,0,0,64,[1,1]);
    assert.equal(sprite.contacts.size,41);
    assert.ok(!sprite.contacts.has(66));
  }
});

test('fitted rewards track the wall while separate displays stay on the ground', () => {
  let origin;
  const g = {
    translate(x,y) { origin ??= [x,y]; },
    save() {}, restore() {}, scale() {}, fillRect() {},
    beginPath() {}, lineTo() {}, stroke() {},
  };
  for (const [id,y] of [['window',103],['nine',90]]) {
    origin = null;
    drawAftermath(g,id,false,40,90,32,3,0,{},103);
    assert.deepEqual(origin,[40,y]);
  }
});
