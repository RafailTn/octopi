// Explore each story independently with its district prerequisites satisfied.
// This counts choices and orderings, not the product of every resident's state.
import assert from 'node:assert/strict';
import { tracks } from '../../content/course.js';
import { tales, readySteps, solveAction, storyState, finished } from '../lib/quests.js';
import { hearings, adviceResult } from '../lib/council-evidence.js';
import { campaignEvidence } from '../lib/campaign-evidence.js';
import { residents, conversation } from '../lib/remnants.js';
import { morningLine } from '../lib/first-morning.js';
import { investigate } from '../lib/concordance.js';
import { council } from '../lib/sea-book.js';
import { fieldProblem } from '../lib/territories.js';

let branches=0, states=0, lines=0, orderings=0, field=0, considered=0;
function visit(tale, progress) {
  states++;
  if (finished(progress,tale)) { branches++; return; }
  const next=readySteps(progress,tale,4);
  assert.ok(next.length,tale.id);
  for (const step of next) {
    for (const answer of step.choices?.map(choice=>choice[0]) || [step.order]) {
      const copy=structuredClone(progress);
      assert.ok(solveAction(copy,tale,step,answer,4),tale.id);
      visit(tale,copy);
    }
  }
}
for (const tale of tales) visit(tale,storyState({}));

for (const [i,hearing] of hearings.entries()) {
  let accepted=0;
  for (const evidence of hearing.evidence) for (const option of [0,1]) {
    const feedback=adviceResult(i,evidence[0],option,...council[i].slice(2));
    if (feedback===null) accepted++;
    else assert.ok(feedback.length);
    considered++;
  }
  assert.equal(accepted,1);
}
assert.equal(new Set(hearings.flatMap(x=>x.witnesses)).size,tales.length);
for (const track of tracks) {
  const people=residents.filter(r=>r.island===track.id);
  for (let n=0;n<=track.units.length;n++) for (let b=0;b<=5;b++) {
    const story=investigate(track,key=>Number(key.split('/')[1]) < n ? .8 : 0,b,true);
    assert.equal(story.complete,n===track.units.length && b>=4);
    assert.equal(story.fragments.length,Math.min(4,b));
    for (const person of people) for (const count of [0,1,2]) {
      for (const sunrise of story.complete ? [true,false] : [false]) {
        const mem={sunrise,council:sunrise?6:0,voices:{[person.id]:{count}}};
        const dialogue=conversation(person,story,mem,[],storyState({}));
        assert.ok(dialogue.length && dialogue.every(line=>line && !/undefined|\bnull\b/.test(line)),person.id);
        assert.equal(!!morningLine(person.id,mem),sunrise && count>0);
        lines++;
      }
    }
  }
  for (let pos=0;pos<16;pos++) for (let attempt=0;attempt<400;attempt++) {
    const [prompt,value,reason]=fieldProblem(track.id,pos,attempt);
    assert.ok(prompt && reason && Number.isFinite(value));
    field++;
  }
}

function routes(todo,progress=[]) {
  if (!todo.length) { orderings++; return; }
  for (const track of todo) {
    const done=[...progress,track];
    const foes=Object.fromEntries(done.map(t=>[t.id,{monster:4}]));
    const checkpoints=Object.fromEntries(done.flatMap(t=>t.units.map((_,i)=>[t.id+'/'+i,{best:.8}])));
    const evidence=campaignEvidence({game:{battle:{foes}},checkpoints});
    assert.equal(evidence.comparisons.length,done.length*(done.length-1)/2);
    routes(todo.filter(t=>t!==track),done);
  }
}
routes(tracks);
console.log({branches,states,lines,orderings,field,considered});
