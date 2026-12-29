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
    title:'Signal watch', line:'Four fair coins steer my lamps. I heard at least one head fall. Can you tell a real signal from the noise?',
    task:'Four independent fair coins show at least one head (H). Cross out impossible patterns. Light those with at least three heads. Leave the rest dark.',
    controls:tiles(sequences,'Dark','Lit','Out'),
    read:v=>v.every(x=>x===2)?'No patterns remain. Check the clue.':`${count(v,1)} lit / ${16-count(v,2)} possible`,
    solved:v=>v.every((x,i)=>x===(i===0?2:sequences[i].split('H').length>=4?1:0)),
    hint:'Only TTTT contradicts the clue. A lit pattern can have at most one T.',
    result:'Five signals among fifteen possible patterns give a conditional probability of 1/3.'
  },
  outlier:{
    title:'The tide net',line:'The loft uses the same rig as the drying stage. The harbour master has ordered a test load. Can you set it?',
    task:'Lift the heaviest reading by its hook. Set its replacement to twice the mean of the four left in the net.',
    controls:[choice('Lift a weight','None',...weights),dial('Replacement',0,30)],
    read:([i,w])=>i?`Remaining total ${60-weights[i-1]} across 4 readings · New mean ${(60-weights[i-1]+w)/5}`:'Total 60 across 5 readings · Mean 12',
    solved:([i,w])=>weights[i-1]===24 && w===18,
    hint:'Subtract the heaviest reading from the total. Divide by the remaining count before doubling.',
    result:'Removing 24 leaves 36. Adding 18 brings the five-reading mean to 10.8.'
  },
  'base-rate-basilisk':{
    title:'Saltstone inspection',line:'My eye can spot a mark. Surely everyone it flags must bear one?',
    task:'Sort 1,000 travellers. Set the marked pool to 2% of arrivals. Route 90% of the marked and 5% of the unmarked to inspection.',
    controls:[dial('Marked pool',0,100,50,10),dial('True flags',0,100),dial('False flags',0,100)],
    read:v=>inspectionReading(v).tray,
    solved:([n,t,f])=>n===20 && t===.9*n && f===(1000-n)*.05,
    hint:'Calculate false flags from the 980 people without the mark.',
    result:'Only 18 of 67 flags are genuine. The much larger unmarked pool produces 49 false alarms.'
  },
  'forking-paths-hydra':{
    title:'The alarm manifold',line:'Twenty tests, twenty chances to condemn an innocent ship. Which chambers can sound the alarm?',
    task:'All 20 null hypotheses are true. Each independent test has a 5% false alarm rate. Fit the number of ways to get exactly one false alarm. Open only the outlets for at least two false alarms.',
    controls:[dial('Single-alarm positions',1,25,1),...tiles(['Zero','One','Two or more'],'Shut','Open')],
    read:([n,a,b,c])=>{
      if(n!==20) return 'Draft · Match one pin to each test before reading probabilities.';
      const [zero,single,many]=alarmMass(n);
      return `Single mass ${fmt(single)} · Open mass ${fmt(a*zero+b*single+c*many)}`;
    },
    solved:([n,a,b,c])=>n===20&&!a&&!b&&!!c,
    hint:'Each test can be the lone alarm. Seal the zero and one outlets.',
    result:'Subtracting zero and one alarm from certainty leaves about 26.42% for two or more.'
  },
  'commutator-imp':{
    title:'Crossed lenses',line:'I swapped two lenses. The beams still meet, surely?',
    task:'Start both beams at (2, 3). Build the product AB above and BA below. Slots I and II show travel order. A adds y to x. B doubles y. Slide the upper beam left until both outputs line up.',
    controls:['Upper I','Upper II','Lower I','Lower II'].map(x=>choice(x,'Empty','A','B')).concat(dial('Left shift',0,8)),
    read:([a,b,c,d,s])=>{const [x,y]=beam(a,b);return `Upper (${x-s}, ${y}) · Lower (${beam(c,d).join(', ')})`;},
    solved:([a,b,c,d,s])=>a===2&&b===1&&c===1&&d===2&&beam(a,b)[0]-s===beam(c,d)[0],
    hint:'The rightmost lens acts first. AB sends light through B, then A.',
    result:'AB gives (8, 6), BA gives (5, 6). Their horizontal separation is 3.'
  },
  'singular-shade':{
    title:'Shadow projector',line:'Many rays cast my shadow. Find the shortest ray that does.',
    task:'Move the crystal along x and y. Match both shadow gauges to 5 and 10 using the shortest possible ray. The gauges read x + 2y and 2x + 4y.',
    controls:[dial('Crystal x',-5,5),dial('Crystal y',-5,5)],
    read:([x,y])=>`Shadows ${x+2*y} / ${2*x+4*y} · Length² ${x*x+y*y}`,
    solved:([x,y])=>x+2*y===5&&x*x+y*y===5,
    hint:'Slide along the line of matching shadows. The shortest ray points along (1, 2).',
    result:'The ray (1, 2) is perpendicular to the invisible direction (−2, 1). Its squared length is 5.'
  },
  'saddle-wyvern':{
    title:'Meridian relief',line:'My summit looks like a valley from the east. Set my compass and prove which way the land falls.',
    task:'Rebuild the curvature matrix for x² + 6xy + 4y². Set both diagonal dials and the shared mixed derivative. Then choose a downhill step from the origin.',
    controls:[dial('xx',0,10),dial('xy and yx',0,10),dial('yy',0,10),choice('Step','East (1,0)','NE (1,1)','NW (−1,1)','North (0,1)')],
    read:([a,b,c,d])=>`Determinant ${a*c-b*b} · Step height ${[a,a+2*b+c,a-2*b+c,c][d]/2}`,
    solved:([a,b,c,d])=>a===2&&b===6&&c===8&&d===2,
    hint:'Differentiate twice. The cross term changes sign when x and y point in opposite directions.',
    result:'The determinant is 2 × 8 − 6² = −20. Northwest descends while east climbs, revealing a saddle.'
  },
  'dimension-leviathan':{
    title:'The silent orrery',line:'Thirty stars and eight sightings. Can you really make every orbit move?',
    task:'Each of eight sightings measures 30 stars. After subtracting each column mean, all eight rows sum to zero. Mark one slot Mean to represent this constraint. Give each remaining slot an independent orbit. How many covariance eigenvalues can be nonzero at most? Set that many moving stars.',
    controls:[...tiles(Array.from({length:8},(_,i)=>'Slot '+(i+1)),'Idle','Orbit','Mean'),dial('Moving stars',0,30)],
    read:v=>`${count(v.slice(0,8),1)} orbits · ${30-v[8]} silent stars`,
    solved:v=>count(v.slice(0,8),1)===7&&count(v.slice(0,8),2)===1&&v[8]===7,
    hint:'One centred row is determined by the others. Each nonzero covariance eigenvalue needs an independent direction.',
    result:'Rank is at most 7, so at least 23 of the 30 covariance eigenvalues are zero.'
  },
  'flat-prior-phantom':{
    title:'The flash balance',line:'I spread my light evenly across log θ. One flash later, which part of the scale holds your prize?',
    task:'log θ is uniform and θ ranges from 1 to 16. Fit the prior density on the θ scale and the likelihood of a flash (θ/16), ignoring constants. Set the two stops to capture 2 ≤ θ ≤ 8.',
    controls:[choice('Prior','Empty',...shape),choice('Flash','Empty',...shape),dial('Lower stop',1,16,1),dial('Upper stop',1,16,16)],
    read:([p,l,a,b])=>!p||!l?'Fit both lenses':b<=a?'Stops crossed':`Posterior ∝ ${['1/θ²','1/θ','1','θ','θ²'][p+l-2]} · Width ${b-a} of 15`,
    solved:([p,l,a,b])=>p===1&&l===3&&a===2&&b===8,
    hint:'Equal log intervals mean density proportional to 1/θ. The flash gets more likely as θ increases.',
    result:'The two factors cancel. The posterior is uniform, so the captured mass is 6/15 = 40%.'
  },
  'overdispersion-ogre':{
    title:'Spore chambers',line:'Count the spores in one jar and you’ll miss the differences between jars.',
    task:'Each jar is Poisson with rate λ. Across sites, λ has mean 4 and variance 9. Fill the within-site and between-site variance chambers, then set the divisor for variance per mean.',
    controls:[dial('Within sites',0,15),dial('Between sites',0,15),dial('Divisor',1,15,1)],
    read:([a,b,c])=>`Total variance ${a+b} · Ratio ${fmt((a+b)/c)}`,
    solved:([a,b,c])=>a===4&&b===9&&c===4,
    hint:'For a Poisson count the conditional variance equals the rate. Average that rate for the first chamber.',
    result:'Total variance is 4 + 9 = 13. Dividing by the mean gives 3.25.'
  },
  'divergence-djinn':{
    title:'Echo cistern',line:'I drew water 1,200 times. Listen closely and you’ll hear the same draw echoing through the spiral.',
    task:'For a stationary chain of 1,200 draws, approximate the effective sample size for the mean. Build the correlation cascade ρₖ = (1/2)ᵏ. Set the first three echoes, then feed the infinite tail through both lag directions. Keep the central draw connected.',
    controls:[...['Lag 1','Lag 2','Lag 3'].map(x=>choice(x,'Off','½','¼','⅛','1/16')),...tiles(['Past','Centre','Future'],'Closed','Flow')],
    read:([a,b,c,p,m,f])=>{const k=i=>i?2**-i:0;const t=k(a)+k(b)+2*k(c),d=m+(p+f)*t;return `Tail ${fmt(t)} · Inflation ${fmt(d)} · Effective draws ${d?fmt(1200/d):'—'}`;},
    solved:([a,b,c,p,m,f])=>a===1&&b===2&&c===3&&p+m+f===3,
    hint:'Halve each echo. The remaining echoes after lag 3 sum to another copy of lag 3. Open all three channels.',
    result:'Each infinite tail sums to 1. The long-run variance factor is 1 + 2 × 1 = 3, or about 400 independent draws’ worth of information about the mean.'
  },
  'overfit-kraken':{
    title:'Oracle trials',line:'One oracle remembers every old tide. Which one best predicted the three tides neither had seen?',
    task:'Load only unseen outcomes into the scoring forge. Each tile shows the probabilities A and B assigned to the outcome that occurred. Assume tides are independent under each oracle. Combine their probabilities, then crown the higher log score.',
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
    title:'Twin sluices',line:'The wards draw from different pools. Make them face the same patients before you judge the cure.',
    task:'Set both streams to the target population of 30% high risk. Low/high risks are 10/50% treated and 20/80% untreated. Route the lower-risk stream to the refuge.',
    controls:[dial('Treated · high %',0,100,80,5),dial('Untreated · high %',0,100,10,5),choice('Refuge','Shut','Treated','Untreated')],
    read:([a,b])=>{const [t,u]=risks(a,b);return `Treated ${t}% · Untreated ${u}% · Gap ${t-u} pp`;},
    solved:([a,b,r])=>a===30&&b===30&&r===1,
    hint:'Give both streams the same 70% low-risk share before comparing their gauges.',
    result:'With comparable groups within strata, standardisation gives 22% versus 38%, a difference of −16 percentage points.'
  },
  'mediator-mimic':{
    title:'Courier relay',line:'One message takes two roads. Separate the echo that travelled through my tower.',
    task:'Send one unit of X. Set the gains from M = 3X + U and Y = 2X − 4M + V. Open just the route that disappears when M is held fixed.',
    controls:[dial('X → M',-5,5),dial('M → Y',-5,5),dial('X → Y',-5,5),...tiles(['Direct','Via M'],'Shut','Open')],
    read:([a,b,c,d,m])=>`All routes ${a*b+c} · Delivered ${c*d+a*b*m}`,
    solved:([a,b,c,d,m])=>a===3&&b===-4&&c===2&&!d&&!!m,
    hint:'Follow X → M → Y. Multiply gains along this path and close the direct pipe.',
    result:'The indirect route contributes 3 × (−4) = −12. The total is −10 and the direct effect is 2.'
  },
  'collider-golem':{
    title:'The blind registry',line:'My gates admit anyone with a glowing seal. Count those who carry both.',
    task:'Independent seals A and B glow with probabilities 20% and 50%. Sort ten equally weighted records by cycling each group. Admit all with at least one seal and mark double seals separately.',
    controls:tiles(['Neither ×4','A only ×1','B only ×4','Both ×1'],'Waiting','Reject','Admit','Double'),
    read:v=>{const mass=n=>sum(admissions.map((a,i)=>v[i]===n?a:0));return `${mass(1)} rejected · ${mass(3)} double / ${mass(2)+mass(3)} admitted`;},
    solved:([a,b,c,d])=>a===1&&b===2&&c===2&&d===3,
    hint:'Double records count as admitted. Only the group with neither seal is rejected.',
    result:'One of six admitted records carries both seals. Among those admitted, B glows on all four without A but only one of the two with A. The admission rule made independent seals look related.'
  },
  'simpsons-chimera':{
    title:'The infirmary scales',line:'Both wards favour treatment, yet the pooled register favours control. Show me how the scales were tipped.',
    task:'Restore the original mix using the fraction in ward I for each arm. Successes in wards I and II are 9/10 and 18/90 treated, 72/90 and 1/10 control. Then balance a second pair of scales equally across wards.',
    controls:[dial('Original · treated % in I',0,100,50,5),dial('Original · control % in I',0,100,50,5),dial('Balanced · treated % in I',0,100,10,5),dial('Balanced · control % in I',0,100,90,5)],
    read:([a,b,c,d])=>{const gap=([t,u])=>fmt(t-u);const x=gap(strata(a,b)),y=gap(strata(c,d));return `Original ${x} pp · Balanced ${y} pp · Shift ${fmt(y-x)} pp`;},
    solved:([a,b,c,d])=>a===10&&b===90&&c===50&&d===50,
    hint:'The denominators tell you how many patients each ward received. Equal weighting gives each ward half of each arm.',
    result:'The pooled gap is −46 percentage points. Equal weights give +10 points, a shift of 56 points. Calling this an effect requires comparable patients within each ward and a defensible target mix.'
  }
};

export const initialBoard = id => puzzles[id].controls.map(c=>c.start);
export function validBoard(id,values) {
  const controls=puzzles[id]?.controls;
  return !!controls && Array.isArray(values) && values.length===controls.length &&
    controls.every(({min,max,step},i)=>Number.isInteger(values[i]) && values[i]>=min &&
      values[i]<=max && (values[i]-min)%step===0);
}
