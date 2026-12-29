import {identities} from '../lib/identities.js';
import {h} from '../../app/runtime/dom.js';

const cache=new Map();
async function view(ref,size=128){
  if(!cache.has(ref.src)){
    const img=new Image();
    img.src=ref.src;
    cache.set(ref.src,img.decode().then(()=>img));
  }
  const img=await cache.get(ref.src);
  const c=h('canvas',{width:size,height:size}), g=c.getContext('2d');
  if(ref.mask){
    for(const [i,tone] of ['#080e20','#9985ad','#ffe4aa'].entries()){
      const layer=h('canvas',{width:size,height:size}), ink=layer.getContext('2d');
      ink.drawImage(img,i*img.height,0,img.height,img.height,0,0,size,size);
      ink.globalCompositeOperation='source-in';ink.fillStyle=tone;ink.fillRect(0,0,size,size);
      g.drawImage(layer,0,0);
    }
  }else{
    const columns=ref.columns||1, n=img.width/columns,cell=ref.cell||0;
    if(n%1 || (Math.floor(cell/columns)+1)*n>img.height) throw Error('Invalid character frame '+ref.src+' '+cell);
    g.imageSmoothingEnabled=n>size;
    g.drawImage(img,cell%columns*n,Math.floor(cell/columns)*n,n,n,0,0,size,size);
  }
  return c;
}
const main=document.querySelector('main');
document.querySelector('button').onclick=()=>main.classList.toggle('faces');
const kinds=new Set(identities.map(r=>r.kind));
for(const kind of kinds){
  const grid=h('section',{id:kind});
  main.append(h('h2',{},kind.toUpperCase()),grid);
  for(const entry of identities.filter(r=>r.kind===kind)){
    const {name,history,motion,portrait,sprite}=entry;
    const full=await view(portrait,384),body=await view(sprite),silhouette=await view(sprite);
    const ink=silhouette.getContext('2d');
    ink.globalCompositeOperation='source-in';ink.fillStyle='#06080c';ink.fillRect(0,0,128,128);
    const detail=h('canvas',{width:112,height:112});
    const crop=(x,y)=>{
      const g=detail.getContext('2d');
      const d=entry.diameter;
      g.clearRect(0,0,112,112);
      g.save();
      g.beginPath();
      g.ellipse(56,56,52,55,0,0,Math.PI*2);
      g.clip();
      g.filter='grayscale(100%)';
      const ratio=full.width/128;
      g.drawImage(full,(x-d/2)*ratio,(y-d/2)*ratio,d*ratio,d*ratio,0,0,112,112);
      g.restore();
    };
    crop(...entry.focus);
    full.onclick=e=>crop(e.offsetX*128/full.clientWidth,e.offsetY*128/full.clientHeight);
    grid.append(h('article',{'data-key':entry.key},full,detail,body,silhouette,h('details',{},h('summary',{},name),
      h('p',{},history),h('p',{},[entry.key,motion||'still',entry.home,...(entry.stories||[])].filter(Boolean).join(' · ')))));
  }
}
document.body.dataset.ready='true';
