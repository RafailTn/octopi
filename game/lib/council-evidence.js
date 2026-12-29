// The six positions have the same meaning as the original saved council index.
// Each exhibit is available without optional testimony. Advice remains revisable.
export const hearings = [
  {
    title:'The missing ships', charge:'Find the record that a roll of returning captains cannot supply.',
    evidence:[
      ['seal','Archive stamp','The hand and watermark on the two leaves match.'],
      ['calls','Lantern Point','The distress log names craft absent from both leaves.'],
      ['returns','Captain’s roll','Every captain who filed a return reached harbour.']
    ], key:'calls', reason:'A genuine stamp tells us who wrote the book. Look for an independent trace of the missing vessels.',
    witnesses:['knocking','voyage','nine','thimble']
  },{
    title:'The omitted axis', charge:'Find an independent reason to investigate the faint current.',
    evidence:[
      ['mount','Survey mount','A shifted bearing explains the apparent movement of the stars.'],
      ['variance','Chart press','The omitted direction explains little variation overall.'],
      ['buoy','Storm buoy','A separate gauge recorded a surge at depth before the harbour rose.']
    ], key:'buoy', reason:'The mount and the chart describe instruments. A separate observation can motivate a new investigation.',
    witnesses:['colour','window','mountain','envelope']
  },{
    title:'The dangerous tail', charge:'Choose the exhibit that preserves how much weight each future carried.',
    evidence:[
      ['spool','Original spool','Many water levels, each still attached to its weight. High levels carry some weight.'],
      ['press','Council circular','One level printed in heavy type. The rest were trimmed off.'],
      ['receipt','Foundry receipt','A clerk acknowledged receipt at midnight.']
    ], key:'spool', reason:'A receipt confirms delivery. The most likely value loses the weight of the other possibilities.',
    witnesses:['children','unfinished','cathedral','ember']
  },{
    title:'The signed order', charge:'Find evidence that danger could have prompted an opening.',
    evidence:[
      ['after','Flood map','The deepest marks are beside open channels.'],
      ['before','Operator’s log','Water was rising before anyone turned the first key.'],
      ['seal','Minister’s seal','A signed closure order survives in the register.']
    ], key:'before', reason:'A map of final water marks omits the sequence. Find the measurement made before the intervention.',
    witnesses:['bell','hands','plans']
  },{
    title:'The infirmary', charge:'Choose a comparison the council could make before the storm has run its course.',
    evidence:[
      ['late','Morning count','The final water level will be known after the crossing closes.'],
      ['best','Calmest forecast','Leaving the patients in place costs the least in this one future.'],
      ['harms','Ward ledger','Moving patients has risks now. Waiting risks a flooded ward across the weighted forecasts.']
    ], key:'harms', reason:'The decision comes before the water level is known. Account for the harms of moving and waiting.',
    witnesses:['blanket','boots']
  },{
    title:'The night that never was', charge:'Find the limit on what the Engine can establish.',
    evidence:[
      ['gap','Empty column','Only the action taken was observed that night. A reconstruction requires assumptions.'],
      ['dawn','A quiet reconstruction','In one run the water receded and nobody drowned.'],
      ['repeat','The search wheel','The same model has produced this answer many times.']
    ], key:'gap', reason:'Repeating a model cannot give the council a second observation of the original night.',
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
