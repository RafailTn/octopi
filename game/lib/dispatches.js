// A recipient can compare a practice record even if their errand was declined.
// The recipient is local to the appearance, not necessarily the home keeper.
import { plates } from './campaign-plates.js';
import { studyRecord } from './campaign-study.js';
import { comments } from './quest-voices.js';
import { residents } from './remnants.js';
import { beatKey,description } from './quests.js';
import { readFragment } from './chamber-records.js';
import { ROSTERS } from './battle.js';
import { cases } from './concordance.js';

const drift={ 'f09-power':'fen','f10-intervals':'orra','f11-correlation':'post','f12-many-tests':'widow' };
const index=new Map();
export function recipients(island) {
  if(index.has(island))return index.get(island);
  const local=residents.filter(p=>p.island===island);
  const result=[];
  for(const key of Object.keys(plates)) {
    const [where,id]=key.split('/');
    if(where!==island)continue;
    const record=studyRecord(id,island);
    const correspondent=local.find(p=>p.id===drift[id] || comments[p.id]?.[0]===id);
    const person=correspondent || local.find(p=>p.station && p.index===record.tale.index);
    result.push({record,person});
  }
  index.set(island,result);
  return result;
}

export function dispatches(person,isDone) {
  return recipients(person.island).filter(r=>r.person.id===person.id&&isDone(r.record.id)).map(r=>r.record);
}

export function localNote(record,done,guarded) {
  const {tale,island,index}=record;
  const step=tale.steps.findLast(s=>!!done[beatKey(tale,s)]);
  return {
    observation:step?description({done},tale,step):null,
    guardian:guarded?cases[island].clues[index]:null
  };
}

export function fragmentNote(record,i,done) {
  const id=ROSTERS[record.id][i]?.id;
  return i<record.fragments.length?readFragment(id,done,record.districts.map(d=>!!d.clue)):null;
}

// A comparison may belong to a resident whose story is in another district.
// Check the resident's territory for the fragment, the lesson's own district
// for the guardian, and the actual saved action for the next stop.
export function studyTrail(record,state) {
  const {island,tale}=record;
  const {person}=recipients(island).find(r=>r.record.id===record.id);
  const done=state.game?.quests?.stories?.done || {};
  const next=tale.steps.find(s=>!done[beatKey(tale,s)]);
  const last=tale.steps.at(-1);
  const decision=last.choices && description({done},tale,last);
  const boss=ROSTERS[island][tale.index];
  const count=state.game?.battle?.foes?.[island]?.monster || 0;
  const recovered=count>tale.index;
  const note=recovered && readFragment(boss.id,done);
  const link=note?.testimony ? note.note : null;
  let reading=link || note?.record;
  if(recovered && boss.id==='noise-gremlin') reading=done['knocking/wreck']
    ? 'The hatch falls quiet between waves. The bell carries on offshore. The rubbing cannot tell Fen who rang it.'
    : 'A bell answered the repaired light. Which calls would a stricter watch have missed?';
  if(recovered && boss.id==='outlier') reading=done['voyage/pins']
    ? 'The pins for keels 17 and 23 fit the index. More precise measurements of returning crews still leave those vessels out.'
    : 'A catalogue tag was caught in the net. Which crews had a chance to enter the survey?';
  return {person,next,decision,boss:recovered?boss.name:null,
    fragment:recovered?cases[island].pieces[tale.index]:null,
    link,reading:reading || null};
}

// A first lead points to a physical detail. Never attribute a conclusion to
// somebody the player has not met, even if the shared lesson was finished.
const openings={
  knocking:'Follow the knocks to the child with a pierced shell.',
  voyage:'Ask the captain who carries a chart from the sailing handbook.',
  boots:'Find the woman keeping vigil over a pair of salt-stained boots.',
  nine:'Look for a bundle of court reports on a cottage writing desk.',
  colour:'Find the astronomer with the smoked glass inside the Harbour Star House.',
  brothers:'Ask the first brother on the stair about a knife.',
  mountain:'Look for a house built in fog. Its owner still carries survey rope.',
  window:'Look for a winter coat with a pocket sewn shut in the Lost Property Office.',
  unfinished:'Speak to the little figure whose hands are still soft.',
  cathedral:'Look for the spore counter with harvest labels in an apron.',
  footprints:'Find the pilgrim who wears a split heel.',
  children:'Ask the gardener what survived the last perfect summer.',
  bell:'Look for a bell rope and a man with a groove in his wedding ring.',
  hands:'Find the courier with a coat stiff with wax.',
  plans:'Look for the engineer drawing on the pavement.',
  blanket:'Ask the village physician about the stitching on the blankets.'
};

export function firstLead(record) {
  return openings[record.tale.id];
}
