import { h,s,button } from '../../app/runtime/dom.js';
import * as P from '../runtime/progress.js';
import { campaignEvidence } from './campaign-evidence.js';
import { positions } from './pilot-evidence.js';
import { saltDesk } from './salt-desk.js';
import { pilotDebrief } from './pilot-debrief.js';

const p=text=>h('p',{},text);
const fold=(label,...body)=>h('details',{},h('summary',{},label),...body);
const entry=({id,source,text})=>h('li',{'data-evidence':id},h('strong',{},source),p(text));

// Keep the rubbing underneath each leaf. Pressing a source lays its
// marks over the same binding, with the comparison also given in words.
function layOnDesk(paper,e,id) {
  const sheets={
    page:['Driftwood  ·  Harbour register',e.lamp?'Returns':'Faded heading','All home','Salt damage','Illegible',
      e.beam?'The spine’s hook fits both holes.':'Two staple holes · Unsigned'],
    spine:['Black Manifest  ·  Binding','Brass staple','Hooked end','Rubbing','Two matching holes','Recovered from the Broken Beacon'],
    leaves:['Strand  ·  The Heron’s comparison','Leaf I','Same hand','Leaf II','Same mark','One vessel absent from both leaves.'],
    calls:['Lantern Point  ·  Old distress log','Call received','One vessel','Register','No entry','The log predates the repair.'],
    index:['Black Manifest  ·  Keel index','Timber marks',e.match?'17  ·  23':'Unmatched','Chart pins',e.match?'17  ·  23':'Awaiting chart',
      e.match?'Two stamps aligned · Fleet size unknown':'Catalogue tag recovered from the Net Loft']
  };
  const [title,left,a,right,b,foot]=sheets[id];
  paper.dataset.sheet=id;
  paper.replaceChildren(
    h('div',{class:'harbour-caption'},title),
    h('div',{class:'harbour-columns'},
      h('div',{},h('b',{},left),h('i',{},a)),
      h('div',{},h('b',{},right),h('span',{},b))),
    h('div',{class:'harbour-binding'},foot));
}

// The desk is optional. Reading or pinning a source never awards credit.
// Only deliberate player edits are stored. Earlier saves derive all exhibits.
export function harbourRegister(story,{journal=false,evidence=campaignEvidence(P.progress(),{atHarbour:true})}={}) {
  const quests=P.quests();
  const e=evidence.pilot;
  const field=P.progress().game?.journal?.field || {};
  const comparisons=e.links.map(entry);
  if(field['long-run']?.runs) comparisons.push(entry({id:'waves',source:'Lantern Point · Shells',
    text:'The wave drum tracked a long-run share. The sea wall gives us just one short watch. A run of dim flashes cannot tell us when to expect the next bright one.'}));
  if(field['two-nets']?.runs) comparisons.push(entry({id:'casts',source:'The Flats · Two nets',
    text:e.match?'Even two hundred fish from the stage told us nothing about the deep water. Would copying more returning logs recover the voyages of keels 17 and 23?':
      'Five casts with each rig. The stage nets could reach only the shallows. Who could reach the clerk to file a return?'}));
  const state=()=>quests.harbour || {};
  function write(patch) {
    quests.harbour={...state(),...patch};
    P.saveQuests();
  }
  const root=h('section',{class:'harbour-folio','aria-label':'Harbour register'});
  const margin=h('div',{class:'harbour-margin',role:'status'});
  const paper=h('div',{class:'harbour-paper'});
  const documents=[
    ['page','Rubbing','All home',e.lamp?'“Returns” is legible under the lamp. The adjacent heading is gone.':'The last line is clear. Salt has taken the headings.'],
    ...(e.beam?[['spine','Spine','⌝  ⌝','The hook fits. The page was bound here. The bell did not give a name.']]:[]),
    ...(e.guardian?[['leaves','Two leaves','I  ·  II','Same hand and watermark on both. Neither lists the craft from the old distress log.'],
      ['calls','Distress log','· — ·','A craft called Lantern Point. Its absence from both leaves is the discrepancy the Heron circled.']]:[]),
    ...(e.index?[['index','Keel index',e.match?'17  /  23':'Nº  ◇',e.match?
      'Line up the pins. Both keel stamps match the index, but only Orra’s log reached the board.':
      'An index of missing keels. Compare the stamps with the wreckage in the Net Mender’s Shed on the Strand.']]:[])
  ];
  let pin=documents.some(([id])=>id===state().pin)?state().pin:'page';
  const inspect=h('div',{class:'harbour-reading',role:'status'});
  const annotations=h('div',{class:'salt-margins'},(evidence.salt?.margins||[]).map(p));
  const keys=documents.map(([id,label,mark])=>{
    const b=button([h('i',{'aria-hidden':'true'},mark),label],()=>{
      pin=id;
      write({pin});
      inspectPage();
    },'ghost');
    b.dataset.source=id;
    return b;
  });
  function inspectPage() {
    keys.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.source===pin)));
    layOnDesk(paper,e,pin);
    annotations.hidden=pin!=='page';
    inspect.textContent=documents.find(([id])=>id===pin)[3];
  }
  inspectPage();
  root.append(paper,h('div',{class:'harbour-sources',role:'group','aria-label':'Inspect the surviving records'},keys),inspect,annotations);
  if(e.ready){
    const choices=h('div',{class:'harbour-choices',role:'group','aria-label':'Your pencil note'});
    const correction=h('p',{class:'harbour-correction'},'Heron’s amendment · “Returns received. Departures still to be checked.”');
    const desk=fold('At the Heron’s desk · Compare the records',
      p('The Heron lays the old distress log between the two leaves. A beak taps the blank space beside the index. “Which vessels could this book have missed?”'),
      e.match?p('Your chart pins fit two entries in the index.'):null,
      e.links.some(x=>x.id==='echo')?p('The rubbing from the wreck gives a name, but no name came with the bell.'):null,
      p('What will you write beside “All home”? You can revise your note.'),choices,margin);
    function reflect(){
      const selected=state().stance;
      for(const b of choices.children)b.setAttribute('aria-pressed',String(b.dataset.stance===selected));
      margin.textContent=Object.hasOwn(positions,selected)?positions[selected][1]:'';
      correction.hidden=!margin.textContent;
    }
    for(const [id,[label]] of Object.entries(positions)){
      const b=button(label,()=>{
        const prior=state().stance;
        if(prior!==id && Object.hasOwn(positions,prior)) {
          const tables=quests.tables||={};
          tables.register||={original:prior};
        }
        write({stance:id});reflect();
      },'ghost');
      b.dataset.stance=id;
      choices.append(b);
    }
    reflect();
    desk.addEventListener('toggle',()=>{
      if(desk.open && !state().deskSeen && desk.isConnected) write({deskSeen:true});
    });
    root.append(correction,desk);
  }
  if(evidence.salt) root.append(saltDesk(evidence.salt,state,write));
  const lead=h('div',{class:'harbour-lead'},h('strong',{},story.complete?'Island finding':'Still open'),p(evidence.salt?.lead || e.lead));
  root.append(lead,fold('Seen · Marks and objects',h('ul',{},e.seen.map(entry))));
  if(e.heard.length) root.append(fold('Heard · Witness accounts',h('ul',{},e.heard.map(entry))));
  if(comparisons.length) root.append(fold('Compare the evidence',h('ul',{},comparisons)));
  if(e.lessons.length) root.append(fold('Revisit the keepers’ instruments',e.lessons.map(id=>pilotDebrief(id))));
  if(!journal) return root;
  return fold(e.ready&&!state().deskSeen&&!state().stance?'Harbour register · The Heron is waiting':'Harbour register · Driftwood',root);
}

// Retrievable evidence is derived from the victory itself. Turning a piece
// over is optional and cannot award credit or change a witness's account.
export function inspectFragment(beacon) {
  const done=P.quests().stories?.done || {};
  const path=(d,fill,stroke='#c59f63',width=2)=>s('path',{d,fill,stroke,'stroke-width':width});
  const piece=s('svg',{viewBox:'0 0 124 88','aria-hidden':'true'},
    path('M7 17L111 11L119 69L15 79Z','#ac926b','#776041'),
    path('M23 18L25 76M29 17L31 75M43 28L93 24M45 37L97 33M47 46L86 43M49 55L98 50','none','#695536',1),
    path('M14 13L39 10L47 76L22 80Z','#20262c'),
    path('M19 19L35 17M25 71L41 69','none','#c99d5f',4),
    path('M29 36V28Q29 19 39 22L67 26Q74 27 74 34V51Q74 56 68 56H63','none','#3d271a',7),
    path('M29 36V28Q29 19 39 22L67 26Q74 27 74 34V51Q74 56 68 56H63','none','#e4bc70',3));
  if(!beacon) piece.append(path('M58 48L78 35L114 48L101 80L59 66Z','#a37340'),
    path('M66 51L70 48L73 52L69 56Z','#231d1c'),
    path('M79 49L104 57M76 55L102 63M73 61L94 68','none','#453122',2));
  const note=beacon?
    'The hooked brass staple fits the two holes in the harbour rubbing. '+
    (done['knocking/wreck']?'The hatch taps with the waves. The bell carries across the water. Who answered?':'Who rang the bell? Ask Old Fen inside the lighthouse at Lantern Point.'):
    'The tag hooks into the salt-black spine. The two fragments belong to one volume. '+
    (done['voyage/pins']?'Entries 17 and 23 match both keels on Orra’s chart.':'Two entries need names. Check the chart table in the Net Mender’s Shed on the Strand.');
  const echo=beacon && P.isDone('f02-conditional')?'The Cartographer’s lamp selected a group of pages. Here the clue selected a group of patterns.':
    !beacon && P.isDone('f05-summaries')?'The fastener has the bend the Lantern Eel sketched in the margin.':null;
  return h('details',{class:'recovered-piece'},
    h('summary',{},beacon?'Fit the spine to the rubbing':'Turn over the catalogue tag'),
    h('div',{},piece,h('div',{},h('p',{},note),echo?h('p',{},echo):null)));
}
