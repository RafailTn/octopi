// These engravings mirror the live course widgets. Keep the numbers and the
// controls in HTML so zoom, touch targets and tab order survive narrow windows.
import { h, s } from '../../app/runtime/dom.js';
import { binomial, normal } from '../../engine/dist.js';

const brass = '#d7a563', light = '#ffdb91', sea = '#8bc8c9', iron = '#415365';
const rect = (x,y,width,height,fill) => s('rect',{x,y,width,height,fill});
const path = (d,fill) => s('path',{d,fill});
const label = (x,y,text,fill = light) => s('text',{x,y,fill,'text-anchor':'middle'},text);

function plate(body) {
  const layer = s('g');
  const studs = [9,391].flatMap(cx => [9,91].map(cy =>
    s('g',{},s('circle',{cx,cy,r:3,fill:brass}),path(`M${cx-2} ${cy}h4v1h-4Z`,'#452e2c'))));
  body.append(s('svg',{class:'harbour-plate',viewBox:'0 0 400 100','aria-hidden':'true'},studs,layer));
  return layer;
}

export function licence(body) {
  const layer = plate(body);
  return ({n,p,a}) => {
    const law = binomial(n,p), gate = Math.round(a), stride = 352/(n+1);
    const masses = Array.from({length:n+1},(_,i)=>law.pdf(i));
    const top = Math.max(...masses);
    const bars = masses.map((mass,i)=>{
      const x = 24+i*stride, height = 55*mass/top;
      return s('g',{},rect(x,72-height,stride-2,height,i>=gate?brass:iron),
        i>=gate && rect(x,72-height,stride-2,1.5,light),
        (n<=19 || i===gate) && label(x+stride/2,90,i,i>=gate?light:sea));
    });
    const x = 23+gate*stride;
    layer.replaceChildren(rect(20,73,360,1,iron),...bars,
      path(`M${x} 77V16l-7 -8h14l-7 8v61Z`,light),rect(x-1,15,2,61,light));
  };
}

export function lens(body,params) {
  const layer = plate(body), [lo,hi] = params.x;
  const [mu,sd] = params.args(), law = normal(mu,sd);
  const x = v=>20+360*(v-lo)/(hi-lo);
  const y = v=>76-60*law.pdf(v)/law.pdf(mu);
  const area = (start,end,fill) => {
    let d = `M${x(start)} 76`;
    for(let i=0;i<=100;i++) {
      const v = start+(end-start)*i/100;
      d += `L${x(v)} ${y(v)}`;
    }
    return path(d+`L${x(end)} 76Z`,fill);
  };
  const backdrop = area(lo,hi,iron);
  return ({a,b}) => {
    const [left,right] = [Math.min(a,b),Math.max(a,b)];
    const blades = [a,b].map((v,i)=>s('g',{},rect(x(v)-1,16,2,60,light),
      rect(x(v)-6,i?74:13,12,4,brass),label(x(v),i?92:13,i?'B':'A')));
    layer.replaceChildren(backdrop,area(left,right,brass),rect(18,76,364,1,sea),...blades);
  };
}

export function balance(body,ctx,range) {
  const layer = plate(body), [lo,hi] = range;
  const x = v=>24+352*(v-lo)/(hi-lo);
  const fixed = ctx.fixed.map((v,i)=>s('g',{},rect(x(v)-.6,42,1.2,8+6*i,sea),rect(x(v)-2,50+6*i,4,5,sea)));
  return ({mean,median,points}) => {
    const w = x(points[0].x);
    layer.replaceChildren(rect(19,38,362,7,iron),rect(19,38,362,2,brass),...fixed,
      path(`M${w-10} 36l4 -15h12l4 15Z`,brass),rect(w-3,17,6,5,light),
      path(`M${x(mean)} 45l-6 10h12Z`,light),
      path(`M${x(median)} 38l-4 -5l4 -5l4 5Z`,'#fff'),
      label(283,66,'▲  Balance · mean'),label(283,85,'◆  Middle · median','#fff'));
  };
}

export function bundle(name) {
  return h('span',{class:'lamp-bundle'},h('i',{'aria-hidden':'true'}),h('span',{},name));
}

// The first 16 entries are consecutive before the course starts thinning
// its long traces for the plot. Recover each flip from the cumulative heads.
export function strip(run) {
  let prev = 0;
  return Object.freeze(run.ys.slice(0,16).map((share,i)=>{
    const total = Math.round(share*(i+1)), bit = total-prev;
    prev = total;
    return bit;
  }));
}
