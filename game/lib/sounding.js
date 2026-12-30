import { audio } from './audio.js';
// A hand-operated cross-section of the flooded beacon well. The same rope
// length, contact and prompts are available as text beside the illustration.
import { h,s } from '../../app/runtime/dom.js';
import { HATCH,operate,readWell,route,storeWell } from './well.js';
import { passage } from './well-passage.js';

function sounding(onDepth) {
  const path=(d,stroke,fill='none',width=1.5)=>s('path',{d,stroke,fill,'stroke-width':width,'stroke-linejoin':'round'});
  const gold='#ecc17e', rust='#ab7555', light='#99d9d4', wood='#463542', deep='#101827';
  const plumb=s('line',{x1:217,x2:217,y1:-4,stroke:gold,'stroke-width':1.4});
  const lamp=s('g',{},s('circle',{r:23,fill:'url(#shell-glow)'}),
    path('M-7 0Q-7-8 0-7Q8-7 7 0L2 6H-2Z',gold,'#f9dfa6'),
    path('M-4-3L-1 5 M0-4V5 M4-3L1 5',rust,'none',1));
  const contact=s('g',{},...[8,15,23].map(r=>s('ellipse',{cx:217,cy:100,rx:r,ry:r*.38,stroke:gold,fill:'none'})));
  const well=s('svg',{viewBox:'0 0 400 148','aria-hidden':'true'},
    s('defs',{},s('linearGradient',{id:'well-depth',x1:'0%',x2:'0%',y1:'0%',y2:'100%'},
      s('stop',{offset:'0%', 'stop-color':'#285263'}),s('stop',{offset:'80%','stop-color':deep})),
      s('radialGradient',{id:'shell-glow'},s('stop',{offset:'0%', 'stop-color':'#ffc675','stop-opacity':.8}),
        s('stop',{offset:'100%','stop-color':'#ffc675','stop-opacity':0}))),
    s('rect',{width:400,height:148,fill:'url(#well-depth)'}),
    path('M0 10Q25 6 50 10T100 10T150 10T200 10T250 10T300 10T350 10T400 10',light),
    path('M0 3H76V15H62V38H56V57H41V73H22V103H0Z','#456071','#1b2837'),
    path('M400 0H330V18H345V34H354V49H374V81H388V113H400Z','#465977','#1b2837'),
    path('M90 95L140 107L238 105L306 89L286 119L260 134H141L119 125Z',rust,wood,2),
    path('M102 106L144 119L245 116L295 104M113 116L142 126L258 124L286 112M164 109L168 131 M192 110L194 130 M243 108L236 130',rust),
    path('M155 108L135 41M139 55L206 103M112 73L174 55M165 101L152 67L172 78L199 98Z','#a77957','#544452'),
    path('M203 105L211 93H231L232 105Z',gold,'#332839'),
    path('M0 127L48 119L102 136L139 132L190 140L272 131L310 122L345 127L378 115L400 112V148H0Z','#2e4a5d','#0d1724'),
    ...Array.from({length:9},(_,i)=>s('g',{},
      path('M296 '+(10+15*i)+' h'+(i%2?-6:-10),'#8faaa9','none',1),
      i%2?null:s('text',{x:301,y:14+15*i,fill:'#cfdccc','font-size':11},i))),
    ...Array.from({length:24},(_,i)=>s('circle',{cx:68+((i*71)%242),cy:18+((i*61)%75),r:.4+(i%3)*.35,fill:light,opacity:.35})),
    plumb,contact,lamp);
  const input=h('input',{type:'range',min:0,max:8,value:0,'aria-label':'Sounding depth in fathoms'});
  const readout=h('output',{'aria-live':'polite'});
  const node=h('div',{class:'quest-sounding'},well,h('label',{},'Lower the shell',input),readout);
  function paint(depth) {
    input.value=depth;
    const n=+input.value, y=10+15*n;
    lamp.setAttribute('transform','translate(217 '+y+')');
    plumb.setAttribute('y2',y-6);
    contact.setAttribute('opacity',n===HATCH?1:0);
    const message=n===HATCH?'The shell touches the hatch. Two light knocks, then one heavy blow.':
      n<4?'The knocks are faint. Lower the line.':n<HATCH?'The sound is stronger below.':'The shell drags in silt. Haul it up a little.';
    readout.textContent=n+' fathoms · '+message;
    input.setAttribute('aria-valuetext',readout.textContent);
  }
  input.oninput=()=>onDepth(+input.value);
  return {node,input,paint};
}

export function rubbing() {
  return h('details',{class:'well-rubbing'},h('summary',{},'Inspect the nameplate rubbing'),
    h('div',{},'Fenner',h('small',{},'Deckhand')),
    h('p',{},'A deep scrape runs under the name. The plate was still on the wreck. The knocks came each time a wave lifted the hatch.'));
}

export function mountWell({scene,q,save,confirm,result,step}) {
  const replay=!!q.done['knocking/wreck'];
  let w=replay?{...readWell({}),across:true,bridge:true,water:0,pier:true}:readWell(q);
  const panel=h('section',{class:'well-panel','aria-label':'Beacon inspection gallery'});
  const view=passage();
  const report=h('div',{role:'status',class:'well-report'});
  const reading=h('p',{class:'well-reading'});
  const probe=sounding(n=>move('depth',n));
  const controls={};
  function control(action,text,style='ghost') {
    return controls[action]=h('button',{class:'btn '+style,type:'button','data-well':action,
      onclick:()=>move(action)},text);
  }
  const pier=control('pier','Listen at the piling');
  const pump=control('pump','Work the pump');
  const bridge=control('bridge','Extend bridge');
  const cross=control('cross','Cross to the well');
  const reset=control('reset','Reset passage');
  const bank=h('div',{class:'well-bank'},pier,pump,bridge);
  const slots=h('ol',{class:'quest-slots','aria-label':'Your reply','aria-live':'polite'});
  const strikes=step.pieces.map((piece,i)=>h('button',{type:'button',class:'btn ghost quest-piece',
    'data-strike':i,onclick:()=>move('strike',i)},piece,h('span',{},i?'· Tap':'◆ Blow')));
  const answer=control('answer','Send the reply','primary');
  const keys=h('div',{class:'well-keys',role:'group','aria-label':'Knock on the striker'},strikes);
  const station=h('div',{},probe.node,keys,slots,h('div',{class:'well-tools'},
    control('undo','Undo knock'),control('clear','Start over'),answer));
  const deck=h('div',{},view.svg,report,bank);
  deck.hidden=replay;
  panel.append(deck,reading,station,h('div',{class:'well-tools'},cross,reset));
  scene.append(panel);

  function paint() {
    const can=route(w);
    for(const [name,btn] of Object.entries(controls)) btn.disabled=!can[name];
    view.paint(w);
    bank.hidden=w.across;
    cross.hidden=replay;
    reset.hidden=replay;
    bridge.textContent=w.bridge?'Retract bridge':'Extend bridge';
    cross.textContent=w.across?'Return to the pump':'Cross to the well';
    const level=['Below both marks','At mark I','At mark II'][w.water];
    const cue=!w.pier?'Listen at the piling before you cross.':w.water?'Work the pump until the water falls below both marks.':
      !w.bridge?'The rail is clear. Extend the bridge.':w.across?'Your lantern hangs above the well.':'The bridge is ready. Cross to the well.';
    report.textContent=level+' · Bridge '+(w.bridge?'extended':'retracted')+'. '+cue;
    reading.hidden=!w.pier;
    reading.textContent=replay?'The shore tube carries the sound of the hatch. Lower the shell to listen again.':
      'Pier  ━   ━   ━     The piling creaks evenly with the tide.'+
      (w.across&&w.depth===HATCH?'   Well  · · ◆   Two taps and a blow. Answer in Fen’s order.':'');
    station.hidden=!w.across;
    if(w.across) {
      probe.paint(w.depth);
      for(const b of strikes) b.disabled=!can.strike;
      slots.replaceChildren(...step.order.map((_,i)=>h('li',{},step.pieces[w.pick[i]]||'—')));
    }
  }

  function move(action,value) {
    if(action==='answer') {
      if(route(w).answer) confirm([...w.pick]);
      return;
    }
    const next=operate(w,action,value);
    if(next===w) return;
    if (action!=='depth' || w.depth!==next.depth) audio.well(action,next,value);
    w=next;
    if(!replay) {storeWell(q,w);save();}
    result.textContent='';
    paint();
    if(action==='cross'||action==='reset') (w.across?probe.input:pier).focus();
    if(action==='pump'&&!w.water) bridge.focus();
    if(action==='strike'&&w.pick.length===3) answer.focus();
    if(action==='clear'||(action==='undo'&&!w.pick.length)) (route(w).strike?strikes[0]:probe.input).focus();
  }
  paint();
  (w.across?probe.input:pier).focus({preventScroll:true});
}
