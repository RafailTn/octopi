// Use the original resting pose in dialogue and on encounter badges.
import { ROSTER } from './battle.js';
import { h } from '../../app/runtime/dom.js';

const portraits=new Map(ROSTER.map(({id},cell)=>[id,{
  src:'/octopi/game/img/night/bosses.png',cell,columns:4
}]));
export const bossPortrait=id=>portraits.get(id);

// Each chamber has its own row-major sheet. Cell zero is its resting pose.
export const bossSheet={size:128,cols:6,rows:6,frameMs:100};
export const bossSprite=id=>portraits.has(id) ? {
  src:'/octopi/game/img/bosses/'+id+'.png',cell:0,columns:bossSheet.cols
} : undefined;
export function validBossSheet(img) {
  const {size,cols,rows}=bossSheet;
  return img.naturalWidth===size*cols && img.naturalHeight===size*rows;
}

export function bossFigure(ref,cls) {
  if(!ref.columns) return h('img',{class:cls,alt:'',src:ref.src});
  const {columns:n,cell}=ref;
  const pos=i=>i*100/(n-1)+'%';
  return h('span',{class:cls,'aria-hidden':'true',style:{
    display:'block',backgroundImage:'url('+ref.src+')',backgroundRepeat:'no-repeat',
    backgroundSize:n*100+'% '+n*100+'%',
    backgroundPosition:pos(cell%n)+' '+pos(Math.floor(cell/n)),
    imageRendering:'pixelated',
    // Clip one of the Ogre's 128 rows, rounding up to clear the last
    // partial pixel on phones. Leave the other three shadow edges free.
    ...(cls==='vn-figure'&&cell===portraits.get('overdispersion-ogre').cell
      ? {clipPath:'inset(round(up, 0.78125%, 1px) -100% -100%)'} : {})
  }});
}
