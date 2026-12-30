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
  return {bottom:bottom || h, bottoms};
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
function groundedSprite(sprite, box) {
  if (bases.has(sprite)) return bases.get(sprite);
  const {bottom, bottoms} = paintedBase(sprite, box);
  const base = {bottom, layer:buildingBase(sprite,box,bottom,bottoms)};
  bases.set(sprite,base);
  return base;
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
