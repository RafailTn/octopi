// The six positions have the same meaning as the original saved council index.
// Each exhibit is available without optional testimony. Advice remains revisable.
export const hearings = [
  {
    title:'The missing ships', charge:'Which record gives evidence of ships missing from the captains’ register?',
    evidence:[
      ['seal','Archive stamp','Both pages have the same handwriting and watermark.'],
      ['calls','Lantern Point','The distress log names ships missing from both pages.'],
      ['returns','Captain’s roll','Every captain who filed a return reached harbour.']
    ], key:'calls', reason:'Even an authentic register can leave ships out. Look for a record kept outside the Archive.',
    witnesses:['knocking','voyage','nine','thimble']
  },{
    title:'The omitted axis', charge:'Which independent observation gives you a reason to investigate the faint current?',
    evidence:[
      ['mount','Survey mount','A shifted bearing explains the apparent movement of the stars.'],
      ['variance','Chart press','The omitted direction explains little variation overall.'],
      ['buoy','Storm buoy','A separate gauge recorded a surge at depth before the harbour rose.']
    ], key:'buoy', reason:'The mount and the chart describe instruments. A separate observation can motivate a new investigation.',
    witnesses:['colour','window','mountain','envelope']
  },{
    title:'The dangerous tail', charge:'Which record shows how likely each forecast was?',
    evidence:[
      ['spool','Original spool','Each possible water level has a probability beside it. Even very high levels have some chance of occurring.'],
      ['press','Council circular','One level printed in heavy type. The rest were trimmed off.'],
      ['receipt','Foundry receipt','A clerk acknowledged receipt at midnight.']
    ], key:'spool', reason:'A receipt only confirms delivery. One published forecast leaves you guessing how likely the other water levels were.',
    witnesses:['children','unfinished','cathedral','ember']
  },{
    title:'The signed order', charge:'Which record suggests the crews might have opened the gates in response to rising water?',
    evidence:[
      ['after','Flood map','The deepest marks are beside open channels.'],
      ['before','Operator’s log','Water was rising before anyone turned the first key.'],
      ['seal','Minister’s seal','A signed closure order survives in the register.']
    ], key:'before', reason:'The flood map shows where the water rose. Look for a record that tells you when it rose.',
    witnesses:['bell','hands','plans']
  },{
    title:'The infirmary', charge:'Which record helps the council weigh the risk of moving patients now against the risk of waiting?',
    evidence:[
      ['late','Morning count','The final water level will be known after the crossing closes.'],
      ['best','Calmest forecast','Leaving the patients in place costs the least in this one future.'],
      ['harms','Ward ledger','Moving patients now could harm them. The ledger also gives the chance of flooding if they stay, taking all the forecasts into account.']
    ], key:'harms', reason:'The decision comes before the water level is known. Account for the harms of moving and waiting.',
    witnesses:['blanket','boots']
  },{
    title:'The night that never was', charge:'Which record explains why the Engine can’t tell us for certain what would have happened?',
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
