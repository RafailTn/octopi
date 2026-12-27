// Joint centres and reach in percentages of the sprite cell. Residents use
// their actual prop locations. A signed arc sets the direction of the gesture.
export const residentsIdle = {
  fen:['swing',34,48,31,9], pip:['peek',55,44,28,-10],
  orra:['scan',53,43,43,6], net:['stitch',64,47,26,10],
  sella:['stitch',58,52,25,-9], bottle:['lift',51,58,39,5],
  widow:['bow',49,45,38,7], post:['lift',54,49,26,-11],
  passenger:['swing',33,46,34,-6], apprentice:['tick',57,52,22,10],
  prism:['polish',61,57,23,-12], choir:['sing',51,44,36,-6],
  brother1:['polish',62,56,22,11], brother2:['lift',53,52,29,-12],
  brother3:['nod',51,46,36,9], miner:['swing',68,58,35,7],
  neris:['lift',61,55,33,-7], pilgrim:['nod',48,45,34,-8],
  hermit:['bow',49,46,39,5], pockets:['stitch',47,57,32,-7],
  cartographer:['scan',54,47,37,8], astronomer:['peek',45,47,37,6],
  snow:['polish',58,59,25,9], window:['lift',53,50,33,-5],
  blank:['peek',52,48,39,-7], mould:['lift',46,53,28,8],
  shepherd:['nod',44,40,36,7], counter:['stitch',58,57,30,7],
  tired:['doze',43,53,37,10], tender:['scan',49,48,38,-8],
  student:['bow',51,45,34,8], garden:['pour',48,58,33,12],
  pearl:['tick',49,47,31,8], name:['peek',50,50,36,11],
  fern:['swing',44,55,48,9], crier:['ring',38,54,30,14],
  nurse:['sing',52,48,37,-7], frog:['lift',55,56,30,-6],
  maro:['ring',52,52,28,-13], rain:['swing',69,55,29,6],
  courier:['scan',49,45,34,10], scribe:['stitch',55,55,24,-10],
  clerk:['lift',51,55,32,5], engineer:['tick',59,57,27,-10],
  village:['nod',49,46,36,6], hospital:['bow',48,46,36,9],
  operator:['ring',56,54,26,8], ferry:['swing',55,57,30,-8]
};

// Small secondary motions attached to props, in the resident sheet's 96px cells.
const accents = {
  fen:['lamp',32,62], miner:['lamp',53,14], hermit:['lamp',82,51],
  rain:['lamp',72,29], prism:['glint',68,54], pilgrim:['glint',75,38],
  astronomer:['glint',81,36], window:['glint',67,35], operator:['glint',66,41],
  bottle:['glint',65,48], apprentice:['glint',63,54], pearl:['glint',53,51],
  frog:['steam',70,48], counter:['spores',60,47], fern:['spores',33,44],
  shepherd:['spores',47,17], garden:['drops',79,58]
};

const keepers = {
  foundations:['peek','claws','doze','wave','coil','nod','bow','wings'],
  maths:['scan','pulse','guard','peek','bow','nod','wave','lift'],
  modelling:['scan','claws','lift','doze','wings','swing','peek','pulse'],
  causal:['lift','tick','wings','swing','wave','stitch','guard','nod']
};
const guards = {
  foundations:['guard','lift'],
  maths:['tick','scan','pulse','wings','lift','guard','bow','swing','coil','guard'],
  modelling:['bow','swing','guard','stitch','wave','tick','pulse','scan'],
  causal:['lift','coil','swing','guard','peek']
};
const mobs = {
  foundations:['claws','pulse','peek'], maths:['wings','coil','claws'],
  modelling:['wings','pulse','wave'], causal:['nod','scan','coil']
};
const bosses = {
  foundations:['claws','doze','coil','wave'], maths:['pulse','wave','wings','coil'],
  modelling:['wave','sing','claws','coil'], causal:['swing','pour','guard','scan']
};
const scientists = ['scan','nod','peek','bow','tick','doze','nod','scan','sing',
  'peek','bow','scan','nod','tick','bow','peek','doze','scan'];

// Model the hand, head or paired appendages separately from the rib cage.
// Repeated sprites keep their character's gesture with individual timing.
export function rigFor(kind,island,cell,id) {
  const role = {keeper:keepers, scout:keepers, guardian:guards, creature:mobs, boss:bosses};
  const action = kind==='companion' ? scientists[cell] : role[kind]?.[island]?.[cell];
  let seed=2166136261;
  for (const c of [kind,island,cell,id].join('/')) seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;
  const [move,x,y,r,arc]=kind==='resident' ? residentsIdle[id] : [action,50,46,43,seed&1?7:-7];
  return {move,x,y,r,arc,accent:kind==='resident'?accents[id]:null,phase:seed%8000,period:4400+(seed>>>8)%3500,breath:480+(seed>>>16)%320};
}

const bump=t=>Math.abs(t)<1 ? .5+.5*Math.cos(Math.PI*t) : 0;
export function pose(rig,ms) {
  const t=ms+rig.phase, u=(t%rig.period)/rig.period;
  const air=Math.sin(t/rig.breath);
  const beat=bump((u-.35)/.16), echo=bump((u-.60)/.11);
  const swing=Math.sin(u*Math.PI*2);
  let angle;
  switch (rig.move) {
    case 'ring': angle=beat-echo+.42*bump((u-.8)/.09); break;
    case 'nod': angle=beat+.6*echo; break;
    case 'scan': angle=beat-bump((u-.74)/.22); break;
    case 'stitch': angle=beat+.8*echo+.52*bump((u-.82)/.08); break;
    case 'tick': angle=Math.tanh(5*Math.sin(6*Math.PI*u))*.7; break;
    case 'polish': angle=Math.sin(8*Math.PI*u)*bump((u-.5)/.43); break;
    case 'peek': angle=-bump((u-.48)/.25); break;
    case 'lift': angle=bump((u-.53)/.32); break;
    case 'sing': angle=-beat-.5*echo; break;
    case 'pour': angle=bump((u-.5)/.42); break;
    case 'doze': angle=bump((u-.62)/.37)-.25*bump((u-.1)/.08); break;
    case 'bow': angle=bump((u-.45)/.33); break;
    case 'guard': angle=.55*beat-.3*echo; break;
    case 'wings': angle=.55*Math.sin(4*Math.PI*u)+.6*beat; break;
    case 'claws': angle=beat-.7*echo; break;
    case 'pulse': angle=.6*air+.4*beat; break;
    case 'wave': angle=Math.sin(4*Math.PI*u); break;
    case 'coil': angle=swing; break;
    case 'swing': angle=.7*swing+.3*Math.sin(4*Math.PI*u); break;
    default: throw new Error('Missing idle gesture');
  }
  return {air,angle:angle*rig.arc*Math.PI/180, sway:swing};
}

// Cache joint weights once at native pixel resolution. Sample the untouched
// source at each pose, so cutout edges never separate or accumulate blur.
function joint(rig,x,y) {
  let {x:cx,y:cy,r,move}=rig;
  let side=1;
  if (move==='wings'||move==='claws') {
    side=x<50?-1:1;
    cx=50+side*18;
    cy=move==='wings'?46:57;
    r=48;
  }
  const dx=x-cx, dy=y-cy;
  const d=Math.min(1,Math.hypot(dx,dy)/r);
  // Keep the gripped object rigid near its centre and blend at the wrist.
  const blend=Math.max(0,(d-.36)/.64);
  const weight=1-blend*blend*(3-2*blend);
  const reach=move==='wings'||move==='claws'?Math.min(1,Math.abs(x-50)/20):1;
  const w=weight*reach*side;
  if (move==='pulse') return [dx*weight,dy*weight];
  if (move==='coil') return [35*weight,0];
  if (move==='wave') return [24*Math.sin(y*.085)*weight,0];
  if (move==='lift'||move==='stitch'||move==='polish') return [-dy*w,(dx+14)*w];
  if (move==='bow'||move==='doze'||move==='nod') return [-dy*w,(dx+11)*w];
  return [-dy*w,dx*w];
}

function propEffect(g,rig,ms,weights,pose) {
  const [kind,x,y]=rig.accent, i=(96*y+x)*4;
  const cx=Math.round(x+weights[i]*pose.angle+weights[i+2]*pose.sway);
  const cy=Math.round(y+weights[i+1]*pose.angle-weights[i+3]*pose.air);
  const time=ms+rig.phase, t=(time%rig.period)/rig.period;
  g.save();
  if (kind==='lamp') {
    const glow=g.createRadialGradient(cx,cy,0,cx,cy,13);
    glow.addColorStop(0,'#fff6b8');
    glow.addColorStop(1,'#ffb64300');
    g.globalAlpha=.55+.19*Math.sin(time/167)+.12*Math.sin(time/68);
    g.fillStyle=glow;
    g.fillRect(cx-13,cy-13,26,26);
  } else if (kind==='glint') {
    const flash=bump((t-.52)/.09);
    g.globalAlpha=flash;
    g.fillStyle='#ffface';
    const r=Math.round(5*flash);
    g.fillRect(cx-r,cy-1,2*r,2);
    g.fillRect(cx-1,cy-r,2,2*r);
  } else {
    const drop=kind==='drops';
    g.fillStyle=drop?'#91dcff':kind==='steam'?'#ffebda':'#ffdf89';
    for (let j=0;j<3;j++) {
      const age=(t*2+j/3)%1;
      g.globalAlpha=Math.sin(age*Math.PI)*(kind==='steam'?.42:.86);
      const drift=drop?age*5:Math.sin(age*5+j)*(kind==='steam'?3:10);
      g.fillRect(cx+Math.round(drift),cy+Math.round(drop?16*age*age:-20*age),2,drop?3:2);
    }
  }
  g.restore();
}

export function idleFrame(source,sx,sy,n,rig) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=n;
  canvas.box=source.box;
  canvas.idle=true;
  const g=canvas.getContext('2d');
  g.drawImage(source,sx,sy,n,n,0,0,n,n);
  const pixels=new Uint32Array(g.getImageData(0,0,n,n).data.buffer);
  const image=g.createImageData(n,n), out=new Uint32Array(image.data.buffer);
  const weights=new Float32Array(n*n*4);
  const base=(source.box?.y??0)+(source.box?.h??n);
  const scale=(source.box?.h??n)/100;
  for(let y=0;y<n;y++) {
    // All joints taper to zero well above the feet.
    const height=(base-y)/scale;
    const planted=Math.min(1,Math.max(0,(height-19)/37));
    for(let x=0;x<n;x++) {
      const [dx,dy]=joint(rig,50+(x-n/2)/scale,100-height);
      const k=(y*n+x)*4;
      weights[k]=scale*planted*dx;
      weights[k+1]=scale*planted*dy;
      weights[k+2]=scale*planted*1.35;
      weights[k+3]=scale*planted*(rig.move==='sing'?1.9:1.15);
    }
  }
  let last=-1;
  return ms=>{
    const frame=Math.floor(ms/60);
    if(frame===last) return canvas;
    last=frame;
    const current=pose(rig,frame*60);
    const {air,angle,sway}=current;
    for(let y=0,i=0;y<n;y++) for(let x=0;x<n;x++,i++) {
      const k=i*4;
      const xx=Math.round(x-angle*weights[k]-sway*weights[k+2]);
      const yy=Math.round(y-angle*weights[k+1]+air*weights[k+3]);
      out[i]=xx<0||xx>=n||yy<0||yy>=n?0:pixels[yy*n+xx];
    }
    g.putImageData(image,0,0);
    if (rig.accent) propEffect(g,rig,frame*60,weights,current);
    return canvas;
  };
}
