// The six positions have the same meaning as the original saved council index.
// Each exhibit is available without optional testimony. Advice remains revisable.
export const hearings = [
  {
    title:'The missing ships', charge:'“Both pages bear my stamp,” says the clerk. “What would you set beside them before you send another fleet?”',
    evidence:[
      ['seal','Archive stamp','The clerk sealed both leaves at dawn. The watermark runs across the join.'],
      ['calls','Wrecklight watch','The shore watch logged four call signs that night. Gull, Star, Tern and Wren.'],
      ['returns','Pilot receipts','The pilots collected harbour dues from Gull and Tern on their return.']
    ], key:'calls', reason:'The receipts also depend on a safe return. Star and Wren called from the water but neither signed the register. A call alone cannot tell us their fate.',
    witnesses:['knocking','voyage','nine','thimble']
  },{
    title:'The omitted axis', charge:'The Surveyor taps the faint arrow. “What would persuade you to send a boat down there for another watch?”',
    evidence:[
      ['mount','Mount log','At the last watch the upper sight slipped a notch below the frost mark.'],
      ['variance','Press ledger','The deep arrow barely changed the total variation on the chart plates.'],
      ['buoy','Buoy strip','Below the sill a separate float rose sharply one watch ahead of the harbour.']
    ], key:'buoy', reason:'The mount and the chart describe instruments. A separate observation can motivate a new investigation.',
    witnesses:['colour','window','mountain','envelope']
  },{
    title:'The dangerous tail', charge:'The fleet received one water level. Which record lets a captain estimate the chance of overtopping the quay?',
    evidence:[
      ['spool','Kiln spool','The threads mark water levels against the quay. Each carries its share of the forecast.'],
      ['press','Council circular','The clerk marked the likeliest water level and its distance below the top of the quay.'],
      ['receipt','Midnight receipt','The clerk took delivery of all the levels, including several above the top of the quay.']
    ], key:'spool', reason:'A receipt only confirms delivery. One published forecast leaves you guessing how likely the other water levels were.',
    witnesses:['children','unfinished','cathedral','ember']
  },{
    title:'The signed order', charge:'Could a crew have turned its key because it saw danger? Which entry would you bring to the operator?',
    evidence:[
      ['after','Flood map','The deepest marks on the houses stand beside the channels the crews opened.'],
      ['before','Operator’s log','The water had reached the first mark when the crew took the key off its hook.'],
      ['seal','Signed order','The minister ordered closure on every channel after the first alarms.']
    ], key:'before', reason:'The flood map shows where the water rose. Look for a record that tells you when it rose.',
    witnesses:['bell','hands','plans']
  },{
    title:'The infirmary', charge:'The boatman wants a rule he can use before casting off. Which page would you use to set it?',
    evidence:[
      ['late','Ferry schedule','The boatman has written the last safe departure beside each watch of the tide.'],
      ['best','Harbour forecast','The clerk lists the share of the forecast on either side of the infirmary step.'],
      ['harms','Ward ledger','Each tide has two entries. Injuries in transit alongside harm to those left in bed.']
    ], key:'harms', reason:'The decision comes before the water level is known. Account for the harms of moving and waiting.',
    witnesses:['blanket','boots']
  },{
    title:'The night that never was', charge:'Two reconstructions fit the surviving marks. Where would you look to see why their verdicts differ?',
    evidence:[
      ['gap','Gate survey','The levels on either side of the sill at the moment of opening are blank.'],
      ['dawn','Flood survey','Both drawings place the highest water at the same mark on the quay wall.'],
      ['repeat','Wheel log','A hundred turns with the first settings sent the water along the same route.']
    ], key:'gap', reason:'The marks fit both runs. Reversing the assumed difference in water levels can reverse the flow. Repetition cannot supply that missing measurement.',
    witnesses:['sounder','brothers','footprints']
  }
];

export function adviceResult(stage,exhibit,advice,right,why) {
  const hearing=hearings[stage];
  if(!hearing.evidence.some(([id])=>id===exhibit)) return 'Choose a record to lay before the council. Reconsider your advice.';
  if(exhibit!==hearing.key) return hearing.reason+' Reconsider your evidence.';
  if(advice!==right) return why+' Reconsider your advice.';
  return null;
}

// Optional testimony can change the response, never the mark.
const responses=[
  ['voyage','Orra folds her chart so the wrecks sit beside her own route. “Now I can show them what sort of luck I had.”',
    'The Heron moves the register to the end of the pier where crews board. She sharpens a pencil.'],
  ['window','The Last Cartographer slides the village plate under the buoy log. “Keep both originals this time.”',
    'The Blind Surveyor ties a thread to the deep gauge. The other end goes round a finger.'],
  ['children','Pearl sends a page from the nursery. There is a line for every day, even a day when nothing grows.',
    'Mother-of-Pearl gathers her threads. For once the clerk waits for her to finish unwinding them.'],
  ['bell','Maro runs a thumb over the groove in his ring. “Put the water mark first. I can answer for what I did after that.”',
    'The Watchmaker puts the night book beside the order. The clerk enters the time of the first rise.'],
  ['blanket','A physician folds the two stubs for patient 41 into one blanket and carries it to the boat.',
    'The clerk sends a runner to the boatman. “How long can you keep the crossing open?”'],
  ['sounder','The operator pulls a second chair to the table. This time you sit down together.',
    'The Watchmaker leaves the other column empty. He lays the pen beside your hand.']
];
export function hearingResponse(stage,letters) {
  const [story,personal,institution]=responses[stage];
  return letters.includes(story) ? personal : institution;
}
