// A view of permanent progress. Opening the folio cannot credit a visit,
// certify an answer, or turn a banked checkpoint into a guardian pass.
export const pilotLessons = [
  'f01-randomness', 'f02-conditional', 'f03-discrete', 'f04-continuous', 'f05-summaries'
];

export const deskInvitation = 'The Heron has laid out the records. Open the Harbour register in your Journal or visit the customs stones on the Strand.';

export const positions = {
  endorse: ['Endorse “All home”', 'You leave the claim standing. The Heron asks who could have brought back a log from a lost ship.'],
  question: ['Question the claim', 'You underline the gap. A captain who never came back could hardly sign this page.'],
  defer: ['Withhold judgment', 'You leave room for a departure roll. The two leaves cannot settle the fate of a crew.']
};

export function pilotEvidence({story,isDone,done={},voices={},portClues={}}) {
  const [watch,lamp,licence,ruler,rail]=pilotLessons.map(id=>!!isDone(id));
  const beam=story.count>=1, index=story.count>=2, guardian=!!story.passed[0];
  const wreck=!!done['knocking/wreck'], pins=!!done['voyage/pins'];
  const answer=done['knocking/answer'];
  const seen=[],heard=[],links=[];
  const add=(list,id,source,text)=>list.push({id,source,text});

  add(seen,'page','Harbour rubbing','Two holes left by a hooked staple. The hand beneath the column is unsigned.');
  add(seen,'strip','Sea wall','Uneven flashes. No hull visible through the fog.');
  if(portClues.fenCups) add(heard,'cups','Passenger','Fen still sets two cups. His brother was due the evening the light went out.');
  if(done['knocking/shell']) add(seen,'shell','Pip’s shell','Two sharp knocks, then something heavier.');
  if(done['knocking/code']) add(heard,'knock','Old Fen','His brother knocked with two knuckles and an elbow when his hands were full.');
  if(done['knocking/crossing']) add(heard,'crossing','Passenger','On another crossing you carried this shell. The Passenger promised to stop you going down the well.');
  if(wreck) add(seen,'plate','Lighthouse well','“Fenner, deckhand.” The plate was still on the wreck. A wave lifted the loose hatch.');
  if(answer) add(heard,'table','Old Fen',answer==='name'?
    'You gave him the rubbing. He asked you to leave the tube open.':
    'You showed him the hinge. He tapped the sea’s reply on his table.');
  if(done['voyage/chart'] || voices.orra?.count)
    add(heard,'route','Captain Orra','The handbook recommends her route. She credits luck.');
  if(done['voyage/wreckage']) add(heard,'timber','Net Mender','Both numbered keels bear the date of the voyage. Only a returning crew could submit a chart.');
  if(pins) add(seen,'pins','Drying stage','Orra’s seal and its copy represent one voyage. Keels 17 and 23 account for two more vessels. The total fleet is unknown.');
  if(beam) add(seen,'spine','Broken Beacon','The salt-black spine has a hook that fits the holes. One flash every four beats. A distress bell answers offshore.');
  if(index) add(seen,'index','Net Loft','The catalogue tag caught in the net belongs to the index of missing keels. Its hook fits the spine.');
  if(guardian) add(seen,'leaves','Strand guardian','Two leaves share a hand and watermark. The old distress log lists a vessel absent from both.');
  if(watch) add(links,'watch','Index Ray · Practice','The watchman wrote “empty sea”. The practice reel cannot tell us whether a hull was there. Keep the narrower observation.');
  if(lamp) add(links,'heading','Seahorse Cartographer',beam?
    'The heading reads “Returns”. Which shutters did the clue leave eligible? Here, too, ask which records could enter the count.':
    'The lamp picks out “Returns”. The heading beside it has washed away. Who could submit a return?');
  if(licence) add(links,'pass','Heron Archivist',heard.some(x=>x.id==='route')?
    'A pass can happen by luck. Orra says her crossing did. Her certificate cannot tell us whether the route was safe.':
    'A successful examination appears beside a route endorsement. Ask Captain Orra on the Flats how she came home.');
  if(ruler) add(links,'band','Old Turtle',done['voyage/wreckage']?
    'The keel stamps supply a date. Several boats could fit the tide band. A blurred mark cannot identify one.':
    'The clerk pencilled one height on a blurred tide mark. The Turtle brackets a range. A dated stamp would be stronger evidence.');
  if(rail) add(links,'hook','Lantern Eel',index?
    'The hook in the ledger margin matches the Loft tag. The replacement was a test load. A heavy catch may be genuine.':
    'The Eel kept the exceptional entry beside the summary and sketched a hooked fastener in the margin.');
  if(beam && wreck) add(links,'echo','Two sounds','The hatch falls silent between waves. The bell carries on. Nothing on the plate identifies the caller.');
  if(index && pins) add(links,'match','Chart against index','Both numbers in the mender’s chart appear in the index. The handbook omitted the vessels. Their timbers cannot tell us the odds of getting home.');
  if(beam && isDone('f09-power')) add(links,'silent-watch','Old Turtle · Night watch',
    'The practice bells could miss a real signal. A silent watch cannot clear the sea, and the bell that answered the beacon gave no name.');
  if(pins && isDone('f10-intervals')) add(links,'missing-trips','Lantern Eel · Survey',
    'Even a narrow interval for the returning crews would leave the voyages of keels 17 and 23 unmeasured.');
  if(story.passed[1] && isDone('f11-correlation')) add(links,'last-mark','Index Ray · Paired register',
    'The Weather Station copied the logs of returning crews. The ruler can extend a fitted line past the last mark. It cannot supply observations from the missing ships.');
  if(done['nine/carbon'] && isDone('f12-many-tests')) add(links,'copies','Barnacled Librarian · Docket',
    'The docket counts separate tests. The Widow’s nine papers trace to a single dispatch. Ask what the clerk left out before counting reports.');
  if(index && guardian && story.count>=3) add(links,'binding','Saltstone Customs',
    story.passed[1]?'The Court found the matching catalogue number. Compare the second stamp with the cut beside the returns slot.':
    'Two teeth on the customs punch. The slot for returns takes only one. The Court guardian may know which catalogue goes with it.');
  if(story.count>=4 && done['nine/carbon']) add(links,'reports','Wrecklight Keep',
    'The Hydra had twenty independent outlets. The Postman found one dispatch behind nine papers. The court cannot count each copy as another witness.');
  const ready=index && guardian;
  // Do not suggest an already completed boss, or send an older voyage back
  // to the pilot in place of its current campaign lead.
  const lead=story.pending||story.complete||story.count>=4 ? story.lead :
    story.count===3 && guardian ? (story.passed[1]
      ? 'The Court guardian has the catalogue number. Recover the last strip from the Hydra in Wrecklight Keep, in the Court of a Hundred Witnesses.'
      : 'Return to the Court of a Hundred Witnesses. The guardian can read the catalogue mark. The Hydra guards Wrecklight Keep there. You can investigate either first.') :
    story.count===3 ? story.lead :
    !beam ? 'Follow the first watch to the Broken Beacon at Lantern Point. Check Boss clue for the door requirements.' :
    !index ? 'Look for the Net Loft on the Flats. The mender keeps the chart in the Net Mender’s Shed.' :
    !guardian ? 'Visit the Strand guardian. Bring two completed district commissions, pass the checkpoint and solve the final riddle.' :
    'Follow the next catalogue mark to Saltstone Customs.';
  return {seen,heard,links,beam,index,guardian,lamp,ready,lead,match:index&&pins,
    lessons:pilotLessons.filter(id=>isDone(id))};
}
