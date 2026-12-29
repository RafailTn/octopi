// The simulation uses square tiles. For a painted edge, sample the four
// nearest tile centres, including the ring outside the current cache chunk.
// Coordinates here are world pixels at the atlas resolution, never screen pixels.
import { TILE as T } from './worldgen.js';

const materials = ['grass','sand','path','shallow','water'];
const material = t => t===T.PATH || t===T.FLOOR ? 2 : t===T.SAND ? 1 :
  t===T.SHALLOW ? 3 : t===T.WATER || t===T.PLANK || t==null ? 4 : 0;
const rgb = hex => [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const clamp = v => Math.max(0,Math.min(1,v));
const atlases = new WeakMap();

// Blocking rocks can replace beach sand or form an inland ridge. Use the
// original beach for both the shoreline blend and the small surface details.
export function groundTile(map,x,y) {
  const tile=map.tiles[y]?.[x];
  return tile===T.ROCK && map.beachRocks?.has(y*map.width+x) ? T.SAND : tile;
}

// Tint each of the four original textures once per palette. Only the small
// atlas is read back, never the live display or individual completed chunks.
function swatches(col,sheet) {
  const prior=atlases.get(col);
  if (prior && prior.sheet===sheet) return prior.layers;
  const cv=document.createElement('canvas');
  cv.width=cv.height=192;
  const g=cv.getContext('2d',{willReadFrequently:true});
  const layers=materials.map((name,i)=>{
    g.fillStyle=col[name]; g.fillRect(0,0,192,192);
    if(sheet) {
      const cell=[0,2,1,3,3][i];
      g.globalAlpha=i===4 ? .66 : col.climate==='coast' ? .78 : .44;
      g.drawImage(sheet,cell%2*192,(cell>>1)*192,192,192,0,0,192,192);
      g.globalAlpha=1;
    }
    return g.getImageData(0,0,192,192).data;
  });
  atlases.set(col,{sheet,layers});
  return layers;
}

// A repeating grain field with a period different from the six-tile atlas.
// Broad banks, crumbling edges and small fragments use separate scales.
function field(period,noise) {
  const grid=256/period, mask=grid-1;
  const points=Float32Array.from({length:grid*grid},(_,i)=>noise(i&mask,Math.floor(i/grid),period)-.5);
  const values=new Float32Array(65536);
  for(let y=0;y<256;y++) for(let x=0;x<256;x++) {
    const a=Math.floor(x/period), b=Math.floor(y/period);
    const u=x/period-a,v=y/period-b;
    const c=(a+1)&mask, d=(b+1)&mask;
    values[y*256+x]=(1-v)*((1-u)*points[b*grid+a]+u*points[b*grid+c])+
      v*((1-u)*points[d*grid+a]+u*points[d*grid+c]);
  }
  return values;
}

let grain;
function fields(noise) {
  const light=field(32,noise), contour=field(16,noise), chips=field(4,noise);
  const bank=field(64,noise), deposits=field(8,noise);
  for(let i=0;i<65536;i++) {
    const fleck=noise(i&255,i>>8,99)-.5;
    light[i]=light[i]*17+chips[i]*6+fleck*5;
    contour[i]=contour[i]*.25+chips[i]*.13+fleck*.065;
    chips[i]=fleck;
  }
  return {light,contour,chips,bank,deposits};
}

// 16 possible occupancy patterns across a two-by-two neighbourhood. A
// bridge covers water without dragging a square of dry beach into the sea.
function coverage(mask,x,y) {
  const u=(x+.5)/32, v=(y+.5)/32;
  return (1-v)*((mask&1?1-u:0)+(mask&2?u:0))+
    v*((mask&4?1-u:0)+(mask&8?u:0));
}
const weights=Array.from({length:16},(_,m)=>Float32Array.from({length:1024},(_,i)=>coverage(m,i&31,i>>5)));

export function paintGround(g,map,col,x0,y0,size,noise,sheet) {
  const width=size*32, image=g.createImageData(width,width);
  rasterGround(map,col,x0,y0,size,noise,swatches(col,sheet),image.data);
  g.putImageData(image,0,0);
}

export function rasterGround(map,col,x0,y0,size,noise,layers,out) {
  const [grass,sand,path,shallow,water]=layers;
  const wave=rgb(col.wave), foam=rgb(col.waveHi), shelf=rgb(col.shallow);
  const {light,contour,chips,bank,deposits}=grain ||= fields(noise);
  const width=size*32;
  const skyline=map.spawn.face[1]===1 ? (map.spawn.y-1)*32 : -1;
  const frozen=map.climate==='alpine', dry=map.climate==='arid';
  // A windward lip of snow, salt, moss or wet slate softens the transition
  // from laid stone to soil. Use a second noise scale for the longer banks.
  const rim=rgb(({alpine:'#bed9ec',tropic:'#397975',arid:'#ba7754',coast:'#706979'})[map.climate]);
  for(let j=0;j<=size;j++) for(let i=0;i<=size;i++) {
    const x=x0+i,y=y0+j;
    const masks=[0,0,0,0,0];
    masks[material(groundTile(map,x-1,y-1))]|=1;
    masks[material(groundTile(map,x,y-1))]|=2;
    masks[material(groundTile(map,x-1,y))]|=4;
    masks[material(groundTile(map,x,y))]|=8;
    const beach=weights[masks[1]], paved=weights[masks[2]], pond=weights[masks[3]], sea=weights[masks[4]];
    // A cliff faces the viewer where the sea is south of exposed rock.
    // Slope is continuous along a shared edge of two adjacent patches.
    const leftRise=sea[992]-sea[0], rightRise=sea[1023]-sea[31];
    const endY=j===size?16:32, endX=i===size?16:32;
    for(let b=j?0:16;b<endY;b++) for(let a=i?0:16;a<endX;a++) {
      const px=x*32+a-16, py=y*32+b-16;
      const n=(py&255)*256+(px&255), q=b*32+a;
      const k=((py%192)*192+px%192)*4;
      const dest=((py-y0*32)*width+px-x0*32)*4;
      const drift=bank[((py>>1)&255)*256+((px>>1)&255)];
      const rough=contour[n]*(frozen ? .55 : 1)+drift*.14, fleck=chips[n];
      const wet=sea[q]+rough;
      if(py<skyline && wet>.79) continue;
      const tide=clamp((wet-.47)*18);
      const paving=paved[q]-.44-rough-drift*.19;
      const stone=clamp(paving*5.5+.5);
      const verge=clamp(1-Math.abs(paving+.055)*6) * clamp(1-sea[q]*3-pond[q]*2);
      // Short, disconnected patches settle into cracks. A constant
      // border here gives the roads a bright continuous halo.
      const dust=verge*clamp(deposits[n]*1.35+drift*.45+fleck*.15-.015)*
        (frozen ? .54 : dry ? .65 : .46);
      const sandMix=clamp((beach[q]+rough+fleck*.1-.31)*2.8);
      const wade=clamp((pond[q]+rough-.35)*3.3);
      // The sand continues beneath the paving and the surf. Expose a
      // darker ribbon of damp sand, then broken foam over submerged rock.
      // Extend sand where the beach meets water, but never let the
      // submerged layer cut a hard stripe across the grass/sand blend.
      const land=Math.max(sandMix,clamp(beach[q]*4)*clamp((sea[q]+pond[q]-.16)*3));
      const edge=wet>.49 && wet<.82;
      const drop=clamp(leftRise+(rightRise-leftRise)*(a+.5)/32-2*(beach[q]+pond[q]));
      const cliff=edge && wet<.49+drop*.13;
      const surf=edge && Math.abs(wet-(.52+drop*.12))<.021 && fleck>-.3;
      const froth=edge && Math.abs(wet-.71)<.027 && fleck>.15;
      const damp=clamp(1-Math.abs(wet-.445)*7);
      const shade=light[n]+drift*11-damp*16-verge*8;
      for(let c=0;c<3;c++) {
        const p=k+c;
        let base=grass[p]+(sand[p]-grass[p])*land;
        base+=(path[p]-base)*stone;
        base+=(rim[c]-base)*dust;
        base+=(shallow[p]-base)*wade;
        let deep=water[p];
        if(edge) deep=cliff ? path[p]*(.48+fleck*.35) : deep+(shelf[c]-deep)*(.82-wet)*2.6;
        if(surf || froth) deep=surf?wave[c]:foam[c]*.66;
        out[dest+c]=base+(deep-base)*tide+shade;
      }
      out[dest+3]=255;
    }
  }
}
