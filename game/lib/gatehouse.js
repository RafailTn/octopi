import { light } from './night.js';

// Same order as the four columns of gateposts.png.
const materials = [
  ['#503043', '#925d45', '#e7aa68', '255,176,68'],
  ['#273355', '#647ba2', '#d2f3ff', '96,224,255'],
  ['#233133', '#556047', '#9dc46e', '64,255,190'],
  ['#552338', '#af4436', '#ffbc55', '255,156,56'],
];

// Both post centres sit on the deck. Leave enough room between the
// posts on a narrow shortcut for the lock and the two gate leaves.
function frame({ x, y, vertical, span, shortcut }) {
  const h = (shortcut ? 1.55 : 2.1) * (vertical ? .78 : 1);
  const inset = (shortcut ? 1 : 4) / 32;
  const ax = vertical ? x + .5 : x + inset;
  const ay = vertical ? y + inset : y + .65;
  const length = span - 2*inset;
  return { ax, ay, bx: ax + (vertical ? 0 : length), by: ay + (vertical ? length : 0), h, length };
}

export function hitsGate(gate, x, y) {
  const { ax, ay, bx, by, h } = frame(gate);
  const post = (px, py) => Math.abs(x-px) < h*.22 && y >= py-h && y <= py+.1;
  return post(ax,ay) || post(bx,by) || (gate.vertical
    ? Math.abs(x-ax) < .24 && y >= ay-h*.5 && y <= by
    : x >= ax && x <= bx && y >= ay-h*.63 && y <= ay);
}

export function drawGate(g, gate, tile, biome, sheet) {
  const { ax, ay, h, length: span } = frame(gate);
  const [shade, face, rim, glow] = materials[biome];
  const ink = '#130f25', gold = '#ffc65e';
  // Work on the same pixel grid as the terrain.
  const length = Math.round(span*32), height = Math.round(h*32);
  g.save();
  g.translate(Math.round(ax*tile), Math.round(ay*tile));
  g.scale(tile/32, tile/32);
  g.imageSmoothingEnabled = false;
  function rect(c,x,y,w,d) { g.fillStyle=c; g.fillRect(x,y,w,d); }
  function post(x,y) {
    // A stepped sill ties the flared base to the edge of the crossing.
    const r = Math.ceil(height*.2) + 1;
    // Tuck one row behind the sill so the single exposed row stays attached.
    rect('#09091999',x-r,y+4,2*r,2);
    rect(ink,x-r,y-2,2*r,7);
    rect(shade,x-r+1,y-1,2*r-2,5);
    rect(face,x-r+1,y-1,2*r-2,3);
    rect(rim,x-r+1,y+1,2*r-2,1);
    const w = height*.625;
    // The final three rows of all four sheet cells are transparent.
    if (sheet) g.drawImage(sheet,biome*80,0,80,125,x-w/2,y-height,w,height);
    else {
      rect(ink,x-8,y-height,16,height);
      rect(face,x-6,y-height+2,12,height-4);
      rect(rim,x-6,y-height+3,12,4);
    }
    light(g,x,y-height*(biome===3 ? .63 : .76),height*.42,glow);
  }
  function beam(x,y,w,d) {
    rect(ink,x-1,y-1,w+2,d+2);
    rect(shade,x,y,w,d);
    rect(face,x+1,y+1,w-2,d-2);
    rect(rim,x,y,w,1);
    rect('#ffffff45',x+1,y+1,1,d-2);
    rect('#10092366',x+w-2,y+1,1,d-2);
    // Broken highlights and grain on the longer runs.
    for (let i=3; i<Math.max(w,d)-4; i+=7) {
      if (w>d) rect('#ffedbf55',x+i,y+2,3,1);
      else rect('#150f264d',x+2+(i%3),y+i,1,4);
    }
  }
  const mid = length/2;
  let lockX, lockY;
  if (gate.vertical) {
    // Seen edge-on, the capped spine and its metal straps hide the bars.
    post(0,0);
    const top = -Math.round(height*.4);
    rect('#0c0a2099',-7,0,16,length);
    beam(-5,top,10,length);
    rect(rim,-4,top,2,length);
    rect(shade,2,top,2,length);
    for (let y=top+5; y<length+top; y+=10) {
      beam(-6,y,12,4);
      for (const x of [-4,2]) {
        rect('#50283a',x,y+1,3,2);
        rect(gold,x,y+1,2,1);
      }
    }
    post(0,length);
    lockX=0; lockY=Math.round((length-height)/2);
  } else {
    const top = -Math.round(height*.53);
    rect('#0c0a2099',0,-2,length,6);
    for (let x=4; x<length; x+=8) {
      beam(x-2,top-3,4,-top+2);
      rect(rim,x-2,top-5,4,3);
      rect(rim,x-1,top-7,2,2);
    }
    for (const y of [top,-10]) {
      beam(0,y,length,6);
      for (let x=4; x<length; x+=8) rect(gold,x-1,y+2,2,2);
    }
    beam(mid-3,top,6,-top-5);
    post(0,0); post(length,0);
    lockX=mid; lockY=Math.round(top/2)-1;
  }
  // Brass padlock at the meeting of the two leaves.
  g.translate(lockX,lockY);
  light(g,0,0,16,glow);
  rect(ink,-5,-7,10,7); rect(ink,-3,-9,6,3);
  rect('#a57653',-4,-7,8,6); rect('#ffdf8d',-3,-8,6,2);
  rect('#fff5cc',-4,-6,2,4); rect(ink,-2,-6,4,5);
  rect(ink,-7,-3,14,10); rect(ink,-5,7,10,2);
  rect('#86412b',-6,-2,12,8); rect('#b76332',-4,6,8,2);
  rect(gold,-5,-2,10,7); rect('#fff2ad',-5,-2,10,1);
  rect('#ffeb92',-5,-1,2,5); rect('#e48932',3,0,2,5);
  rect('#ffdc72',-3,5,6,1);
  rect(ink,-2,0,4,3); rect(ink,-1,3,2,2);
  g.restore();
}
