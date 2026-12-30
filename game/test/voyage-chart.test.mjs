import test from 'node:test';
import assert from 'node:assert/strict';
import {course,evidenceHint,readChart} from '../lib/voyage-chart.js';
import {taleById,storyState,solveAction} from '../lib/quests.js';

const story=taleById.voyage;
const step=story.steps.find(s=>s.id==='pins');
const key='voyage/pins';

test('route stops at the first fouled sounding in sailing order',()=>{
  for(let a=0;a<3;a++) for(let b=0;b<3;b++) {
    const {hit,points}=course([a,b]);
    assert.equal(hit,a!==2?0:b!==0?1:-1);
    assert.deepEqual(points[1],[168,40+50*a]);
    assert.deepEqual(points[2],[372,40+50*b]);
  }
  for(const partial of [[0],[null,0],[2,3],[2,'0'],[],null]) assert.equal(course(partial),null);
});

test('one passage cannot furnish two independent records',()=>{
  assert.equal(step.pieces[1],'Sailing handbook page');
  assert.match(evidenceHint([0,2,3],{},step),/pins are right.*share a source/);
  assert.match(evidenceHint([1,2,3],{},step),/seal/);
  assert.match(evidenceHint([0,2,3],{},step),/lamp/);
  assert.match(evidenceHint([0,2],{linked:true},step),/timber/);
  assert.equal(evidenceHint([3,0,2],{linked:true},step),'');
});

test('legacy pins, lowered lamp and unfinished course survive save and resume',()=>{
  const q=storyState({});
  q.drafts[key]=[3,0];
  const {pins,chart}=readChart(q,step);
  assert.deepEqual(pins,[3,0]);
  assert.equal(chart.plot,false);
  q.drafts[key]=[...pins,2];
  q.skiff={record:1,lit:false,linked:true,plot:true,bearings:[2,null]};
  const restored=readChart(JSON.parse(JSON.stringify(q)),step);
  assert.deepEqual(restored.chart,q.skiff);
  assert.deepEqual(restored.pins,[3,0,2]);
  assert.equal(course(restored.chart.bearings),null);
  q.drafts[key]=[0,2,2];
  assert.equal(readChart(q,step).chart.plot,false);
});

test('replaying the model cannot disturb a completed voyage or its shortcut',()=>{
  const q=storyState({});
  for(const action of story.steps) assert.equal(solveAction(q,story,action,action.order),true);
  const old=JSON.stringify(q);
  const {chart,pins}=readChart(q,step);
  assert.equal(chart.plot,true);
  pins.pop();
  chart.bearings[0]=1;
  assert.equal(JSON.stringify(q),old);
  assert.deepEqual(step.order,[0,2,3]);
});
