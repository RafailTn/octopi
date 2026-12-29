import { h,s,button } from '../../app/runtime/dom.js';

const key='boots/clean';
const path=(d,fill='none',stroke='none',width=2)=>s('path',{d,fill,stroke,'stroke-width':width});
const ring=(r,stroke,width=3)=>s('circle',{r,stroke,fill:'none','stroke-width':width});
const place=(x,y,n,...children)=>s('g',{transform:'translate('+x+' '+y+') scale('+n+')'},children);

// The two punches have the same outer diameter. They differ *inside* the rim,
// so the comparison also works without colour. The Journal reuses this die.
export function saltMark(kind,stroke='#ffdf99') {
  if(kind==='maker') return s('g',{},ring(28,stroke,2),
    path('M-8 -21L0 -10L8 -21L5 0L0 19L-5 0Z M0 -10V4','none',stroke,3),
    [-13,13].map(x=>place(x,-7,1,ring(3,stroke))));
  return s('g',{},ring(28,stroke,2),ring(21,stroke),
    path('M-13 15L-13 1M0 21V10M13 15V1','none',stroke,4));
}

// A draft from the old ordering puzzle is valid up to its first unsafe tool.
// No old verdict or unconfirmed sequence is promoted to a new discovery.
export function readBench(draft,step) {
  const prior=Array.isArray(draft)?draft:draft?.used;
  const used=[];
  if(Array.isArray(prior)) for(const i of step.order) {
    if(prior[used.length]!==i) break;
    used.push(i);
  }
  return {used,overlay:used.length===step.order.length && draft?.overlay===true};
}

export function applyTool(bench,step,index) {
  if(index!==step.order[bench.used.length] || !Number.isInteger(index))
    return index===0 ? step.hint : 'Oil traps salt under the surface. Rinse the boots, then use the cloth.';
  bench.used.push(index);
  return '';
}

function boot(stage) {
  const leather=['#735044','#55474a','#764b37','#653d26'][stage];
  return s('g',{},
    path('M-45 54L-43 38 -39 10 -44 -54 22 -54 11 12 33 32 69 44 79 56 70 63 -43 63Z',leather,'#211b20',3),
    path('M-45 51L-10 50 23 55 77 52 78 61 66 66 18 66 -10 59 -12 66 -45 66Z','#2e2221','#130f19'),
    path('M-45 -57H25L22 -42H-44Z M-41 30Q-18 25 -14 50L-44 51Z','#3d2c2b','#241b19'),
    path('M-42 -52H22 M-39 35Q-20 33 -19 47 M-38 55H-10L22 61H68','none','#c2945a',1.5),
    path('M15 16Q2 25 0 42 M25 26Q14 36 13 48 M33 32Q24 39 22 51','none','#c4a06b',3),
    path('M-35 -31L-30 20 -29 -30Z M8 18L15 25 -12 23Z','#3f2a2a'),
    stage===3 ? path('M34 38L58 43 70 49 43 45Z M-40 -46V-54L17 -54Z','#cd9555'):null,
    place(-13,-10,.9,saltMark('maker',stage===3?'#ffc981':'#392320')),
    stage<2 ? s('g',{opacity:stage===1 ? .7 : 1},
      path('M-40 -19L-24 -35 10 -29 12 -8 2 15 -29 18 -38 4Z',stage===1?'#819a9d':'#b9b5a9'),
      Array.from({length:31},(_,i)=>path('M'+(-36+i*17%44)+' '+(-30+i*13%43)+'l5 -2 1 4 -4 3Z',i%3?'#e4dcca':'#948d84'))):null);
}

function specimen(stage,overlay) {
  const board=s('svg',{viewBox:'0 0 356 155','aria-hidden':'true',class:'salt-specimen'},
    path('M0 0H356V155H0Z','#352927'),
    Array.from({length:6},(_,i)=>path('M0 '+(8+i*26)+'h356m-332 5l52 1 33 -2m80 0l38 1 68 -1','none','#241b21')),
    path('M9 10L347 10 347 145 9 145Z','none','#846540',1),
    path('M18 29H28V19M338 29H328V19M18 126H28V136M338 126H328V136','none','#c99d5b'));
  if(stage<3) {
    board.append(place(74,76,.88,boot(stage)),place(159,72,.88,boot(stage)),
      place(281,77,1,path('M-40 -44H30L40 -34V45H-40Z','#ccb28a','#8a603e'),
        saltMark('inspector','#7d3021')));
  } else {
    board.append(place(60,77,.76,boot(stage)),
      place(overlay?221:164,79,1.52,saltMark('maker')),
      place(overlay?221:278,79,1.52,saltMark('inspector','#84d3e2')));
  }
  return board;
}

function tool(i) {
  return s('svg',{viewBox:'0 0 80 46','aria-hidden':'true'},
    i===2 ? [
      path('M6 17H74Q69 43 40 42Q11 43 6 17Z','#80502c','#cf9b65'),
      s('ellipse',{cx:40,cy:17,rx:34,ry:9,fill:'#467586',stroke:'#c2dedd','stroke-width':2}),
      path('M17 17Q21 14 29 14M35 21Q47 22 60 17','none','#d2eff5')
    ]:i===0?[
      path('M10 19L41 6 70 17 61 29 72 36 33 42 13 32Z','#8f7761','#e6ceaa'),
      path('M10 19L36 26 70 17M36 26L33 41 M24 15L51 21 45 39','none','#453138'),
      path('M41 8L53 13 37 15Z M20 23L32 27 33 32Z','#e7dfc8')
    ]:[
      path('M20 17L4 5 27 13 36 13V6H46V13H57V40H20Z','#a47635','#e0ba78'),
      path('M58 17Q79 17 62 34L56 35 M25 23H52M25 35H52','none','#fae0aa',3)
    ]);
}

// A loose label can be turned immediately after the Merchant hands it over.
// Both sides are described in the permanent entry even when the player skips it.
export function rainLabel() {
  let back=false;
  const side=h('span',{role:'status'});
  const label=s('svg',{viewBox:'-36 -36 72 72','aria-hidden':'true'});
  const punch=saltMark('inspector','#7c352a');
  const flip=button('Turn the label',()=>{back=!back;show();},'ghost');
  function show() {
    label.replaceChildren(punch,path(back?'M-28 32H27 M-26 35H20':'M-34 -25L-25 -34 M-33 -20L-20 -33','none','#60442f'));
    side.textContent=back?'Back · The same ring and three teeth. The instructions run along the fold.':'Front · The inspector’s ring. Three teeth on the lower rim.';
  }
  show();
  return h('div',{class:'salt-label'},
    label,side,flip);
}

const toolNames=['Cloth','Oil tin','Water dish'];
const states=[
  'Dry salt cakes both heels. Rubbing now would scratch the marks.',
  'The rain softens the crust. A film of brine clings to the leather.',
  'The cloth lifts the salt. Oil will bring out the faint lines.',
  'Left, the heel bears a split point and two holes. Right, the inspector’s label carries a ring with three teeth.'
];

export function mountBench({scene,q,step,save,confirm,result}) {
  const bench=readBench(q.drafts[key],step);
  const benchView=h('div',{class:'salt-workbench'});
  const picture=h('div',{});
  const status=h('p',{class:'salt-state',role:'status'});
  const tools=h('div',{class:'salt-tools',role:'group','aria-label':'Tools on the customs stones'});
  const controls=toolNames.map((name,i)=>{
    const b=button([tool(i),h('span',{},name)],()=>{
      const warning=applyTool(bench,step,i);
      if(warning){status.textContent=warning;return;}
      draw(true);
      (controls[step.order[bench.used.length]] || align).focus();
    },'ghost');
    b.dataset.tool=i;
    return b;
  });
  tools.append(controls[2],controls[0],controls[1]);
  const align=button('',()=>{bench.overlay=!bench.overlay;draw(true);},'ghost salt-align');
  const keep=button('Keep both rubbings for Sella',()=>confirm(bench.used),'primary salt-keep');
  const reset=button('Start over',()=>{
    bench.used=[];
    bench.overlay=false;
    draw(true);
    controls[2].focus();
  },'ghost salt-reset');
  function draw(changed) {
    if(changed) {
      if(!bench.used.length) delete q.drafts[key];
      else q.drafts[key]=bench.overlay ? {used:[...bench.used],overlay:true} : [...bench.used];
      save();
    }
    const stage=bench.used.length;
    picture.replaceChildren(specimen(stage,bench.overlay));
    status.textContent=bench.overlay?
      'The outer circles line up. The two holes on the heel fall clear of all three teeth. Who cut the split point?':states[stage];
    controls.forEach((b,i)=>{
      b.disabled=bench.used.includes(i);
      b.lastChild.textContent=(b.disabled?'✓ ':'')+toolNames[i];
    });
    tools.hidden=stage===3;
    align.hidden=stage!==3;
    align.textContent=bench.overlay?'Separate the marks':'Lay the seal over the heel mark';
    keep.hidden=!bench.overlay;
    reset.disabled=!stage;
    result.textContent='';
  }
  benchView.append(picture,status,tools,align,keep,reset);
  scene.append(benchView);
  draw(false);
}
