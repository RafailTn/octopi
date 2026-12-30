// A question from the Directorate beside each completed practice record.
// These are prompts to investigate, never facts supplied by an unearned source.
const margins={
  'c01-confounding':'Maro’s rope is stiff with salt. Which tide marks would you compare before blaming the bell for the flood?',
  'c02-scm':'Sketch the mechanism at the Sluice Works. If you hold one channel high by hand, which rule have you replaced?',
  'c03-do':'Ask the Reservoir Tender about quiet watches. Would cutting the rope give you the same weather as waiting for silence?',
  'c04-counterfactuals':'Take the Former Gate Operator’s place for a moment. What conditions would you have to carry over from Maro’s watch to imagine the other turn of the key?',
  'm13-spurious':'A Foundry sheet has washed up beside the bell. What might move both the rope and the water mark on a storm night?',
  'm17-post-treatment':'The Foundry lists what happened after each treatment. If a bell summons a boat, what part of the warning’s effect could disappear by holding the rescue fixed?',
  'c06-graphs':'Ask the Scribe for a blank dispatch. Which hands could carry an order from a dry desk to a wet lever?',
  'c07-assumptions-graph':'The Courier carries one sealed route. What would a second runner do to the independence implied by that chain?',
  'c08-chains-forks-colliders':'Follow the dispatches into the Unentered Court. What might the Clerk infer from the people inside that would fail on the pavement?',
  'c09-d-separation':'Imagine two emergencies that can each summon a messenger. What happens to the relation between the two if you read only watches with a signed delivery receipt?',
  'c10-backdoor':'Before judging a warning, trace every route into the decision to warn. Which conditions were already present when the Courier set out?',
  'c11-frontdoor':'Could the minister reach the operator without this Courier? A second route would matter before you used one messenger to identify the whole effect.',
  'c12-do-calculus-iv':'Suppose a jammed relay delays the order. Could the same storm jam the relay and flood the quay? Check before trusting the delay as an instrument.',
  'c13-four-steps':'A seal survived inspection. Ask the Clerk which defects that inspection could detect, and whom the test never reached.',
  'c14-assumptions':'Ask the Engineer where to look for a comparison if a whole street never reached the hearing.',
  'c15-matching':'Which person who stayed in the village would the physician put beside a patient sent across the water?',
  'c16-propensity-ipw':'Lay the physician’s referral rule beside the ward balance. Which rare journeys would carry the most weight?',
  'c17-meta-learners':'Could a crossing help some patients while harming others? Ask what the ward would need to record before sailing.',
  'c18-x-learner':'For a rare crossing, pencil the estimated alternative in the margin. Which side of the ledger could the physician actually sign?',
  'c19-doubly-robust':'One clerk models referrals and another models recovery. Who will check whether every kind of patient had a chance to stay or cross?',
  'c20-double-ml':'The wards exchange copied slips. Keep every copy of a patient’s record on the same side of a training split when testing on new patients.',
  'c30-tmle':'A physician corrects the recovery ledger using the referral rule. What if both ledgers leave out the same measure of illness?',
  'c21-trees-uplift':'The hospital found a promising group in yesterday’s register. Which fresh admissions could test that claim?',
  'c34-policy-value':'A proposed rule sends the sickest first. How often did the earlier ferries actually follow that rule for each group?',
  'c31-deep-causal':'Two physicians can share a model. Can either supply a comparison for a kind of patient who always had to cross?',
  'c22-synthetic-control':'The physician seeks an unaffected shore. Could a changed ferry route send extra patients there too?',
  'c23-where-graphs-come-from':'Two outlet maps fit yesterday’s readings. Which safe bench intervention would make their predictions differ?',
  'c24-discovery-assumptions':'Ask which way the pressure arrow points. What did the engineer measure and what did the draughtsman assume?',
  'c25-pc':'The surveyor scratched out a connection after one quiet watch. Would another sample support the same missing edge?',
  'c26-ges':'An extra pipe improves the fit on paper. Would the survey loom still favour it after charging for the extra connection?',
  'c27-lingam':'Listen to the two gauges. Could an unrecorded tide disturb them both and break the independence your model requires?',
  'c32-notears':'The brass wheel repeats every night. Draw successive watches separately before treating a return signal as a cycle within one watch.',
  'c33-deci':'Count the maps that retain the outlet arrow, then check their weights. What other maps might the engineers have left off the loom?',
  'c28-hidden-confounding':'Ask the Ferryman who chose when to cross. Could a pilot’s private reading of the current affect both departure and survival?',
  'c29-project':'On a blank petition, state the gate decision, the people at risk and the comparison you need. Which facts would the council have had in time?'
};

export const keysMargin=id=>margins[id];

// No quest receipt is inferred from a boss or a final, even if they deal
// with the same dispatch. The order can surface before the drawings.
export function directorateLeaves(e) {
  const rows=[];
  if(e.relay) rows.push({
    id:'keys-relay', title:'Arcade · dispatch route', left:'Bell summons', right:'Courier to gate',
    front:'A bell called a runner. Who carried the instruction down to the gate?',
    back:'The dispatch names a courier. '+(e.seal?'The seal from Courier Tower establishes a ministerial signature. ':'The wax in Courier Tower might identify the signer. ')+
      (e.receipt?'The Scribe has restored the courier’s receipt to the ledger.':'The Retired Council Scribe keeps a separate ledger at the harbour.')
  });
  if(e.admissions) rows.push({
    id:'keys-petitions',title:'Court · hearing roll',left:'Districts heard',right:'Absent districts',missing:true,
    front:'The hearing lists districts that could still send a messenger. Whose account could never arrive?',
    back:'The original roll gives no count of districts unable to send anyone. '+
      (e.outside==='pavement'?'The Engineer’s wet cast adds an outlet to the plans. It cannot supply the lost list.':
        e.outside==='refused'?'Your new roll records people who come forward now. The earlier losses are still unknown.':
        'On the pavement the Rejected Engineer keeps a drawing beyond the Clerk’s door.')
  });
  if(e.ward) rows.push({
    id:'keys-ward',title:'Infirmaries · intake ledgers',left:'Village',right:'Hospital',
    front:'The Watchmaker has placed the two intake ledgers side by side. What sorts of patients reached each door?',
    back:'More difficult cases crossed to the hospital. Check the mix before judging the wards. '+
      (e.returned?'Your stitch joins both crossing slips for patient 41. Two journeys can belong to one person.':
        e.boat?'Two entries bear one number. Compare the stitched slips at the transfer ward.':
        'Ask the Village Physician at the House of Two Infirmaries how a patient can be followed across the water.')
  });
  if(e.order) rows.push({
    id:'keys-carbon',title:'Sunspire · carbon copy',left:'Close the gates',right:'Other outcome',missing:true,
    front:(e.resolved?'The Watchmaker has cut the wire. The last order still lies under the wheel.':'The wheel keeps issuing the same order.')+' Look for an observation of the alternative on its reverse.',
    back:'The copy bears one instruction. '+(e.outlets?'Use the outlet model to try different water levels.':'Seek the Emergency Outlets guardian’s engineering drawings.')+
      ' The night itself supplies no second outcome.'
  });
  return rows;
}

// A victory, a guardian's institutional record and a resident's own errand
// can each arrive first. Only paired evidence licences a paired response.
export function keysReply(id,story,done) {
  const passed=story.passed || [], n=story.count;
  switch(id) {
    case 'maro':
      if(done['bell/timeline']) return n>=1
        ? 'They read the times aloud this morning, in the right order. The schedule you pulled from the sluice gives the bell an hour. It took a wet mark to clear my name.'
        : 'They read the times aloud this morning, in the right order. I can put my ring back on.';
      if(done['bell/rain'])return 'Lay the slips out on the watch desk in the Reservoir Watch House. The court must see the order for itself.';
      if(done['bell/rope'])return 'The Reservoir Tender keeps the night book in the watch house on these quays. Ask about the mark on my rope.';
      break;
    case 'rain':
      if(passed[0] && done['bell/rain'])return 'You have two moments now. The mark before Maro’s bell, and rising water before the crew opened a channel. I never wrote that his bell opened it.';
      break;
    case 'courier':
      if(done['hands/wax'] && !done['hands/ledger'])return 'Look for the Retired Council Scribe in his office back at the harbour. He used to pay me by the seal.';
      if(n>=2 && done['hands/relay'])return 'Your tower model let one order take two roads. My receipt proves I took one. I couldn’t see the other road from mine.';
      break;
    case 'scribe':
      if(done['hands/ledger'] && !done['hands/relay'])return 'The dispatch sluice in the Arcade will take the wax. Press it in the order the hands touched it.';
      if(passed[1] && done['hands/relay'])return 'The bell in the dispatch book is a summons. I cannot swear it was Maro’s bell. They all sound alike through these shutters.';
      break;
    case 'clerk':
      if(done['plans/outside'])return done['plans/outside']==='pavement'?'There’s chalk on both desks now.':'We ran out of ink before we ran out of names.';
      if(done['plans/rule'])return 'Lay the cast on the hearing desk. The second desk has been bolted shut since the first hearing.';
      break;
    case 'engineer':
      if(done['plans/outside'] && passed[4])return 'Your drawings show how the water might run both ways. My chalk gives you no water levels from the night.';
      if(done['plans/chalk'] && !done['plans/rule'])return 'The Clerk is inside the Court of Petitions. Ask who was allowed to bring a drawing inside.';
      break;
    case 'village':
      if(done['blanket/hem'] && !done['blanket/boat'])return 'The Hospital Physician works in the Transfer Ward at the Emergency Outlets. Here, take the corner with the number on it.';
      if(done['blanket/return'] && n>=4)return 'The Sunspire scales counted cases in two wards. Our letter makes me check how many different people the cases represent.';
      break;
    case 'hospital':
      if(done['blanket/boat'] && !done['blanket/return'])return 'Lay the slips together in the transfer ward’s receiving ledger. Follow the red thread.';
      break;
    case 'operator':
      if(passed[0] && done['bell/timeline'])return 'I knew the water had risen when I went to the lever. At the Sluice Works you can turn a model gate without waiting for the tide.';
      break;
    case 'ferry':
      if(done['blanket/return'])return 'The doctors have a boat of their own now. They ask for a name on the way out and check it on the way home.';
      break;
  }
}
