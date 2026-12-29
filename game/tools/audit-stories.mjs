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
import { landings } from '../lib/landings.js';
import { guardians } from '../lib/riddles.js';

let branches=0, states=0, lines=0, orderings=0, field=0, considered=0;
// Check the words the player will see after names and numbers are filled in.
// "Null" is a valid word in statistics, especially in the field riddles.
function prose(text, where) {
  assert.ok(typeof text==='string' && text.trim(),where);
  assert.doesNotMatch(text,/\b(?:undefined|NaN)\b|\[object Object\]|\$\{|\{[a-z][a-zA-Z]*\}|[ \t]+[,.?!]/,where+' — '+text);
}
for(const [island,port] of Object.entries(landings)) {
  for(const entry of port.lines) prose(entry.text ?? entry,island);
  for(const [label,replies] of port.topics ?? []) {
    prose(label,island);
    for(const reply of replies) prose(reply,island);
  }
  for(const [prompt,,hint,reason] of guardians[island]) {
    for(const text of [prompt,hint,reason]) prose(text,island);
  }
}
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
for (const tale of tales) {
  for (const step of tale.steps) {
    const key=tale.id+'/'+step.id;
    prose(step.verb,key);
    if(step.choices || step.order) prose(step.prompt,key);
    if(step.order) prose(step.hint,key);
    if(step.choices) {
      for(const [,label,result] of step.choices) {
        prose(label,key);
        prose(result,key);
      }
    } else prose(step.result,key);
  }
  visit(tale,storyState({}));
}

for (const [i,hearing] of hearings.entries()) {
  prose(hearing.charge,hearing.title);
  let accepted=0;
  for (const evidence of hearing.evidence) for (const option of [0,1]) {
    const feedback=adviceResult(i,evidence[0],option,...council[i].slice(2));
    if (feedback===null) accepted++;
    else prose(feedback,hearing.title);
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
        assert.ok(dialogue.length,person.id);
        for(const text of dialogue) {
          prose(text,person.id);
          assert.doesNotMatch(text,/\bnull\b/,person.id);
        }
        const morning=morningLine(person.id,mem);
        assert.equal(!!morning,sunrise && count>0);
        if(morning) prose(morning,person.id);
        lines++;
      }
    }
  }
  for (let pos=0;pos<16;pos++) for (let attempt=0;attempt<400;attempt++) {
    const [prompt,value,reason]=fieldProblem(track.id,pos,attempt);
    prose(prompt,track.id);
    prose(reason,track.id);
    assert.ok(Number.isFinite(value));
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
