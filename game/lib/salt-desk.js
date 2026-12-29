import { h,s,button } from '../../app/runtime/dom.js';
import { loadLesson } from '../../app/runtime/lessons.js';
import * as P from '../runtime/progress.js';
import { saltLessons,netSheet,replay } from './salt-evidence.js';
import { saltMark } from './salt-workbench.js';

const p=text=>h('p',{},text);
const ink='#44281e', red='#892f25', blue='#194658';
const path=(d,stroke=ink,width=2)=>s('path',{d,stroke,'stroke-width':width,fill:'none'});
const label=(x,y,text)=>s('text',{x,y,fill:ink,'text-anchor':'middle','font-size':12},text);
const engraving=(name,...parts)=>s('svg',{viewBox:'0 0 320 134',role:'img','aria-label':name},parts);
const percent=x=>+(x*100).toFixed(1)+'%';

// Keep controls mounted when the instrument moves so keyboard focus stays put.
function switches(name,options,initial,change) {
  const keys=options.map(([id,text])=>button(text,()=>{
    keys.forEach((key,i)=>key.setAttribute('aria-pressed',String(options[i][0]===id)));
    change(id);
  },'ghost small'));
  keys.forEach((key,i)=>key.setAttribute('aria-pressed',String(options[i][0]===initial)));
  return h('div',{class:'salt-switches',role:'group','aria-label':name},keys);
}

function bench(parent) {
  const image=h('div',{class:'salt-plate'}),controls=h('div',{}),note=h('div',{class:'salt-note',role:'status'});
  parent.append(image,controls,note);
  return {image,controls,note};
}

function nets(parent,run) {
  parent.append(p(run===null?'Practice cast · The Net Mender lends you a model of the bay.':
    'The Flats · Field run '+(run+1)+' · The Net Mender lays out your five casts for each rig.'));
  const {image,controls,note}=bench(parent);
  let method='stage',n=20;
  function show() {
    const {casts,mean,sd,target}=netSheet(run,method,n);
    const x=v=>24+272*v;
    const shares=casts.map(c=>percent(c.share)).join(', ');
    image.replaceChildren(engraving('Share striped in five casts: '+shares+'. Bay share '+percent(target)+'.',
      path('M24 96H296M24 92v8M296 92v8'),
      path('M'+x(target)+' 22V96',blue),label(x(target),16,'Bay '+percent(target)),
      s('path',{d:'M'+x(mean)+' 28V96',stroke:red,'stroke-width':3,'stroke-dasharray':'4 3'}),
      casts.map((c,i)=>s('circle',{cx:x(c.share),cy:36+i*12,r:4,fill:ink})),
      label(24,115,'0%'),label(160,115,'Share striped'),label(292,115,'100%')));
    note.textContent='Five casts · '+shares+'. Expected share '+percent(mean)+' (broken line). Typical scatter '+(100*sd).toFixed(1)+' percentage points. '+
      (method==='stage'?'Even a larger net reaches only the shallows. Who never reached the clerk’s desk?':
        'Lots give both waters a chance. A larger cast reduces scatter. The harbour book has no list of every departure to draw from.');
  }
  controls.append(switches('Water sampled',[['stage','Drying stage'],['lot','Lots across the bay']],method,v=>{method=v;show();}),
    switches('Fish per cast',[[20,'20 fish'],[200,'200 fish']],n,v=>{n=v;show();}));
  show();
}

function plot(values,lo,hi,title,mark=null) {
  const x=v=>20+280*(v-lo)/(hi-lo);
  const count=mark===null?100:35;
  const bins=Array(count).fill(0);
  for(const v of values) bins[Math.max(0,Math.min(count-1,Math.floor(count*(v-lo)/(hi-lo))))]++;
  const height=78/Math.max(...bins);
  return engraving(title,path('M20 100H300'),label(160,15,title),
    bins.map((n,i)=>s('rect',{x:20+280*i/count,y:100-n*height,width:280/count*.9,height:n*height,fill:blue})),
    mark===null?null:path('M'+x(mark)+' 20V105',red,3),
    label(22,119,lo),label(298,119,hi),label(160,119,mark===null?'Value':'Difference of means'));
}

async function bell(parent) {
  const {ctx}=await loadLesson('foundations',saltLessons[1]);
  const parentName='skewed (exponential)';
  const {image,controls,note}=bench(parent);
  const values=[1,30].map(size=>replay(ctx.meansWidget(parentName,size).params,{parent:parentName,size},1000));
  const high=Math.ceil(Math.max(...values.flat()));
  let side=0;
  const tags=h('div',{});
  const labels=[null,null];
  function show() {
    const title=(side?'Back':'Face')+' · 1,000 marks';
    image.replaceChildren(plot(values[side],0,high,title));
    note.textContent='One face shows individual waits in minutes. The other shows averages of 30 independent waits. Compare spread and tail on the same horizontal scale before hanging a label.';
    function hang(v) {
      labels[side]=v;
      note.textContent=v!==side?'Check what went into a single mark on this face. Turn the plate and compare.':
        side?'Each mean combines 30 values. The bell concerns repeated averages. Individual voyages could still vary widely. A sample size of 30 is no universal rule.':
          'One draw per mark. The skew remains even when many draws fill the plate.';
    }
    tags.replaceChildren(switches('Hang a label',[[0,'Individual values'],[1,'Sample means']],labels[side],hang));
    if(labels[side]!==null) hang(labels[side]);
  }
  controls.append(switches('Turn the plate',[[0,'Face'],[1,'Reverse']],side,v=>{side=v;show();}),tags);
  show();
}

async function shuffle(parent) {
  const {ctx,lesson}=await loadLesson('foundations',saltLessons[2]);
  const params=lesson.steps.find(step=>step.kind==='explore').widget(ctx).params;
  const values=replay(params,{},2000);
  const tail=values.filter(v=>v>=ctx.observed).length;
  parent.append(p('Practice docket · Eight treated, eight controls. Each shuffle keeps the sixteen measurements and both group sizes fixed.'));
  const {image,controls,note}=bench(parent);
  function show(mark) {
    image.replaceChildren(plot(values,...params.x,'2,000 shuffles · treated − control',mark?ctx.observed:null));
    for(const key of seal.children) key.setAttribute('aria-pressed','false');
    note.textContent=mark?'Observed difference '+ctx.observed.toFixed(4)+'. '+tail+' of 2,000 shuffles reached or exceeded it. Which assumption belongs on this seal?':
      'The bars count shuffled differences. Bring the observed difference to the plate.';
  }
  const seal=switches('Seal the docket',[['null','Labels exchangeable under the null'],['guilt','The maker is guilty']],null,v=>{
    note.textContent=v==='null'?'Sealed under the assumption that treatment has no effect and labels are exchangeable. A rare difference under that assumption warrants a closer look. It gives no probability of forgery or guilt.':
      'The exercise shuffled treatment labels. It contains no evidence about a maker. Attach the assumption under which you shuffled.';
  });
  seal.hidden=true;
  controls.append(switches('Tracing paper',[[false,'Lift tracing'],[true,'Lay observed mark']],false,v=>{seal.hidden=!v;show(v);}),seal);
  show(false);
}

export function saltDebrief(id) {
  const i=saltLessons.indexOf(id);
  if(i<0 || !P.isDone(id)) return null;
  const body=h('div',{class:'salt-body'});
  const book=h('details',{class:'pilot-debrief salt-study','data-lesson':id,
    onClick:e=>e.stopPropagation(),onKeydown:e=>{if([' ','Enter'].includes(e.key))e.stopPropagation();}},
    h('summary',{},['The Librarian’s two nets','The Hermit’s bell plate','The Copyist’s seal'][i]),body);
  async function unfold(){
    if(!book.open || body.childNodes.length) return;
    if(i===0) {
      const runs=P.progress().game?.journal?.field?.['two-nets']?.runs;
      nets(body,Number.isSafeInteger(runs)&&runs>0?runs-1:null);
      return;
    }
    const waiting=p('Unfolding the plate…');
    body.append(waiting);
    try { await (i===1?bell:shuffle)(body); }
    catch(error) {
      console.error(error);
      body.append(button('Retry opening the plate',()=>{body.replaceChildren();unfold();},'ghost'));
    } finally {waiting.remove();}
  }
  book.addEventListener('toggle',unfold);
  return book;
}

function accession(appeal,state,write) {
  const page=h('details',{class:'salt-accession'},h('summary',{},'The second stamp'),
    p('Lay the forked brass punch against the catalogue cuts. The first slot holds the returns. Salt has taken the title of the other.'));
  const {image,controls,note}=bench(page);
  let slot=['returns','other'].includes(state().accession)?state().accession:null;
  function show() {
    const specimen=appeal?'Boot rubbing':'Archive specimen';
    const name=appeal?'Split awl and two stitch holes':'Inspector’s ring with three teeth';
    const x=slot==='other'?256:slot==='returns'?151:201;
    image.replaceChildren(engraving(name+'. One wide cut on the left, two narrow cuts on the right. '+
        (slot==='other'?'Both teeth fit.':slot?'The punch misses the cut.':'Punch lifted.'),
      s('g',{transform:'translate(53 62)'},saltMark(appeal?'maker':'inspector',ink)),
      label(54,118,specimen),path('M108 12V123',ink,1),
      path('M120 79H144V94H158V79H236V94H244V79H268V94H276V79H301',blue,3),
      label(151,117,'Returns'),label(256,117,'Unlabelled'),
      s('g',{transform:'translate('+x+' '+(slot?75:47)+')'},
        path('M-16 17V-9H16V17M-21 -10H21V-17H-21Z M-5 -17V-28Q-17 -46 0 -46Q17 -46 5 -28V-17',red,5))));
    note.textContent=slot==='other'?'Both teeth fit the unlabelled slot. The Archive kept a second place for records. Its contents and the reason for the gap are still unknown.':
      slot?'The returns slot has one central cut. Both teeth catch on the rim.':'Compare the spacing of the cuts. Which slot could take both teeth?';
  }
  controls.append(switches('Position the catalogue punch',[['returns','Returns'],['other','Unlabelled'],[null,'Lift punch']],slot,v=>{
    slot=v; write({accession:slot});show();
  }));
  show();
  page.append(p(appeal?'Sella identified the awl as her husband’s. The two holes on the leather are stitching marks. The catalogue punch belongs to a different tool.':
    'The Archive supplies an inspection seal. Its three teeth differ from the catalogue punch. Neither mark identifies a traveller.'));
  return page;
}

export function saltDesk(e,state,write) {
  const desk=h('details',{class:'salt-desk'},h('summary',{},'Saltstone Customs · Who was marked?'));
  if(e.witness) desk.append(h('div',{class:'salt-witness'},
    s('svg',{viewBox:'-36 -36 72 72','aria-hidden':'true'},
      e.stage==='cloth'?path('M-28 -18L14 -28L29 16L-14 28ZM-23 -13L9 -21M-14 19L22 10','#dcbd86'):
      saltMark(e.stage==='glass'?'inspector':'maker')),p(e.witness)));
  if(!e.witness && !e.stamp) desk.append(p('Salt obscures a mark beside the register. Sella keeps vigil on the Strand. You can examine the court’s papers with or without her account.'));
  if(e.stamp) desk.append(accession(e.stage==='appeal',state,write));
  for(const id of e.lessons) desk.append(saltDebrief(id));
  return desk;
}
