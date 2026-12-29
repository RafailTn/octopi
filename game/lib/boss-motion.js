// The chamber atlas has no hidden paint under the arms, wings or necks.
// Sample one continuous skin. Each joint owns a broad interior, sharing a
// soft seam with its neighbours. Even strings and claws move with the skin.
export function bossFields(n,parts) {
  const scale=n/96;
  const fields=new Float32Array(n*n*6);
  // A soft stop on the component heading across an edge keeps a hand or
  // tail inside the cell while still allowing it to slide along the edge.
  const room=Array.from({length:n},(_,i)=>Math.min(1,i/(12*scale),(n-1-i)/(12*scale)));
  const mask=document.createElement('canvas');
  mask.width=mask.height=n;
  const g=mask.getContext('2d',{willReadFrequently:true});
  for(const [j,{x,y,angle,outline,dx,dy}] of parts.entries()) {
    g.clearRect(0,0,n,n);
    g.filter='blur('+6*scale+'px)';
    g.beginPath();
    for(let i=0;i<outline.length;i+=2) {
      // Extend weights past the atlas edge so a wingtip is never pinned
      // while the interior of its wing sweeps by.
      const exterior=v=>scale*(v===0?-20:v===96?116:v);
      g.lineTo(exterior(outline[i]),exterior(outline[i+1]));
    }
    g.closePath();
    g.fill();
    const weights=g.getImageData(0,0,n,n).data;
    const turn=angle*Math.PI/180;
    for(let v=0;v<n;v++)for(let u=0;u<n;u++) {
      const i=v*n+u, w=weights[4*i+3]/255;
      const k=i*6+2*j;
      fields[k]=room[u]*w*((v-y*scale)*turn-dx*scale);
      fields[k+1]=room[v]*w*((x*scale-u)*turn-dy*scale);
    }
  }
  return fields;
}

export function paintRestingBoss(g,source,sx,sy,n,id) {
  g.drawImage(source,sx,sy,n,n,0,0,n,n);
  // The neighbouring Shade spills a five-pixel line into the Ogre's
  // otherwise transparent first row. Keep it out of every posed frame.
  if(id==='overdispersion-ogre')g.clearRect(0,0,n,1);
}

export function bossFrame(g,source,sx,sy,n,parts,id) {
  const fields=bossFields(n,parts);
  paintRestingBoss(g,source,sx,sy,n,id);
  const image=g.getImageData(0,0,n,n), pixels=image.data;
  // Premultiplied samples keep near-transparent edges free of black halos.
  const src=new Float32Array(pixels);
  for(let i=0;i<src.length;i+=4)for(let k=0;k<3;k++)src[i+k]*=src[i+3];
  const stride=n*4;
  return ([a,b,c])=>{
    for(let y=0;y<n;y++)for(let x=0;x<n;x++) {
      const i=y*n+x, k=i*6, p=i*4;
      const u=x+a*fields[k]+b*fields[k+2]+c*fields[k+4];
      const v=y+a*fields[k+1]+b*fields[k+3]+c*fields[k+5];
      if(u<0 || v<0 || u>n-1 || v>n-1) {
        pixels[p+3]=0;
        continue;
      }
      const col=Math.min(n-2,Math.floor(u)),row=Math.min(n-2,Math.floor(v)),offset=(row*n+col)*4;
      // Keep the centre of a pixel crisp without stepping a thin contour.
      const fx=u-col,fy=v-row;
      const dx=fx*fx*(3-2*fx),dy=fy*fy*(3-2*fy);
      const tl=(1-dx)*(1-dy),tr=dx*(1-dy),bl=(1-dx)*dy,br=dx*dy;
      let alpha;
      for(let channel=3;channel>=0;channel--) {
        const pos=offset+channel;
        const value=tl*src[pos]+tr*src[pos+4]+bl*src[pos+stride]+br*src[pos+stride+4];
        if(channel===3) {
          pixels[p+3]=alpha=value;
          if(alpha<.5)break;
        } else pixels[p+channel]=value/alpha;
      }
    }
    g.putImageData(image,0,0);
    // Find the posed location of an atlas landmark, including control
    // reactions. Use the same inverse field used by the skin above.
    return (x,y)=>{
      let u=x,v=y;
      for(let pass=0;pass<4;pass++) {
        const col=Math.max(0,Math.min(n-1,Math.round(u)));
        const row=Math.max(0,Math.min(n-1,Math.round(v)));
        const k=(row*n+col)*6;
        u=x-a*fields[k]-b*fields[k+2]-c*fields[k+4];
        v=y-a*fields[k+1]-b*fields[k+3]-c*fields[k+5];
      }
      return [u,v];
    };
  };
}
