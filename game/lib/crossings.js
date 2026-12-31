// These margins are derived from independently earned accounts. Whichever
// source arrives last completes the comparison, including after sunrise.
const margins = [
  ['envelope','envelope/reply','window/pane','post','window',
    'The Keeper folds her copy of the receipt to the size of the restored pane. A blue wing covers the village exactly. “On the plate there was only snow. My sister knew where to send a letter.”'],
  ['thimble','thimble/file','voyage/pins','orra','ferry',
    'Orra lays the numbered keels well apart from the Thimble accounts. “Those are two different hulls. These are four things people remember about one departure. Give each witness a line, but don’t give me four ships.”'],
  ['sounder','sounder/key','brothers/stone','operator','passenger',
    'The Passenger runs a nail down the impressions of the knife. “Three men remembered being alone. Every time you came aboard you said you were the first. I’ve kept the tickets.”']
];

export function marginFor(tale,q) {
  if (tale==='ember') return emberReply(q);
  const row=margins.find(([id])=>id===tale);
  if (!row || !q.done[row[1]] || !q.done[row[2]]) return null;
  return row[5];
}

// The Widow’s dispatch can surface at any point in the Postman’s round.
export function dispatchHandoff(done) {
  if(done['envelope/reply']) return 'He keeps the completed mail receipt in his own book and hands you the court slip.';
  if(done['envelope/open']) return 'The blue envelope is on the Keeper’s sill. You tuck the court slip away from her signed receipt.';
  if(done['envelope/take']) return 'You tuck the court slip into a separate pocket, away from the blue envelope.';
  return 'The Postman folds the slip into the bundle. A blue envelope stays dry in his bag.';
}

export function crossingLine(person,q) {
  if (person==='village' && emberReply(q)) return 'I used to call the number on the blanket. Now I ask what name will carry over the water.';
  if (person==='nurse' && emberReply(q)) return 'The physician wrote back. Our tube goes farther than I thought.';
  const row=margins.find(([,a,b,x,y])=>q.done[a] && q.done[b] && (person===x || person===y));
  if(!row)return null;
  const lines={
    post:'I could still find her house by the fold in the wing. The sky plate had left the whole village out.',
    window:'She folded the paper along the coast. I held it to the pane and there was our roof again.',
    orra:'Give me one pin for a hull. The Thimble has four witnesses and only one departure date.',
    ferry:'I can swear to carrying those sailors. Keep my account separate from Orra’s two pieces of wreckage.',
    operator:'You brought me the mark of a knife three brothers remember using alone. I’ll take your hand beside mine over another copy of that night.',
    passenger:'Three brothers each remember being alone. You always said you were the first to board. I kept the tickets.'
  };
  return lines[person];
}

// An optional return letter extends the existing three-action story without
// changing completion or reopening the quest for older voyages.
export function emberReply(q) {
  if (!q.done['ember/offer'] || q.wardReply!==true) return null;
  return q.done['blanket/return']
    ? 'The Village Physician ties a red thread through both slips for patient 41. “The number tells me which slips go together. Ember taught me to ask what name to call across the water.”'
    : 'The Village Physician sends a scrap of striped cloth back to the kiln. “The sickest cross first. If I could call a name down your tube, someone might answer from the other shore.”';
}
export const wardOffer = (q,id) => id==='village' && q.done['ember/offer']===true && !emberReply(q);

// These are the traveller's observations on the backs of paired records.
// Each goes to the hearing where that distinction matters. The council
// never requires a visit to a comparison desk.
const annotations = [
  ['foundations+causal','A returning captain could sign the roll. A district could speak only if it sent a messenger. I turned both books over looking for the names of those who never got that far.'],
  ['foundations+maths','On one page there was never an entry. On the other the engraver had a mark to work from and left it off. I can put the current back on the chart. I cannot fill in the missing crews.'],
  ['maths+modelling','The buoy kept its own time. Did that reading go into the forecast before the clerk wound the spool? There is no list of inputs under the seal.'],
  ['maths+causal','I held the current arrow against the sill. The tip reached the sea side. There was still no mark for the height of the water inside the gate at that hour.'],
  ['modelling+causal','The night book and the spool belong beside the boat schedule. If we wait for the flood mark, will there still be a crossing?'],
  ['foundations+modelling','The spool can give even the lost ships another crossing. I looked for the names of the crews whose logs taught the Foundry about the sea. The receipt only tells me that a packet arrived.']
];
export function marginText(id) {
  return annotations.find(([pair])=>pair===id)?.[1];
}
export function hearingMargin(stage,comparisons,tables={}) {
  const [id,text]=annotations[stage];
  const row=comparisons.find(c=>c.id===id);
  const mark=tables['marks/'+id];
  if(!row || !(mark?.matched===true || (mark?.left===1 && mark?.right===1))) return null;
  return {title:row.title,text};
}
