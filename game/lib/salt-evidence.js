// Evidence is reconstructed per voyage. A practice simulation, a craft mark
// and an accession stamp remain separate even when viewed on the same desk.
import { castNet, netLaw, bayShare } from './fieldwork/models.js';
import { RNG } from '../../engine/rng.js';

export const saltLessons=['f06-sampling-variation','f07-clt','f08-pvalue'];

export function saltEvidence(state,story) {
  const {quests}=state.game || {};
  const done=quests?.stories?.done || {};
  const lessons=saltLessons.filter(id=>state.lessons?.[id]?.done);

  const stamp=story.count>=3;
  const appeal=!!done['boots/appeal'];
  const cloth=!!done['boots/cloth'];
  const stage=appeal?'appeal':done['boots/clean']?'clean':done['boots/glass']?'glass':cloth?'cloth':null;
  if(!stage && !lessons.length && !stamp && !(story.passed[0] && story.count>=2)) return null;
  const notes={
    cloth:'The salt-stained cloth lies beside the page. Sella needs fresh rain from the Bottle Merchant’s Glasshouse at the harbour.',
    glass:'The bottle label bears a seal on both faces. Take the rain and cloth to the customs stones on the Strand.',
    clean:'A split impression and two stitch holes emerged under the salt. Bring both rubbings back to Sella on the Strand.',
    appeal:'Sella’s appeal · Her husband made the inspector’s boots too. A shared maker’s mark cannot identify the wearer.'
  };
  const margins=[
    'Barnacled Librarian · “Widen the net on the stage and you still miss the deep water. Which ships had a chance to enter this book?”',
    'Hermit Crab · “The bell on my plate belongs to averages. A smooth curve cannot tell the Widow how any one crossing went.”',
    'Cuttlefish Copyist · “I have sealed the assumption beside the test. The result gives us a reason to look again, never a verdict.”'
  ];
  return {stage,witness:notes[stage] || null,stamp,lessons,
    margins:margins.filter((_,i)=>lessons.includes(saltLessons[i])),

    lead:story.pending || story.count!==2 || !story.passed[0] ? null :
      lessons.length===saltLessons.length ? 'All three Weather Station commissions are on file. Check Boss clue for your visits there. The inspection lamp is inside Saltstone Customs.' :
      lessons.length ? 'Ask the other keepers at the Weather Station to finish their commissions. Saltstone Customs stands beside their desks.' :
      'Beyond the Strand gate, look for the Weather Station. The Barnacled Librarian keeps the first Saltstone commission there. The customs stones on the Strand hold the comparison desk.'};
}

// A field run used all four rigs. Replay precisely the five casts of each rig.
export function netSheet(run,method,n) {
  const rig=(method==='lot'?2:0)+(n===200?1:0);
  const casts=Array.from({length:5},(_,i)=>castNet('two-nets#'+(run??0)+'#'+rig+'#'+i,method,n));
  return {casts,...netLaw(method,n),target:bayShare()};
}

// Match the sim widget's deterministic stream. Never advance a lesson's RNG.
export function replay(params,controls,n) {
  const key=JSON.stringify((params.controls||[]).map(c=>controls[c.id]));
  const rng=new RNG(params.seed+'|'+key);
  return Array.from({length:n},()=>{
    const draw=params.draw(rng,controls);
    return draw.stat??draw;
  });
}
