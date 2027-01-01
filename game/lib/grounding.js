import { buildingBase } from './building-bases.js';

// Static atlas cells keep their original scale. Measure the painted supports
// once per cell, including canvases with hand-drawn fittings or recolouring.
function paintedBase(sprite, box) {
  const {x,y,w,h} = box;
  const pixels = sprite.getContext('2d').getImageData(x,y,w,h).data;
  const bottoms = new Uint16Array(w);
  const footing = sprite.dataset?.footing;
  const band = sprite.contactRows ?? Math.ceil(h*(footing ? .15 : .10));
  let bottom = 0;
  // Ignore translucent fringes and isolated flecks below the silhouette.
  for (let row=h-1; row>=0; row--) {
    if (bottom && row < bottom - band) break;
    for (let col=1; col<w; col++) {
      const i = (row*w+col)*4+3;
      if (pixels[i]<120 || pixels[i-4]<120) continue;
      bottom ||= row+1;
      bottoms[col-1] ||= row+1;
      bottoms[col] ||= row+1;
    }
  }
  // Keep each column's height, including the empty spans between legs.
  // Shadow pixels below the original anchor never move doors or lights.
  if (sprite.contactGap) bottoms.fill(0,...sprite.contactGap);
  return {bottom:bottom || h, bottoms, pixels};
}

// The traveller's boots end above the edge of the cell. The lower boot
// bears the weight, even as contact rolls from heel to toe.
const soles = new WeakMap();
export function travellerSole(sprite) {
  if (!soles.has(sprite)) {
    const h = Math.ceil(sprite.height / 4), y = sprite.height - h;
    const {bottom} = paintedBase(sprite, {x:0, y, w:sprite.width, h});
    soles.set(sprite, y + bottom);
  }
  return soles.get(sprite);
}

const bases = new WeakMap();
function groundedSprite(sprite, box, plant=false) {
  const cached=bases.get(sprite);
  if (cached && (!plant || cached.pixels)) return cached;
  const {bottom, bottoms, pixels} = paintedBase(sprite, box);
  const base = {bottom, layer:buildingBase(sprite,box,bottom,bottoms)};
  if (plant) base.pixels=pixels;
  bases.set(sprite,base);
  return base;
}

// Only painted branches obscure the traveller. Measure coverage of the
// coat and hat in the same source pixels used to anchor the roots. A few
// twig tips give a slight fade, a dense crown reveals the whole figure.
export function plantOpacity(sprite,plot,x,feet) {
  const box=sprite.box || {x:0,y:0,w:sprite.width,h:sprite.height};
  const {bottom,pixels}=groundedSprite(sprite,box,true);
  const dx=(x-plot.x)*(plot.flip ? -1 : 1), depth=plot.y-feet;
  if (depth<=0 || depth>=plot.size || Math.abs(dx)>plot.size/2+.22) return 1;
  const scale=Math.max(box.w,box.h)/plot.size;
  const left=Math.max(0,Math.round(box.w/2+(dx-.22)*scale));
  const right=Math.min(box.w,Math.round(box.w/2+(dx+.22)*scale));
  const top=Math.max(0,Math.round(bottom-(depth+1.4)*scale));
  const end=Math.round(bottom-depth*scale);
  let cover=0;
  for (let j=top;j<end;j++) for (let i=left;i<right;i++) {
    if (pixels[(j*box.w+i)*4+3]>=120) cover++;
  }
  return 1-.65*Math.min(1,cover/(.16*scale*scale));
}

// fy is the depth-sorted ground line. Return the original canvas baseline
// as well, so doors and lights attached to the artwork move with it.
export function drawStructure(g, sprite, fx, fy, tile, [width,height]) {
  const box = sprite.box || {x:0,y:0,w:sprite.width,h:sprite.height};
  const k = Math.min(width*tile/box.w,height*tile/box.h);
  const {bottom,layer} = groundedSprite(sprite,box);
  const w = box.w*k, x = fx-w/2, top = fy-bottom*k;
  g.imageSmoothingEnabled = false;
  g.drawImage(layer,x,top,w,layer.height*k);
  return {top,w,baseline:top+box.h*k};
}
