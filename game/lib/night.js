// A 32-pixel terrain grid shared by all zoom levels. Only the backing canvas
// changes scale. The simulation, depth ordering and pointer coordinates stay in tiles.
import { TILE as T } from './worldgen.js';

const climates = {
  coast: ['#343650','#514961','#272c49','#131b38','#334977','#817593'],
  alpine: ['#737fa2','#9aa6c1','#414e76','#172341','#42618c','#c7dbef'],
  tropic: ['#213c43','#49545a','#213341','#102139','#226062','#66bdac'],
  arid: ['#514052','#735361','#34293d','#201e37','#49426a','#d59171'],
};
export function palette(climate) {
  const [grass,sand,path,water,shallow,wave] = climates[climate];
  return { grass,sand,path,water,shallow,wave, waveHi:'#b7c8fa', mist:[132,132,180],
    noteMark:'#ffd47e', noteRgb:[255,212,126], accent:'#ffcf73', strong:'#fff1d2',
    raised:'#252338', well:'#16182c', inkDark:'#100e20', s5:'#81e3df', okMark:'#9be7bf' };
}

export function terrain(map, col, cx, cy, size, noise, sheet) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size * 32;
  const g = cv.getContext('2d');
  function rect(c,x,y,w,h) { g.fillStyle=c; g.fillRect(x,y,w,h); }
  for (let j=0;j<size;j++) for(let i=0;i<size;i++) {
    const x=cx*size+i, y=cy*size+j, t=map.tiles[y]?.[x] ?? T.WATER;
    const random = k => noise(x,y,Math.imul(k,2654435761));
    g.setTransform(1,0,0,1,i*32,j*32);
    function texture(index, opacity) {
      if (!sheet) return;
      g.globalAlpha = opacity;
      g.drawImage(sheet, index%2*192+x%6*32, Math.floor(index/2)*192+y%6*32,32,32,0,0,32,32);
      g.globalAlpha = 1;
    }
    if(t===T.WATER) {
      if (map.spawn.face[1]!==1 || y>=map.spawn.y-1) texture(3,.66);
      for(let k=0;k<6;k++) rect(k===0?'#889bc933':'#060d242e',Math.floor(random(k)*22),Math.floor(random(k+10)*32),2+Math.floor(random(k+21)*9),1);
      continue;
    }
    const road=t===T.PATH||t===T.FLOOR;
    rect(road ? col.path : t===T.SAND ? col.sand : t===T.SHALLOW ? col.shallow : col.grass,0,0,32,32);
    if(t===T.PLANK) {
      const across=map.tiles[y]?.[x-1]===t||map.tiles[y]?.[x+1]===t;
      if(across) g.transform(0,1,1,0,0,0);
      rect('#191529',0,0,32,32);
      for(let k=0;k<4;k++){
        rect(random(k)<.5?'#695064':'#564358',1,k*8,30,7);
        rect('#aa7e70',1,k*8,30,1);
        rect('#392741',4+Math.floor(random(k+5)*9),k*8+4,10,1);
        for(const a of [3,28]) rect('#201729',a,k*8+2,1,2);
      }
      continue;
    }
    if (sheet) texture(road ? 1 : t===T.SAND ? 2 : t===T.SHALLOW ? 3 : 0, col.climate==='coast' ? .78 : .44);
    else if(road) {
      for(let r=0;r<4;r++) for(let a=0;a<32;a+=8){
        const b=(a+(r%2)*4)%32, w=Math.min(32-b,8);
        if(!a&&b) rect('#ffffff13',0,r*8,3,7);
        rect(random(a+r)>.5?'#ffffff19':'#ffffff0d',b,r*8,w-1,7);
        rect('#d3bcdd28',b+1,r*8,w-2,1);
      }
    }
    for(let k=0;k<(road?3:12);k++){
      const a=Math.floor(random(k+31)*30), b=2+Math.floor(random(k+75)*30);
      rect(k%2?'#0c102638':'#c3bee124',a,b,2,1);
      if(!road&&t!==T.SAND&&t!==T.SHALLOW&&k%6===0){
        rect('#10172e66',a,b-2,1,2);
        rect(t===T.FLOWER?(k%12?'#ffc483':'#c5aafb'):'#c8cdef42',a+1,b-2,1,1);
      }
    }
    for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]) {
      const next=map.tiles[y+dy]?.[x+dx];
      if(next!==T.WATER && !(road && next!==t && next!==T.PLANK)) continue;
      for(let k=0;k<32;k+=4){
        const n=1+Math.floor(random(k+100)*3);
        rect(next===T.WATER?'#aab7ec9e':'#10132655',dx?dx>0?32-n:0:k,dy?dy>0?32-n:0:k,dx?n:4,dy?n:4);
      }
    }
  }
  return cv;
}

export const chamberSheet = index => '/octopi/game/img/night/'+(index===3?'chambers.png':`chambers-${index}.webp`);

export function nightArt(redraw, bossIndex) {
  const art = {};
  const sheets = ['places','cast','traces','keepers','horizon','ground','travellers','stride','gateposts','structures','strongholds','chambers'];
  for(const name of sheets){
    const img=new Image();
    img.onload=()=>{
      if(name==='horizon') art.sky=img;
      else if(name==='ground' || name==='gateposts' || name==='chambers') art[name]=img;
      else {
        const columns = name === 'strongholds' ? 2 : name === 'structures' ? 3 : 4;
        const n = img.width / columns;
        art[name] = Array.from({ length: columns * img.height / n }, (_, i) => {
          const cv = document.createElement('canvas');
          cv.width = cv.height = n;
          cv.getContext('2d').drawImage(img, -(i % columns)*n, -Math.floor(i/columns)*n);
          return cv;
        });
      }
      redraw();
    };
    img.src=name==='chambers' ? chamberSheet(bossIndex) : '/octopi/game/img/night/'+name+'.png';
  }
  return art;
}

export function vista(g,sky,w,h,ox,oy,t,map) {
  if(!sky || map.spawn.face[1]!==1) return;
  const bottom=Math.round((map.spawn.y-1)*t-oy);
  if(bottom<=0) return;
  const height=Math.max(bottom,Math.round(h*.38)), width=Math.max(w+80,height*3);
  const x=Math.round((w-width)/2+Math.sin(ox/(t*12))*35);
  g.drawImage(sky,x,bottom-height,width,height);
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
