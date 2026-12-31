// One voyage in, a disposable Journal view out. Never initialise or migrate a save
// here. Existing transcript migration belongs to storyLedger, before this read.
import { campaign, cases } from './concordance.js';
import { districtCase } from './districts.js';
import { saltEvidence } from './salt-evidence.js';
import { pilotEvidence } from './pilot-evidence.js';
import { tales, beatKey, description } from './quests.js';

// Each source names a guardian's original entry and an optional local story.
// Matching two documents raises a question. It does not certify a shared event.
const pairs = [
  ['foundations/1','voyage','maths/7','colour','Two kinds of absence',
    'Which records never reached the clerk? Which detail reached the chart maker and was then left off the plate?'],
  ['foundations/1','boots','modelling/0','unfinished','Whose weather?',
    'Could a precise forecast still miss a whole fleet? The papers do not say which crews supplied the readings.'],
  ['foundations/0','knocking','causal/2','plans','Who could testify?',
    'What did a crew have to do to enter the register? What did a district need before the inquiry could hear it?'],
  ['maths/8','window','modelling/3','footprints','The independent reading',
    'Was the buoy reading available to the forecast? Ask for the list of inputs before treating it as an independent test.'],
  ['maths/7','mountain','causal/4','hands','On either side of the outlet',
    'Can a single gauge establish which way the water ran? What would you measure on the other side, and when?'],
  ['modelling/7','children','causal/0','bell','Before the bell',
    'The Foundry sent several possible futures. The night book already shows rising water. Before you know how the night ends, what cost of waiting would make you sound the bell?']
];

export function campaignEvidence(state={}, {atHarbour=false}={}) {
  const {battle,journal,memories,quests}=state.game || {};
  const isDone=id=>!!state.lessons?.[id]?.done;
  const foes={};
  for(const id of Object.keys(cases)) {
    const n=battle?.foes?.[id]?.monster;
    foes[id]={field:battle?.foes?.[id]?.field,monster:Number.isSafeInteger(n) && n>=0 ? n : 0};
  }
  const stories=campaign({battle:{foes},journal,finals:state.game?.finals},key=>{
    const best=state.checkpoints?.[key]?.best;
    return Number.isFinite(best) && best<=1 ? best : 0;
  },isDone);
  const done=quests?.stories?.done || {};
  const testimony=[];
  for(const t of tales) for(const s of t.steps) {
    const id=beatKey(t,s);
    if(!done[id]) continue;
    const text=description({done},t,s);
    if(text) testimony.push({id,tale:t.id,title:t.title,text});
  }
  const islands=stories.filter(c=>c.visited).map(c=>({
    id:c.id, house:c.house, question:c.question, complete:c.complete, lead:c.lead,
    document:c.count===4 ? c.document : null,
    fragments:c.fragments.map((text,i)=>({id:c.id+'/boss/'+i,source:c.foes[i].name,text})),
    districts:c.names.map((name,i)=>{
      const file=districtCase(c.id,i,isDone);
      return {...file,name,clue:c.passed[i]?c.clues[i]:null,
        finding:!!quests?.findings?.[file.id],
        evidence:file.evidence.map(({outcome,...e})=>({
          ...e,appearance:file.id+'/'+e.id,outcome:e.done?outcome:null
        }))};
    })
  }));
  function source(key,tale) {
    const [id,index]=key.split('/');
    const island=islands.find(c=>c.id===id);
    if(!island?.complete) return null;
    const {name,clue}=island.districts[index];
    return {id,key,house:island.house,document:island.document,name,clue,
      note:testimony.findLast(t=>t.tale===tale)};
  }
  const comparisons=[];
  for(const [a,ta,b,tb,title,question] of pairs) {
    const left=source(a,ta), right=source(b,tb);
    if(left && right) comparisons.push({id:left.id+'+'+right.id,title,question,sources:[left,right]});
  }
  const story=stories.find(c=>c.id==='foundations');
  const pilot=story.visited || atHarbour ? pilotEvidence({story,isDone,done,voices:memories?.voices,portClues:memories?.portClues}) : null;
  const salt=pilot && saltEvidence(state,story);
  return {islands,testimony,comparisons,pilot,...(salt?{salt}:{})};
}
