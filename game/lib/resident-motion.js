// The neck and the waist are joints inside a continuous painted figure.
// Sample the original ink once per destination pixel. Across the collar
// the head turn falls off into the shoulders, and across the belt the
// breathing motion falls off to zero. A prop still has its own rigid cel.
const ease=t=>{
  const u=Math.max(0,Math.min(1,t));
  return u*u*(3-2*u);
};

function neckline(points,x) {
  for(let i=2;i<points.length;i+=2){
    if(x>points[i]) continue;
    const t=(x-points[i-2])/(points[i]-points[i-2]||1);
    return points[i-1]+t*(points[i+1]-points[i-1]);
  }
  return points.at(-1);
}

// Recover the texture behind a moving hand from the adjoining cloth on
// that resident's own 96px plate. These strokes are made once, under the
// original drawing, and clipped to the lining before the rig is cached.
export function lineResident(id,back,source,sx,sy,hand) {
  const patch=(x,y,w,h,u,v,opacity=1)=>{
    back.globalAlpha=opacity;
    back.drawImage(source,sx+x,sy+y,w,h,u,v,w,h);
    back.globalAlpha=1;
  };
  back.save();
  back.globalCompositeOperation='source-atop';
  switch(id) {
    case 'fen':
      // Continue the shoulder strap down to the coat hem.
      patch(44,55,12,13,35,63);
      patch(46,45,6,9,38,54,.68);
      break;
    case 'net':
      patch(36,65,14,18,49,65);
      patch(38,64,11,4,47,61);
      patch(56,85,6,2,56,83,.55);
      break;
    case 'sella':
      patch(33,66,13,17,51,66);
      patch(39,66,6,8,44,63);
      back.fillStyle='#1923349c';
      back.fill(new Path2D('M61 69 Q65 80 59 83 H67 V69 Z'));
      break;
    case 'prism':
      patch(33,58,7,10,36,58);
      patch(44,70,15,7,46,63);
      break;
    case 'choir':
      // Carry each vertical pleat up to the moving score's shadow.
      patch(43,74,25,8,43,65);
      back.fillStyle='#32233870';
      back.fill(new Path2D('M43 65 H69 L67 70 L60 69 L56 70 L47 69 Z'));
      break;
    case 'miner':
      patch(25,41,7,11,56,41,.75);
      break;
    case 'pockets':
      patch(40,47,8,6,50,54,.32);
      break;
    case 'snow':
      patch(48,68,12,6,43,61,.64);
      patch(56,68,6,8,54,54,.55);
      break;
    case 'mould':
      patch(25,54,10,8,29,55);
      break;
    case 'window':
      patch(40,64,7,5,42,59,.75);
      break;
    case 'garden':
      patch(26,56,7,8,30,60,.55);
      patch(35,72,12,6,38,66,.72);
      break;
    case 'clerk':
      // Keep the shadows between the trouser legs under the whole stack.
      patch(36,76,25,3,36,71,.5);
      patch(36,76,25,3,36,74,.86);
      patch(32,54,5,8,34,59);
      break;
  }
  back.restore();
  if(id==='garden'||id==='snow'){
    const g=hand.getContext('2d');
    g.save();
    g.globalCompositeOperation='destination-over';
    if(id==='garden'){
      // The wrist follows the can into the opening in the sleeve.
      g.fillStyle='#c48661';
      g.fill(new Path2D('M32 66 Q31 69 36 69 L39 65 L34 64 Z'));
      g.fillStyle='#694735';
      g.fill(new Path2D('M31 66 Q31 70 36 70 L40 65 L34 63 Z'));
    }else{
      // The chisel has its own shank. The belt fitting stays on the apron.
      g.fillStyle='#827775';
      g.fill(new Path2D('M54 52 L58 53 L52 59 L49 59 Z'));
      g.fillStyle='#211c23';
      g.fill(new Path2D('M54 51 L60 53 L53 60 L48 59 Z'));
    }
    g.restore();
  }
}

export function residentBody(body,rig,{neck,eyes},closedEyes) {
  const n=body.canvas.width, normal=body.getImageData(0,0,n,n);
  const pixels=image=>new Uint32Array(image.data.buffer);
  const open=pixels(normal);
  const blink=eyes.length ? pixels(closedEyes(body.canvas,eyes).getContext('2d').getImageData(0,0,n,n)) : open;
  const weight=new Float32Array(n*n), travel=new Float32Array(n*n);
  const trail=rig.id==='courier'?new Float32Array(n*n):null;
  const waist=Float32Array.from({length:n},(_,y)=>ease((85-y)/25));
  for(let x=0;x<n;x++){
    const edge=neckline(neck,x);
    for(let y=0;y<85;y++){
      // Leave the tripod, the lamb and the staff planted. The wrist
      // transitions into a fixed grip instead of shearing across it.
      let free=1;
      if(rig.id==='astronomer')free=ease((81-x-.69*y)/19);
      if(rig.id==='shepherd')free=ease((89-x-.52*y)/16);
      if(rig.id==='tired')free=ease((73-x)/27)*ease((78-y)/24);
      const i=y*n+x;
      travel[i]=waist[y]*free;
      weight[i]=ease((edge+12-y)/19)*free;
      if(trail)trail[i]=ease((45-x)/22)*ease((y-45)/8)*ease((67-y)/7);
    }
  }
  // Narrow the vowel at the breath between the two sung phrases.
  let breath;
  if(rig.id==='choir'){
    breath=open.slice();
    for(let y=37;y<=42;y++)for(let x=54;x<=59;x++){
      const row=[36,36,38,40,43,43][y-37];
      breath[y*n+x]=open[row*n+x];
    }
  }
  return {open,blink,breath,weight,travel,trail};
}

export function drawResident(ctx,torso,rig) {
  const n=ctx.canvas.width,{open,blink,breath,weight,travel,trail}=torso;
  const frame=ctx.createImageData(n,n), dst=new Uint32Array(frame.data.buffer);
  dst.set(open);
  return (p,lean)=>{
    const ink=p.blink?blink:breath && p.frame>=15 && p.frame<=17?breath:open;
    const c=Math.cos(lean)-1, s=Math.sin(lean);
    const cos=Math.cos(p.angle)-1, sin=Math.sin(p.angle);
    const lift=rig.move==='sing'?2*p.lead:0;
    for(let y=0;y<85;y++){
      const dy=y-69-p.drop;
      for(let x=0,k=y*n;x<n;x++,k++){
        const dx=x-48,f=travel[k];
        const u=x+f*(c*dx+s*dy), v=y+f*(c*dy-s*dx-p.drop)-(trail?trail[k]*p.scarf:0);
        const a=u-48,b=v-43+lift,w=weight[k];
        const px=Math.round(u+w*(cos*a+sin*b));
        const py=Math.round(v+w*(cos*b-sin*a+lift));
        dst[k]=px>=0&&px<n&&py>=0&&py<n ? ink[py*n+px] : 0;
      }
    }
    ctx.putImageData(frame,0,0);
  };
}
