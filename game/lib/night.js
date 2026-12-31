// A 32-pixel terrain grid shared by all zoom levels. Only the backing canvas
// changes scale. The simulation, depth ordering and pointer coordinates stay in tiles.
import { TILE as T } from './worldgen.js';
import { groundTile, paintGround } from './terrain.js';

const climates = {
  coast: ['#343650','#514961','#272c49','#131b38','#334977','#817593'],
  alpine: ['#737fa2','#9aa6c1','#414e76','#172341','#42618c','#c7dbef'],
  tropic: ['#213c43','#49545a','#213341','#102139','#226062','#66bdac'],
  arid: ['#514052','#735361','#34293d','#201e37','#49426a','#d59171'],
};
export function palette(climate) {
  const [grass,sand,path,water,shallow,wave] = climates[climate];
  return { grass,sand,path,water,shallow,wave, waveHi:'#b7c8fa', mist:({coast:[132,132,180],alpine:[157,188,216],tropic:[82,164,162],arid:[192,125,109]})[climate],
    noteMark:'#ffd47e', noteRgb:[255,212,126], accent:'#ffcf73', strong:'#fff1d2',
    raised:'#252338', well:'#16182c', inkDark:'#100e20', s5:'#81e3df', okMark:'#9be7bf' };
}

export function terrain(map, col, cx, cy, size, noise, sheet) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size * 32;
  const g = cv.getContext('2d');
  paintGround(g,map,col,cx*size,cy*size,size,noise,sheet);
  function rect(c,x,y,w,h) { g.fillStyle=c; g.fillRect(x,y,w,h); }
  for (let j=0;j<size;j++) for(let i=0;i<size;i++) {
    const x=cx*size+i, y=cy*size+j, t=groundTile(map,x,y) ?? T.WATER;
    const random = k => noise(x,y,Math.imul(k,2654435761));
    g.setTransform(1,0,0,1,i*32,j*32);
    if(t===T.PLANK) {
      const across=map.tiles[y]?.[x-1]===t||map.tiles[y]?.[x+1]===t;
      if(across) g.transform(0,1,1,0,0,0);
      // Split ends, recessed rivets and narrow grain on tarred boards.
      // Keep posts inside the plank footprint, including at a cache edge.
      rect('#151426',0,0,32,32);
      for(let k=0;k<4;k++){
        const top=k*8, start=Math.floor(random(k+19)*2);
        const length=32-start-Math.floor(random(k+23)*2);
        const wood=['#514052','#674f59','#584351','#775960'][Math.floor(random(k)*4)];
        rect(wood,start,top,length,7);
        rect('#aa7e70',start,top,length,1);
        rect('#332537',start,top+6,length,1);
        for(let v=0;v<4;v++){
          const a=Math.floor(random(42+4*k+v)*20);
          rect(v%2?'#2c20396b':'#e9ad7944',1+a,top+2+v,3+Math.floor(random(k+v+7)*8),1);
        }
        for(const x of [3,27]){
          rect('#201729',x,top+2,2,2);
          rect('#bfa180',x,top+2,1,1);
        }
      }
      for(const x of [0,27]){
        rect('#151426',x,11,5,12);
        rect('#563745',x+1,12,3,9);
        rect('#9e7251',x+1,12,1,9);
        rect('#c19b6b',x,16,5,1);
        rect('#986640',x,18,5,1);
        rect('#b58864',x,10,5,3);
        rect('#68434a',x+1,11,3,1);
      }
      continue;
    }
    if(t===T.WATER) {
      if (map.spawn.face[1]!==1 || y>=map.spawn.y-1)
        for(let k=0;k<6;k++) rect(k===0?'#889bc933':'#060d242e',Math.floor(random(k)*22),Math.floor(random(k+10)*32),2+Math.floor(random(k+21)*9),1);
      continue;
    }
    const road=t===T.PATH||t===T.FLOOR;
    for(let k=0;k<(road?3:12);k++){
      const a=Math.floor(random(k+31)*30), b=2+Math.floor(random(k+75)*30);
      rect(k%2?'#0c102638':'#c3bee124',a,b,2,1);
      if(!road&&t!==T.SAND&&t!==T.SHALLOW&&k%6===0){
        rect('#10172e66',a,b-2,1,2);
        rect(t===T.FLOWER?(k%12?'#ffc483':'#c5aafb'):'#c8cdef42',a+1,b-2,1,1);
      }
    }
  }
  return cv;
}

export const chamberSheet = index => '/octopi/game/img/night/'+(index===3?'chambers.png':`chambers-${index}.webp`);

// Large facades use the same nearest-neighbour scaling as the traveller.
// Recover fine timber and masonry lines once, at atlas resolution. Keep
// transparent pixels out of the kernel so sails have no pale halo.
function defineEdges(ctx, n) {
  const tile=ctx.getImageData(0,0,n,n), pixels=tile.data;
  const source=pixels.slice(), step=4*n;
  for(let y=1;y<n-1;y++) for(let x=1;x<n-1;x++) {
    const k=step*y+x*4;
    if(source[k+3]<120){ pixels[k+3]=0; continue; }
    pixels[k+3]=255;
    for(let i=k;i<k+3;i++){
      const centre=source[i];
      let edge=0;
      if(source[k-1]>=120) edge+=centre-source[i-4];
      if(source[k+7]>=120) edge+=centre-source[i+4];
      if(source[k+3-step]>=120) edge+=centre-source[i-step];
      if(source[k+3+step]>=120) edge+=centre-source[i+step];
      pixels[i]=centre+Math.max(-25,Math.min(25,edge*.37));
    }
  }
  ctx.putImageData(tile,0,0);
}

export function harbourView(climate) {
  const suffix=['alpine','tropic','arid'].includes(climate) ? '-'+climate : '';
  return '/octopi/game/img/night/horizon'+suffix+'.png';
}

// The mangrove canopy spills one column into the spruce cell and five
// into the palm. Partition that row at the actual gaps between crowns.
// Keep native pixels and the original margins around the smaller trees.
const crowns = [[0,96,0],[96,95,0],[191,102,0],[293,91,5]];
export function treeCell(sheet,biome) {
  const [left,width,inset]=crowns[biome];
  const canvas=sheet.ownerDocument.createElement('canvas');
  canvas.width=Math.max(96,width);
  canvas.height=96;
  const g=canvas.getContext('2d');
  g.drawImage(sheet,left,192,width,96,inset,0,width,96);
  if(biome===0) {
    // Close the four single-pixel gaps between the bare branch tips.
    g.fillStyle='#130e24';
    for(const [x,y] of [[80,59],[82,34],[90,46],[81,53]])g.fillRect(x,y,1,1);
  } else if(biome===1) {
    // The spruce's lowest snowy bough ends on row 84. Only the trunk
    // and roots touch the snow beneath it, on rows 85 through 91.
    canvas.contactRows=7;
  }
  return canvas;
}

// A few details cross the original grid. Give each detail to just one
// sprite so it cannot become a false ground line in the neighbouring one.
export function copyPropCell(ctx,img,name,i,columns,n) {
  const cv=ctx.canvas;
  const x=i%columns*n, y=Math.floor(i/columns)*n;
  if (name==='traces' && i===14) {
    // The cabinet's crest and left shelf fit in its spare lower/right margin.
    ctx.drawImage(img,3-x,4-y);
  } else if (name==='relics' && i===6) {
    // The fallen face extends into the mirror rail's cell at ankle height.
    cv.width=n+9;
    ctx.drawImage(img,x,y,n,n,9,0,n,n);
    ctx.drawImage(img,x-9,y+94,9,31,0,94,9,31);
  } else {
    ctx.drawImage(img,-x,-y);
    if (name==='relics' && i===5) ctx.clearRect(n-9,94,9,31);
    if (name==='traces' && i===10) ctx.clearRect(0,n-4,n,4);
    if (name==='traces' && i===13) ctx.clearRect(n-3,0,3,n);
  }
  if (name==='traces') {
    // The net and the lens hang between legs. The bell rope reaches
    // below both posts but still casts no contact mark on the ground.
    if (i===1) cv.contactRows=5;
    if (i===4) cv.contactRows=9;
    if (i===12) cv.contactGap=[58,74];
  }
}

export function nightArt(redraw, bossIndex, climate, makeImage = () => new Image()) {
  const pending=new Set();
  const art={dispose(){
    for(const image of pending)image.onload=null;
    pending.clear();
    for(const name of Object.keys(art))if(name!=='dispose')delete art[name];
  }};
  const sheets = ['places','relics','traces','keepers','horizon','ground','travellers','stride','gateposts','structures','strongholds','chambers','exteriors'];
  if(climate==='alpine' || climate==='tropic')sheets.push('annexes');
  for(const name of sheets){
    const img=makeImage(name);
    pending.add(img);
    img.onload=()=>{
      pending.delete(img);
      if(name==='horizon') art.sky=img;
      else if(name==='ground' || name==='gateposts' || name==='chambers') art[name]=img;
      else {
        const columns = name === 'strongholds' ? 2 : (name === 'structures' || name === 'annexes') ? 3 : 4;
        const n = img.width / columns;
        art[name] = Array.from({ length: columns * img.height / n }, (_, i) => {
          if(name==='places' && i>=8 && i<12)return treeCell(img,i-8);
          const cv = document.createElement('canvas');
          cv.width = cv.height = n;
          const ctx=cv.getContext('2d');
          copyPropCell(ctx,img,name,i,columns,n);
          if((name==='places' && i<7) || name==='structures' || (name==='relics' && i===0)) defineEdges(ctx,n);
          // The first two rows contain buildings, except the ferry in cell 2.
          if (name==='places' && i<8 && i!==2)
            cv.dataset.footing=i===3 ? 'camp' : i===4 ? 'observatory' : 'building';
          return cv;
        });
      }
      redraw();
    };
    img.src=name==='exteriors' || name==='annexes' ? '/octopi/game/img/interiors/'+name+'.webp' :
      name==='horizon' ? harbourView(climate) : name==='chambers' ? chamberSheet(bossIndex) : '/octopi/game/img/night/'+name+'.png';
  }
  return art;
}

export function vista(g,sky,w,h,ox,oy,t,map) {
  if(!sky || map.spawn.face[1]!==1) return;
  const bottom=Math.round((map.spawn.y-1)*t-oy);
  if(bottom<=0) return;
  const height=Math.max(bottom,Math.round(h*.38)), width=Math.max(w+80,height*3);
  const x=Math.round((w-width)/2+Math.sin(ox/(t*12))*35);
  // Keep the tip of the jetty below the distant waterline, even at
  // close zoom. Stretch only the foreground sea, keeping the skyline intact.
  const sea=Math.min(height-1,Math.max(Math.round(height*.24),Math.round(1.2*t)));
  const split=Math.round(sky.height*.76);
  g.drawImage(sky,0,0,sky.width,split,x,bottom-height,width,height-sea);
  g.drawImage(sky,0,split,sky.width,sky.height-split,x,bottom-sea,width,sea);
  const fade=g.createLinearGradient(0,bottom-height*.2,0,bottom);
  fade.addColorStop(0,'#131b3800'); fade.addColorStop(1,palette(map.climate).water);
  g.fillStyle=fade; g.fillRect(0,bottom-height*.2,w,Math.ceil(height*.2)+1);
}

export function light(g,x,y,r,colour='255,175,69') {
  const glow=g.createRadialGradient(x,y,0,x,y,r);
  glow.addColorStop(0,'rgba('+colour+',.5)');
  glow.addColorStop(.32,'rgba('+colour+',.16)');
  glow.addColorStop(1,'rgba('+colour+',0)');
  g.save(); g.globalCompositeOperation='screen'; g.fillStyle=glow;
  g.fillRect(x-r,y-r,2*r,2*r); g.restore();
}

// Both axes share the same distance clock. Pass through the planted stance
// between opposite contacts so reversing direction never resets the stride.
export function walkFrame(female, dx, dy, phase, moving) {
  const offset = female ? 8 : 0;
  const swing = moving ? Math.sin(phase) : 0;
  // The profile gait is composed from the idle torso and articulated legs.
  if (dx) return female ? 4 : 0;
  return offset + (dy < 0 ? 4 : 0) + (swing > .4 ? 1 : swing < -.4 ? 2 : 0);
}
