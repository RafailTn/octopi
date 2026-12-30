// Each control occupies one integer in the island's saved board. Choice
// controls store the option index, dials store the actual instrument reading.
import { inspectionReading } from './customs-lamp.js';

const dial = (label,min,max,start=0,step=1) => ({label,min,max,start,step});
const choice = (label,...options) => ({...dial(label,0,options.length-1),options});
const tiles = (labels,...options) => labels.map(label=>({...choice(label,...options),tile:true}));
const count = (values,n) => values.filter(x=>x===n).length;
const sum = a => a.reduce((x,y)=>x+y,0);
export const weights = [8,11,24,7,10];
const sequences = Array.from({length:16},(_,i)=>i.toString(2).padStart(4,'0').replaceAll('0','T').replaceAll('1','H'));
export const beam = (a,b) => [a,b].reduce(([x,y],lens)=>lens===1?[x+y,y]:lens===2?[x,2*y]:[x,y],[2,3]);
const shape = ['1/θ','1','θ'];
export const risks = (a,b) => [10+.4*a,20+.6*b];
const fmt = n => +n.toFixed(4);
const noAlarm = .95**20;
export const admissions = [4,1,4,1];
export const strata = (a,b) => [20+.7*a,10+.7*b];

export function alarmMass(n) {
  const single=n*.05*.95**19;
  return [noAlarm,single,1-noAlarm-single];
}
export function oracleScores(v) {
  const score=a=>a.reduce((s,n,i)=>v[i]?(v[5]?s*n:s+n):s,v[5]);
  return [score([.99,.8,.5,.9,.25]),score([.2,.4,.4,.1,.4])];
}

export const puzzles = {
  'noise-gremlin': {
    title:'Signal watch', line:'My shutters are drowning out the ships offshore. Calibrate them on four fair coins. I know at least one came up heads.',
    task:'Four fair coins were tossed independently. At least one showed heads (H). Set impossible patterns to Out. Set patterns with three or four heads to Lit. Leave all other patterns Dark.',
    controls:tiles(sequences,'Dark','Lit','Out'),
    read:v=>v.every(x=>x===2)?'No patterns remain. Check the clue.':`${count(v,1)} lit / ${16-count(v,2)} possible`,
    solved:v=>v.every((x,i)=>x===(i===0?2:sequences[i].split('H').length>=4?1:0)),
    hint:'Only TTTT contradicts the clue. A lit pattern can have at most one T.',
    result:'Five of the fifteen possible test patterns light the lamp. The conditional probability is 1/3. Only a listening watch can tell us who is out there.'
  },
  outlier:{
    title:'The tide net',line:'The net’s jammed halfway up. See that glint of brass in the mesh? Balance the harbour master’s test load and I can lift it clear.',
    task:'Lift the heaviest weight. Find the mean of the four weights left in the net. Set Replacement to twice that mean.',
    controls:[choice('Lift a weight','None',...weights),dial('Replacement',0,30)],
    read:([i,w])=>i?`Remaining total ${60-weights[i-1]} across 4 readings · New mean ${(60-weights[i-1]+w)/5}`:'Total 60 across 5 readings · Mean 12',
    solved:([i,w])=>weights[i-1]===24 && w===18,
    hint:'Subtract the heaviest reading from the total. Divide by the remaining count before doubling.',
    result:'Without 24, the four weights total 36. Their mean is 9, so the replacement is 18. The new mean is 10.8.'
  },
  'base-rate-basilisk':{
    title:'Saltstone inspection',line:'My eye can spot a mark. Surely everyone it flags must bear one?',
    task:'All three dials count people. Of 1,000 travellers, 2% have the mark. Set Marked pool to that count. The lamp flags 90% of marked travellers (True flags) and 5% of unmarked travellers (False flags). Set both flag counts.',
    controls:[dial('Marked pool',0,100,50,10),dial('True flags',0,100),dial('False flags',0,100)],
    read:v=>inspectionReading(v).tray,
    solved:([n,t,f])=>n===20 && t===.9*n && f===(1000-n)*.05,
    hint:'Calculate false flags from the 980 people without the mark.',
    result:'Of 20 marked travellers, 18 trigger the lamp. So do 49 of the 980 unmarked travellers. Only 18 of the 67 flags are genuine.'
  },
  'forking-paths-hydra':{
    title:'The alarm manifold',line:'Twenty tests, twenty chances to condemn an innocent ship. Which chambers can sound the alarm?',
    task:'All 20 null hypotheses are true. Each independent test has a 5% chance of a false alarm. Set Single-alarm positions to the number of ways exactly one test can sound. Open only the outlet for two or more alarms.',
    controls:[dial('Single-alarm positions',1,25,1),...tiles(['Zero','One','Two or more'],'Shut','Open')],
    read:([n,a,b,c])=>{
      if(n!==20) return 'Draft · Check how many tests could be the only one to sound.';
      const [zero,single,many]=alarmMass(n);
      return `One alarm ${fmt(single)} · Probability through open outlets ${fmt(a*zero+b*single+c*many)}`;
    },
    solved:([n,a,b,c])=>n===20&&!a&&!b&&!!c,
    hint:'Each test can be the lone alarm. Seal the zero and one outlets.',
    result:'The chance of two or more alarms is 1 minus the probabilities of zero and one alarm, or about 26.42%.'
  },
  'commutator-imp':{
    title:'Crossed lenses',line:'I swapped two lenses. The beams still meet, surely?',
    task:'Both beams start at (2, 3). A adds y to x. B doubles y. Arrange the lenses to give AB above and BA below. Each beam travels through slot I first, then II. Adjust Left shift until the beams meet.',
    controls:['Upper I','Upper II','Lower I','Lower II'].map(x=>choice(x,'Empty','A','B')).concat(dial('Left shift',0,8)),
    read:([a,b,c,d,s])=>{const [x,y]=beam(a,b);return `Upper (${x-s}, ${y}) · Lower (${beam(c,d).join(', ')})`;},
    solved:([a,b,c,d,s])=>a===2&&b===1&&c===1&&d===2&&beam(a,b)[0]-s===beam(c,d)[0],
    hint:'The rightmost lens acts first. AB sends light through B, then A.',
    result:'AB gives (8, 6), BA gives (5, 6). Their horizontal separation is 3.'
  },
  'singular-shade':{
    title:'Shadow projector',line:'Many rays cast my shadow. Find the shortest ray that does.',
    task:'Set Crystal x and Crystal y so the first gauge (x + 2y) reads 5 and the second (2x + 4y) reads 10. Of the settings that work, find the one with the smallest Length².',
    controls:[dial('Crystal x',-5,5),dial('Crystal y',-5,5)],
    read:([x,y])=>`Shadows ${x+2*y} / ${2*x+4*y} · Length² ${x*x+y*y}`,
    solved:([x,y])=>x+2*y===5&&x*x+y*y===5,
    hint:'Find two settings that cast the same shadow. The shortest ray meets the line between them at a right angle.',
    result:'The shortest ray is (1, 2), with squared length 5. It is perpendicular to (−2, 1), the direction that leaves both gauges unchanged.'
  },
  'saddle-wyvern':{
    title:'Meridian relief',line:'The old sea-level mark lies under this relief. Set my compass downhill so a drop of water can find the seam.',
    task:'The height is x² + 6xy + 4y². Set the three dials to the second derivatives. The mixed derivatives xy and yx share a dial. Choose a step that takes you below the height at the origin.',
    controls:[dial('xx',0,10),dial('xy and yx',0,10),dial('yy',0,10),choice('Step','East (1,0)','NE (1,1)','NW (−1,1)','North (0,1)')],
    read:([a,b,c,d])=>`Determinant ${a*c-b*b} · Step height ${[a,a+2*b+c,a-2*b+c,c][d]/2}`,
    solved:([a,b,c,d])=>a===2&&b===6&&c===8&&d===2,
    hint:'Differentiate twice. The cross term changes sign when x and y point in opposite directions.',
    result:'The determinant is 2 × 8 − 6² = −20. Northwest descends while east climbs, revealing a saddle.'
  },
  'dimension-leviathan':{
    title:'The silent orrery',line:'Thirty stars can tremble together. The Academy gave its chart press eight sightings. How many independent movements could it record?',
    task:'The table has 8 sightings (rows) and 30 stars (columns). After centring each column, the eight row vectors add up to zero. Set one slot to Mean for this constraint and the rest to Direction. Set Independent directions to the largest possible number of nonzero covariance eigenvalues.',
    controls:[...tiles(Array.from({length:8},(_,i)=>'Slot '+(i+1)),'Idle','Direction','Mean'),dial('Independent directions',0,30)],
    read:v=>`${count(v.slice(0,8),1)} direction slots · ${30-v[8]} zero eigenvalues at this rank`,
    solved:v=>count(v.slice(0,8),1)===7&&count(v.slice(0,8),2)===1&&v[8]===7,
    hint:'Once you know seven centred rows, you can deduce the eighth. Each nonzero covariance eigenvalue needs an independent direction.',
    result:'Rank is at most 7, so at least 23 of the 30 covariance eigenvalues are zero. All 30 stars can still vary.'
  },
  'flat-prior-phantom':{
    title:'The flash balance',line:'A pearl thread is caught in my wheel. The Foundry wound its forecasts in equal turns on log θ. Its reader is marked in θ. Use one test flash to set the stops and free the spool.',
    task:'The prior is uniform in log θ for 1 ≤ θ ≤ 16. The chance of a flash is θ/16. Choose the shapes of the prior density and the flash likelihood on the θ scale. Ignore constant factors. Set the stops to cover 2 ≤ θ ≤ 8.',
    controls:[choice('Prior','Empty',...shape),choice('Flash','Empty',...shape),dial('Lower stop',1,16,1),dial('Upper stop',1,16,16)],
    read:([p,l,a,b])=>!p||!l?'Fit both lenses':b<=a?'Stops crossed':`Posterior ∝ ${['1/θ²','1/θ','1','θ','θ²'][p+l-2]} · Width ${b-a} of 15`,
    solved:([p,l,a,b])=>p===1&&l===3&&a===2&&b===8,
    hint:'Equal log intervals mean density proportional to 1/θ. The flash gets more likely as θ increases.',
    result:'Multiplying 1/θ by θ gives a constant. The posterior is uniform, so the interval from 2 to 8 contains 6/15 = 40% of the probability.'
  },
  'overdispersion-ogre':{
    title:'Spore chambers',line:'One sack per harvest, the Foundry says. Have they seen the Counter’s beds? Sort the variation within each site from the variation between sites. Then I can unhook the weights.',
    task:'At each site, the spore count per jar is Poisson with rate λ. Across sites, λ has mean 4 and variance 9. Set Within sites to the average count variance within a site. Set Between sites to the variance of site means. Choose the divisor for the variance-to-mean ratio.',
    controls:[dial('Within sites',0,15),dial('Between sites',0,15),dial('Divisor',1,15,1)],
    read:([a,b,c])=>`Total variance ${a+b} · Ratio ${fmt((a+b)/c)}`,
    solved:([a,b,c])=>a===4&&b===9&&c===4,
    hint:'For a Poisson count the conditional variance equals the rate. Average that rate for the first chamber.',
    result:'Total variance is 4 + 9 = 13. Dividing by the mean gives 3.25.'
  },
  'divergence-djinn':{
    title:'Echo cistern',line:'Twelve hundred steps round my cistern. Shall I enter twelve hundred valleys in the runner’s book? Listen for the echoes in my draws.',
    task:'A stationary chain has 1,200 draws. At lag k the correlation is (1/2)ᵏ. Set Lag 1, Lag 2 and Lag 3. Connect the central draw and the full series of echoes in both directions. Read the effective sample size for the mean.',
    controls:[...['Lag 1','Lag 2','Lag 3'].map(x=>choice(x,'Off','½','¼','⅛','1/16')),...tiles(['Past','Centre','Future'],'Closed','Flow')],
    read:([a,b,c,p,m,f])=>{const k=i=>i?2**-i:0;const t=k(a)+k(b)+2*k(c),d=m+(p+f)*t;return `Tail ${fmt(t)} · Inflation ${fmt(d)} · Effective draws ${d?fmt(1200/d):'—'}`;},
    solved:([a,b,c,p,m,f])=>a===1&&b===2&&c===3&&p+m+f===3,
    hint:'Halve each echo. The remaining echoes after lag 3 sum to another copy of lag 3. Open all three channels.',
    result:'Each tail sums to 1. The variance increases by a factor of 1 + 2 × 1 = 3. For estimating the mean, 1,200 correlated draws are worth about 400 independent draws.'
  },
  'overfit-kraken':{
    title:'Oracle trials',line:'One oracle remembers every old tide. Which one best predicted the three tides neither had seen?',
    task:'Score only the new tides. Each tile gives the probability of the observed outcome for A, then B. The tides are independent under each oracle. Choose how to combine the probabilities to get the joint probability. Crown the oracle with the higher log score.',
    controls:[...tiles(['Old · .99/.2','New · .8/.4','New · .5/.4','Old · .9/.1','New · .25/.4'],'Skip','Score'),choice('Combine','Add','Multiply'),choice('Crown','Neither','A','B')],
    read:v=>{
      if(!v.slice(0,5).some(Boolean)) return 'Choose tides to score';
      const [a,b]=oracleScores(v);
      if(!v[5]) return `Sums · A ${fmt(a)} · B ${fmt(b)} · No joint log score`;
      return `Products · A ${fmt(a)} · B ${fmt(b)} · Log score gap (A − B) ${fmt(Math.log2(a/b))} bits`;
    },
    solved:([a,b,c,d,e,m,w])=>!a&&b+c+e===3&&!d&&m===1&&w===1,
    hint:'Skip both old tides. Adding log scores is equivalent to multiplying probabilities before taking the log.',
    result:'A wins by log₂(0.1 / 0.064), about 0.644 bits, even though B wins the last tide.'
  },
  confounder:{
    title:'Twin sluices',line:'They blame Maro’s bell for the flood. At the refuge they blame the ward that takes the sickest patients. Try the court’s practice ledgers before you judge the bellman.',
    task:'Set each group to 30% high-risk patients. With treatment, the chance of a poor outcome is 10% for low-risk patients and 50% for high-risk patients. Without treatment, those risks are 20% and 80% in the same order. Use Report to send the lower adjusted risk estimate to the refuge desk.',
    controls:[dial('Treated · high %',0,100,80,5),dial('Untreated · high %',0,100,10,5),choice('Report','Unset','Treated','Untreated')],
    read:([a,b])=>{const [t,u]=risks(a,b);return `Treated ${t}% · Untreated ${u}% · Gap ${t-u} pp`;},
    solved:([a,b,r])=>a===30&&b===30&&r===1,
    hint:'Give both streams the same 70% low-risk share before comparing their gauges.',
    result:'With the same mix of patients, the risk is 22% with treatment and 38% without. The difference is −16 percentage points. A causal comparison also needs comparable patients within each risk group.'
  },
  'mediator-mimic':{
    title:'Courier relay',line:'One message takes two roads. Separate the echo that travelled through my tower.',
    task:'Set the three arrow dials to the coefficients in M = 3X + U and Y = 2X − 4M + V. For a one-unit increase in X, which route stops carrying the effect when M is held fixed? Open only that route.',
    controls:[dial('X → M',-5,5),dial('M → Y',-5,5),dial('X → Y',-5,5),...tiles(['Direct','Via M'],'Shut','Open')],
    read:([a,b,c,d,m])=>`All routes ${a*b+c} · Delivered ${c*d+a*b*m}`,
    solved:([a,b,c,d,m])=>a===3&&b===-4&&c===2&&!d&&!!m,
    hint:'Follow X → M → Y. Multiply gains along this path and close the direct pipe.',
    result:'The indirect route contributes 3 × (−4) = −12. The total is −10 and the direct effect is 2.'
  },
  'collider-golem':{
    title:'The blind registry',line:'My gates admit anyone with a glowing seal. Count those who carry both.',
    task:'Seals A and B glow independently, with probabilities 20% and 50%. The four groups represent ten people. Cycle each group to Reject if neither seal glows, Admit if one glows, or Double if both glow. Double counts as admitted.',
    controls:tiles(['Neither ×4','A only ×1','B only ×4','Both ×1'],'Waiting','Reject','Admit','Double'),
    read:v=>{const mass=n=>sum(admissions.map((a,i)=>v[i]===n?a:0));return `${mass(1)} rejected · ${mass(3)} double / ${mass(2)+mass(3)} admitted`;},
    solved:([a,b,c,d])=>a===1&&b===2&&c===2&&d===3,
    hint:'Double records count as admitted. Only the group with neither seal is rejected.',
    result:'One of the six people admitted carries both glowing seals. Among those admitted, B glows on all four without A but only one of the two with A. The admission rule made independent seals look related.'
  },
  'simpsons-chimera':{
    title:'The infirmary scales',line:'The physicians sent two ledgers. The council asked for one total. Balance the Sunspire scales and see why the verdict changes. Something is caught in the counterweight.',
    task:'In ward I, 9 of 10 treated patients and 72 of 90 controls recovered. In ward II, 18 of 90 treated patients and 1 of 10 controls recovered. Set the Original dials to the percentage of each group in ward I. Then give both wards equal weight on the Balanced dials.',
    controls:[dial('Original · treated % in I',0,100,50,5),dial('Original · control % in I',0,100,50,5),dial('Balanced · treated % in I',0,100,10,5),dial('Balanced · control % in I',0,100,90,5)],
    read:([a,b,c,d])=>{const gap=([t,u])=>fmt(t-u);const x=gap(strata(a,b)),y=gap(strata(c,d));return `Original ${x} pp · Balanced ${y} pp · Shift ${fmt(y-x)} pp`;},
    solved:([a,b,c,d])=>a===10&&b===90&&c===50&&d===50,
    hint:'The denominators tell you how many patients each ward received. Equal weighting gives each ward half of each arm.',
    result:'The treated recovery rate minus the control rate is −46 percentage points overall. Giving each ward equal weight changes the gap to +10 points, a shift of 56 points. Calling this an effect requires comparable patients within each ward and a defensible target mix.'
  }
};

export const initialBoard = id => puzzles[id].controls.map(c=>c.start);
export function validBoard(id,values) {
  const controls=puzzles[id]?.controls;
  return !!controls && Array.isArray(values) && values.length===controls.length &&
    controls.every(({min,max,step},i)=>Number.isInteger(values[i]) && values[i]>=min &&
      values[i]<=max && (values[i]-min)%step===0);
}
