import test from 'node:test';
import assert from 'node:assert/strict';
import {tracks,unitKey} from '../../content/course.js';
import {recipients,studyTrail,firstLead} from '../lib/dispatches.js';
import {campaignEvidence} from '../lib/campaign-evidence.js';
import {destination} from '../lib/destination.js';
import {tales,beatKey} from '../lib/quests.js';
import {marginFor,wardOffer,crossingLine} from '../lib/crossings.js';
import {conversation,residents} from '../lib/remnants.js';
import {morningLine} from '../lib/first-morning.js';

test('each of 25 pending finals gives the actual next step and withholds its discovery',()=>{
  let count=0;
  for(const t of tracks) {
    const state={game:{finals:{},battle:{foes:{[t.id]:{monster:4}}}},lessons:{},checkpoints:{}};
    for (const [i] of t.units.entries()) {
      const key=unitKey(t,i);
      state.game.finals[key]={right:8,total:10};
      const waiting=campaignEvidence(state).islands.find(c=>c.id===t.id);
      assert.match(waiting.lead,/Finish every local commission/);
      assert.equal(waiting.districts[i].clue,null);
      for (const {id} of t.units[i].lessons) if (id) state.lessons[id]={done:true};
      const e=campaignEvidence(state);
      const c=e.islands.find(c=>c.id===t.id);
      assert.match(c.lead,/checkpoint is on file/);
      assert.ok(c.lead.includes(c.districts[i].name));
      assert.equal(c.districts[i].clue,null);
      assert.equal(c.complete,false);
      if(t.id==='foundations') assert.equal(e.pilot.lead,c.lead);
      delete state.game.finals[key];
      state.checkpoints[key]={best:.8};
      assert.ok(campaignEvidence(state).islands[0].districts[i].clue);
      count++;
    }
  }
  assert.equal(count,25);
});

test('each completed comparison can point to an actionable lead, then reflect its own recovered fragment',()=>{
  let count=0;
  for (const t of tracks) for(const {record,person} of recipients(t.id)){
    const tale=record.tale;
    const done={};
    const foe={monster:tale.index};
    const state={game:{battle:{foes:{[t.id]:foe}},quests:{stories:{done}}}};
    assert.ok(firstLead(record),record.id);
    for(const s of tale.steps){
      const trail=studyTrail(record,state);
      assert.equal(trail.person.id,person.id);
      assert.equal(trail.next,s);
      assert.equal(trail.fragment,null);
      assert.equal(trail.link,null);
      assert.ok(!trail.decision);
      done[beatKey(tale,s)]=s.choices?.at(-1)[0]??true;
    }
    foe.monster++;
    const after=studyTrail(record,state);
    assert.ok(after.fragment && after.boss && after.reading,record.id);
    assert.equal(after.next,undefined);
    if(tale.steps.at(-1).choices)assert.equal(after.decision,tale.steps.at(-1).choices.at(-1)[2]);
    count++;
  }
  assert.equal(count,143);
});

test('directions respect parent gates and the moving Pilgrim',()=>{
  const state={checkpoints:{},game:{battle:{foes:{modelling:{monster:3}}}}};
  assert.match(destination('window',state),/Frost Observatory.*First pass.*Crossing Beams/);
  assert.match(destination('tired',state),/The Testing Beds.*First pass/);
  for(let n=0;n<4;n++)state.checkpoints['modelling/'+n]={best:.8};
  assert.match(destination('tired',state),/Aisle of Wandering Feet/);
  assert.doesNotMatch(destination('tired',state),/First pass/);
  for(const tale of tales)for(const step of tale.steps)
    assert.doesNotMatch(destination(step.at,state),/undefined|null/);
});

test('cross-island margins require both accounts in either order',()=>{
  for(const [id,a,b,person] of [
    ['envelope','envelope/reply','window/pane','post'],
    ['thimble','thimble/file','voyage/pins','orra'],
    ['sounder','sounder/key','brothers/stone','operator']
  ]) {
    for(const key of [a,b]) {
      const q={done:{[key]:true}};
      assert.equal(marginFor(id,q),null);
      assert.equal(crossingLine(person,q),null);
    }
    const q={done:{[a]:true,[b]:true}};
    assert.ok(marginFor(id,q));
    assert.ok(crossingLine(person,q));
  }
  const q={done:{}};
  assert.equal(wardOffer(q,'village'),false);
  q.done['ember/offer']=true;
  assert.equal(wardOffer(q,'village'),true);
  assert.equal(marginFor('ember',q),null);
  q.wardReply=true;
  assert.equal(wardOffer(q,'village'),false);
  assert.doesNotMatch(marginFor('ember',q),/41/);
  q.done['blanket/return']=true;
  assert.match(marginFor('ember',q),/41/);
});

test('a late signature does not summon the player to a hearing already over',()=>{
  const memory={sunrise:true,council:6,voices:{window:{count:1}}};
  const operator=residents.find(r=>r.id==='operator');
  const done={'sounder/key':'admit','envelope/reply':true};
  const lines=conversation(operator,{count:4,passed:Array(5).fill(true)},memory,[],{done}).join(' ');
  assert.match(lines,/two marks/);
  assert.doesNotMatch(lines,/Will you stand/);
  assert.match(morningLine('window',memory,done),/Postman/);
});

test('all six hearings can use a separate two-source note, including after the pages turn back',async()=>{
  const {hearingMargin,marginText}=await import('../lib/crossings.js');
  const checkpoints={},foes={};
  for(const t of tracks){
    foes[t.id]={monster:4};
    t.units.forEach((u,i)=>checkpoints[unitKey(t,i)]={best:.8});
  }
  const {comparisons}=campaignEvidence({game:{battle:{foes}},checkpoints});
  const titles=new Set();
  for(let stage=0;stage<6;stage++){
    assert.equal(hearingMargin(stage,comparisons),null);
    for(const row of comparisons){
      const key='marks/'+row.id;
      const marks={ [key]:{left:1,right:0} };
      assert.equal(hearingMargin(stage,comparisons,marks),null);
      marks[key].right=1;
      const note=hearingMargin(stage,comparisons,marks);
      if(!note)continue;
      assert.equal(note.text,marginText(row.id));
      assert.equal(note.title,row.title);
      assert.equal(hearingMargin(stage,[],marks),null);
      assert.deepEqual(hearingMargin(stage,comparisons,{[key]:{matched:true,left:0,right:0}}),note);
      titles.add(note.title);
    }
  }
  assert.equal(titles.size,6);
});
