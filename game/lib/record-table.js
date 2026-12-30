import { marginText } from './crossings.js';
import { harbourRegister } from './pilot-register.js';
import { h,button } from '../../app/runtime/dom.js';
import * as P from '../runtime/progress.js';
import { directorateLeaves } from './keys-watch.js';
import { impressedPair,directorateFolio,plateArt as art } from './record-art.js';
import { positions } from './pilot-evidence.js';
import { alarmMass } from './puzzles.js';
import { campaignEvidence } from './campaign-evidence.js';
import { districtReport } from './district-report.js';
import { localNote } from './dispatches.js';
import { campaignDebrief } from './campaign-debrief.js';

const p=text=>h('p',{},text);
const fold=(title,...body)=>h('details',{},h('summary',{},title),body);
const names={foundations:'Wrecklight · The second register',maths:'The Academy · The slipping sky',
  modelling:'The Foundry · What reached the council?',causal:'The Directorate · Two sides of the gate'};

// Views are disposable. Each edit merges into the current slot, even when
// the same item has been reopened in the Journal or a hearing.
function instrument(id,title,draw,read,tools) {
  const box=h('section',{class:'record-instrument','data-plate':id,'aria-label':title});
  const image=h('div',{class:'record-engraving'}),keys=h('div',{class:'record-tools'});
  const note=h('p',{class:'record-note','aria-live':'polite'});
  const values={},rows=[];
  function render() {
    image.replaceChildren(draw(values));
    note.textContent=read(values);
    for(const [key,i,b] of rows) b.setAttribute('aria-pressed',String(values[key]===i));
  }
  for(const [key,label,options,initial=0] of tools) {
    const saved=P.progress().game?.quests?.tables?.[id]?.[key];
    values[key]=Number.isInteger(saved) && saved>=0 && saved<options.length?saved:initial;
    const group=h('div',{role:'group','aria-label':label},h('small',{},label));
    for(const [i,text] of options.entries()) {
      const b=button(text,()=>{
        values[key]=i;
        const tables=P.quests().tables||={};
        const savedPair=tables[id];
        tables[id]={...savedPair,[key]:i};
        if(id.startsWith('marks/') && ((values.left && values.right) ||
          (savedPair?.left===1 && savedPair?.right===1))) tables[id].matched=true;
        P.saveQuests();
        render();
      },'ghost small');
      rows.push([key,i,b]);
      group.append(b);
    }
    keys.append(group);
  }
  box.append(h('h4',{},title),image,keys,note);
  render();
  return box;
}

export function evidenceAt(record,events) {
  const has=i=>!!record.districts[i]?.clue;
  const count=record.fragments.length;
  switch(record.id) {
    case 'foundations':return {strip:count>=4,roll:has(1),copies:!!events['nine/carbon'],
      plate:!!events['knocking/wreck'],keels:!!events['voyage/pins'],resolved:record.complete};
    case 'maths':return {mount:has(1)&&count>=1,leaf:has(7)&&count>=4,buoy:has(8),resolved:record.complete};
    case 'modelling':return {weighted:count>=2,coasts:count>=3,receipt:count>=4,resolved:record.complete};
    case 'causal':return {before:has(0),relay:has(1),admissions:has(2),ward:has(3),outlets:has(4),order:count>=4,
      seal:count>=2,receipt:!!events['hands/relay'],outside:events['plans/outside'],boat:!!events['blanket/boat'],
      returned:!!events['blanket/return'],resolved:record.complete};
  }
}

function newBook(e) {
  const q=P.quests();
  const original=q.tables?.register?.original ?? q.harbour?.stance;
  const text=Object.hasOwn(positions,original)?positions[original][0]:'No earlier pencil note';
  const reading=h('p',{'aria-live':'polite'});
  const entries=[
    ['seek','Seek a departure list','The Heron leaves room for a record from before the crossing.'],
    ['family','Invite family accounts','A chair faces the blank page. Each family can say where its knowledge ends.'],
    ['unknown','Leave the count open','You leave a ruled space where the fleet total should go.']
  ];
  function refresh() {
    const selected=q.tables?.register?.revision;
    reading.textContent=entries.find(([key])=>key===selected)?.[2] || 'The next entry is yours. You can revise it.';
    for(const b of tools.children)b.setAttribute('aria-pressed',String(b.dataset.entry===selected));
  }
  const tools=h('div',{class:'record-tools'},entries.map(([key,label])=>{
    const b=button(label,()=>{
      (q.tables||={}).register={original:original||'blank',revision:key};
      P.saveQuests();refresh();
    },'ghost small');
    b.dataset.entry=key;return b;
  }));
  refresh();
  return h('section',{class:'open-register-book'},h('h4',{},'Unaccounted crews'),
    p('Your first leaf · '+text),p('The Heron fits the second stamp. “We copied the survivors faithfully. The sea took the other archive.”'),
    h('ul',{},h('li',{},'Lantern Point · Call received from a vessel missing from both leaves.'),
      e.plate?h('li',{},'Fenner · The nameplate survived. The caller and his fate are unknown.'):null,
      e.keels?h('li',{},'Keels 17 and 23 · Two more vessels. No full fleet count.'):null),
    tools,reading);
}

function archive(e) {
  const body=[];
  if(e.strip || e.roll) body.push(instrument('manifest','Weather Station · Binding frame',
    v=>art.calls({...e,playing:v.play,aligned:v.fit}),
    v=>[
      e.strip?(v.play?'The strip repeats the distress call. A signal survived where no return was filed.':'The last calls are wound on the spindle.'):'The spindle is empty. Follow the remaining boss fragments to Wrecklight Keep.',
      e.roll?'The Court guardian found the second catalogue number. The Weather Station copied the logs of returning crews.':'The strip has no catalogue number yet. The Court guardian holds the source record.',
      e.strip&&e.roll&&v.fit?'The holes coincide. One binding held space for another set of records.':''
    ].filter(Boolean).join(' '),
    [...(e.strip?[['play','Distress strip',['Wind back','Play strip']]]:[]),
      ...(e.strip&&e.roll?[['fit','Binding',['Separate','Fit stamp']]]:[])]));
  if(e.strip) {
    const mass=(100*alarmMass(20)[2]).toFixed(2);
    body.push(instrument('alarms','Twenty alarm outlets',v=>art.alarms(v.copy),
      v=>v.copy?'Nine reports carry one dispatch. Copying an account supplies no independent observation. The Hydra’s false-alarm rates do not apply to these papers.':
        'All twenty nulls are true. Each independent test has a 5% false-alarm rate. There are twenty positions for a lone alarm. The chance of two or more false alarms is '+mass+'%.',
      e.copies?[['copy','Sources',['Hydra outlets','Postman’s copies']]]:[]));
  }
  if(e.resolved) body.push(newBook(e));
  return body;
}

function academy(e) {
  if(!e.mount&&!e.leaf&&!e.buoy) return p('The frame lacks a reference. Check the first brass pin against the mounting at the Mirror Stair.');
  return instrument('chart','Great Orrery · Optical bench',v=>art.chart({level:v.level,leaf:v.leaf,buoy:v.buoy}),
    v=>[e.mount?(v.level?'The stars meet their old positions. The mount had slipped.':'The pin sits off the frost line. Try levelling the sight.'):'The mounting still needs its reference.',
      e.leaf?(v.leaf?'The uncut leaf preserves a faint deep-current arrow. Low variance alone says little about danger.':'Only the largest variations fit the compact plate.'):'',
      v.buoy?'The separate buoy recorded a surge before the harbour rose. One storm warrants checking the current. It cannot establish the cause.':'',
      e.resolved?'This lookout stands on the ridge. The Forgotten Observatory was offshore.':''].filter(Boolean).join(' '),
    [...(e.mount?[['level','Mount',['Old bearing','Level the sight']]]:[]),
      ...(e.leaf?[['leaf','Chart press',['Compact chart','Insert uncut leaf']]]:[]),
      ...(e.buoy?[['buoy','Separate reading',['Stow buoy','Add storm buoy']]]:[])]);
}
function foundry(e) {
  if(!e.weighted) return p('The weights are missing. The first two chambers hold the spool and its fittings.');
  return instrument('spool','The forecast loom',v=>art.spool({full:v.full,receipt:v.receipt,resolved:e.resolved}),
    v=>[v.full?'High water has weight too. Thread thickness shows unequal weight schematically. No numerical odds survive on this working copy.':
      e.resolved?'Only one level reached the printed circular. Unwind the spool to compare.':'A narrow viewing slit shows just one thread. Unwind the spool.',
      e.coasts&&v.full?'The alternate coastlines run beside the gauge.':'',
      v.receipt?'A clerk signed at midnight. The receipt establishes delivery. It cannot identify who trimmed the alternatives.':'',
      v.full&&e.resolved?'Mother-of-Pearl whispers, “Did they like my answer? I gave them so many.”':''].filter(Boolean).join(' '),
    [['full','Threads',[e.resolved?'Council circular':'Narrow view','Unwind spool']],
      ...(e.receipt?[['receipt','Provenance',['Lift receipt','Attach receipt']]]:[])]);
}
function directorate(e) {
  const parts=[];
  if(e.before) parts.push(instrument('night','The night book',v=>art.clock({early:v.early}),
    v=>v.early?'The operator saw rising water before opening. Danger could prompt the action.':'The flood marks came later. A map of the worst flooding cannot tell us whether opening helped.',
    [['early','Time of observation',['Flood map','Before opening']]]));
  for(const leaf of directorateLeaves(e)) parts.push(instrument(leaf.id,leaf.title,
    v=>directorateFolio({...leaf,turned:v.turned}),v=>v.turned?leaf.back:leaf.front,
    [['turned','Compare records',['Fold the margin','Open the margin']]]));
  if(e.outlets) parts.push(instrument('order','Emergency outlets',v=>art.sluice(v),
    v=>v.head===2?'We lack continuous levels on both sides. No model setting can recover that missing comparison.':
      !v.open?'The gate is shut. Select a head and open the model outlet.':
      (v.head?'Outside water is higher. Water enters the harbour.':'The harbour is higher. Water drains to sea.')+' This is a model setting, not a reading from the night.',
    [['head','Water levels',['Harbour higher','Sea higher','Historical gap'],2],['open','Model gate',['Shut','Open'],1]]));
  if(e.resolved) parts.push(p('The Watchmaker cuts the wire to the nightly order. “I can stop the repetition. I cannot show you what an open gate would have done that night.”'));
  return parts.length?parts:p('Look for the Reservoir Tender’s night book near the Warning Quays.');
}

export function recordTable(record,done) {
  const e=evidenceAt(record,done);
  const title=names[record.id];
  const body={foundations:archive,maths:academy,modelling:foundry,causal:directorate}[record.id](e);
  if(Array.isArray(body)&&!body.length)return null;
  const table=fold(title,body);
  table.className='record-table';
  table.dataset.house=record.id;
  return table;
}

export function pairedInstrument(id) {
  const plate=(...args)=>instrument(id,...args);
  switch(id) {
    case 'foundations+maths':
      return plate('A gap in the record',v=>v.chart?art.chart({level:true,leaf:1}):art.calls({strip:true,roll:true,aligned:true}),
        v=>v.chart?'The current was measured, then discarded in compression.':'Returning captains supplied the book. A crew that failed to return could not file a report.',
        [['chart','Trace the loss',['Catalogue slot','Discarded axis']]]);
    case 'foundations+modelling':
      return plate('Provenance of the inputs',v=>art.spool({full:true,receipt:v.source}),
        v=>['The return sheet contains survivors. Can we identify the Foundry’s inputs from it?',
          'The receipt identifies a delivery. It does not list the training records.','Marked unknown. Forecast precision cannot repair a missing population. We cannot establish that these crews supplied this model.'][v.source],
        [['source','Input register',['Check returns','Read receipt','Mark unknown']]]);
    case 'foundations+causal':
      return plate('The reverse of both registers',v=>art.admission({turned:v.turn}),
        v=>v.turn?'The backs have no departure roll or complete list of excluded applicants. An outside account helps without supplying the full denominator.':
          'Only those who could return or gain admission appear here. Turn both leaves.',
        [['turn','Read together',['Fronts','Turn both over']]]);
    case 'maths+modelling':
      return plate('Two measuring scales',v=>v.chart?art.chart({level:true,leaf:true,buoy:true}):art.spool({full:true}),
        v=>['The spool carries weights on possible outcomes.','The buoy records a physical surge. A reading and a forecast weight have different units.',
          'Specification requested. We need the input list and timing before calling this an independent test.'][v.chart],
        [['chart','Compare sources',['Spool','Buoy','Request specification']]]);
    case 'maths+causal':
      return plate('Across the sill',v=>art.sluice(v),
        v=>['The harbour drains in this model.','The model admits water when the head reverses.','One deep-current arrow supplies neither pair of water levels. We need simultaneous readings inside and outside.'][v.head],
        [['head','Model head',['Outward','Inward','Missing reading'],2]]);
    case 'modelling+causal':
      return plate('Set an evacuation trigger',v=>art.clock({early:!v.late}),
        v=>v.late?'A later flood report was unavailable when the order was signed. Cover it before setting your trigger.':
          ['No trigger entered. Compare the harms of moving with the risks of waiting.','Move when the expected harm of delay exceeds the harm of transport. Check the forecast weights and ward risks.',
            'Wait for another reading only while the value of more information justifies the risk of losing the crossing. Name who can still call the boat.'][v.trigger],
        [['late','Report',['Cover later report','Inspect timing']],['trigger','Your advice',['Undecided','Risk threshold','Recheck before cutoff']]]);
  }
}

// Share the same local desk between a landmark and its district in the Journal.
// Load the original experiment only after the player asks to revisit it.
export function districtStudies(file,island) {
  const earned=file.evidence.filter(e=>e.done && !(island==='foundations' && /^f0[1-8]-/.test(e.id)));
  if(!earned.length)return null;
  const book=fold('Revisit the instruments · '+earned.length);
  book.className='record-studies';
  book.addEventListener('toggle',()=>{
    if(!book.open || book.childElementCount>1)return;
    for(const entry of earned) {
      const exercise=campaignDebrief(entry.id,island);
      if(exercise) book.append(exercise);
    }
  });
  return book;
}

export function pairedRecords(rows) {
  if(!rows.length) return null;
  return h('section',{class:'campaign-table'},h('h3',{},'Across the water'),
    rows.map(row=>h('details',{'data-pair':row.id},
      h('summary',{},row.title+' · '+row.sources.map(s=>s.document).join(' & ')),
      h('div',{class:'source-slips'},row.sources.map(s=>h('article',{},
        h('h4',{},s.house+' · '+s.name),h('blockquote',{},s.clue),
        s.note?fold(s.note.title,p(s.note.text)):null))),
      p(row.question),pairedInstrument(row.id),
      fold('Turn the margins to the light',impressions(row)))));
}

function impressions(row) {
  const cuts={foundations:'staple',maths:'alignment pin',modelling:'nacre spool',causal:'ministerial seal'};
  const [a,b]=row.sources;
  return instrument('marks/'+row.id,'Council embossing',v=>impressedPair(row.id,v),
    v=>v.left&&v.right?'The '+cuts[a.id]+' and the '+cuts[b.id]+' left different cuts. The council’s circle runs across both margins. These papers passed through the same institution. That gives us no name or motive. Lantern note · '+marginText(row.id):
      v.left||v.right?'Half a circle beside the '+cuts[v.left?a.id:b.id]+'. Check the other margin.':'The paper feels rough at the binding. Turn each margin over.',
    [['left',a.document,['Face','Reverse']],['right',b.document,['Face','Reverse']]]);
}

export function openRecordDesk(island,room,close) {
  const evidence=campaignEvidence(P.progress());
  const record=evidence.islands.find(c=>c.id===island);
  if(!record)return null;
  // Outposts use their parent district's records. An extra's key (x0,
  // x1, ...) is never an index in the district list.
  const file=record.districts[room.unit];
  const outpost=room.kind==='extra';
  const register=outpost && island==='foundations'
    ? harbourRegister(P.investigations().find(c=>c.id===island),{evidence}) : null;
  const table=recordTable(record,P.quests().stories?.done||{});
  if(table)table.open=true;
  const studies=file && districtStudies(file,island);
  const links=pairedRecords(evidence.comparisons.filter(row=>row.sources.some(s=>s.id===island)));
  const leave=button('Return to the island',close,'ghost small');
  leave.dataset.close='1';
  return h('section',{class:'quest-desk island-desk',role:'dialog','aria-label':record.house},
    h('header',{},h('small',{},record.house),leave),
    h('h2',{},outpost?room.title:file?.name||record.house),p(record.lead),
    register,outpost && file?h('h3',{},file.name):null,studies,file&&file.found>=2?districtReport(file,P):null,table,links);
}

export function hearingRecord(stage,evidence,done) {
  if(stage<4) {
    const record=evidence.islands.find(c=>c.id===['foundations','maths','modelling','causal'][stage]);
    return recordTable(record,done);
  }
  const desk=stage===4 ? fold('The infirmary ledger',
    p('Last safe departure at seven. The final gauge reading arrives at eight. The boatman needs time to load the beds.'),
    p('On the boat a stretcher can slip and a patient can lose the warmth of the ward. If the water reaches the beds, the stairs will already be under it.'),
    p(evidence.islands.find(c=>c.id==='causal').districts[3].clue),
    done['blanket/return']?p('The striped blanket · Two crossings for patient 41, one person.'):null,
    pairedInstrument('modelling+causal')) :
    fold('Inspect the Engine’s two columns',instrument('engine','The order and its shadow',
      v=>art.sluice({head:v.head,open:v.open}),
      v=>v.head===2?'The surviving order names closure. The water levels needed to test an alternative are missing.':
        (v.open?(v.head?'The model admits seawater. ':'The model drains the harbour. '):'The model gate is shut. ')+
        'You supplied the difference in water levels. Change that assumption to test the other direction of flow.',
      [['open','Intervention',['Closure','Opening'],1],['head','Assumed water levels',['Inland higher','Sea higher','Unknown'],0]]),
      p('The wheel wears a groove through the word “again”. Every reconstruction has taken another memory from the animal in your lantern.'));
  desk.open=true;
  return desk;
}

// A conversation can put an earned record beside the surviving local account.
// Only evidence already in this voyage appears here. No answers or marks.
export function dispatchDesk(person,records,close) {
  const leave=button(person.indoors?'Return to the room':'Return to the island',close,'ghost small');
  leave.dataset.close='1';
  const story=P.investigations().find(c=>c.id===person.island);
  const done=P.quests().stories?.done||{};
  return h('section',{class:'quest-desk island-desk dispatch-desk',role:'dialog','aria-label':person.name},
    h('header',{},h('small',{},story.house),leave),
    h('h2',{},person.name+' · Field notes'),
    p('A practice sheet can suggest what to look for. The account beside it comes from your investigation.'),
    records.map(r=>{
      const note=localNote(r,done,story.passed[r.index]);
      return fold(r.action,h('h4',{},r.tale.title),
        note.observation?h('blockquote',{},note.observation):p('You have no testimony on this case yet.'),
        note.guardian?p('Guardian’s entry · '+note.guardian):null,
        campaignDebrief(r.id,r.island));
    }));
}
