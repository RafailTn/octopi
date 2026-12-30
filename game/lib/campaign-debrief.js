import { mountPlotZoom } from './lesson-instruments.js';
import { keysMargin } from './keys-watch.js';
import { studyTrail,firstLead } from './dispatches.js';
import { destination } from './destination.js';
import { questTarget } from './indoor-quests.js';
// The keeper's finish scene and the Journal share one local, ungraded replay.
// A linked appearance reuses its home experiment without writing to that record.
import { h,button } from '../../app/runtime/dom.js';
import { loadLesson } from '../../app/runtime/lessons.js';
import { findLesson } from '../../content/course.js';
import { present } from './records.js';
import { keeperFor } from './keepers.js';
import { studyRecord,studyContext,prepareStudy } from './campaign-study.js';
import * as P from '../runtime/progress.js';

const p=text=>h('p',{},text);
const key=(label,fn)=>button(label,fn,'small ghost');
const pct=v=>(100*v).toFixed(1)+'%';

export function campaignKeeper(id,island,filed) {
  const record=studyRecord(id,island);
  if(!record) return null;
  const {clue,testimony}=studyContext(record,P.progress());
  if(!filed) return testimony?'I have the papers from “'+record.tale.title+'”. Try this exercise first. Then compare your results with those papers.':null;
  const lead=clue?'The guardian’s entry is beside your comparison.':testimony?'Lay your findings beside “'+record.tale.title+'”.':
    'I’ll leave the comparison with the district papers in your Journal.';
  return record.action+'. '+lead;
}

// Wrecklight's four physical records share the source experiment. The lamp
// does not identify a caller, the chart does not identify a particular ship.
function wrecklight(record,ctx,host) {
  const strip=h('div',{class:'wreck-strip'});
  const text=h('output',{'aria-live':'polite'});
  strip.append(text);
  host.append(strip);
  switch(record.id) {
    case 'f09-power': {
      const watch=(title,code)=>{
        const field=h('output',{});
        const bell=key(title,()=>{
          text.textContent=code==='false'?'A false alarm means the bell rang when there was no effect. Count these among all trials with no effect.':
            'A missed call means the bell stayed silent despite a real effect. Count these among all trials with that effect.';
          for(const k of strip.querySelectorAll('button')) k.setAttribute('aria-pressed',String(k===bell));
        });
        strip.append(h('div',{},bell,field));
        return field;
      };
      const a=watch('False bell','false'), b=watch('Missed call','miss');
      return st=>{
        a.textContent=pct(ctx.alphaAt(st.cut));
        b.textContent=pct(1-ctx.powerAt(st.d,st.n,st.cut));
      };
    }
    case 'f10-intervals':return st=>{
      text.textContent=st.shown+' surveys · '+st.misses+' misses · true mean fixed at '+ctx.mu+'. The lake survey cannot count vessels excluded from a register.';
    };
    case 'f11-correlation':{
      const xs=ctx.sets.A.map(p=>p.x),lo=Math.min(...xs),hi=Math.max(...xs),f=ctx.fits.A;
      const input=h('input',{type:'range',min:lo,max:hi+1,step:.1,value:lo,'aria-label':'Hours of light per day on the botanist’s ruler'});
      const trace=()=>{
        const x=+input.value;
        text.textContent='Botanist’s set A · '+x.toFixed(1)+' hours · '+
          (x>hi?'past the last observation at '+hi+' h. The projected mark is provisional.':
          'fitted growth '+(f.intercept+f.slope*x).toFixed(2)+' cm. Observed range '+lo+'–'+hi+' h.');
      };
      input.oninput=trace;
      strip.prepend(input,key('Last observed mark',()=>{input.value=hi;trace();}));
      trace();
      return st=>{strip.hidden=st.set!=='A';};
    }
    case 'f12-many-tests':{
      const dispatch=P.progress().game?.quests?.stories?.done?.['nine/carbon'];
      const docket=h('div',{class:'wreck-docket','aria-hidden':'true'});
      const rigs=[['One planned test',1],['Twenty independent tests',ctx.m1],['Nine copies',9]];
      const keys=rigs.map(([name],i)=>key(name,()=>lay(i)));
      function lay(i) {
        const n=rigs[i][1];
        keys.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
        docket.replaceChildren(...Array.from({length:n},(_,j)=>h('i',{},i===2?'I':j+1)));
        text.textContent=i===2?(dispatch?'The Postman found one dispatch for the Widow’s nine papers. No test rate is known for them.':
          'Practice docket · One report copied nine times. Copies provide no new independent observations.'):
          'All null · '+pct(ctx.alpha)+' per test · chance of at least one false alarm '+pct(i===0?ctx.alpha:ctx.fwer1)+'.';
      }
      strip.prepend(docket,...keys);
      lay(0);
    }
  }
}

// Some records make two different comparisons. Keep a second tracing
// independent of the original experiment rather than changing its dataset.
function tracing(record,ctx,parent) {
  if(record.island==='foundations') return wrecklight(record,ctx,parent);
  const panel=h('div',{class:'wreck-strip'}),line=h('output',{'aria-live':'polite'});
  function pair(a,b,read) {
    const keys=[a,b].map((name,i)=>key(name,()=>turn(i)));
    function turn(i){
      keys.forEach((button,j)=>button.setAttribute('aria-pressed',String(i===j)));
      line.textContent=read(i);
    }
    panel.append(...keys,line);
    parent.append(panel);
    turn(0);
  }
  switch(record.id) {
    case 'f02-conditional':{
      let current,flagged=false;
      const show=()=>{
        if(!current)return '';
        const [hit,miss,falseFlag]=current.counts;
        const num=flagged?hit:hit+miss,den=flagged?hit+falseFlag:current.total;
        return (flagged?'Corrupt among flags':'Corrupt among all manuscripts')+' · '+num+' / '+den+' = '+pct(num/den);
      };
      pair('All sightings','Flagged only',i=>{flagged=!!i;return show();});
      return st=>{current=st;line.textContent=show();};
    }
    case 'm07-loss':
      pair('Even stakes','Costly underestimate',i=>{
        const cost=i?ctx.UNDER:1, target=i?ctx.windQ:ctx.wind.mu;
        return 'Peak wind exercise · A low forecast costs '+cost+' per km/h and a high one costs 1. '+
          'Aim for the '+(i?100*ctx.windShare:50)+'th percentile · '+target.toFixed(1)+' km/h. '+
          'What would the keeper need to know about the cost of a missed tide?';
      });
      break;
    case 'm15-categorical':{
      const {aM,aF}=ctx.sex;
      pair('Female baseline','Male baseline',i=>'Same fitted means · baseline '+(i?aM:aF).toFixed(2)+' cm · contrast '+(i?aF-aM:aM-aF).toFixed(2)+' cm. The plot below instead compares priors.');
      break;
    }
    case 'm32-aggregated-binomial':{
      const {k,n}=ctx.ex;
      pair('One count','Open trial slips',i=>i?'Practice slips · '+Array.from({length:n},(_,j)=>j<k?1:0).join('  ·  '):'Practice ledger · '+k+' admissions in '+n+' applications.');
      break;
    }
    case 'm33-poisson':
      pair('Raw ledger rows','Attach exposure',i=>i?
        'Monastery simulation · with the days offset, fitted daily rates '+ctx.lamOld.mean.toFixed(2)+' and '+ctx.lamNew.mean.toFixed(2)+'.':
        'Monastery simulation · means '+ctx.meanOld.toFixed(2)+' per day and '+ctx.meanNew.toFixed(2)+' per week. The two rows have different units.');
      break;
    case 'c13-four-steps':{
      const seals=['Model','Identify','Estimate','Refute'];
      const guidance=[
        'Start by drawing the assumed causes of both treatment and outcome.',
        'Before estimating, use the graph to decide whether the effect can be expressed using the observed data.',
        'A refutation check needs an estimate to challenge.'
      ];
      const tools=seals.map((name,i)=>key(name,()=>{
        if(i!==placed){line.textContent=guidance[placed];return;}
        tools[i].disabled=true;
        line.textContent=seals.slice(0,++placed).join(' → ')+
          (placed===seals.length?' · Can a biased analysis pass the same placebo check? Compare the two estimates below.':'');
      }));
      let placed=0;
      panel.append(tools[2],tools[1],tools[3],tools[0],key('Lift seals',()=>{
        tools.forEach(b=>b.disabled=false);placed=0;line.textContent='';
      }),line);
      parent.append(panel);
    }
  }
}

function mountPlate(parent,record,loaded) {
  const {positions,spec,caption}=prepareStudy(record,loaded);
  const controls=h('div',{class:'plate-keys',role:'group','aria-label':record.action});
  const figure=h('div',{class:'step-widget plate-widget'});
  const line=h('div',{class:'plate-reading',role:'status'});
  const update=tracing(record,loaded.ctx,parent);
  parent.append(controls,p(caption),figure,line);
  let fixed=false;
  const choices=[record.left,record.right].map((name,i)=>key(name,()=>set(i)));
  function mark(i) {
    choices.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    line.textContent=i===0?'Take a reading, then try “'+record.right+'”.':i===1?record.why:
      i===2?'Two arrows meet at B. Without selection the collider blocks the path. Conditioning on B can open it.':
      'Free setting · Move either brass stop back into place to repeat the comparison.';
  }
  controls.append(...choices);
  if(record.id==='c08-chains-forks-colliders' && record.island==='causal'){
    positions.push({...positions[0],edges:[['A','B'],['C','B']]});
    const third=key('Collider',()=>set(2));
    choices.push(third);
    controls.append(third);
  }
  const widget=spec.def.create(figure,spec.params,{emit:st=>{
    update?.(st);
    if(!fixed)mark(-1);
  }});
  mountPlotZoom(figure);
  function set(i){
    fixed=true;
    try {
      widget.setState(structuredClone(positions[i]));
      update?.(widget.getState());
      mark(i);
    } finally {fixed=false;}
  }
  set(0);
  return ()=>widget.destroy?.();
}

export function campaignDebrief(id,island,reuse) {
  if(!P.isDone(id)) return null;
  const record=studyRecord(id,island);
  if(!record) return null;
  const sources=h('div',{class:'plate-sources'});
  const meta=findLesson(id);
  const body=h('div',{class:'plate-body'});
  const desk=h('details',{class:'pilot-debrief campaign-study','data-lesson':id,'data-island':record.island,
    onClick:e=>e.stopPropagation(),onKeydown:e=>{if([' ','Enter'].includes(e.key))e.stopPropagation();}},
    h('summary',{},record.action),h('div',{class:'plate-box'},
      h('small',{},keeperFor(id,record.island).name+' · '+record.instrument+(meta.track===record.island?'':' · Borrowed record')),
      body,sources));
  // Plot observers and animations must stop on an ancestor closing, world
  // dialogue replacement or route change. No source context lives in a cache.
  let dispose,observer,revision=0;
  function close(){
    revision++;
    observer?.disconnect();
    if(desk.open) desk.open=false;
    dispose?.();
    dispose=null;
    body.replaceChildren();
  }
  function visible(){
    return desk.open && desk.isConnected && !desk.parentElement.closest('details:not([open]),[hidden]');
  }
  async function refresh() {
    if(!visible())return close();
    if(body.hasChildNodes())return;
    const token=++revision;
    observer=new MutationObserver(refresh);
    for(let n=desk.parentElement;n;n=n.parentElement)observer.observe(n,{childList:true,attributes:true,attributeFilter:['open','hidden']});
    const state=P.progress();
    const {clue,testimony}=studyContext(record,state);
    const trail=studyTrail(record,state);
    sources.replaceChildren();
    if(record.island==='causal') sources.append(p(keysMargin(record.id)));
    const met=state.game?.memories?.voices?.[trail.person.id]?.count;
    if(met) sources.append(p('Compare field notes with '+destination(trail.person.id,state)+'.'));
    if(trail.next) {
      const first=trail.next===record.tale.steps[0];
      const lead=first ? firstLead(record) : record.tale.title+' · '+trail.next.verb;
      sources.append(p(lead+' — '+destination(questTarget(record.tale,trail.next),state,{placeOnly:first && !state.game?.memories?.voices?.[trail.next.at]?.count})));
    }
    if(trail.fragment) {
      const fragment=h('details',{class:'plate-fragment'},h('summary',{},trail.boss+' · '+trail.fragment));
      fragment.append(p(trail.reading));
      sources.append(fragment);
    }
    if(clue)sources.append(h('blockquote',{},h('b',{},'Guardian’s entry · '),clue));
    if(testimony)sources.append(h('blockquote',{},h('b',{},record.tale.title+' · '),trail.decision || testimony));
    body.append(p('Opening the practice record…'));
    try {
      const loaded=reuse || await loadLesson(meta.track,id);
      if(token!==revision || !visible())return;
      body.replaceChildren();
      dispose=mountPlate(body,record,reuse?loaded:{...loaded,lesson:present(loaded.lesson,record.island)});
    } catch(error) {
      if(token!==revision)return;
      console.error(error);
      body.replaceChildren(p('Could not open this record.'),key('Retry',()=>{close();desk.open=true;refresh();}));
    }
  }
  desk.addEventListener('toggle',refresh);
  return desk;
}
