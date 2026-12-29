import test from 'node:test';
import assert from 'node:assert/strict';
import { saltLessons, netSheet, replay } from '../lib/salt-evidence.js';
import { campaignEvidence } from '../lib/campaign-evidence.js';
import { castNet } from '../lib/fieldwork/models.js';
import { loadLesson } from '../../app/runtime/lessons.js';
import sim from '../../app/widgets/sim.js';

test('Saltstone can follow an old pilot, a witness, field riddles or any subset of the new lessons',()=>{
  const keys=['cloth','glass','clean','appeal'];
  for(const count of [0,1,2,3,4,7]) for(const pass of [false,true]) for(let mask=0;mask<8;mask++)
    for(let n=0;n<=4;n++) {
      const lessons=Object.fromEntries(saltLessons.map((id,i)=>[id,{done:!!(mask&(1<<i)),step:3}]));
      const done=Object.fromEntries(keys.slice(0,n).map(id=>['boots/'+id,true]));
      const save={lessons,checkpoints:{'foundations/0':{best:pass?.8:.79}},game:{
        journal:{seen:{foundations:['strand']}},battle:{foes:{foundations:{monster:count}}},
        quests:{stories:{done},harbour:{pin:'index',stance:'question',deskSeen:true}}}};
      const before=structuredClone(save);
      const {pilot,salt}=campaignEvidence(save);
      assert.deepEqual(save,before);
      assert.equal(!!salt,!!(mask || n || count>=3 || (count===2 && pass)));
      assert.equal(!!salt?.stamp,count>=3);
      assert.deepEqual(salt?.lessons??[],saltLessons.filter(id=>lessons[id].done));
      assert.equal(salt?.stage??null,keys[n-1]??null);
      assert.equal(!!salt?.lead,count===2 && pass);
      if(!pass && count===0) assert.match(pilot.lead,/Broken Beacon/);
      if(n<4) assert.doesNotMatch(salt?.witness||'',/husband made/);
    }
});

test('the net sheet reproduces every rig and cast in the last field run',()=>{
  for(const run of [0,2,11]) for(const [i,[how,n]] of [['stage',20],['stage',200],['lot',20],['lot',200]].entries()) {
    const sheet=netSheet(run,how,n);
    assert.deepEqual(sheet.casts,Array.from({length:5},(_,j)=>castNet('two-nets#'+run+'#'+i+'#'+j,how,n)));
    assert.equal(sheet.mean,how==='stage'?.7:sheet.target);
    if(n===200) assert.ok(sheet.sd<netSheet(run,how,20).sd);
  }
  assert.deepEqual(netSheet(null,'lot',20),netSheet(0,'lot',20));
});

test('both bell faces and the observed tail reproduce the original lesson widgets',async()=>{
  const {ctx}=await loadLesson('foundations',saltLessons[1]);
  for(const size of [1,30]) {
    const parent='skewed (exponential)',controls={size,parent};
    const params=ctx.meansWidget(parent,size).params;
    const values=replay(params,controls,1000);
    const actual=sim.derive(params,{...controls,n:1000});
    assert.equal(values.at(-1),actual.last);
    assert.equal(values.reduce((a,b)=>a+b)/1000,actual.mean);
  }
  const {ctx:c,lesson}=await loadLesson('foundations',saltLessons[2]);
  const params=lesson.steps.find(step=>step.kind==='explore').widget(c).params;
  const values=replay(params,{},2000);
  const target=sim.derive(params,{n:2000});
  assert.equal(values.filter(v=>v>=c.observed).length,target.tailCount);
  assert.equal(values.at(-1),target.last);
  assert.ok(values.every(x=>x>=params.x[0] && x<=params.x[1]));
});
