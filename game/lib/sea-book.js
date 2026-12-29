import { marginFor,hearingMargin } from './crossings.js';
import { fragmentNote } from './dispatches.js';
import { morningLine } from './first-morning.js';
import { districtStudies,recordTable,pairedRecords,hearingRecord } from './record-table.js';
import { harbourRegister } from './pilot-register.js';
import { h,button,clear } from '../../app/runtime/dom.js';
import * as P from '../runtime/progress.js';
import { watchNotes } from './driftwood-watch.js';
import { currentSignal } from './lesson-instruments.js';
import { landings } from './landings.js';
import { letter, questions } from './concordance.js';
import { residents } from './remnants.js';
import { operatorEmpty, residentPortrait } from './operator.js';
import { sideStories, storyLedger, letterFrom } from './quest-scenes.js';
import { tales, taleById, finished, description } from './quests.js';
import { hearings, adviceResult } from './council-evidence.js';
import { campaignEvidence } from './campaign-evidence.js';
import { districtReport } from './district-report.js';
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
function districtFiles(c) {
  return c.districts.map(file=>{
    const {name,clue}=file;
    return fold(name+' · '+file.found+'/'+file.total,
      h('h4',{},file.title+' · '+file.instrument),p(file.question),
      h('ul',{},file.evidence.map(e=>h('li',{},h('strong',{},e.title),e.linked?' · Shared record':'',
        e.done?p(e.outcome):null))),
      districtStudies(file,c.id),districtReport(file, P),
      clue?h('blockquote',{},clue):null);
  });
}

function morningPost(m,done) {
  if(!m.sunrise) return null;
  const empty=operatorEmpty(P.gameView('causal').position,done);
  const mail=residents.filter(r=>morningLine(r.id,m,done));
  if(!mail.length)return null;
  return h('details',{class:'morning-post'},h('summary',{},'First morning · '+mail.length+' replies'),
    Object.keys(ISLANDS).flatMap(id=>{
      const here=mail.filter(r=>r.island===id);
      return here.length?[fold(ISLANDS[id].name+' · '+here.length,here.map(r=>
        h('article',{'data-from':r.id},h('img',{src:residentPortrait(r.id,empty),alt:'',loading:'lazy'}),
          h('div',{},h('strong',{},r.name),p(morningLine(r.id,m,done))))))]:[];
    }));
}

export function seaBook(go) {
  const all=P.investigations(), known=all.filter(c=>c.visited);
  const m=P.memories(), voices=m.voices, ready=all.every(c=>c.complete);
  const resolved=known.filter(c=>c.complete).length;
  const witnesses=residents.filter(r=>voices[r.id]), q=storyLedger();
  const evidence=campaignEvidence(P.progress());
  const sketches=all.flatMap((c,i)=>c.drawing.flatMap((caption,j)=>{
    if(j ? c.count<4 : !c.visited) return [];
    return [h('figure',{},h('div',{class:'sea-drawing',style:{backgroundPosition:(i*100/3)+'% '+(j*100)+'%'}}),h('figcaption',{},caption))];
  }));
  return h('section',{class:'sea-book'},h('h2',{},'Investigations'),h('h3',{},'The Night Without Morning'),
    p('A letter in your own hand, folded into the lantern.'),
    h('blockquote',{},letter),p(m.sunrise?'Your lantern is open to the air. There is fresh ink on the page.':'A little octopus lives behind the glass. Its ink lights your way. It has started drawing in the margins.'),
    known.filter(c=>c.id==='foundations').map(c=>harbourRegister(c,{journal:true,evidence})),
    known.filter(c=>c.id==='foundations').map(c=>fold('Harbour signal strip · Driftwood',watchNotes(c.count>0,currentSignal()).map(p))),
    known.map(c=>{
      const port=landings[c.id], who=residents.find(r=>r.id===port.id);
      return fold(port.title+' · '+who.name,port.lines.map(line=>p(line.text ?? line)),
        (port.topics||[]).map(([question,lines])=>fold(question,lines.map(p))));
    }),
    known.filter(c=>!c.complete && (c.count || c.passed.some(Boolean))).map(c=>p(questions[c.id])),
    resolved>=1 ? p('Someone has written “again” beside a name on the first document. You form the tail of the g in exactly the same way.'):null,
    resolved>=2 ? p('You know the next words before the paper dries. “Whatever you do, do not answer too quickly.” The octopus draws the same room twice, one chair fewer the second time.'):null,
    resolved>=3 ? p('A lever, a wet cuff. The octopus reaches for your wrist as if it has stopped you here before.'):null,
    ready ? button(m.sunrise?'Return to the sunrise':'Sail to the Forgotten Observatory',()=>go('/observatory'),'primary'):null,
    morningPost(m,q.done),
    evidence.islands.map(c=>recordTable(c,q.done)),
    pairedRecords(evidence.comparisons),
    evidence.islands.map(c=>fold(ISLANDS[c.id].name+' · '+c.house+(c.complete?' · resolved':''),
      p(c.question),p(c.lead),
      districtFiles(c),
      c.fragments.length ? h('h4',{},c.document || 'Recovered fragments'):null,
      c.fragments.map((f,i)=>{
        const note=fragmentNote(c,i,q.done);
        const title=f.source+' · '+f.text;
        return note?fold(title,p(note.record),p(note.note),note.finding?p(note.finding):null):p(title);
      }),
      c.id==='foundations' && P.isDone('f02-conditional')?p('The inspection register survived. The Seahorse Cartographer put the flagged manuscripts aside for inspection.'):null)),
    sideStories(q,resolved),
    h('h2',{},'Recovered Memories'),
    fold('The Pelagic Archive',p('In the Age of Observation deep-sea octopuses gave us Living Ink. A line held a trace of the reasoning behind it. The library promised that no understanding should die with the person who acquired it.'),
      p('Its shelves cross centuries and possible worlds. The Tide Pool releases echoes of real scholars. Their words here are imagined. Historical field notes and sources are kept separately.'),
      known.some(c=>c.passed.some(Boolean))?p('The Keepers are workers and scholars preserved mid-task. The guardians still enforce their oath. Sometimes the same harbour lies under two skies. Their interference is the Noise.'):null,
      known.some(c=>c.complete)?p('In the Age of Concordance the four institutions built the Forgotten Observatory. Under it, brass, glass, Living Ink and the minds of octopuses formed the Engine of Possibilities. Soon no important decision was taken without consulting its worlds.'):null,
      m.sunrise?p('The shelves still shine by tide power. The last connected octopus is free. The wheel spent its memory of the key, but it can still draw the sea.'):
      ready?p('The lantern holds the last connected octopus. It remembers other attempts. Each reconstruction costs it a little more. This time it has forgotten the shape of the key.'):null),
    fold('Lantern drawings · '+sketches.length+'/8',h('div',{class:'sea-pages'},sketches),
      sketches.length===8 && ready?p('Fit the margins together. The hand starting the Engine bears the same ink stain as your cuff.'):null),
    fold('Voices of the Concordance',witnesses.length?null:p('Look for three little dots off the roads. People there have time to talk.'),
      witnesses.map(r=>fold(r.name+' · '+ISLANDS[r.island].name,...voices[r.id].lines.map(p)))),
    fold('Bestiary',p('Review creatures feed on fading memories. The errors that keep returning have taken rooms in the strongholds.'),
      known.map(c=>c.foes.map((f,i)=>p(f.name+' · '+territories[c.id][i]+'. '+f.epithet)))) );
}

// Advice is revisable. No simulated outcome can grade the historical decision.
export const council = [
  ['The storm reaches the council windows. The Black Manifest lies open. How much trust do you put in the surviving captains’ accounts?',
    ['Use their survival rate for the entire fleet.','Report who is missing and seek independent distress logs.'],1,'Genuine accounts can still leave out the very ships most at risk.'],
  ['The Discarded Chart trembles against the glass. How should the council investigate the faint current?',
    ['Compare storm buoys with independent gauges and check the timing.','Restore the arrow and declare it the cause.'],0,'The omitted signal merits a check. A small variance neither rules out danger nor proves it.'],
  ['Mother-of-Pearl offers the Thousand Forecasts. The chair asks, “Must the sea rise?”',
    ['Give the single most likely level as a promise.','Show the possible water levels and their probabilities, including the risk of a dangerous rise.'],1,'A most likely outcome can still leave a serious risk of catastrophe.'],
  ['The worst floods were near open channels. What should the council do before signing the Order of Closure?',
    ['Account for earlier water levels and check the direction of flow.','Use the flood map alone to justify closing every channel.'],0,'Rising water prompted the crews to open the channels. Compare sites with similar starting conditions and check how water flowed through the outlets.'],
  ['There is time to move the infirmary, at a cost. Which advice will you sign?',
    ['Compare evacuation risks with the cost of delay across forecasts. Set a trigger and keep measuring.','Wait for the sea to settle the dispute.'],0,'Waiting also has costs. Compare harms before the outcome is known.'],
  ['The Last Watchmaker asks, “You have spent centuries trying to prove that you could have saved us. Tell me, Sounder. What evidence would allow you to know that?”',
    ['A single reconstruction in which nobody drowned.','Comparable storms, reliable measurements and justified assumptions could narrow the range. We can never observe that same night twice.'],1,'An Engine run is conditional on its assumptions. Good advice can end badly, and luck can reward a poor decision.']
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
  const q=storyLedger(), exhibits=P.quests().council ||= {};
  const records=P.investigations();
  const empty=operatorEmpty(records.find(c=>c.id==='causal').count,q.done);
  const evidence=campaignEvidence(P.progress());
  const letters=tales.filter(t=>finished(q,t));
  function testimony(t) {
    const {id,name,text}=letterFrom(t,q);
    const margin=marginFor(t.id,q);
    return h('article',{class:'council-letter'},
      h('img',{src:residentPortrait(id,empty),alt:''}),
      h('div',{},h('strong',{},name+' · '+t.title),p(description(q,t,t.steps.at(-1))),h('blockquote',{},text),margin?p(margin):null));
  }
  function minutes() {
    const pages=hearings.slice(0,m.council).map((hearing,i)=>{
      const entry=P.quests().advice?.[i];
      const exhibit=hearing.evidence.find(([key])=>key===(entry?.exhibit || exhibits[i]));
      const filed=hearing.witnesses.filter(id=>entry?.letters?.includes(id) && finished(q,taleById[id]));
      const later=hearing.witnesses.filter(id=>!filed.includes(id) && finished(q,taleById[id]));
      return fold(hearing.title,exhibit?p(exhibit[1]+' · '+exhibit[2]):null,
        entry?p(council[i][1][entry.choice]):null,p(council[i][3]),
        filed.length?fold('Letters available at the hearing',filed.map(id=>p(taleById[id].title))):null,
        later.length?fold(entry?.letters?'Later correspondence':'Related correspondence',later.map(id=>testimony(taleById[id]))):null);
    });
    return pages.length?fold('Signed minutes · '+pages.length,pages):null;
  }
  const view=h('main',{class:'sea-finale'},box);
  clear(host).append(view);
  const back=button('Return to the island',()=>go('/'),'ghost');
  function render() {
    clear(box).append(h('h1',{},m.sunrise?'The first morning':'The Forgotten Observatory'));
    if(m.sunrise) {
      view.classList.add('dawn');
      const lightLabel=()=>m.night?'Show the morning on the islands':'Keep the islands moonlit';
      const lighting=button(lightLabel(),()=>{
        P.remember({night:!m.night});
        lighting.textContent=lightLabel();
      },'ghost');
      box.append(p('The search wheel stops. The shelves stay lit. You lift the last octopus free of the brass contacts. For once the moon goes out on time.'),
        p('Sunlight reaches a blank page. A wet arm draws nine crooked rays. You let it keep the extra one.'),
        firstDrawing(),minutes(),morningPost(m,q.done),
        ...(letters.length?[fold('Letters from the first morning · '+letters.length,letters.map(testimony))]:[]),
        lighting,back);
    } else if(m.council===council.length) {
      box.append(minutes(),p('The Archive and the search have separate switches. The octopus has drawn a small circle around one of them.'),
        fold('Follow the brass wires',
          p('The library lamps draw current from the tide wheel. They can burn without the Engine.'),
          p('The other wire runs into the animal’s mantle. The wheel has already spent the memory of the key. It is reaching for the memory of the sea.')),
        q.done['sounder/key']==='admit'?p('The operator draws the second chair up beside yours. Neither hand moves until the other is ready.'):
          q.done['sounder/key']==='listen'?p('A promise comes back through the metal. No one would have to live this night twice.'):null,
        button('End the search and preserve the Archive',()=>{P.remember({sunrise:true});P.flushProgress();render();},'primary'),back);
    } else {
      const [question,answers,right,why]=council[m.council];
      const stage=m.council, hearing=hearings[stage];
      const result=h('p',{role:'status',tabindex:-1});
      box.append(h('small',{},'Hearing '+(stage+1)+' of '+hearings.length),
        h('h2',{},hearing.title));
      const available=hearing.witnesses.map(id=>taleById[id]).filter(t=>finished(q,t));
      const table=h('fieldset',{class:'council-evidence'},
        h('legend',{},hearing.charge),
        hearing.evidence.map(([id,title,detail])=>h('label',{},
          h('input',{type:'radio',name:'exhibit',value:id,checked:exhibits[stage]===id,
            onChange:()=>{exhibits[stage]=id;P.saveQuests();result.textContent='';}}),
          h('span',{},h('strong',{},title),detail))));
      if(!m.council) box.append(p('The lantern fits a socket worn smooth by your hand. Four documents spread across the council table. The Engine winds the night back.'),fold('Read the Last Forecast',records.map(c=>p(c.document+' — '+c.resolution))));
      if(m.council>0) box.append(minutes(),fold('Consult the evidence',records.map(c=>p(c.document+' — '+c.resolution))));
      if(m.council===5) box.append(p('Your hand finishes the signature before you read it. You are a reconstruction of the First Sounder. You hid the range, signed a simplified forecast and endorsed closure. The Concordance drowned. You set the Engine searching for a way to save everyone. It has never stopped.'));
      box.append(hearingRecord(stage,evidence,q.done));
      const margin=hearingMargin(stage,evidence.comparisons,P.quests().tables);
      if(margin)box.append(fold('Your lantern note · '+margin.title,p(margin.text)));
      if(available.length) box.append(fold('Witnesses at the table · '+available.length,available.map(testimony)));
      box.append(table,p(question),...answers.map((answer,i)=>button(answer,()=>{
        const problem=adviceResult(stage,exhibits[stage],i,right,why);
        if(problem) {result.textContent=problem;result.focus();return;}
        if(m.council!==stage) return;
        (P.quests().advice||={})[stage]={exhibit:exhibits[stage],choice:i,letters:available.map(t=>t.id)};
        P.remember({council:stage+1});
        clear(box).append(h('small',{},'Entered in the record'),h('h2',{},hearing.title),p(why),button('Continue',render,'primary'),back);
        box.querySelector('button').focus();
      },'ghost council-advice')),result,back);
    }
    const focus=box.querySelector('.council-evidence input:checked') || box.querySelector('.council-evidence input') ||
      box.querySelector(':scope > button.primary') || box.querySelector(':scope > button');
    focus?.focus({preventScroll:true});
  }
  render();
}
