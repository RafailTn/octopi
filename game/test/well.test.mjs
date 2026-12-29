import test from 'node:test';
import assert from 'node:assert/strict';
import { readWell,storeWell,route,operate } from '../lib/well.js';
import { taleById,storyState,solveAction } from '../lib/quests.js';

const start=()=>readWell({});
const move=(w,...actions)=>actions.reduce((w,a)=>operate(w,a),w);
const right=()=>move(start(),'pier','pump','pump','bridge','cross');

test('both water marks, the retractable span and the pier reading control access to the well',()=>{
  let w=start();
  for(const water of [2,1]) {
    assert.equal(w.water,water);
    assert.deepEqual(move(w,'bridge','cross'),w);
    w=operate(w,'pump');
  }
  assert.equal(w.water,0);
  assert.equal(route(w).pump,false);
  w=move(w,'bridge','cross');
  assert.equal(w.across,false);
  w=move(w,'pier','bridge','cross');
  assert.equal(w.bridge,false);
  assert.equal(w.across,false);
  assert.deepEqual(move(w,'bridge','cross'),right());
  assert.equal(right().across,true);
  assert.equal(move(right(),'bridge').bridge,true);
  assert.equal(move(right(),'cross','bridge').bridge,false);
  assert.deepEqual(move(right(),'reset'),start());
  assert.deepEqual(move(right(),'cross','reset'),start());
});

test('legacy drafts survive, flooded saves settle on dry stone, repeated strikes resume independently',()=>{
  const q=storyState({});
  q.depth=6;
  q.drafts['knocking/wreck']=[1];
  assert.deepEqual(readWell(q),{...start(),depth:6,pick:[1]});
  q.well={across:true,water:1,bridge:true,pier:true};
  const safe=readWell(q);
  assert.equal(safe.across,false);
  assert.equal(safe.bridge,false);
  const tapped=operate(move(safe,'pump','bridge','cross'),'strike',1);
  storeWell(q,tapped);
  assert.deepEqual(readWell(JSON.parse(JSON.stringify(q))),tapped);
  assert.deepEqual(tapped.pick,[1,1]);
  assert.deepEqual(move(tapped,'undo').pick,[1]);
  assert.deepEqual(move(tapped,'clear').pick,[]);
  assert.deepEqual(readWell(storyState({})),start());
});

test('contact gates the striker and the original quest validator still owns the outcome',()=>{
  const q=storyState({}), t=taleById.knocking;
  for(const step of t.steps.slice(0,3)) assert.ok(solveAction(q,t,step));
  let w=right();
  for(let n=0;n<=8;n++) {
    w=operate(w,'depth',n);
    assert.equal(route(w).strike,n===6);
  }
  w=operate(w,'depth',6);
  for(const tap of [1,2,1]) w=operate(w,'strike',tap);
  assert.equal(route(w).strike,false);
  assert.equal(route(w).answer,true);
  assert.equal(route(operate(w,'depth',4)).answer,false);
  assert.equal(solveAction(q,t,t.steps[3],w.pick),false);
  w=operate(move(w,'undo'),'strike',0);
  storeWell(q,w);
  assert.ok(solveAction(q,t,t.steps[3],w.pick));
  assert.equal(q.drafts['knocking/wreck'],undefined);
  assert.equal(q.done['knocking/answer'],undefined);
});
