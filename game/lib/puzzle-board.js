import { audio } from './audio.js';
import { INK_REWARDS } from './gacha.js';
import { deskInvitation } from './pilot-evidence.js';
import { h, s, button } from '../../app/runtime/dom.js';
import { currentSignal } from './lesson-instruments.js';
import { RNG } from '../../engine/rng.js';
import { puzzles, initialBoard, weights } from './puzzles.js';
import { guides, practiceSignpost } from './boss-guides.js';
import { commission } from './commissions.js';
import { inspectionReading, stampRelease } from './customs-lamp.js';
import { inspectFragment } from './pilot-register.js';
import { chamberRecord, readFragment, bossOpening } from './chamber-records.js';
import { projectBoard, sporeExample } from './chamber-optics.js';
import { instrument, weightPosition } from './boss-instruments.js';
import { BEACON, beaconTextures, canvasBeacon, shutter } from './beacon.js';
import { prefs } from './preferences.js';
import { reducedMotion } from '../../app/widgets/draw2d.js';
import { monsterSpeaker } from './speakers.js';
import { portraitOf } from './vn.js';
import { cases, lanternMemory, wrecklight } from './concordance.js';
import { unreadConversations, victoryNotice } from './resident-news.js';
import * as P from '../runtime/progress.js';

// Interactive points on the four 2×2 machine sheets, in local percentages.
// Each operates the same control as its keyboard-accessible counterpart.
const fittings = {
  outlier:[[50,85]],
  'base-rate-basilisk':[[50,55],[35,49],[65,49]],
  'forking-paths-hydra':[[50,35],[24,57],[45,57],[74,57]],
  'commutator-imp':[[20,27],[42,27],[20,52],[42,52],[50,84]],
  'singular-shade':[[26,79],[74,79]],
  'saddle-wyvern':[[20,87],[40,87],[60,87],[80,87]],
  'dimension-leviathan':[[50,15],[69,22],[78,40],[70,57],[50,65],[30,57],[22,40],[31,22],[50,40]],
  'flat-prior-phantom':[[33,63],[67,63],[27,85],[73,85]],
  'overdispersion-ogre':[[25,30],[75,30],[50,63]],
  'divergence-djinn':[[29,26],[69,34],[51,48],[29,78],[50,78],[71,78]],
  'overfit-kraken':[[23,26],[19,58],[50,43],[77,26],[81,58],[39,80],[61,80]],
  confounder:[[27,77],[73,77],[50,77]],
  'mediator-mimic':[[27,36],[73,36],[50,59],[24,60],[76,60]],
  'collider-golem':[[50,63],[27,32],[73,32],[50,32]],
  'simpsons-chimera':[[20,36],[80,36],[20,69],[80,69]]
};

// A tap advances one detent. A drag spans the full range in half a
// machine width, with the native slider available for precise adjustment.
function wireDial(pin, art, control, current, set) {
  const {min,max,step}=control;
  let drag=null, moved=false;
  pin.classList.add('puzzle-dial');
  pin.onpointerdown=e=>{
    if (!e.isPrimary || e.button!==0) return;
    pin.setPointerCapture(e.pointerId);
    drag={x:e.clientX, start:current(), id:e.pointerId};
    moved=false;
  };
  pin.onpointermove=e=>{
    if (drag?.id!==e.pointerId) return;
    const dx=e.clientX-drag.x;
    if (!moved && Math.abs(dx)<4) return;
    moved=true;
    const delta=Math.round(2*dx*(max-min)/(step*art.clientWidth))*step;
    const next=Math.max(min,Math.min(max,drag.start+delta));
    if (next!==current()) set(next);
  };
  pin.onlostpointercapture=()=>{ drag=null; };
  pin.addEventListener('click',e=>{
    if (moved && e.detail) e.stopImmediatePropagation();
    moved=false;
  },true);
}

function pinLabel(text) {
  if(text==='Shut'||text==='Closed') return '×';
  if(text==='Open'||text==='Flow') return '✓';
  if (text==='Skip') return '–';
  if (text==='Score') return '✓';
  if (text==='1/16') return '¹⁄₁₆';
  const word=text.split(' ')[0];
  return word.length<=3 ? word : word[0];
}

// The Ogre may be met before its lesson. This independent example advances
// through four equally likely sites. It never writes to the challenge board.
function sporeJars() {
  let n=1;
  const picture=s('svg',{viewBox:'0 0 360 94','aria-hidden':'true'});
  const report=h('div',{'aria-live':'polite'});
  const next=button('',()=>{n=n%4+1;show();},'ghost small');
  function show() {
    const {rates,within,between,ratio}=sporeExample(n);
    picture.replaceChildren();
    for(let i=0;i<4;i++) {
      const x=45+90*i;
      picture.append(s('path',{d:'M'+(x-12)+' 8h24v10l14 10v53h-52v-53l14 -10z',fill:'#0e2032',stroke:i<n?'#e4be84':'#766950','stroke-width':2}));
      for(let j=0;j<(rates[i]||0);j++)picture.append(s('circle',{cx:x-14+14*(j%3),cy:70-14*Math.floor(j/3),r:5,fill:'#96e2dc'}));
    }
    const fmt=x=>+x.toFixed(3);
    next.textContent=n===4?'Return to one site':'Add another site';
    report.textContent='Rates '+rates.join(', ')+'. Average within-site variance '+fmt(within)+
      '. Variance of the site rates '+fmt(between)+'. Ratio ('+fmt(within)+' + '+fmt(between)+') ÷ '+fmt(within)+' = '+fmt(ratio)+'.';
  }
  show();
  return h('div',{class:'spore-jars'},h('p',{},'Practice jars · Sample sites with equal probability. Each bead adds one unit to its site’s Poisson rate.'),picture,report,next);
}

function fieldNote(guide) {
  const ogre=guide===guides['overdispersion-ogre'];
  return h('details',{class:'instrument-note',open:ogre && !P.isDone(guide.lesson)},
    h('summary',{},'Field note · '+guide.concept),
    h('p',{},guide.example),ogre?sporeJars():null,
    h('small',{},(P.isDone(guide.lesson)?'Revisit':'Related commission')+' · '+commission(guide.lesson).title));
}

// A practice run has sixteen successive flips. The live board has sixteen
// possible four-flip outcomes. Never copy a practice value into a shutter.
function practiceReel() {
  const chosen=currentSignal(), rng=new RNG('driftwood-lamp-drill');
  const bits=chosen || Array.from({length:16},()=>rng.bernoulli(.5));
  const marks=bits.map(bit=>h('span',{},bit?'H':'T'));
  const line=h('div',{class:'reel-strip','aria-hidden':'true'},marks);
  const label=h('div',{'aria-live':'polite'});
  let n=0;
  function show() {
    marks.forEach((m,i)=>m.classList.toggle('at-lamp',i===n));
    label.textContent='Flip '+(n+1)+' of 16 · '+(bits[n]?'heads, bright':'tails, dim');
  }
  show();
  return h('details',{class:'practice-reel'},h('summary',{},'Unwind the practice reel'),
    h('p',{},chosen?'The watch you sent from the Index Ray’s drum.':'A spare training strip from the Index Ray.'),
    h('p',{},'These are successive simulated flips. Each shutter on the wall represents a possible four-flip pattern.'),
    line,h('span',{class:'reel-text'},bits.map(bit=>bit?'H':'T').join(' ')),label,
    button('Turn one notch',()=>{n=(n+1)%bits.length;show();},'ghost small'));
}

// Optional predictions belong to the conversation. They never touch a board,
// a score or an assistance flag.
function prediction(id) {
  const prompts={
    'forking-paths-hydra':[
      'Twenty slips bear different bell numbers. Three more bear the same crooked blot. Which set might share a source?',
      ['The bell slips','The stained slips'],
      'The stained slips line up. One dispatch number shows through. Each test bell had its own chance to ring.'
    ],
    'dimension-leviathan':[
      'A village is missing from the chart. What can rank alone tell you?',
      ['Which detail the press lost','How many directions the sightings span'],
      'Rank counts independent directions. To find out what happened to the village, look for marks on the plate.'
    ]
  };
  const entry=prompts[id];
  if(!entry) return null;
  const [question,choices,reply]=entry;
  const note=h('p',{role:'status'});
  const keys=choices.map((label,i)=>button(label,()=>{
    keys.forEach((key,j)=>key.setAttribute('aria-pressed',String(i===j)));
    note.textContent=reply;
  },'ghost small'));
  return h('div',{class:'boss-prediction'},h('small',{},'Make a prediction · optional'),h('p',{},question),keys,note);
}

// The twenty alarm opportunities and the nine carbon copies have no
// common probability model. The Postman's slip must already be in hand.
function compareDispatch() {
  const panel=h('div',{class:'dispatch-pair'});
  const glass=s('svg',{viewBox:'0 0 360 118','aria-hidden':'true'});
  const note=h('div',{'aria-live':'polite'});
  let gathered=false;
  const key=button('',()=>{gathered=!gathered;draw();},'ghost small');
  const line=(d,stroke)=>s('path',{d,fill:'none',stroke,'stroke-width':1.5});
  function draw() {
    glass.replaceChildren();
    for(let i=0;i<20;i++) {
      const x=18+i*17;
      glass.append(line('M'+x+' 12v23','#b6dadd'),s('circle',{cx:x,cy:11,r:5,fill:'#b6dadd'}));
    }
    glass.append(line('M8 45H352','#776753'));
    for(let i=0;i<9;i++) {
      const x=gathered?172:20+38*i,y=gathered?55+i*2:55;
      if(gathered)glass.append(line('M'+(20+38*i)+' 48L180 80','#dbc389'));
      glass.append(s('g',{transform:'translate('+x+' '+y+')'},
        s('rect',{x:-12,width:24,height:34,fill:'#d9bd81',stroke:'#674428'}),
        line('M-7 7h14m-14 5h14m-14 6h9','#66422f'),
        s('circle',{cx:6,cy:24,r:4,fill:'#692a27'})));
    }
    note.textContent=gathered?'Twenty independent bell tests above. Below, nine envelopes fold back to one dispatch. A copy adds no new observation.':
      'Twenty separate alarm wires above. Nine papers with a matching blot below. Which share a source?';
    key.textContent=gathered?'Spread the copies':'Trace each dispatch';
    key.setAttribute('aria-pressed',String(gathered));
  }
  draw();
  panel.append(glass,note,key);
  return panel;
}

export function bossDuel(room, host, done) {
  const {monsterId:id,monster,island,position,index}=room;
  const puzzle=puzzles[id], saved=P.gameView(island).puzzle, guide=guides[id];
  const basilisk=id==='base-rate-basilisk', recordGuide=chamberRecord(id);
  const beacon=id==='noise-gremlin', quiet=prefs.reduced || reducedMotion();
  const boss=host.querySelector('.chamber-boss'), scene=boss.parentNode;
  let stroke=null;
  let values=saved || initialBoard(id), won=false, opened=false, render=null, notice='';
  document.querySelector('.victory')?.remove();
  const panel=h('section',{class:'chamber-challenge puzzle-intro','aria-label':monster});
  const start=button(saved?'Resume puzzle':'Start puzzle',open,'primary');
  const practice=practiceSignpost(id);
  panel.append(portraitOf(monsterSpeaker(id,monster),'duel-portrait'),
    h('div',{},h('small',{},monster),h('p',{},bossOpening(id,P.quests().stories?.done)),
      practice?h('p',{},practice):null,
      !saved?prediction(id):null,fieldNote(guide),
      start,button('Return later',close,'ghost')));
  host.append(panel);
  start.focus({preventScroll:true});

  function close() {
    if(!panel.isConnected) return;
    audio.puzzle(false);
    if(boss.parentNode!==scene) scene.append(boss);
    panel.remove();
    done(won);
    if (!won) return;
    const record=cases[island];
    const message=h('p',{class:'victory',role:'status'},monster+' defeated'+
      (position<4?' · '+record.pieces[index]+(index===3?' · '+record.document+' assembled. See Journal.':''):''));
    if(notice)message.append(h('small',{class:'conversation-notice'},notice));
    document.body.append(message);
    setTimeout(()=>message.remove(),notice?6000:3500);
  }

  function open() {
    const persist=()=>P.savePuzzle(island,position,values);
    if (!persist()) return close();
    opened=true;
    audio.puzzle(true);
    panel.className='chamber-challenge puzzle-board '+island;
    panel.dataset.boss=id;
    panel.dataset.reaction='watch';
    const art=h('div',{class:'puzzle-machine',style:{
      backgroundImage:'url('+(beacon?BEACON.src:'/octopi/game/img/puzzles/'+island+'.webp')+')',
      backgroundPosition:beacon?'center':(index%2*100)+'% '+(Math.floor(index/2)*100)+'%'
    }});
    const readout=h('output',{class:'puzzle-reading'});
    const feedback=h('p',{class:'instrument-feedback',role:'status'});
    const controls=h('div',{class:'puzzle-controls'});
    const update=[];
    const lamp={pooled:false,dial:0};
    const lever=basilisk ? button('Gather all flags',()=>{
      lamp.pooled=!lamp.pooled;
      audio.mechanical('shutters');
      lamp.dial=0;
      showInstrument();
    },'ghost small lamp-lever') : null;
    // Moving the lamp changes only the view. Never save a switch of
    // denominator as an answer or clear a failed-test explanation.
    let showInstrument=()=>{};
    // The reverse face is a reading of the current draft. It can be left
    // lifted during adjustment. The native controls remain in the desk.
    let lifted=false;
    const projection=h('div',{class:'optical-reading','aria-live':'polite',hidden:true});
    const turn=recordGuide ? button(recordGuide.turn,()=>{
      lifted=!lifted;
      audio.mechanical('gears');
      showInstrument();
    },'ghost small optical-turn') : null;

    let dirty=true, lastDraw=-Infinity;
    const change=(i,value)=>{
      if(won || !panel.isConnected || values[i]===value) return;
      stroke={index:i,direction:Math.sign(value-values[i])};
      values[i]=value;
      if(basilisk) lamp.dial=i;
      if(recordGuide && !quiet) {
        const [x,y]=fittings[id][i];
        panel.style.setProperty('--sentry-x',((x-50)*.23)+'%');
        panel.style.setProperty('--sentry-y',((y-50)*.14)+'%');
        panel.style.setProperty('--sentry-angle',((x-50)*.19)+'deg');
      }
      if (!persist()) return close();
      audio.mechanical(beacon?'shutters':island==='causal'?'chain':island==='modelling'?'release':'gears');
      refresh();
    };
    const cycle=i=>{
      const {min,max,step}=puzzle.controls[i];
      change(i,values[i]===max?min:values[i]+step);
    };
    if(beacon) {
      // The DOM buttons are the actual shutters. A failed image decode still
      // leaves a labelled keyboard-operable board and all three states.
      const surface=h('canvas',{'aria-hidden':'true',width:BEACON.width,height:BEACON.height});
      art.append(surface,controls);
      beaconTextures().then(textures=>{
        if(!panel.isConnected) return;
        const draw=canvasBeacon(surface,textures);
        render=ms=>{
          const still=quiet || prefs.preset==='Economy';
          if(!dirty && (still || ms-lastDraw<40)) return;
          draw(values,ms,panel.dataset.reaction,still,{lighting:prefs.lighting,particles:prefs.particles,stroke});
          lastDraw=ms;
          dirty=false;
        };
        render(0);
        art.classList.add('painted');
      }).catch(()=>art.classList.add('missing'));
    } else {
      const dialLayer=h('div',{class:'instrument-glass'});
      art.append(dialLayer);
      showInstrument=()=>{
        if(turn) {
          art.classList.toggle('optics-up',lifted);
          turn.setAttribute('aria-pressed',String(lifted));
          turn.textContent=lifted?'Return to the mechanism':recordGuide.turn;
          projection.hidden=!lifted;
          if(lifted) {
            const {svg,reading}=projectBoard(id,values);
            dialLayer.replaceChildren(svg);
            projection.textContent=reading;
            return;
          }
        }
        dialLayer.replaceChildren(instrument(id,values,lamp));
        if(!basilisk) return;
        const {valid,sources,tray}=inspectionReading(values);
        lever.textContent=lamp.pooled?'Separate the pools':'Gather all flags';
        readout.textContent=lamp.pooled || !valid ? tray : 'Flagged · '+sources;
        panel.dataset.pool=lamp.pooled?'tray':['both','marked','unmarked'][lamp.dial];
      };
      update.push(showInstrument);
    }
    const tileCount=puzzle.controls.filter(c=>c.tile).length;
    const bank=h('div',{class:'puzzle-tiles',style:{'--cols':tileCount===5?2:tileCount<=3?tileCount:4}});
    puzzle.controls.forEach(({label,options,min,max,step,tile},i)=>{
      if (tile) {
        if (!bank.parentNode) controls.append(bank);
        const state=h('strong');
        const key=button([label,state],()=>cycle(i),'puzzle-tile');
        if(beacon) {
          const {x,y}=shutter(i);
          key.style.left=(x/BEACON.width*100)+'%';
          key.style.top=(y/BEACON.height*100)+'%';
        }
        bank.append(key);
        update.push(()=>{
          key.dataset.state=values[i];
          state.textContent=options[values[i]];
          key.setAttribute('aria-label',label+' · '+options[values[i]]+'. Cycle '+options.join(', '));
        });
      } else if (options) {
        const keys=options.map((name,n)=>button(String(name),()=>change(i,n),'puzzle-key'));
        controls.append(h('div',{class:'puzzle-row',role:'group','aria-label':label},h('span',{},label),keys));
        update.push(()=>keys.forEach((key,n)=>key.setAttribute('aria-pressed',String(values[i]===n))));
      } else {
        const input=h('input',{type:'range',min,max,step,'aria-label':label,onInput:e=>change(i,+e.target.value)});
        const value=h('strong');
        controls.append(h('label',{class:'puzzle-row'},h('span',{},label),input,value));
        update.push(()=>{ input.value=values[i]; value.textContent=values[i]; });
      }
    });
    if(id==='outlier') {
      weights.forEach((weight,i)=>{
        const lift=button(String(weight),()=>change(0,values[0]===i+1 ? 0 : i+1),'puzzle-pin weight-hook');
        lift.style.left=((126+i*129)/768*100)+'%';
        lift.setAttribute('aria-label','Lift weight '+weight);
        art.append(lift);
        update.push(()=>{
          const {top,lifted:active}=weightPosition(values,i);
          lift.style.top=((top+22)/512*100)+'%';
          lift.setAttribute('aria-pressed',String(active));
          lift.classList.toggle('active',active);
        });
      });
    }
    fittings[id]?.forEach(([x,y],i)=>{
      const k=id==='outlier'?1:i;
      const pin=button('',()=>cycle(k),'puzzle-pin');
      const control=puzzle.controls[k];
      const {options,start,min,max}=control;
      if (!options) wireDial(pin,art,control,()=>values[k],n=>change(k,n));
      pin.style.left=x+'%';
      pin.style.top=y+'%';
      art.append(pin);
      update.push(()=>{
        const text=String(options?.[values[k]]??values[k]);
        if(id==='collider-golem'){
          pin.dataset.state=values[k];
          pin.textContent=['–','×','✓','✓✓'][values[k]];
        }else pin.textContent=pinLabel(text);
        if (!options) pin.style.setProperty('--turn',((values[k]-min)/(max-min))+'turn');
        pin.title=control.label+' · '+text+(options?'':' · Drag left or right');
        pin.setAttribute('aria-label','Adjust '+pin.title);
        pin.classList.toggle('active',values[k]!==start);
      });
    });
    function refresh() {
      dirty=true;
      panel.dataset.reaction='watch';
      update.forEach(fn=>fn());
      if(!basilisk) readout.textContent=puzzle.read(values);
      feedback.textContent='';
    }
    const preview=h('p',{class:'beam-preview','aria-live':'polite'});
    if(beacon) update.push(()=>{
      const labels=state=>puzzle.controls.filter((c,i)=>values[i]===state).map(c=>c.label).join(' · ') || 'none';
      preview.textContent='Beams reaching the sea — '+labels(1)+'. Ruled out — '+labels(2)+'.';
    });
    const check=button('Test mechanism',()=>{
      if(won) return;
      dirty=true;
      const previous=P.investigations(), before=previous.filter(c=>c.complete).length;
      const prior=position<4 && unreadConversations(previous.find(c=>c.id===island),P.progress());
      if (!P.finishBoss(island,position)) {
        panel.dataset.reaction='warning';
        feedback.textContent=guide.warn+' '+puzzle.hint;
        feedback.scrollIntoView({block:'nearest'});
        return;
      }
      won=true;
      audio.victory(beacon && position===0);
      if (!P.memories().sunrise) audio.discovery(before,P.investigations().filter(c=>c.complete).length,4.7);
      if(turn) {
        lifted=false;
        showInstrument();
        turn.remove();
        projection.remove();
      }
      if(basilisk) {
        lamp.pooled=true;
        lamp.dial=0;
        showInstrument();
        lever.remove();
      }
      panel.dataset.reaction='released';
      panel.classList.add('solved');
      art.querySelectorAll('button').forEach(el=>{el.disabled=true;});
      const finish=button('Continue',close,'primary'), record=cases[island];
      const investigations=P.investigations(), local=investigations.find(c=>c.id===island);
      if(prior)notice=victoryNotice(prior,local,P.progress());
      const piece=position<4 && recordGuide && readFragment(id,P.quests().stories?.done,local.passed);
      const recovered=position<4 && h('p',{class:'instrument-record',tabindex:-1},record.document+' · '+record.pieces[index]);
      const jump=recovered && button('Read the finding ↓',()=>{
        recovered.focus({preventScroll:true});
        recovered.scrollIntoView({block:'start'});
      },'ghost small finding-jump');
      const hydra=id==='forking-paths-hydra';
      const sealed=id==='simpsons-chimera'||id==='overfit-kraken';
      desk.replaceChildren(...[
        h('small',{},monster+' · Defeated'+(room.lap ? '' : ' · +'+INK_REWARDS.boss+' ink')),jump,h('h2',{},puzzle.title),
        h('p',{role:'status'},puzzle.result),h('p',{class:'instrument-outcome'},guide.release),
        notice?h('p',{class:'conversation-notice'},notice):null,
        hydra?h('p',{class:'reel-caption'},'Click. A breath. Then the same broken call, a little farther away.'):null,
        recovered,
        position<4 && (beacon || id==='outlier')?inspectFragment(beacon):null,
        piece?h('details',{class:'chamber-fragment',open:!sealed},h('summary',{},piece.find),
          h('p',{},piece.record),id==='forking-paths-hydra' && piece.testimony?compareDispatch():null,
          h('p',{class:'chamber-testimony'},piece.note),
          piece.finding?h('p',{class:'chamber-finding'},piece.finding):null):null,
        position===3 && local.complete && !P.memories().sunrise ? h('div',{class:'island-recovery'},
          h('p',{},hydra?wrecklight[0]:local.resolution),
          hydra?h('details',{},h('summary',{},'Watch the Heron turn the page'),h('p',{},wrecklight[1])):null,
          h('p',{class:'lantern-note'},lanternMemory(investigations.filter(c=>c.complete).length))):null,
        position<4 && basilisk?h('p',{class:'instrument-outreach'},stampRelease(P.quests().stories?.done?.['boots/appeal'])):null,
        position===1 && id==='outlier' && P.checkpointState('foundations/0')?.best>=P.PASS?
          h('p',{class:'instrument-outreach'},deskInvitation):null,
        position<4 && (beacon || id==='outlier')?h('small',{},'Reopen in the Journal · Driftwood Isle · The Archive'):null,
        finish
      ].filter(Boolean));
      (jump || finish).focus({preventScroll:true});
      panel.scrollTop=0;
    },'primary');
    const reset=button('Reset',()=>{
      stroke=null;
      const previous=values;
      values=initialBoard(id);
      lamp.dial=0; lamp.pooled=false; lifted=false;
      for(const token of ['--sentry-x','--sentry-y','--sentry-angle']) panel.style.removeProperty(token);
      if(!persist())return close();
      if (values.some((v,i)=>v!==previous[i])) audio.mechanical('release');
      refresh();
    },'ghost');
    const desk=h('div',{class:'puzzle-desk'},h('small',{},room.hall+' · '+monster),
      h('h2',{},puzzle.title),
      id==='outlier'?h('small',{class:'test-load'},'Harbour master’s order · test load'):null,
      id==='flat-prior-phantom'?h('small',{class:'test-load'},'Lamp calibration · one test flash'):null,
      id==='overdispersion-ogre'?h('p',{class:'bed-label'},'The first jar still has its string tag. “North bed · keep jars from this bed together.”'):null,
      h('p',{class:'instrument-task'},puzzle.task),
      basilisk?h('p',{class:'lamp-order'},P.isDone(guide.lesson)?
        'The Cartographer’s inspection lamp is back. Gather both trays to see who was flagged. These practice rates cannot decide anyone’s case.':
        'Inspection lamp · Set counts, then gather both trays to see who was flagged. These practice rates cannot decide anyone’s case. See the field note for a worked example.'):null,
      beacon?h('p',{class:'shutter-key'},'Press a shutter to cycle · Dark → Lit → Out'):controls,
      beacon?preview:null,feedback,h('div',{class:'puzzle-actions'},check,reset,button('Return later',close,'ghost')),fieldNote(guide));
    if(beacon) desk.append(practiceReel());
    const view=h('div',{class:'puzzle-view'},h('div',{class:'machine-window'},art),readout,lever,turn,turn?projection:null);
    if(!beacon) view.prepend(h('div',{class:'instrument-sentry'},boss));
    panel.replaceChildren(view,desk);
    refresh();
    controls.querySelector('button,input').focus({preventScroll:true});
  }
  return {
    close, stroke:()=>stroke, reaction:()=>panel.dataset.reaction, hidesSprite:()=>beacon && opened,
    tick(ms){render?.(ms);return opened;}
  };
}
