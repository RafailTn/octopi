import test from 'node:test';
import assert from 'node:assert/strict';
import { applyTool, readBench } from '../lib/salt-workbench.js';
import { residents, conversation } from '../lib/remnants.js';
import { solveAction, storyState, taleById, readySteps } from '../lib/quests.js';

const t=taleById.boots;
const [cloth,glass,clean,appeal]=t.steps;
const tell=(id,{count=0,passed=false,done={},lessons=[],stance}={})=>
  conversation(residents.find(p=>p.id===id),{count,passed:[passed]},{voices:{}},[],
    {done},id=>lessons.includes(id),{stance}).join(' ');

test('the salt workbench recovers old sequences only through the last safe action',()=>{
  for(const [draft,used] of [[undefined,[]],[{},[]],[[0,2,1],[]],[[2,1,0],[2]],[[2,0],[2,0]],
    [[2,0,1],[2,0,1]],[{used:[2,0],overlay:true},[2,0]]]){
    assert.deepEqual(readBench(draft,clean),{used,overlay:false});
  }
  const aligned={used:[2,0,1],overlay:true};
  const copy=readBench(aligned,clean);
  assert.deepEqual(copy,aligned);
  copy.used.pop();
  assert.equal(aligned.used.length,3);
});

test('bad tool choices cause no damage, and a valid comparison preserves the original verdict',()=>{
  const q=storyState({});
  assert.equal(solveAction(q,t,clean,clean.order,0),false);
  assert.ok(solveAction(q,t,cloth,null,0));
  assert.ok(solveAction(q,t,glass,null,0));
  const bench=readBench(null,clean);
  for(const i of [2,0,1]){
    for(const wrong of [0,1,2].filter(j=>j!==i)){
      const before=structuredClone(bench);
      assert.ok(applyTool(bench,clean,wrong));
      assert.deepEqual(bench,before);
    }
    assert.equal(applyTool(bench,clean,i),'');
  }
  q.drafts['boots/clean']={...bench,overlay:true};
  assert.ok(solveAction(q,t,clean,bench.used,0));
  assert.deepEqual(q.drafts,{});
  assert.deepEqual(readySteps(q,t,0),[appeal]);
  assert.ok(solveAction(q,t,appeal,null,0));
  assert.equal(solveAction(q,t,appeal,null,0),false);
  assert.deepEqual(Object.keys(q.done),['boots/cloth','boots/glass','boots/clean','boots/appeal']);
});

test('Sella recognises only a written amendment, keeps a pre-pass route and responds to the appeal',()=>{
  for(const opts of [{},{count:2,stance:'question'},{count:1,passed:true,stance:'question'},
    {count:2,passed:true,stance:'invalid'},{count:2,passed:true}]){
    const text=tell('sella',opts);
    assert.match(text,/stand witness/);
    assert.doesNotMatch(text,/correction|stepped down|maker|awl/);
  }
  for(const stance of ['endorse','question','defer'])
    assert.match(tell('sella',{count:2,passed:true,stance}),/correction in a book/);
  const done={'boots/cloth':true};
  assert.match(tell('bottle',{done}),/For Sella/);
  done['boots/glass']=true;
  assert.match(tell('sella',{done}),/customs stones/);
  assert.match(tell('bottle',{done}),/single inspection/);
  done['boots/clean']=true;
  assert.match(tell('sella',{done}),/little holes/);
  done['boots/appeal']=true;
  assert.match(tell('sella',{done}),/awning/);
  assert.doesNotMatch(tell('sella',{done}),/stepped down/);
  assert.match(tell('sella',{done,count:3}),/stepped down/);
});

test('completed Court work earns specific witness comments, without assigning blame',()=>{
  for(const [id,lesson,phrase] of [
    ['net','f06-sampling-variation',/never touch the deep water/],
    ['widow','f07-clt',/dot standing for an average/],
    ['sella','f08-pvalue',/Unusual isn’t a verdict/]
  ]){
    assert.doesNotMatch(tell(id),phrase);
    assert.match(tell(id,{lessons:[lesson]}),phrase);
  }
});
