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
