import { h,s,button } from '../../app/runtime/dom.js';
import { reducedMotion } from '../../app/widgets/draw2d.js';
import { prefs } from './preferences.js';

const key='voyage/pins';
const lanes=['North','Middle','South'];
// Each wreck spans two of the three soundings at its station. Drawing, testimony
// and collision all refer to this table, in order from the Flats to the light.
const wrecks=[
  {id:17,x:168,blocked:[0,1]},
  {id:23,x:372,blocked:[1,2]}
];
const records=[
  '“Third bell. Red sail torn at the foot. Made the light by inches.” Orra’s seal has a nick in its rim.',
  'Sailing handbook · Recommended passage. “Third bell. Red sail torn at the foot. Made the light by inches.”',
  ...wrecks.map(w=>'The date matches Orra’s. The mender scratched two fouled soundings into the wood beneath the number.')
];
const imprint='Under the lamp, a nick breaks the seal in exactly the same place as on Orra’s page. Even the ink blot beside “inches” is printed here.';
const note='The board saw only logs brought home. Printing one twice adds no crossing. These remains cannot tell us the odds of getting back next time.';
const y=lane=>40+lane*50;

export function course(bearings) {
  if(!Array.isArray(bearings)||bearings.length!==2||!wrecks.every((_,i)=>lanes[bearings[i]]&&Number.isInteger(bearings[i]))) return null;
  const hit=wrecks.findIndex((w,i)=>w.blocked.includes(bearings[i]));
  const points=[[36,90],...wrecks.map((w,i)=>[w.x,y(bearings[i])]),[504,90]];
  return {hit,points};
}

export function evidenceHint(pins,chart,step) {
  if(pins.includes(1)) return 'One seal cannot stand for two ships. Lift the handbook page off the chart and compare it with the original.';
  if(!chart.linked && pins.length===step.order.length && step.order.every(i=>pins.includes(i)))
    return 'Three vessels. Your pins are right. Which two sheets share a source? Hold the handbook page to the lamp and link them.';
  if(!chart.linked) return 'Hold the printed page to the lamp. Compare the seals.';
  if(pins.length!==step.order.length||!step.order.every(i=>pins.includes(i)))
    return 'Pin one trace per vessel. Look for the account brought home and the different numbers cut into the timber.';
  return '';
}

export function readChart(q,step) {
  // A return visit is a model run. Never re-open a completed story or rewrite
  // its evidence, even if the player originally finished before charts existed.
  if(q.done[key]) return {pins:[...step.order],chart:{record:0,lit:true,linked:true,plot:true,bearings:[null,null]}};
  const old=q.skiff||{};
  const pins=Array.isArray(q.drafts[key])?[...new Set(q.drafts[key].filter(i=>Number.isInteger(i)&&step.pieces[i]))]:[];
  const chart={
    record:Number.isInteger(old.record)&&step.pieces[old.record]?old.record:0,
    lit:!!old.lit,linked:!!old.linked,
    bearings:wrecks.map((_,i)=>{
      const b=old.bearings?.[i];
      return Number.isInteger(b)&&lanes[b]?b:null;
    })
  };
  chart.plot=!!old.plot&&!evidenceHint(pins,chart,step);
  return {pins,chart};
}

function sheet(pins,chart,grounded) {
  const view=s('svg',{viewBox:'0 0 540 180',class:'chart-sea','aria-hidden':'true'});
  const path=(d,attrs={})=>s('path',{d,fill:'none',stroke:'#504437',...attrs});
  const label=(x,yy,text)=>s('text',{x,y:yy,'text-anchor':'middle',fill:'#352821','font-size':15,'font-weight':'bold'},text);
  for(let i=0;i<540;i+=18) view.append(path('M'+i+' 0v180',{opacity:.12}));
  for(let i=0;i<180;i+=18) view.append(path('M0 '+i+'h540',{opacity:.12}));
  for(const [x,scale] of [[0,1],[540,-1]]) view.append(s('g',{transform:'translate('+x+' 0) scale('+scale+' 1)'},
    path('M0 0H82L59 19 63 29 40 36 45 52 14 79 21 117 67 132 58 147 84 163 89 180H0',{fill:'#857251'}),
    path('M94 0L71 22 74 34 52 41 54 57 24 83 30 110 79 128 70 145 100 170',{opacity:.55}),
    path('M8 92H38V99H8M10 89v13m19-13v13',{fill:'#715534','stroke-width':2})));
  view.append(label(66,76,'Flats'),label(451,76,'Light'),
    label(270,21,'N'),label(270,172,'S'),
    path('M270 25L263 52 270 46 277 52Z',{fill:'#493b30'}),
    path('M270 25V68M255 46H285'),
    path('M36 90H504',{stroke:'#803324','stroke-width':2,'stroke-dasharray':'3 5'}));
  if(pins.includes(0)||pins.includes(1)) view.append(path('M484 90V52l-25 11 25 6',{fill:'#9a3821','stroke-width':2}));
  for(const [i,w] of wrecks.entries()) {
    if(!pins.includes(i+2)) continue;
    const top=y(w.blocked[0])-15;
    view.append(s('g',{transform:'translate('+w.x+' '+top+')'},
      path('M-16 0L12 5 19 32 12 69 0 80-16 62-11 38Z',{fill:'#876642',opacity:.8}),
      path('M0 4v71M-20 12h37m-30 14h34m-39 17h36m-38 15h34',{stroke:'#422c24','stroke-width':3}),
      label(0,top<40? -6:98,'№ '+w.id)));
  }
  const route=course(chart.bearings);
  if(chart.plot) {
    for(const [i,w] of wrecks.entries()) {
      const lane=chart.bearings[i];
      if(lane===null) continue;
      view.append(s('circle',{cx:w.x,cy:y(lane),r:10,fill:'#f7cb73',stroke:'#1b383b','stroke-width':4}));
    }
    if(route) for(let j=0;j<3;j++) {
      const hit=grounded&&route.hit===j;
      view.append(path('M'+route.points[j]+'L'+route.points[j+1],{stroke:hit?'#9a261b':'#123f45','stroke-width':hit?6:3}));
      if(hit) view.append(path('M-12 -12L12 12M-12 12L12 -12',{transform:'translate('+route.points[j+1].join(' ')+')',stroke:'#8c1814','stroke-width':6}));
    }
    const position=grounded?route.points[route.hit+1]:[36,90];
    view.append(s('g',{class:'chart-skiff',transform:'translate('+position.join(' ')+')'},
      path('M-16 -5H18L10 5H-11Z',{fill:'#38221c'}),path('M-3 -7V-27L12 -8Z',{fill:'#fff4d2','stroke-width':2})));
  }
  return view;
}

// The same broken rim and fleck are visible in the original wax and by
// transmitted light on the handbook leaf. The text describes both marks too.
function seal(copy) {
  return s('svg',{viewBox:'0 0 64 64',class:'chart-seal','aria-hidden':'true'},
    s('path',{d:'M31 3L44 6 50 14 60 18 58 26 62 37 53 53 44 54 34 62 20 57 9 56 6 43 2 32 7 19 14 16 19 6Z',
      fill:copy?'#76522e':'#983a2a'}),
    s('path',{d:'M54 26A23 23 0 1 1 50 18M31 14V47M26 20H39M21 25L31 21 41 25M18 34Q31 54 45 34L40 35M18 34L23 35',
      stroke:'#f9d895',fill:'none','stroke-width':3}),
    s('circle',{cx:59,cy:8,r:3,fill:'#513626'}));
}

export function mountChart({scene,q,save,confirm,result,step}) {
  const board=h('div',{class:'voyage-chart'});
  scene.append(board);
  const replay=!!q.done[key];
  const {chart,pins}=readChart(q,step);
  let grounded=false;
  function refresh(focus,message='') {
    if(!replay) {
      q.skiff={version:1,...chart};
      q.drafts[key]=pins;
      save();
    }
    result.textContent='';
    render();
    if(message) {
      const field=board.querySelector(focus)?.closest('fieldset');
      field?.after(h('p',{class:'chart-grounding',role:'status'},message));
    }
    board.querySelector(focus)?.focus();
  }
  function inspect() {
    const n=chart.record, pinned=pins.includes(n);
    const tabs=h('div',{class:'chart-records',role:'group','aria-label':'Inspect a trace'});
    step.pieces.forEach((name,i)=>{
      const mark=pins.includes(i)?'⚑ Pinned · ':i===1&&chart.linked?'↳ Linked · ':'';
      const tab=button(mark+name,()=>{chart.record=i;refresh('[data-record="'+i+'"]');},'ghost chart-evidence');
      tab.dataset.record=i;
      tab.setAttribute('aria-pressed',String(n===i));
      tabs.append(tab);
    });
    const text=h('div',{class:'chart-leaf'+(n===1&&chart.lit?' lit':''),'aria-live':'polite'},
      h('strong',{},step.pieces[n]),' · ',records[n]);
    if(n===0||(n===1&&chart.lit)) text.prepend(seal(n===1));
    const tools=h('div',{class:'chart-tools'});
    if(n===1) {
      if(chart.lit) text.append(' ',imprint);
      if(chart.linked) text.append(' The printer copied Orra’s voyage. It belongs under her pin.');
      tools.append(button(chart.lit?'Lower the lamp':'Hold to light',()=>{
        chart.lit=!chart.lit;
        refresh('.chart-light');
      },'ghost chart-light'));
      if(chart.lit||chart.linked) tools.append(button(chart.linked?'Unlink the copy':'Link to Orra’s log',()=>{
        chart.linked=!chart.linked;
        if(chart.linked&&pinned) pins.splice(pins.indexOf(n),1);
        refresh('.chart-link');
      },'ghost chart-link'));
    }
    if(n!==1||!chart.linked) tools.append(button(pinned?'Lift pin':'Pin to chart',()=>{
      if(pinned) pins.splice(pins.indexOf(n),1);
      else pins.push(n);
      refresh('.chart-pin');
    },'ghost chart-pin'));
    tools.append(button('Plot the channel',()=>{
      const hint=evidenceHint(pins,chart,step);
      if(hint) { result.textContent=hint; result.focus(); return; }
      chart.plot=true;
      refresh('.chart-buoy');
    },'primary chart-check'));
    board.append(tabs,text,tools);
  }
  function plot() {
    board.append(h('p',{class:'chart-note'},note),
      h('div',{},'The dotted line is Orra’s old course. Set a clear bearing at each wreck, sailing from the Flats to the light.'));
    for(const [i,w] of wrecks.entries()) {
      const title='Keel '+w.id+' · '+w.blocked.map(b=>lanes[b]).join(' and ')+' fouled';
      const row=h('fieldset',{class:'chart-bearings'},h('legend',{},title));
      lanes.forEach((name,lane)=>{
        const selected=chart.bearings[i]===lane;
        const b=button((selected?'◆ ':'')+name,()=>{
          chart.bearings[i]=selected?null:lane;
          grounded=false;
          refresh('[data-buoy="'+i+'"][data-lane="'+lane+'"]');
        },'ghost chart-buoy');
        b.dataset.buoy=i;
        b.dataset.lane=lane;
        b.setAttribute('aria-pressed',String(selected));
        row.append(b);
      });
      board.append(row);
    }
    const sail=button('Launch model skiff',launch,'primary chart-sail');
    sail.disabled=!course(chart.bearings);
    board.append(sail,button('Review the traces',()=>{
      chart.plot=false;
      grounded=false;
      refresh('[data-record="'+chart.record+'"]');
    },'ghost'));
  }
  function launch() {
    const {hit,points}=course(chart.bearings);
    function arrive() {
      if(!board.isConnected||board.closest('[hidden]')) return;
      if(hit<0) return confirm([...pins]);
      grounded=true;
      const w=wrecks[hit];
      refresh('[data-buoy="'+hit+'"][data-lane="'+chart.bearings[hit]+'"]',
        'Grounded at keel '+w.id+' on the '+lanes[chart.bearings[hit]].toLowerCase()+' bearing. Shift that marker clear of the timbers.');
    }
    const boat=board.querySelector('.chart-skiff');
    if(prefs.reduced||reducedMotion()||!boat.animate) return arrive();
    board.querySelectorAll('button').forEach(b=>b.disabled=true);
    const track=hit<0?points:points.slice(0,hit+2);
    const frames=track.map(([x,yy])=>({transform:'translate('+x+'px,'+yy+'px)'}));
    boat.animate(frames,{duration:340*(frames.length-1),fill:'forwards'}).onfinish=arrive;
  }
  function render() {
    board.replaceChildren(sheet(pins,chart,grounded));
    if(chart.plot) plot();
    else inspect();
  }
  render();
  board.querySelector('button').focus({preventScroll:true});
}
