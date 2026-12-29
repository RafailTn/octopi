import { readingCheck } from './reading-checks.js';
import { openings,predictions } from './incidents.js';
import { pct,fmt } from '../../app/runtime/md.js';
import { stepKey,val } from '../../app/runtime/steps.js';
import { keeperFor } from './keepers.js';
import { commission } from './commissions.js';
import { cases } from './concordance.js';

const number=n=>n.toLocaleString('en-US');
const labels=['corrupt, flagged','corrupt, clear','intact, flagged'];
function register(spec) {
  const {params:p}=spec;
  const groups=s=>val(p.groups,s).map((g,i)=>({...g,label:labels[i]}));
  return {...spec,params:{...p,groups:typeof p.groups==='function'?groups:groups(),rest:'intact, clear',
    ...(p.readout?{readout:s=>{
      const [trueFlags,,falseFlags]=groups(s);
      return `Of the **${trueFlags.count+falseFlags.count}** manuscripts the lamp flags, **${trueFlags.count}** are corrupt. That’s a share of **${fmt(p.out(s).ppv,2)}**.`;
    }}:{})}};
}
const manuscripts={
  s12:{replace:["For the screening test","For the manuscript lamp"]},
  s0:{title:'The inspection register',body:c=>`The Seahorse Cartographer unrolls the Archivist’s register. A lamp inspected **${number(c.total)}** manuscripts. **${pct(c.prev)}** are corrupt. This is the **base rate**.

The lamp flags **${pct(c.sens)}** of corrupt manuscripts (**sensitivity**). It clears **${pct(c.spec)}** of intact ones (**specificity**), wrongly flagging the other **${pct(1-c.spec)}**. The Archivist plans to burn every flagged manuscript.`},
  s1:{title:'One page on the pyre',body:c=>`The lamp flags ${pct(c.sens)} of corrupt manuscripts and clears ${pct(c.spec)} of intact ones. Only ${pct(c.prev)} of all manuscripts are corrupt.

If the lamp flags a manuscript, what is the probability it’s corrupt? Give your estimate as a decimal or a percentage.`,
    reveal:'Put down the matches. Let’s count how many flagged manuscripts are actually corrupt.'},
  'ppv-from-icons':{title:'Audit the flagged pile',body:c=>`The lamp inspected ${number(c.total)} manuscripts. It flagged **${c.t.tp}** of the **${c.t.pos}** corrupt manuscripts and **${c.t.fp}** of the **${c.t.neg}** intact ones. Each mark is one manuscript.

Among all flagged manuscripts, what share are corrupt?`,
    hints:['Count all the flagged manuscripts, including the intact ones.',c=>`Divide ${c.t.tp} by the sum of ${c.t.tp} and ${c.t.fp}.`],
    feedback:{right:c=>`Only ${c.t.tp}/${c.t.flagged} = ${fmt(c.t.ppv,3)} are corrupt. Even a ${pct(1-c.spec)} error rate flags ${c.t.fp} intact manuscripts because there are so many more of them. The Archivist puts the burning order on hold.`,
      wrong:c=>`Start with all ${c.t.tp} + ${c.t.fp} flags. Only ${c.t.tp} of those are corrupt. Use the number flagged as your denominator, instead of all ${number(c.total)} manuscripts.`}},
  s3:{title:'Recalibrate the lamp',body:c=>`Try the lamp on batches of ${number(c.total)} manuscripts. Vary the corruption rate and specificity. Sensitivity stays at ${pct(c.sens)}. Watch the two flagged groups change.`,
    goal:'Adjust the settings until at least half the flagged manuscripts are corrupt.',feedback:{right:(c,w)=>`The share is now ${pct(w.ppv)}. With specificity at its original setting, the base rate dial needs to reach ${c.prevNeeded}%. At the original base rate the lamp needs ${c.specNeeded}% specificity. Even perfect sensitivity alone would only give ${pct(c.ppvPerfectSens)}.`}},
  s4:{body:c=>`Call corruption $D$ and a flag $+$. The lamp flagged ${c.t.tp} corrupt manuscripts and ${c.t.fp} intact ones.

- **Joint probability** of corruption and a flag, $P(D,+)=${c.t.tp}/${c.total}=${fmt(c.joint,3)}$.
- **Marginal probability** of a flag, $P(+)=${c.t.flagged}/${c.total}=${fmt(c.margPos,3)}$.
- **Conditional probability** of corruption given a flag, $P(D|+)=P(D,+)/P(+)=${c.t.tp}/${c.t.flagged}=${fmt(c.t.ppv,3)}$.

The vertical bar means “given”. Count only the group to its right.`},
  s5:{body:c=>`**Bayes’ rule** reverses the direction of the question. The lamp’s sensitivity is $P(+|D)$. You need $P(D|+)$.

$$P(D|+)=\\frac{P(+|D)P(D)}{P(+|D)P(D)+P(+|\\neg D)P(\\neg D)}$$

True flags account for ${fmt(c.sens)} × ${fmt(c.prev)} = ${fmt(c.bayesTrue,3)} of the register. False flags account for ${fmt(1-c.spec)} × ${fmt(1-c.prev)} = ${fmt(c.bayesFalse,3)}. Dividing the first share by their sum gives ${fmt(c.bayes,3)}, the same as ${c.t.tp}/${c.t.flagged}.`},
  s6:{title:'A second opinion from the infirmary'},
  'count-table':{replace:['A spam filter checks','The Archive’s correspondence desk uses a spam filter. It checks']},
  'ppv-from-rates':{replace:['An inspection camera checks parts on a production line','An inspection camera checks lamp parts on the Foundry’s production line']},
  'which-conditional':{body:c=>`Of ${number(c.total)} manuscripts, ${c.t.pos} are corrupt. The lamp flagged ${c.t.flagged} manuscripts, including ${c.t.tp} that are corrupt. The clerk calculated ${c.t.tp}/${c.t.pos} and ${c.t.tp}/${c.t.flagged}. Which question does ${fmt(c.t.tp/c.t.pos,2)} answer?`,
    choices:['Among corrupt manuscripts, what share are flagged?','Among flagged manuscripts, what share are corrupt?','What share of the entire register is both corrupt and flagged?'],
    reasons:[c=>`The denominator is all ${c.t.pos} corrupt manuscripts. This is sensitivity.`,c=>`That would use all ${c.t.flagged} flags as the denominator.`,c=>`That joint probability uses all ${number(c.total)} manuscripts as the denominator.`]},
};
const edits={
  'f02-conditional':manuscripts,
  'f01-randomness':{s0:{title:'The first watch',replace:['A fair coin was flipped ten times','At Lantern Point, the signalman flipped a fair coin ten times']},
    s1:{body:`The signalman extends the watch from 10 flips to 10,000. After each flip, divide the number of heads by the total number of flips so far. This gives the **proportion** of heads.

What do you expect that proportion to do as the watch continues?`}},
  'f03-discrete':{s1:{body:c=>`The harbour exam has ${c.n} questions. A student guesses independently on each one, with a ${pct(c.p)} chance of getting it right. It takes at least ${c.pass} correct answers to pass.

What is the chance of passing? Give your estimate as a decimal or a percentage.`}},
  'm13-spurious':{s1:{body:c=>`Across the states in the survey, a marriage rate one standard deviation above the mean is associated with a divorce rate ${fmt(c.mM.bM.mean,2)} standard deviations above the mean.

Now compare states with **the same median age at marriage**. How strongly is the marriage rate associated with the divorce rate in that comparison?`}},
  'm18-counterfactual-plots':{s1:{body:c=>`In the state records, a difference of one standard deviation in marriage rates corresponds to a difference of ${fmt(c.raw.M.slope,2)} standard deviations in divorce rates. States with higher marriage rates tend to have higher divorce rates.

Suppose a campaign raises every state’s marriage rate by one standard deviation without changing the age at marriage. In the model, age at marriage influences both rates. How does the model predict the divorce rate will change?`}},
  'mm02-matrices':{s0:{title:'The beam plate',replace:['A **matrix** is','The beam frame carries a **matrix**. This is']},
    s1:{replace:['Where must it send','Where will the beam strike for input']},
    s2:{replace:['The grid shows','The calibration screen shows']},
    'product-fg':{replace:['Compute the product','A beam passes through instrument $G$ first, then $F$. Compute the product']},
    'product-gf':{replace:['Now compute','Reverse the beam path through the two instruments. Compute']}},
  'm21-entropy':{s0:{title:'The Foundry’s rain watch',replace:['Two forecasters had given','Two forecasting Golems had given']},
    s1:{replace:['One way to score a forecaster','One way to score a forecasting Golem']}},
  'c01-confounding':{s0:{replace:['A seaside town wants','The physicians’ town wants']},s5:{title:'The physicians compare a recovered table',replace:['Two drugs,','The physicians examine a published example. Two drugs,']},
    'same-mix':{replace:['Drug A was given','The physicians compare the following treatment records. Drug A was given']}},
};
function adapt(step,key,edit) {
  if(!edit) return step;
  const {replace,choices,reasons,...copy}=edit;
  const out={...step,...copy};
  if(replace) out.body=c=>val(step.body,c).replace(replace[0],()=>replace[1]);
  if(choices) out.options=c=>val(step.options,c).map((o,i)=>({...o,text:choices[i],why:reasons[i](c)}));
  if(edit===manuscripts[key] && step.widget) out.widget=c=>register(val(step.widget,c));
  return out;
}
export function present(lesson,island=lesson.track,mixed=false) {
  const {title,brief}=commission(lesson.id);
  const local=cases[island];
  const steps=lesson.steps.map((step,i)=>{
    const key=stepKey(step,i);
    const opening=openings[lesson.id];
    const replace=i===0 ? opening : predictions[lesson.id]?.[key];
    const edit=edits[lesson.id]?.[key] || (replace ? {replace}:null);
    const out=adapt(step,key,edit);
    const body=lesson.id==='f02-conditional' && key==='s0' && island!==lesson.track
      ? c=>out.body(c).replace('The Seahorse Cartographer unrolls','The '+keeperFor(lesson.id,island).name+' unrolls a copy of')
      : out.body;
    const reflection = !mixed && readingCheck(lesson.id,step);
    return {...out,...(reflection ? {reflection} : {}),title:mixed?'':i===0?title:out.title,
      body:typeof body==='function'?c=>fieldText(body(c)):fieldText(body)};
  });
  return {...lesson,title,question:island===lesson.track?brief:local.house+' requests a copy of this field record. '+brief,steps};
}

// These are references to the study interface, not mathematical uses of
// “unit”, verb uses of “track” or references in the original bibliography.
export function fieldText(text) {
  return typeof text!=='string'?text:text
    .replace(/The modelling track/g,'The Foundry')
    .replace("The chapter's point is that science is full of such filters", "The panel’s records show how often science applies such filters")
    .replace("The chapter's point", "The author’s point")
    .replace('The chapter points to','The source points to')
    .replace('how the chapter fits','how the source fits')
    .replace(/the modelling track/g,'the Foundry')
    .replace(/the causal track/g,'the Directorate')
    .replace(/the Foundations track/g,'the Archive')
    .replace(/maths-track/g,'Academy')
    .replace(/this track|the track/g,'this collection')
    .replace(/this course/g,'these records')
    .replace(/\bLessons\b/g,'Records').replace(/\blessons\b/g,'records')
    .replace(/\bLesson\b/g,'Record').replace(/\blesson\b/g,'record')
    .replace('This closes the chapter on support vector machines.','The lens sorter is ready for service.')
    .replace('the next chapters of this collection','the next records in this collection');
}

const caseTitles={
  'f08-pvalue':'The Chandlery Queue','mm12-eigenvectors':'The Two Mountain Pools',
  'm08-ppc':'The Silent Watch','c08-chains-forks-colliders':'The Admissions Desk',
  'c10-backdoor':'The Gate Repair Petition',tutoring:'The Harbour School'
};
export const caseTitle=id=>caseTitles[id];
const caseData={
  'f08-pvalue':['A shop randomly assigns','A chandlery wants to compare two checkout layouts. It randomly assigns'],
  'mm12-eigenvectors':['A simplified model updates','The mountain survey’s simplified model updates'],
  'm08-ppc':['Calls on 12 equal shifts','Village calls to the Foundry on 12 equal shifts'],
  'c08-chains-forks-colliders':['Two judges independently','Two Directorate judges independently'],
  'c10-backdoor':['In this observational study','In this observational study of gate repairs'],
  tutoring:['In this observational study','In this observational study at the harbour school']
};
export function fieldCase(lesson,id) {
  const title=caseTitle(id),[from,to]=caseData[id];
  return {...lesson,sourceId:id==='tutoring'?'c10-backdoor':id,title,steps:lesson.steps.map((s,i)=>({...s,title:i?s.title:title,body:s.body.replace(from,to)}))};
}
