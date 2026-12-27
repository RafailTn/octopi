import { h,button,clear } from '../../app/runtime/dom.js';
import * as P from '../runtime/progress.js';
import { letter, questions } from './concordance.js';
import { residents,expedition } from './remnants.js';
import { ISLANDS } from './story.js';

const p=text=>h('p',{},text);
const fold=(title,...body)=>h('details',{},h('summary',{},title),...body);
const territories={
  foundations:['The stuttering beacon','The torn nets on the Flats','The ruined inspection desk','Nine verdicts at the court'],
  maths:['Reversed beam frame','The repeated stair','The unfinished ascent','The folded star plates'],
  modelling:['The empty mould','The mushroom cathedral','The looping path','Yesterday’s garden'],
  causal:['The bell rope','The courier route','The sealed admissions desk','The two infirmaries']
};
export function territory(person) { return territories[person.island][person.index]; }
export function seaBook(go) {
  const all=P.investigations(), known=all.filter(c=>c.visited);
  const m=P.memories(), voices=m.voices, ready=all.every(c=>c.complete);
  const resolved=known.filter(c=>c.complete).length;
  const witnesses=residents.filter(r=>voices[r.id]);
  const sketches=all.flatMap((c,i)=>c.drawing.flatMap((caption,j)=>{
    if(j ? c.count<4 : !c.visited) return [];
    return [h('figure',{},h('div',{class:'sea-drawing',style:{backgroundPosition:(i*100/3)+'% '+(j*100)+'%'}}),h('figcaption',{},caption))];
  }));
  return h('section',{class:'sea-book'},h('h2',{},'Investigations'),h('h3',{},'The Night Without Morning'),
    p('A letter in your own hand, folded into the lantern.'),
    h('blockquote',{},letter),p(m.sunrise?'Your lantern is open to the air. There is fresh ink on the page.':'A little octopus lives behind the glass. Its ink lights your way. It has started drawing in the margins.'),
    known.filter(c=>c.count || c.passed.some(Boolean)).map(c=>p(questions[c.id])),
    resolved>=1 ? p('Someone has written “again” beside a name on the first document. You form the tail of the g in exactly the same way.'):null,
    resolved>=2 ? p('You know the next words before the paper dries. “Whatever you do, do not answer too quickly.” The octopus draws the same room twice, one chair fewer the second time.'):null,
    resolved>=3 ? p('A lever, a wet cuff. The octopus reaches for your wrist as if it has stopped you here before.'):null,
    ready ? button(m.sunrise?'Return to the sunrise':'Sail to the Forgotten Observatory',()=>go('/observatory'),'primary'):null,
    known.map(c=>fold(ISLANDS[c.id].name+' · '+c.house+(c.complete?' · resolved':''),
      p(c.question),p(c.lead),
      c.clues.map((clue,i)=>c.passed[i]?p(c.names[i]+' — '+clue):null),
      c.count ? h('h4',{},c.count===4?c.document:'Recovered fragments'):null,
      c.fragments.map((f,i)=>p(c.foes[i].name+' · '+f)),
      c.id==='foundations' && P.isDone('f02-conditional')?p('The inspection register survived. The Seahorse Cartographer put the flagged manuscripts aside for inspection.'):null)),
    h('h2',{},'Recovered Memories'),
    fold('The Pelagic Archive',p('In the Age of Observation deep-sea octopuses gave us Living Ink. A line held a trace of the reasoning behind it. The library promised that no understanding should die with the person who acquired it.'),
      p('Its shelves cross centuries and possible worlds. The Tide Pool releases echoes of real scholars. Their words here are imagined. Historical field notes and sources are kept separately.'),
      known.some(c=>c.passed.some(Boolean))?p('The Keepers are workers and scholars preserved mid-task. The guardians still enforce their oath. Sometimes the same harbour lies under two skies. Their interference is the Noise.'):null,
      known.some(c=>c.complete)?p('In the Age of Concordance the four institutions built the Forgotten Observatory. Under it, brass, glass, Living Ink and the minds of octopuses formed the Engine of Possibilities. Soon no important decision was taken without consulting its worlds.'):null,
      ready?p('The lantern holds the last connected octopus. It remembers other attempts. Each reconstruction costs it a little more. This time it has forgotten the shape of the key.'):null),
    fold('Lantern drawings · '+sketches.length+'/8',h('div',{class:'sea-pages'},sketches),
      sketches.length===8 && ready?p('Fit the margins together. The hand starting the Engine has the ink stain you keep trying to wash from your cuff.'):null),
    fold('Voices of the Concordance',witnesses.length?null:p('Look for three little dots off the roads. People there have time to talk.'),
      voices.post?p(voices.post.lines.some(l=>l.startsWith('Delivered.'))?'The Postman has crossed the drowned street off his round.':voices.window?.lines.some(l=>l.includes('blue envelope'))?'The letter reached the old dome. Tell the Postman.':'Carry the blue envelope to the former Window Keeper beyond Last Lens Ridge.'):null,
      voices.name?p(voices.name.lines.some(l=>l.includes('Ember'))?'The little Golem chose Ember.':voices.nurse?'Take the Nurse’s suggestion back to the harbour.':'Ask the Kiln Nurse about a name.'):null,
      expedition.some(id=>voices[id])?p('The Thimble expedition · '+expedition.filter(id=>voices[id]).length+' of four accounts. '+(expedition.every(id=>voices[id])?'One voyage cannot have ended all four ways.':'Listen for sailors, a climber and a trail tender.')):null,
      witnesses.map(r=>fold(r.name+' · '+ISLANDS[r.island].name,...voices[r.id].lines.map(p)))),
    fold('Bestiary',p('Review creatures feed on fading memories. The errors that keep returning have taken rooms in the strongholds.'),
      known.map(c=>c.foes.map((f,i)=>p(f.name+' · '+territories[c.id][i]+'. '+f.epithet)))) );
}

// Advice is revisable. No simulated outcome can grade the historical decision.
export const council = [
  ['The storm reaches the council windows. The Black Manifest lies open. How much trust do you put in the surviving captains’ accounts?',
    ['Use their survival rate for the entire fleet.','Report who is missing and seek independent distress logs.'],1,'Genuine accounts can still leave out the very ships most at risk.'],
  ['The Discarded Chart trembles against the glass. Should the council ignore the faint current?',
    ['Compare storm buoys with independent gauges and check the timing.','Restore the arrow and declare it the cause.'],0,'The omitted signal merits a check. A small variance neither rules out danger nor proves it.'],
  ['Mother-of-Pearl offers the Thousand Forecasts. The chair asks whether the sea must rise.',
    ['Give the single most likely level as a promise.','Show the weighted range, including the dangerous tail.'],1,'A most likely outcome can still leave a serious risk of catastrophe.'],
  ['Open channels are beside the worst floods. The Order of Closure awaits a signature.',
    ['Account for earlier water levels and check the direction of flow.','Close every channel on the strength of the association.'],0,'Worsening conditions prompted opening. A comparison needs comparable circumstances and a defensible model of the outlets.'],
  ['There is time to move the infirmary, at a cost. Which advice will you sign?',
    ['Compare evacuation risks with the cost of delay across forecasts. Set a trigger and keep measuring.','Wait for the sea to settle the dispute.'],0,'Waiting also has costs. Compare harms before the outcome is known.'],
  ['The Last Watchmaker asks, “You have spent centuries trying to prove that you could have saved us. Tell me, Sounder. What evidence would allow you to know that?”',
    ['A single reconstruction in which nobody drowned.','Comparable storms, reliable measurements and justified assumptions could narrow the range. That other night remains unobserved.'],1,'An Engine run is conditional on its assumptions. Good advice can end badly, and luck can reward a poor decision.']
];
function firstDrawing() {
  const page=h('div',{class:'sea-sun',role:'img','aria-label':'Fresh ink on a blank page. A sun with nine uneven rays.'});
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 300 110');
  const ink=document.createElementNS(svg.namespaceURI,'path');
  ink.setAttribute('d','M153 35 C125 29 118 70 147 74 S177 37 151 35 M150 27 l-2 -18 M167 31 l11 -15 M177 47 l24 -6 M177 63 l19 8 M166 77 l9 14 M149 81 l-3 19 M131 75 l-16 13 M121 57 l-24 -2 M128 38 l-11 -14');
  svg.append(ink);
  page.append(svg);
  return page;
}

export function observatory(host,go) {
  if(!P.investigations().every(c=>c.complete)) return go('/journal');
  const m=P.memories(), box=h('section',{class:'sea-council'});
  const view=h('main',{class:'sea-finale'},box);
  clear(host).append(view);
  const back=button('Return to the island',()=>go('/'),'ghost');
  function render() {
    clear(box).append(h('h1',{},m.sunrise?'The first morning':'The Forgotten Observatory'));
    if(m.sunrise) {
      view.classList.add('dawn');
      box.append(p('The search wheel stops. The shelves stay lit. You lift the last octopus free of the brass contacts. For once the moon goes out on time.'),
        p('Sunlight reaches a blank page. A wet arm draws nine crooked rays. You let it keep the extra one.'),
        firstDrawing(),
        button(m.night?'Show the morning on the islands':'Keep the islands moonlit',()=>{P.remember({night:!m.night});render();},'ghost'),back);
    } else if(m.council===council.length) {
      box.append(p('The archive and the search have separate switches. The octopus has drawn a small circle around one of them.'),
        button('End the search and preserve the Archive',()=>{P.remember({sunrise:true});P.flushProgress();render();},'primary'),back);
    } else {
      const [question,answers,right,why]=council[m.council];
      const result=h('p',{role:'status'});
      if(!m.council) box.append(p('The lantern fits a socket worn smooth by your hand. Four documents spread across the council table. The Engine winds the night back.'),fold('Read the Last Forecast',P.investigations().map(c=>p(c.document+' — '+c.resolution))));
      if(m.council>0) box.append(fold('Consult the evidence',P.investigations().map(c=>p(c.document+' — '+c.resolution))));
      if(m.council===5) box.append(p('Your hand finishes the signature before you read it. You are a reconstruction of the First Sounder. You hid the range, signed a simplified forecast and endorsed closure. The Concordance drowned. You set the Engine searching for a way to save everyone. It has never stopped.'));
      box.append(p(question),...answers.map((answer,i)=>button(answer,()=>{
        if(i!==right) {result.textContent=why+' Reconsider your advice.';return;}
        P.remember({council:m.council+1});
        clear(box).append(p(why),button('Continue',render,'primary'),back);
        box.querySelector('button').focus();
      },'ghost')),result,back);
    }
    box.querySelector('button')?.focus();
  }
  render();
}
