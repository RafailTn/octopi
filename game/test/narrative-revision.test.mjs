import test from 'node:test';
import assert from 'node:assert/strict';
import { tracks } from '../../content/course.js';
import { investigate, lanternMemory } from '../lib/concordance.js';
import { residents, residentLines } from '../lib/remnants.js';
import { residentName, residentTurn, storyTitle } from '../lib/resident-view.js';
import { destination } from '../lib/destination.js';
import { morningLine } from '../lib/first-morning.js';
import { beatKey, storyState, tales, taleById } from '../lib/quests.js';
import { council } from '../lib/sea-book.js';
import { hearings, hearingResponse, adviceResult } from '../lib/council-evidence.js';
import { reviewOffer } from '../lib/world.js';

const filed = branch => Object.fromEntries(tales.flatMap(t =>
  t.steps.map(s => [beatKey(t,s),s.choices?.[branch][0] ?? true])));

test('all 48 return visits keep the live lead and the earned topics across boss, repair and dawn', () => {
  for (const person of residents) {
    const {id,index,island}=person;
    const track=tracks.find(t=>t.id===island);
    for (const [bosses,passed,sunrise] of [[index,false,false],[index+1,false,false],
      [index,true,false],[4,true,false],[4,true,true]]) {
      const story=investigate(track,()=>passed ? .8 : 0,bosses,true);
      for (const done of [{},filed(0),filed(1)]) {
        const memory={voices:{[id]:{count:2,lines:[]}},sunrise,council:sunrise?6:0};
        const ledger={done,wardReply:!!done['ember/offer']};
        const speech=residentLines(person,story,memory,[],ledger,()=>passed);
        const turn=residentTurn(id,speech,memory,ledger,'Next stop');
        assert.equal(turn.lines.length,2,id);
        assert.deepEqual(turn.lines[1],{text:'Next stop',narr:true},id);
        assert.equal(turn.lines[0],morningLine(id,memory,done) || speech.story[0],id);
        const available=[...turn.lines,...turn.topics.flatMap(t=>t.lines)];
        for(const text of [...speech.story,...speech.topics.flatMap(t=>t.lines)])
          assert.ok(available.includes(text),id);
        assert.deepEqual(memory.voices[id],{count:2,lines:[]},id);
      }
    }
  }
});

test('the name belongs to the present encounter, including an older save and a late arrival',()=>{
  const person=residents.find(p=>p.id==='name');
  const done={'ember/ask':true,'ember/nurse':true};
  const mem={voices:{name:{count:2}}};
  const story={complete:true,count:4};
  assert.equal(storyTitle(taleById.ember,done),'A Name That Carries');
  assert.equal(residentName(person,done),person.name);
  assert.match(residentLines(person,story,mem,[],{done}).story[0],/Two beats/);
  const legacy=storyState({},{name:{lines:['Ember. Say it quickly. Yes, that’s me. Ember.']}});
  for(const q of [{done:{...done,'ember/offer':true}},legacy]) {
    assert.equal(storyTitle(taleById.ember,q.done),'Ember');
    assert.equal(residentName(person,q.done),'Ember');
    assert.match(destination('name',{game:{quests:{stories:q}}}),/^Ember · Naming House · Harbour · Golem Reef/);
    assert.match(residentLines(person,story,mem,[],q).story[0],/^Ember/);
    assert.match(morningLine('name',{...mem,sunrise:true},q.done),/^Ember/);
  }
  assert.equal(person.name,'The Golem Seeking a Name');
  assert.equal(storyTitle(taleById.sounder,{}),'Familiar handwriting');
});

test('the same four drawings deteriorate as cases close in any order',()=>{
  assert.equal(lanternMemory(0),'');
  for(const [i,detail] of [/third tooth/,/two teeth/,/ink pools/,/smooth end/].entries())
    assert.match(lanternMemory(i+1),detail);
});

test('neither advice length nor optional letters decide the hearings',()=>{
  const keys=['calls','buoy','spool','before','harms','gap'];
  assert.deepEqual(hearings.map(h=>h.key),keys);
  assert.deepEqual(council.map(c=>c[2]),[1,0,1,0,0,1]);
  let longer=0;
  for (const [stage,[,answers,right,why]] of council.entries()) {
    const hearing=hearings[stage];
    const difference=answers[right].length-answers[1-right].length;
    assert.ok(Math.abs(difference)<=15,hearing.title);
    if(difference>0) longer++;
    const lengths=hearing.evidence.map(e=>e[2].length);
    assert.ok(Math.max(...lengths)-Math.min(...lengths)<=15,hearing.title);
    assert.notEqual(hearingResponse(stage,[]),hearingResponse(stage,hearing.witnesses));
    for (const [key] of hearing.evidence) for (const choice of [0,1])
      assert.equal(adviceResult(stage,key,choice,right,why)===null,key===keys[stage] && choice===right);
  }
  assert.equal(longer,3);
});

test('the creature offers only the questions that can fit in the review',()=>{
  assert.match(reviewOffer(1),/One question/);
  assert.match(reviewOffer(7),/mix 7 /);
  assert.match(reviewOffer(45),/45 questions.*mix 10 /);
});
