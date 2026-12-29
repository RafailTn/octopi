// These optional comparisons only appear after the course has accepted the
// complete lesson. Opening, reversing or revisiting one never awards credit.
import { h, s, button } from '../../app/runtime/dom.js';
import * as P from '../runtime/progress.js';
import { currentSignal } from './lesson-instruments.js';
import { strip } from './driftwood-devices.js';
import { firstWatch } from './driftwood-watch.js';

function reel(label,bits) {
  return h('div',{class:'debrief-reel'},h('b',{},label),
    h('div',{role:'img','aria-label':bits.map(v=>v?'bright':'dim').join(', ')},
      bits.map(v=>h('i',{'data-lit':String(v),'aria-hidden':'true'},v?'1':'0'))));
}

function paper(...body) { return h('div',{class:'debrief-paper'},...body); }
function slip(heading,line) { return h('div',{},h('b',{},heading),line); }

function watch(ctx) {
  const selected=currentSignal();
  const practice=selected || (ctx?.runs ? strip(ctx.runs(0,50)[0]) : null);
  return {
    title:'The Ray’s watch instructions', action:'Strike the rule', undo:'View the original',
    image:on=>h('div',{},reel('First watch · 1 bright, 0 dim',firstWatch),
      practice && reel(selected?'Practice · selected run':'Practice · first run',practice),
      paper(h(on?'del':'span',{},'“After a long dark run a flash is due.”'))),
    note:on=>on?'The Ray draws a line through the rule. A fair coin owes us nothing. It cannot tell us whether a ship was there.':
      practice?'Two reels. Only the upper one came from the sea wall.':'The harbour strip survived. The missing practice reel was a fair-coin simulation.'
  };
}

function lamp(bosses) {
  return {
    title:'The Cartographer’s rubbing', action:'Swing the lamp over the page', undo:'Shade the lamp',
    image:on=>paper(slip(on?'Returns':'Faint heading','All home'),slip('Salt damage','—  —  —')),
    note:on=>on?(bosses?'The lamp reveals “Returns”. Remember the shutters you kept after hearing the clue. Which papers could have reached this column?':
      'Only “Returns” is legible. The Heron asks, “Did the clerk count every departure, or just the papers brought home?”'):
      'The Cartographer lays the harbour rubbing beneath the inspection lamp. One column has almost washed away.'
  };
}

function licence(heard) {
  return {
    title:'The Heron’s two papers', action:'Pencil what the pass establishes', undo:'Lift the tracing paper',
    image:on=>paper(slip('Pilot’s certificate',on?'Met the pass mark':'Pass'),slip('Handbook','Orra’s route recommended')),
    note:on=>on?(heard?'Orra’s words return. “I was lucky.” The certificate records a pass. Neither paper tells you the odds of the next crossing.':
      'A pass alone cannot establish skill or the safety of a route. The Heron suggests asking Captain Orra on the Flats.'):
      'The Heron puts a pilot’s certificate beside the handbook. What can one successful result establish?'
  };
}

function tide(stamps) {
  return {
    title:'The Turtle’s tide record', action:'Bracket the salt stain', undo:'Restore the pencil mark',
    image:on=>paper(s('svg',{viewBox:'0 0 320 65',role:'img','aria-label':on?'Two blades enclose a wide stain.':'A pencil mark lies in a broad salt stain.'},
      ...Array.from({length:29},(_,i)=>s('path',{d:'M'+(20+i*10)+' 8v'+(i%4?7:13),stroke:'#653e22'})),
      s('path',{d:'M83 29l23-7 11 5 30-7 17 4 23-5 24 11 16-2 16 11-27 4-9 8-24-5-13 9-28-7-29 5-18-11-17 1z',fill:'#63543f',opacity:'.45'}),
      ...(on?[75,246]:[159]).map(x=>s('path',{d:'M'+x+' 6v52m-5-5 5 5 5-5',stroke:'#602e1c','stroke-width':on?4:2,fill:'none'})))),
    note:on=>on?(stamps?'The keel stamps give a date. Several boats could fit this tide range. The blurred ink limits the reading, unlike the probability area on the height plot.':
      'Salt left a range of plausible readings. The blades show damaged ink here. On the height plot, the area between them measured probability.'):
      'A copyist pencilled one height through a blurred tide mark. The Turtle lends you the reading frame.'
  };
}

function margin(bosses) {
  return {
    title:'The Lantern Eel’s folded ledger', action:'Unfold the margin', undo:'Fold the margin',
    image:on=>paper(slip('Summary','Typical load'),on?slip('Exceptional load',
      s('svg',{viewBox:'0 0 110 38',role:'img','aria-label':'Drawing of a hooked fastener'},
        s('path',{d:'M17 29V11Q17 5 23 5H86Q93 5 93 13V24Q93 35 81 30L77 24',fill:'none',stroke:'#6f4823','stroke-width':5}),
        s('circle',{cx:17,cy:29,r:5,fill:'#472914'}))):slip('Folded edge','〈')),
    note:on=>on?(bosses>=2?'The hook resembles the one on the recovered tag. Compare it with the spine. A test load cannot prove the original catch was false.':
      'The clerk kept the exceptional entry and sketched a hooked fastener. A large catch can be genuine. Look for its rig at the Net Loft.'):
      'The summary fits neatly in one column. The Eel runs a fin along the doubled edge of the page.'
  };
}

export function pilotDebrief(id,ctx) {
  if(!P.isDone(id)) return null;
  const game=P.progress().game;
  const done=game?.quests?.stories?.done || {};
  let page;
  switch(id) {
    case 'f01-randomness': page=watch(ctx); break;
    case 'f02-conditional': page=lamp(P.gameView('foundations').position); break;
    case 'f03-discrete': page=licence(game?.memories?.voices?.orra || done['voyage/chart']); break;
    case 'f04-continuous': page=tide(done['voyage/wreckage']); break;
    case 'f05-summaries': page=margin(P.gameView('foundations').position); break;
    default: return null;
  }
  const image=h('div',{class:'debrief-image'});
  const note=h('div',{class:'debrief-note',role:'status'});
  const lever=button(page.action,()=>show(!active),'ghost small debrief-lever');
  let active=false;
  function show(on) {
    active=on;
    image.replaceChildren(page.image(on));
    note.textContent=page.note(on);
    lever.setAttribute('aria-pressed',String(on));
    lever.textContent=on?page.undo:page.action;
  }
  show(false);
  return h('details',{class:'pilot-debrief','data-lesson':id,
    onClick:e=>e.stopPropagation(),
    onKeydown:e=>{if(e.key===' ' || e.key==='Enter') e.stopPropagation();}},
    h('summary',{},page.title),image,lever,note);
}
