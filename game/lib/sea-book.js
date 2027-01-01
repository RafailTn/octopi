import { audio } from './audio.js';
import { marginFor,hearingMargin } from './crossings.js';
import { fragmentNote } from './dispatches.js';
import { morningLine } from './first-morning.js';
import { districtStudies,recordTable,pairedRecords,hearingRecord } from './record-table.js';
import { harbourRegister,inspectFragment } from './pilot-register.js';
import { h,s,button,clear } from '../../app/runtime/dom.js';
import * as P from '../runtime/progress.js';
import { watchNotes } from './driftwood-watch.js';
import { currentSignal } from './lesson-instruments.js';
import { landings } from './landings.js';
import { letter, questions, lanternMemory } from './concordance.js';
import { residents } from './remnants.js';
import { residentBuilding } from './buildings.js';
import { residentName } from './resident-view.js';
import { operatorEmpty, residentPortrait } from './operator.js';
import { sideStories, storyLedger, letterFrom } from './quest-scenes.js';
import { tales, taleById, finished, description } from './quests.js';
import { hearings, adviceResult, hearingResponse } from './council-evidence.js';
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
          h('div',{},h('strong',{},residentName(r,done)),p(morningLine(r.id,m,done))))))]:[];
    }));
}

// Four attempts at the same object. Show only marks the player has earned.
function inkSketch(n) {
  const teeth=[
    'l-1 14h-5l-2 -4 -2 4h-3v-14h-8v10h-8v-10h-8v13h-7v-13',
    'l-1 13h-9v-13h-11v10h-8v-10',
    'q-2 2 -2 9q-5 5 -8 -2q-4 -5 1 -7',
    'q-15 1 -23 0'
  ];
  return h('figure',{class:'lantern-memory'},
    s('svg',{viewBox:'0 0 124 48',fill:'none',stroke:'currentColor','stroke-width':2,
      'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'},
      s('path',{d:'M37 18C32 -4 3 3 5 22S34 43 37 25L'+(n===3?'69':'61')+' 25 M17 18c-5 8 6 13 10 5s-7 -12 -10 -5 M37 18Q71 16 114 18l1 7'+teeth[n-1]+'L59 25'}),
      n===3?s('circle',{cx:107,cy:31,r:5,fill:'currentColor'}):null),
    h('figcaption',{},lanternMemory(n)));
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
    resolved && !m.sunrise ? inkSketch(resolved) : null,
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
        if(c.id==='foundations' && i<2) return h('div',{},p(title),inspectFragment(i===0));
        return note?fold(title,p(note.record),p(note.note),note.finding?p(note.finding):null):p(title);
      }),
      c.id==='foundations' && P.isDone('f02-conditional')?p('The inspection register survived. The Seahorse Cartographer put the flagged manuscripts aside for inspection.'):null)),
    sideStories(q,resolved),
    h('h2',{},'Recovered Memories'),
    fold('The Pelagic Archive',p('In the Age of Observation deep-sea octopuses gave us Living Ink. A line held a trace of the reasoning behind it. The library promised that no understanding should die with the person who acquired it.'),
      p('Living Ink preserves meaning more faithfully than appearance. Many islanders owe their familiar faces to the little things other people remember about them.'),
      p('A child has drawn a row of crooked smiles in the margin. Under the last one, in careful letters, “That’s Dad.”'),
      p('The Archive’s shelves cross centuries and possible worlds. The Tide Pool releases echoes of real scholars. Their words here are imagined. Historical field notes and sources are kept separately.'),
      known.some(c=>c.passed.some(Boolean))?[
        p('The Keepers are workers and scholars preserved mid-task. Each took a shape that suited the way they thought. The Many-Eyed Sphere still sees a problem from several angles at once.'),
        p('The guardians swore to let no one through a gate with an instrument they could not use. The ink shaped each guardian to keep that oath. At the Winter Sorting House, three heads bend over a single grain of grit.'),
        p('Sometimes the same harbour lies under two skies. Their interference is the Noise.')
      ]:null,
      known.some(c=>c.complete)?p('In the Age of Concordance the four institutions built the Forgotten Observatory. Under it, brass, glass, Living Ink and the minds of octopuses formed the Engine of Possibilities. Soon no important decision was taken without consulting its worlds.'):null,
      m.sunrise?p('The shelves still shine by tide power. The last connected octopus is free. The wheel spent its memory of the key, but it can still draw the sea.'):
      ready?p('The lantern holds the last connected octopus. It remembers other attempts. Each reconstruction costs it a little more. This time it has forgotten the shape of the key.'):null),
    fold('Lantern drawings · '+sketches.length+'/8',h('div',{class:'sea-pages'},sketches),
      Array.from({length:resolved},(_,i)=>inkSketch(i+1)),
      sketches.length===8 && ready?p('Fit the margins together. The hand starting the Engine bears the same ink stain as your cuff.'):null),
    fold('Voices of the Concordance',witnesses.length?null:p('Look for three dots above a resident or step through a lit doorway to meet someone inside.'),
      witnesses.map(r=>fold([residentName(r,q.done),residentBuilding(r.id,P.progress())?.name,ISLANDS[r.island].name].filter(Boolean).join(' · '),...voices[r.id].lines.map(p)))),
    fold('Bestiary',p('Review creatures feed on fading memories. The monsters in the strongholds began as errors of reasoning. When the same mistake kept recurring, the Noise gave it a body.'),
      known.map(c=>c.foes.map((f,i)=>p(f.name+' · '+territories[c.id][i]+'. '+f.epithet)))) );
}

// Advice is revisable. No simulated outcome can grade the historical decision.
export const council = [
  ['The next captains are waiting. How should the clerk estimate the chance of a safe return?',
    ['Compare the stamped arrivals with the pilots’ receipts for that night.','Match the arrivals to a roll taken as each vessel leaves the pier.'],1,'Genuine accounts can still leave out the very ships most at risk. Count departures as well as returns.'],
  ['The Academy has funds for one more watch. What should the surveyors do?',
    ['Compare the timing of the surge at separate gauges over several tides.','Repeat the chart fitting to measure the faint arrow more precisely.'],0,'The omitted signal merits a check against the water itself. A small variance neither rules out danger nor proves it.'],
  ['What goes on the slip you send to the captains?',
    ['The likeliest tide and the height of the quay above that level.','The range of tides and the chance of water crossing the quay.'],1,'A most likely outcome can still leave a serious risk of catastrophe.'],
  ['How will you investigate the damage beside open gates?',
    ['Match channels on earlier levels and check the direction of flow.','Match channels on width and compare the final flood marks by gate position.'],0,'Rising water could prompt crews to open channels. Compare sites with similar starting conditions and check how water flowed through the outlets.'],
  ['Which instruction will you sign for the last crossing?',
    ['Move when the expected harm of delay exceeds the harm of the crossing.','Move once water on the ward floor is more likely than a dry floor.'],0,'An injury in transit and a flooded ward need not carry equal costs. Weigh both harms while the boat can still cross.'],
  ['The Last Watchmaker asks, “How far can we trust the other night?”',
    ['Use the run that best reproduces the flood marks to judge the other order.','Use comparable storms to bound the possibilities and keep both runs on file.'],1,'An Engine run is conditional on its assumptions. We cannot observe that night twice. Good advice can end badly, and luck can reward a poor decision.']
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

function firstReply(m,done) {
  const available=id=>morningLine(id,m,done);
  const preferred=done['voyage/pins']?'orra':'fen';
  const writer=residents.find(r=>r.id===preferred && available(r.id)) || residents.find(r=>available(r.id));
  return writer?h('blockquote',{class:'first-reply'},available(writer.id),h('footer',{},'— '+residentName(writer,done))):null;
}

// The paper trail is public evidence. The admission belongs to the Sounder.
// Laying out the papers is optional, and the memory returns on signing even
// when the player goes straight to the reconstruction.
function documentTable() {
  const pages=[
    ['Kiln spool','Many water levels, each with a weight. A dark thread runs above the quay.'],
    ['Midnight receipt','One sealed bundle delivered to the council. The clerk signed for it.'],
    ['Signed order','Closure on every channel. Your cuff completes the ink stain beside the signature.']
  ];
  const mat=h('ol',{class:'sounder-papers','aria-live':'polite'});
  const desk=h('section',{class:'sounder-desk'},h('h3',{},'Three papers in the brass tray'),
    p('Lay them side by side. How far can you follow the forecast in ink?'));
  const keys=pages.map(([label,detail],i)=>button('Lay down · '+label,()=>{
    keys[i].disabled=true;
    mat.append(h('li',{},h('strong',{},label+' · '),detail));
    if(mat.children.length===pages.length) {
      const finding=h('p',{tabindex:-1},'The circular sent to the fleet bears one figure. No clerk recorded who chose it. Your hand reaches for the pen.');
      desk.append(finding);
      finding.focus();
    } else keys.find(key=>!key.disabled).focus({preventScroll:true});
  },'ghost small'));
  desk.append(...keys,mat);
  return desk;
}

function sounderMemory() {
  return h('section',{class:'sounder-memory'},
    p('Beneath the forecast lies a signature. Your hand finishes the last stroke before you have finished reading it.'),
    p('“You were the First Sounder,” says the Watchmaker. “And you are what the Engine remembers of them.”'),
    h('blockquote',{},'“I saw the whole range. I hid it. I signed the simplified forecast and endorsed the order to close the gates.”'),
    p('The Concordance drowned. You remember starting the Engine after the flood. For centuries it has run that night again, looking for a way to save everyone.'));
}

export function observatory(host,go) {
  if(!P.investigations().every(c=>c.complete)) return go('/journal');
  audio.observatory(P.memories().sunrise);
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
        entry?p(council[i][1][entry.choice]):null,p(council[i][3]),i===5?sounderMemory():null,
        entry?.letters?h('blockquote',{},hearingResponse(i,entry.letters)):null,
        filed.length?fold('Letters available at the hearing',filed.map(id=>p(taleById[id].title))):null,
        later.length?fold(entry?.letters?'Later correspondence':'Related correspondence',later.map(id=>testimony(taleById[id]))):null);
    });
    return pages.length?fold('Signed minutes · '+pages.length,pages):null;
  }
  const view=h('main',{class:'sea-finale'},box);
  clear(host).append(view);
  const back=button('Return to the island',()=>go('/'),'ghost');
  let recalled=false;
  function readFromTop() {
    const heading=box.querySelector('h1,h2');
    heading.tabIndex=-1;
    heading.focus({preventScroll:true});
    view.scrollIntoView({block:'start'});
  }
  function render() {
    // Native append stringifies nullable children such as an unearned letter.
    const add=(...nodes)=>box.append(...nodes.filter(Boolean));
    clear(box).append(h('h1',{},m.sunrise?'The first morning':'The Forgotten Observatory'));
    if(m.sunrise) {
      view.classList.add('dawn');
      const lightLabel=()=>m.night?'Show the morning on the islands':'Keep the islands moonlit';
      const lighting=button(lightLabel(),()=>{
        P.remember({night:!m.night});
        lighting.textContent=lightLabel();
      },'ghost');
      add(p('The search wheel stops. The shelves stay lit. You lift the last octopus free of the brass contacts. For once the moon goes out on time.'),
        p('Sunlight reaches a blank page. A wet arm draws nine crooked rays. You let it keep the extra one.'),
        firstDrawing(),firstReply(m,q.done),morningPost(m,q.done),minutes(),
        ...(letters.length?[fold('Letters from the first morning · '+letters.length,letters.map(testimony))]:[]),
        lighting,back);
    } else if(m.council===council.length) {
      add(minutes(),recalled?null:sounderMemory(),p('“What did you ask the Engine to find?” the Watchmaker asks.'),
        p('Two words come back in the hand of a harbour clerk. “All home.”'),
        h('blockquote',{},'“A night when they all came home.”'),
        p('The Archive and the search have separate switches. The octopus has drawn a small circle around one of them.'),
        inkSketch(4),
        p('The lamps burn on the tide wheel. You lift the search wire a finger’s breadth. The shelves stay lit.'),
        p('At your wrist the little arm begins a wave. Halfway to the crest, it stops.'),
        p('The search has already cost the octopus its memory of the key. Another turn could take its memory of the sea.'),
        fold('Follow the brass wires',
          p('A thick cable runs from the paddle shaft to every shelf in the Archive. A finer wire runs from the search wheel into the animal’s mantle. A pulse passes along it each time the Engine winds the night back.')),
        q.done['sounder/key']==='admit'?p('The operator lays a hand beside yours. Neither hand moves until the other is ready.'):
          q.done['sounder/key']==='listen'?p('A promise comes back through the metal. No one would have to live this night twice.'):null,
        button('End the search and preserve the Archive',()=>{
          if (m.sunrise) return;
          P.remember({sunrise:true});
          audio.sunrise();
          P.flushProgress();
          render();
        },'primary'),back);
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
      if(stage===2) box.append(p('Mother-of-Pearl sets three records beside you. Without looking, your thumb covers a single figure. You know this movement.'));
      if(stage===3) box.append(p('There is a crescent of dried ink on the order. The stain on your cuff completes the circle.'));
      if(stage===0) add(h('h3',{},'Harbour register · Returns'),
        p('“All home.” Two call signs are entered for that watch. Gull and Tern.'),
        fold('Compare the call signs in words',p('Gull and Tern appear in both books. Star and Wren appear only on the Wrecklight strip. The strip gives no names or outcomes.')));
      if(stage===5) add(documentTable(),
        fold('Trace the two comparisons',
          p('The physician draws two arrows from illness at admission. One points to the ward a patient entered. One points to the chance of recovery.'),
          p('The operator draws the same fork. Water already rising could move a crew to open a gate and still flood the houses.'),
          p('“If we matched the first water marks,” the Watchmaker asks, “how different would the hidden current have to be to turn our verdict round?”')));
      add(hearingRecord(stage,evidence,q.done));
      const margin=hearingMargin(stage,evidence.comparisons,P.quests().tables);
      if(margin)box.append(fold('Your lantern note · '+margin.title,p(margin.text)));
      if(available.length) {
        const {name,text}=letterFrom(available[0],q);
        add(h('blockquote',{class:'witness-voice'},text,h('footer',{},'— '+name)),
          fold('Witnesses at the table · '+available.length,available.map(testimony)));
      }
      box.append(table,p(question),...answers.map((answer,i)=>button(answer,()=>{
        const problem=adviceResult(stage,exhibits[stage],i,right,why);
        if(problem) {result.textContent=problem;result.focus();return;}
        if(m.council!==stage) return;
        if(stage===5) recalled=true;
        const letters=available.map(t=>t.id);
        (P.quests().advice||={})[stage]={exhibit:exhibits[stage],choice:i,letters};
        P.remember({council:stage+1});
        clear(box);
        add(h('small',{},'Entered in the record'),h('h2',{},hearing.title),p(why),
          h('blockquote',{class:'hearing-reply'},hearingResponse(stage,letters)),stage===5?sounderMemory():null,button('Continue',render,'primary'),back);
        readFromTop();
      },'ghost council-advice')),result,back);
    }
    readFromTop();
  }
  render();
}
