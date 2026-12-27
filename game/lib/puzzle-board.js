import { h, button } from '../../app/runtime/dom.js';
import { puzzles, initialBoard } from './puzzles.js';
import { monsterSpeaker } from './speakers.js';
import { portraitOf } from './vn.js';
import { cases } from './concordance.js';
import * as P from '../runtime/progress.js';

// Interactive points on the four 2×2 machine sheets, in local percentages.
// Each operates the same control as its keyboard-accessible counterpart.
const fittings = {
  'noise-gremlin': [[34,36],[66,36],[38,54],[62,54]],
  outlier:[[50,14],[51,76]],
  'base-rate-basilisk':[[50,35],[33,51],[67,51]],
  'forking-paths-hydra':[[50,59],[29,68],[42,68],[70,68]],
  'commutator-imp':[[33,31],[67,31],[33,54],[67,54]],
  'singular-shade':[[37,56],[63,56]],
  'saddle-wyvern':[[27,49],[50,41],[73,49],[50,69]],
  'dimension-leviathan':[[50,15],[69,22],[78,40],[70,57],[50,65],[30,57],[22,40],[31,22]],
  'flat-prior-phantom':[[33,57],[67,57]],
  'overdispersion-ogre':[[25,34],[75,34],[50,63]],
  'divergence-djinn':[[29,26],[69,34],[51,48],[29,78],[50,78],[71,78]],
  'overfit-kraken':[[28,26],[28,58],[50,43],[72,26],[72,58]],
  confounder:[[35,39],[65,39],[50,70]],
  'mediator-mimic':[[27,36],[73,36],[50,59],[50,24],[50,78]],
  'collider-golem':[[50,67],[27,29],[73,29],[50,24]],
  'simpsons-chimera':[[26,52],[74,52],[38,25],[62,25]]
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
  if (text==='Skip') return '–';
  if (text==='Score') return '✓';
  if (text==='1/16') return '¹⁄₁₆';
  const word=text.split(' ')[0];
  return word.length<=3 ? word : word[0];
}

export function bossDuel(room, host, done) {
  const {monsterId:id,monster,island,position,index}=room;
  const puzzle=puzzles[id], saved=P.gameView(island).puzzle;
  let values=saved || initialBoard(id), won=false;
  document.querySelector('.victory')?.remove();
  const panel=h('section',{class:'chamber-challenge puzzle-intro','aria-label':monster});
  const start=button(saved?'Resume puzzle':'Start puzzle',open,'primary');
  panel.append(portraitOf(monsterSpeaker(id,monster),'duel-portrait'),
    h('div',{},h('small',{},monster),h('p',{},puzzle.line),
      start,button('Return later',close,'ghost')));
  host.append(panel);
  start.focus({preventScroll:true});

  function close() {
    panel.remove();
    done(won);
    if (!won) return;
    const record=cases[island];
    const message=h('p',{class:'victory',role:'status'},monster+' defeated'+
      (position<4?' · '+record.pieces[index]+(index===3?' · '+record.document+' assembled. See Journal.':''):''));
    document.body.append(message);
    setTimeout(()=>message.remove(),3500);
  }

  function open() {
    const persist=()=>P.savePuzzle(island,position,values);
    if (!persist()) return close();
    panel.className='chamber-challenge puzzle-board '+island;
    const art=h('div',{class:'puzzle-machine',style:{
      backgroundImage:`url(/octopi/game/img/puzzles/${island}.webp)`,
      backgroundPosition:`${index%2*100}% ${Math.floor(index/2)*100}%`
    }});
    const readout=h('output',{class:'puzzle-reading'});
    const feedback=h('p',{role:'status'});
    const controls=h('div',{class:'puzzle-controls'});
    const update=[];
    const change=(i,value)=>{
      values[i]=value;
      if (!persist()) return close();
      refresh();
    };
    const cycle=i=>{
      const {min,max,step}=puzzle.controls[i];
      change(i,values[i]===max?min:values[i]+step);
    };
    const tileCount=puzzle.controls.filter(c=>c.tile).length;
    const bank=h('div',{class:'puzzle-tiles',style:{'--cols':tileCount===5?2:tileCount<=3?tileCount:4}});
    puzzle.controls.forEach(({label,options,min,max,step,tile},i)=>{
      if (tile) {
        if (!bank.parentNode) controls.append(bank);
        const state=h('strong');
        const key=button([label,state],()=>cycle(i),'puzzle-tile');
        bank.append(key);
        update.push(()=>{
          key.dataset.state=values[i];
          state.textContent=options[values[i]];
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
    fittings[id].forEach(([x,y],i)=>{
      // Each beacon lamp cycles one of the four single-tail patterns.
      const k=id==='noise-gremlin'?[7,11,13,14][i]:i;
      const pin=button('',()=>cycle(k),'puzzle-pin');
      const control=puzzle.controls[k];
      const {options,start,min,max}=control;
      if (!options) wireDial(pin,art,control,()=>values[k],n=>change(k,n));
      pin.style.left=x+'%';
      pin.style.top=y+'%';
      art.append(pin);
      update.push(()=>{
        const text=String(options?.[values[k]]??values[k]);
        pin.textContent=pinLabel(text);
        if (!options) pin.style.setProperty('--turn',((values[k]-min)/(max-min))+'turn');
        pin.title=control.label+' · '+text+(options?'':' · Drag left or right');
        pin.setAttribute('aria-label','Adjust '+pin.title);
        pin.classList.toggle('active',values[k]!==start);
      });
    });
    function refresh() {
      update.forEach(fn=>fn());
      readout.textContent=puzzle.read(values);
      feedback.textContent='';
    }
    const check=button('Test mechanism',()=>{
      if (!P.finishBoss(island,position)) {
        feedback.textContent=puzzle.hint;
        feedback.scrollIntoView({block:'nearest'});
        return;
      }
      won=true;
      panel.classList.add('solved');
      art.querySelectorAll('button').forEach(el=>el.remove());
      const finish=button('Continue',close,'primary');
      desk.replaceChildren(h('small',{},monster+' · Defeated'),h('h2',{},puzzle.title),
        h('p',{role:'status'},puzzle.result),finish);
      finish.focus({preventScroll:true});
      panel.scrollTop=0;
    },'primary');
    const reset=button('Reset',()=>{ values=initialBoard(id); persist(); refresh(); },'ghost');
    const desk=h('div',{class:'puzzle-desk'},h('small',{},room.hall+' · '+monster),
      h('h2',{},puzzle.title),h('p',{},puzzle.task),controls,feedback,
      h('div',{class:'puzzle-actions'},check,reset,button('Return later',close,'ghost')));
    panel.replaceChildren(h('div',{class:'puzzle-view'},art,readout),desk);
    refresh();
    controls.querySelector('button,input').focus({preventScroll:true});
  }
  return {close};
}
