import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { allLessons,tracks,unitEntries } from '../../content/course.js';
import { cases,investigation } from '../../content/investigations.js';
import { configure,loadLesson } from '../../app/runtime/lessons.js';
import { GRADED,solve,grade,wrongResponse,stepKey,val } from '../../app/runtime/steps.js';
import { residents,conversation } from '../lib/remnants.js';
import { campaign,investigate,localTrack } from '../lib/concordance.js';
import { ROSTERS } from '../lib/battle.js';
import { islandInput } from '../lib/world-data.js';
import { generate,blockedFn,distances,around,settleResidents,encounterSpot,spaced,dueOrder,roomAt } from '../lib/worldgen.js';
import { present,fieldCase } from '../lib/records.js';
import { commission } from '../lib/commissions.js';

test('both routes assemble the same four cases, even after another lap',()=>{
  for(const t of tracks) {
    const view=(n,passed)=>investigate(t,()=>passed?0.8:0,n,true);
    assert.equal(view(4,false).complete,false);
    assert.equal(view(0,true).complete,false);
    assert.equal(view(4,true).complete,true);
    assert.deepEqual(view(4,true),view(9,true));
    assert.equal(view(2,false).fragments.length,2);
    assert.equal(view(0,false).clues.length,t.units.length);
    assert.ok(localTrack(t).units.every(u=>u.title && !/chapter|unit |ch\./i.test(u.title)));
  }
});
test('48 optional voices and permanent changes',()=>{
  assert.equal(new Set(residents.map(p=>p.id)).size,48);
  for(const [i,t] of tracks.entries()) {
    const people=residents.filter(p=>p.island===t.id);
    assert.equal(people.length,[9,15,14,10][i]);
    for(const boss of ROSTERS[t.id]) assert.ok(people.some(p=>p.boss===boss.id));
    for(const p of people){
      const memory={voices:{}};
      const first=conversation(p,{count:0},memory,[]);
      assert.equal(first[0],p.first);
      memory.voices[p.id]={lines:first,count:1};
      assert.ok(conversation(p,{count:4},memory,[]).includes(p.changed));
    }
  }
});
for (const track of tracks) test(track.id+' clear approaches with gates, residents, zero, sparse and heavy reviews',()=>{
  const map=generate(...islandInput(track,{tracks,unitEntries,cases}));
  const locals=settleResidents(map,residents,null);
  assert.deepEqual(locals,settleResidents(map,residents,null));
  const saved=locals[0];
  const shifted=settleResidents(map,residents,saved);
  assert.ok(!shifted.some(p=>p.x===saved.x && p.y===saved.y));
  assert.deepEqual(shifted,settleResidents(map,residents,null,0,()=>true,[saved.y*map.width+saved.x]));
  for(let last=0;last<track.units.length;last++){
    const gates=map.districts.filter(d=>d.unit>last).flatMap(d=>d.gate.map(g=>({...g,kind:'gate'})));
    const actors=[...gates,...settleResidents(map,residents,null,4,i=>i<=last)];
    if(track.id==='modelling') assert.equal(actors.find(p=>p.id==='tired').moved,last>=4);
    const keepers=map.objects.filter(o=>o.kind==='keeper' && o.unit<=last);
    const order=dueOrder(keepers,actors);
    assert.equal(new Set(order.slice(0,last+1).map(k=>k.unit)).size,last+1);
    const check=()=>{
      const blocked=blockedFn(map,actors), d=distances(map,blocked,[map.spawn]);
      for(const o of [...map.objects,...map.props.filter(p=>p.buildingId),...actors.filter(a=>a.kind!=='gate')]){
        const reachable=around(o.x,o.y).some(p=>d[p.y*map.width+p.x]>=0);
        const unit=roomAt(map,o.x,o.y)?.unit ?? -1;
        assert.equal(reachable,unit<=last,track.id+' '+last+' '+o.kind+' '+o.id);
      }
    };
    check();
    const seen=new Set();
    for(const k of order) {
      if(seen.has(k.id)) continue;
      const spot=encounterSpot(map,k,actors,null,true);
      if(!spot) continue;
      assert.equal(roomAt(map,spot.x,spot.y),roomAt(map,k.x,k.y));
      assert.ok(spaced(spot.x,spot.y,actors.filter(a=>a.kind!=='gate')));
      actors.push({...spot,kind:'creature',unit:k.unit,id:k.id});
      seen.add(k.id);
      if(seen.size===1)check();
      if(seen.size===5)break;
    }
    assert.ok(seen.size>0);
    check();
  }
});
test('all commissions and mixed prompts retain step identity and grading',async()=>{
  configure({fetchJson:async path=>JSON.parse(await readFile(new URL('../../content/'+path,import.meta.url)))});
  const titles=new Set();
  let total=0,questions=0,widgets=0,visiting=0;
  for(const meta of allLessons()){
    const {lesson,ctx}=await loadLesson(meta.track,meta.id);
    const played=present(lesson), review=present(lesson,meta.track,true);
    assert.deepEqual(played.sources,lesson.sources);
    total+=lesson.steps.length;
    questions+=lesson.steps.filter(s=>GRADED.has(s.kind)).length;
    widgets+=lesson.steps.filter(s=>s.widget).length;
    assert.notEqual(played.title,lesson.title);
    titles.add(played.title);
    assert.ok(commission(meta.id).outcome,meta.id);
    assert.notEqual(val(played.steps[0].body,ctx),val(lesson.steps[0].body,ctx),meta.id);
    assert.notEqual(val(played.steps[1].body,ctx),val(lesson.steps[1].body,ctx),meta.id);
    for(const t of tracks.filter(t=>t.units.some(u=>u.lessons.some(l=>l.ref===meta.id)))) {
      const linked=present(lesson,t.id);
      visiting++;
      assert.deepEqual(linked.sources,lesson.sources);
      for(const [i,s] of linked.steps.entries()){
        const original=lesson.steps[i];
        assert.equal(stepKey(s,i),stepKey(original,i));
        assert.equal(s.answer,original.answer);
        assert.equal(s.check,original.check);
        assert.equal(Boolean(s.widget),Boolean(original.widget));
        if(GRADED.has(s.kind))for(const response of [solve(original,ctx),wrongResponse(original,ctx)]){
          if(response==null)continue;
          const expected=grade(original,ctx,response), actual=grade(s,ctx,response);
          assert.equal(actual.ok,expected.ok);
          assert.equal(actual.misconception,expected.misconception);
        }
      }
      assert.equal(linked.id,meta.id);
      assert.equal(linked.steps.length,lesson.steps.length);
      assert.notEqual(linked.question,played.question);
    }
    for(const [index,step] of lesson.steps.entries()){
      const other=played.steps[index];
      assert.equal(stepKey(other,index),stepKey(step,index));
      assert.equal(review.steps[index].title,'');
      assert.equal(other.answer,step.answer);
      assert.equal(other.check,step.check);
      // Keep the explicit bibliographic citation in the synthetic platform study.
      const copy=(val(other.body,ctx)||'').replace("Molak's chapter 11","Molak");
      assert.doesNotMatch(copy,/\b(?:lessons?|chapters?|(?:modelling|causal|foundations) track)\b/i);
      if(!GRADED.has(step.kind))continue;
      for(const response of [solve(step,ctx),wrongResponse(step,ctx)]) {
        if(response==null) continue;
        const expected=grade(step,ctx,response);
        for(const candidate of [other,review.steps[index]]){
          const got=grade(candidate,ctx,response);
          assert.equal(got.ok,expected.ok,meta.id);
          assert.equal(got.misconception,expected.misconception);
        }
      }
    }
    if(meta.id==='f02-conditional'){
      assert.match(val(played.steps[2].body,ctx),/18.*49/s);
      assert.equal(played.steps[2].widget(ctx).params.groups[0].label,'corrupt, flagged');
    }
  }
  assert.equal(titles.size,140);
  assert.deepEqual({total,questions,widgets,visiting},{total:1932,questions:792,widgets:506,visiting:11});
});

test('the letter, expedition and name can be revisited independently of the council',()=>{
  const memory={voices:{}};
  const talk=id=>{
    const v=memory.voices[id]||{count:0,lines:[]};
    const lines=conversation(residents.find(r=>r.id===id),{count:0},memory,[]);
    memory.voices[id]={count:v.count+1,lines:v.lines.concat(lines)};
    return lines.join(' ');
  };
  talk('window');talk('post');
  assert.match(talk('window'),/blue envelope/);
  assert.match(talk('post'),/Delivered/);
  talk('name');talk('nurse');
  assert.match(talk('name'),/Ember/);
  for(const id of ['orra','ferry','tender','neris']) assert.match(talk(id),/Thimble/);
  memory.council=1;
  assert.ok(talk('operator').endsWith('You told me I was doing the right thing. Was I?'));
});

test('all 24 island orders preserve the same evidence and require no conversations',()=>{
  function* orders(left){
    if(!left.length) yield [];
    for(const id of left)for(const rest of orders(left.filter(x=>x!==id))) yield [id,...rest];
  }
  let end;
  for(const order of orders(tracks.map(t=>t.id))){
    const foes=Object.fromEntries(order.map(id=>[id,{monster:0}]));
    const done=new Set(),game={battle:{foes}};
    for(const id of order) {
      foes[id].monster=4;
      const view=()=>campaign(game,key=>done.has(key.split('/')[0]) ? 0.8 : 0);
      assert.equal(view().filter(c=>c.complete).length,done.size);
      done.add(id);
      const after=view();
      assert.equal(after.filter(c=>c.complete).length,done.size);
      if(done.size===4) { end ||= after; assert.deepEqual(after,end); }
    }
  }
});

test('local investigation data and grading survive follow-up versions',()=>{
  for(const id of Object.keys(cases)) for(let run=0;run<12;run++){
    const source=investigation(id,run), local=fieldCase(source,id);
    assert.notEqual(source.steps[0].body,local.steps[0].body,id);
    for(const [i,s] of source.steps.entries()){
      const {body,title,...rest}=local.steps[i];
      const {body:original,title:heading,...canonical}=s;
      assert.deepEqual(rest,canonical);
      assert.deepEqual(body.match(/\d+(?:\.\d+)?/g),original.match(/\d+(?:\.\d+)?/g));
    }
  }
});
