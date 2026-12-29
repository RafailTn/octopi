// Engraved keepers have a single continuous contour, often only a pixel
// wide on a staff or a quill. Give each joint a soft range of influence
// instead of lifting a hard cutout and guessing what was behind it.
const clamp = t => Math.max(0, Math.min(1, t));
const ease = t => clamp(t)**2 * (3 - 2*clamp(t));

function influence(n, outline) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = n;
  const g = canvas.getContext('2d');
  g.scale(n/96, n/96);
  g.filter = 'blur('+n/16+'px)';
  g.beginPath();
  for (let i=0; i<outline.length; i+=2) g.lineTo(outline[i],outline[i+1]);
  g.closePath();
  g.fill();
  return g.getImageData(0,0,n,n).data;
}

// Precompute the inverse displacement per unit of arm, follow and breath.
// Lock the ground and planted props. Leave tips free to move at the border
// unless the artwork needs a deliberate edge constraint.
function skeleton(n, {parts,still,ground=96,edge=0}, travel) {
  const fixed = still && influence(n,still);
  const fields = parts.map(p => influence(n,p.outline));
  const weights = new Float32Array(n*n*5);
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    // The toad's stepping stones need a hard stop below the soft mask.
    if(y>=ground*n/96) continue;
    const index = y*n+x, alpha = index*4+3;
    const taper = edge ? ease(Math.min(x,y,n-1-x,n-1-y)/(n*edge)) : 1;
    const free = taper * ease((n*.92-y)/(n*.24)) *
      (fixed ? 1-ease(fixed[alpha]/190) : 1);
    const i = index*5;
    weights[i] = free * ease((n*.75-y)/(n*.47)) * n*(travel ? .012 : .028);
    parts.forEach((part,j) => {
      const angle = part.angle * Math.PI/180 * .46;
      const weight = free * fields[j][alpha]/255;
      weights[i+1+j*2] = weight * (angle * (y-part.y*n/96) - (travel?.[j*2] ?? 0)*n/96);
      weights[i+2+j*2] = -weight * (angle * (x-part.x*n/96) + (travel?.[j*2+1] ?? 0)*n/96);
    });
  }
  return weights;
}

export function keeperFrame(g,source,sx,sy,n,layers,travel) {
  const weights = skeleton(n,layers,travel);
  g.drawImage(source,sx,sy,n,n,0,0,n,n);
  const original = g.getImageData(0,0,n,n);
  // A transparent one-pixel apron lets an extremity cross the edge
  // without dragging the last opaque texel into a stationary streak.
  const data = original.data, stride=(n+2)*4;
  const rgba = new Float32Array(stride*(n+2));
  for(let y=0;y<n;y++) rgba.set(data.subarray(y*n*4,(y+1)*n*4),stride*(y+1)+4);
  const ground=Math.ceil((layers.ground??96)*n/96);
  // Interpolate premultiplied colours. Otherwise transparent black shows
  // as a flickering dark fringe around moving gold highlights.
  for (let i=0;i<rgba.length;i+=4) {
    for(let c=0;c<3;c++) rgba[i+c] *= rgba[i+3];
  }
  // Find the screen position of an ink detail using the same inverse
  // displacement as the sprite. A few local iterations keep the highlight
  // on the moving tool even where two joints overlap.
  let gesture,follow,air;
  function anchor(x,y) {
    const sx=x*n/128, sy=y*n/128;
    let u=sx,v=sy;
    for(let i=0;i<4;i++) {
      const col=Math.max(0,Math.min(n-1,Math.round(u)));
      const row=Math.max(0,Math.min(n-1,Math.round(v)));
      const w=(row*n+col)*5;
      u=sx-gesture*weights[w+1]-follow*weights[w+3];
      v=sy-gesture*weights[w+2]-follow*weights[w+4]+air*weights[w];
    }
    return [u*128/n,v*128/n];
  }
  return pose => {
    ({gesture,follow,air}=pose);
    pose.anchor=anchor;
    for(let y=0; y<ground; y++) for(let x=0; x<n; x++) {
      const k=y*n+x, w=k*5, out=k*4;
      const u=x+gesture*weights[w+1]+follow*weights[w+3];
      const v=y+gesture*weights[w+2]+follow*weights[w+4]-air*weights[w];
      if(u<=-1 || u>=n || v<=-1 || v>=ground) {
        data[out+3]=0;
        continue;
      }
      const col=Math.floor(u), row=Math.floor(v), base=(row+1)*stride+(col+1)*4;
      // Favour the nearer texel without snapping a fine line between rows.
      const fx=u-col, fy=v-row;
      const dx=fx+.35*fx*(1-fx)*(2*fx-1), dy=fy+.35*fy*(1-fy)*(2*fy-1);
      const a=(1-dx)*(1-dy), b=dx*(1-dy), c=(1-dx)*dy, d=dx*dy;
      // Do not sample the toad's fixed stones into the airborne body.
      const below=ground<n && row+1===ground ? 0 : stride;
      let alpha;
      for(let channel=3;channel>=0;channel--) {
        const i=base+channel;
        const value=a*rgba[i]+b*rgba[i+4]+c*rgba[i+below]+d*rgba[i+below+4];
        if(channel===3) {
          alpha=value;
          data[out+3]=alpha;
          if(!alpha) break;
        } else data[out+channel]=value/alpha;
      }
    }
    g.putImageData(original,0,0);
  };
}
