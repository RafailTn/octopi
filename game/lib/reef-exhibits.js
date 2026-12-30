// Eight reversible readings of the existing Foundry exhibits. Only the
// enclosing district report can file a finding. Sketches show relationships,
// never recovered measurements or additional evidence about the flood.
import { h,s,button } from '../../app/runtime/dom.js';

const gold='#ecc689', light='#f6ead1', mint='#89e0cc', rust='#ff9979', ink='#12212b';
const line=(d,stroke=gold,w=2,dash)=>s('path',{d,fill:'none',stroke,'stroke-width':w,'stroke-dasharray':dash});
const box=(x,y,width,height,fill=ink,stroke=gold)=>s('rect',{x,y,width,height,fill,stroke,rx:2});
const dot=(cx,cy,r,fill=mint,stroke=ink)=>s('circle',{cx,cy,r,fill,stroke});
const at=(x,y,...items)=>s('g',{transform:'translate('+x+' '+y+')'},items);
const label=(x,y,text,fill=light)=>s('text',{x,y,'text-anchor':'middle','font-size':15,fill},text);
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const cross=(x,y)=>line('M'+(x-5)+' '+(y-5)+'l10 10m0 -10l-10 10',rust,3);
const plate=(text,items)=>s('svg',{viewBox:'0 0 320 136',role:'img','aria-label':text},
  box(2,2,316,132),box(7,7,306,122,'none','#776341'),
  [13,307].map(x=>[13,123].map(y=>dot(x,y,2,gold))),items);

function watches(mode) {
  const track=(y,marks)=>at(113,y,line('M0 0H178',gold,1),marks.map(x=>line('M'+x+' -10v20',mint,4)));
  return [
    label(59,42,'Log'),label(59,85,'Replica'),
    track(37,[6,19,30,138,149,164]),track(80,[6,29,60,101,132,164]),
    mode?at(113,0,line('M30 22v-6h108v6M60 66v-6h41v6',rust,2)):null,
    label(160,115,mode?'0 of 1,000 reach the logged gap':'Same tally · Different spacing',gold)
  ];
}

// The independent cracks have one common probability. No probability value
// is needed to check the support of the count.
export function kilnLoad(n) {
  return {cracked:Math.min(n,12),intact:Math.max(0,12-n),excess:Math.max(n-12,0)};
}

// In this illustrative beta-binomial prior, k = alpha + beta. The posterior
// mean is a weighted average on the probability scale, without invented data.
export const priorWeight=(k,n)=>k/(k+n);

const works={
  'modelling/0':{
    title:'The watch drum',options:['Count signals','Measure longest silence'],
    read:mode=>mode?'None of the 1,000 replicas reaches the recorded silence. That discrepancy warrants a check. A finite run cannot prove a longer silence impossible.':
      'On the two schematic strips the tally agrees. Measure the spaces between signals.',
    draw:watches
  },
  'modelling/1':{
    title:'The leaking gauge',options:['Sight the line','Widen the band','Try a bend'],
    read:mode=>[
      'The gauge underpredicts at both ends and overpredicts in the middle. Follow the three offsets.',
      'The marks fit inside a wider band. The signs of the errors still run plus, minus, plus.',
      'A curve could follow the bend. Reserve a fresh strip of readings to test it before changing the gauge.'
    ][mode],
    draw:mode=>[
      line('M32 17V101H290','#8e8d77',1),
      mode===1?box(36,23,249,70,'#245054',mint):null,
      line('M37 58H285',gold,2,mode===2?'5 5':null),
      [[53,31],[160,83],[267,31]].map(([x,y])=>[line('M'+x+' 58V'+y,rust,2,'3 2'),dot(x,y,5),label(x+13,y+4,y<58?'+':'−')]),
      mode===2?line('M53 31Q160 135 267 31',mint,2):null,
      label(160,119,mode===2?'Candidate · Untested on fresh rain':'Offsets from the fitted line',gold)]
  },
  'modelling/2':{
    title:'The village relay',options:['Ring the bell','Clamp evacuation','Release the relay'],
    read:mode=>mode===1?'Fixing evacuation cuts the incoming arrow from the bell. Evacuation can still affect losses, but it no longer responds to the bell.':
      mode===2?'With the clamp released, evacuation can respond to the bell again. The total question includes what happens along this path.':
      'A bell can change whether people leave, and leaving can change losses. Clamp evacuation and trace what stops.',
    draw:mode=>[
      line('M49 32q-14 3 -14 22l-5 8h38l-5 -8q0 -19 -14 -22Z M45 67q4 9 8 0'),
      line('M75 53h55m-8 -7l8 7 -8 7',mode===1?rust:mint,2,mode===1?'3 3':null),
      mode===1?cross(100,53):null,
      box(136,30,48,46,mode===1?'#57392f':'#19403e'),
      many(3,i=>[dot(147+i*13,45,4,light),line('M'+(147+i*13)+' 50v16',light,4)]),
      // Clamp the node without crossing out the people or the outgoing path.
      mode===1?line('M140 36v-7h40v7M140 70v7h40v-7',rust,3):null,
      line('M190 53h49m-9 -7l9 7 -9 7',mint),
      box(245,30,40,47),many(4,i=>line('M252 '+(39+i*9)+'h26',light,1)),
      label(49,104,'Bell'),label(160,104,mode===1?'Fixed':'Evacuation'),label(265,104,'Losses')]
  },
  'modelling/3':{
    title:'The trial garden',options:['Split households','Hold out a village'],
    read:mode=>mode?'The test households now draw from a well absent from fitting. Repeat with other whole villages to assess transfer.':
      'Each well feeds both sets. A household may be new while its village is already familiar. Move the split to the village boundary.',
    draw:mode=>[
      [86,234].map((x,i)=>at(x,0,label(0,27,'Well '+(i?'B':'A')),dot(0,46,11,ink,gold),dot(0,46,6,mint),
        [-29,29].map((dx,j)=>{
          const test=mode?i:j;
          return [line('M0 57V64H'+dx+'v9',mint),at(dx,79,line('M-16 0L0 -10L16 0'),box(-13,0,26,16,test?'#4a342c':'#19403e',test?rust:mint),
            label(0,34,test?'Test':'Fit',test?rust:mint))];
        }))),
      mode?line('M160 20V115',rust,2,'4 4'):null]
  },
  'modelling/4':{
    title:'The flooded loop',options:['Inspect one chain','Compare all four','Mark both peaks'],
    read:mode=>[
      'One trace looks steady over time. Pull back the shutter to see where the other walkers began.',
      'Two chains stay high and two stay low. Within-chain steadiness can conceal disagreement between chains.',
      'None of these sketches crosses the gap. An even split of starting points cannot tell us the relative mass of the peaks.'
    ][mode],
    draw:mode=>[
      mode===2?[box(39,15,238,41,'#1b3d42',mint),box(39,75,238,41,'#47342d',rust)]:null,
      many(mode?4:1,i=>{
        const y=[25,46,85,106][i];
        const pts=many(32,j=>(45+j*7.2)+','+(y+Math.sin(j*2.7+i)*3+Math.sin(j*4)*2));
        return [label(26,y+4,i+1),line('M'+pts.join('L'),i<2?mint:rust,2,i%2?'4 2':null)];
      }),mode?line('M41 65H276',gold,1,'4 4'):label(160,81,'Three covered tracks',gold)]
  },
  'modelling/5':{
    title:'The kiln tray',slider:['Proposed cracked count',0,14,12],
    read:n=>n>12?n+' cracks would require more than twelve vessels. A Poisson model with positive rate can propose such counts. A binomial count here cannot.':
      n+' cracked, '+kilnLoad(n).intact+' intact. Every vessel has one place. Try advancing the proposed count beyond the rim.',
    draw:n=>[
      box(21,19,217,78,'#282d30'),many(12,i=>at(43+i%6*34,42+Math.floor(i/6)*33,
        line('M-5 -12h10v5Q16 3 6 11h-12Q-16 3 -5 -7Z',i<n?rust:mint,2),
        i<n?line('M-2 -10l5 8 -6 4 5 9',light,2):null)),
      box(249,19,49,78,'#412f2c',rust),many(kilnLoad(n).excess,i=>cross(273,40+i*32)),
      label(131,117,'12 slots'),label(273,117,'Excess',rust)]
  },
  'modelling/6':{
    title:'The forecast loom',slider:['Illustrative prior strength',1,40,4],
    read:k=>'Practice scale · In a beta–binomial loom with prior strength '+k+', the shared mean carries '+(100*priorWeight(k,4)).toFixed(1)+'% of the weight for four tanks and '+(100*priorWeight(k,400)).toFixed(1)+'% for four hundred. The actual prior strength is unknown.',
    draw:k=>[
      label(160,27,'Shared weight      /      Local weight',gold),
      [4,400].map((n,i)=>{
        const x=82+210*priorWeight(k,n);
        return at(0,53+i*40,label(42,5,n),box(82,-10,210,20,'#235253'),box(82,-10,x-82,20,'#87512e'),
          line('M'+x+' -16v32',light,3),dot(x,0,4,light));
      }),label(160,121,'Same reported share · Different pull')]
  },
  'modelling/7':{
    title:'The receipt archive',options:['Alarm shelf','Open quiet shelf','Match outcomes'],
    read:mode=>[
      'The surviving shelf can reveal a false alarm. Where would a missed storm be filed?',
      'The quiet shelf is empty. A missing outcome is different from a calm night. Request both the quiet forecasts and what followed.',
      'The cross marks the cell to recover. A quiet forecast followed by a storm is a miss. We need the missing records before estimating the rate.'
    ][mode],
    draw:mode=>[
      label(158,26,'Storm'),label(253,26,'Calm'),label(59,53,'Alarm'),label(59,92,'Quiet'),
      box(112,33,90,31),box(207,33,90,31),label(157,54,'Hit'),label(252,54,'False alarm'),
      mode?[box(112,72,90,31,ink,rust),box(207,72,90,31,ink,rust),label(252,93,'?',rust),
        mode===2?[cross(126,87),label(165,93,'Miss',rust)]:label(157,93,'?',rust)]:box(112,72,185,31,'#695137'),
      label(160,121,mode?'Missing outcomes · No counts':'Quiet shelf sealed',gold)]
  }
};

export function reefExhibit(id) {
  const spec=works[id];
  if(!Object.hasOwn(works,id))return null;
  const sketch=h('div',{class:'reef-sketch'});
  const reading=h('p',{class:'reef-reading','aria-live':'polite'});
  const buttons=[];
  const controls=h('div',{class:'reef-switches',role:'group','aria-label':spec.title});
  function draw(value){
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===value)));
    reading.textContent=spec.read(value);
    sketch.replaceChildren(plate(spec.title+' · schematic',spec.draw(value)));
  }
  if(spec.slider){
    const [label,min,max,value]=spec.slider;
    const input=h('input',{type:'range',min,max,step:1,value,'aria-label':label});
    const number=h('output',{},value);
    input.oninput=()=>{number.textContent=input.value;draw(+input.value);};
    controls.append(h('label',{},label,' · ',number,input));
    draw(value);
  } else {
    spec.options.forEach((name,i)=>buttons.push(button(name,()=>draw(i),'ghost small')));
    controls.append(...buttons);
    draw(0);
  }
  return h('section',{class:'reef-exhibit','data-reef':id},h('h5',{},spec.title),sketch,controls,reading);
}
