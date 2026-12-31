import test from 'node:test';
import assert from 'node:assert/strict';
import { conversation, residentLines, residents } from '../lib/remnants.js';
import { morningLine } from '../lib/first-morning.js';
import { beatKey, solveAction, storyState, taleById, tales } from '../lib/quests.js';
import { dispatchHandoff } from '../lib/crossings.js';
import { devices } from '../lib/quest-devices.js';
import { drawAftermath } from '../lib/quest-traces.js';
import { directorateLeaves } from '../lib/keys-watch.js';

const person=id=>residents.find(p=>p.id===id);
const memory=(id,count=1)=>({voices:{[id]:{count}}});
const dawn=(id,done)=>morningLine(id,{...memory(id),sunrise:true},done);
const talk=(id,done={},bosses=0,count=1)=>conversation(person(id),{count:bosses},memory(id,count),[],{done}).join(' ');
const filed=branch=>Object.fromEntries(tales.flatMap(t=>t.steps.map(s=>[beatKey(t,s),s.choices?.[branch][0] || true])));

test('all 48 residents keep an introduction or a live reply, with the remaining lines available as topics',()=>{
  assert.equal(residents.length,48);
  for(const p of residents) for(const count of [0,1,2]) for(const done of [{},filed(0),filed(1)]) {
    const args=[p,{count:4,passed:Array(10).fill(true),complete:true},memory(p.id,count),[],{done},()=>true];
    const before=structuredClone(args.slice(2,5));
    const {story,topics}=residentLines(...args);
    assert.ok(story.length && story.length<=(count ? 1 : 2),p.id);
    assert.equal(new Set(topics.map(t=>t.label)).size,topics.length,p.id);
    assert.ok(topics.every(t=>t.label && t.lines.length),p.id);
    const all=[...story,...topics.flatMap(t=>t.lines)];
    assert.ok(all.every(line=>typeof line==='string' && line.length),p.id);
    assert.deepEqual(all.sort(),conversation(...args).sort(),p.id);
    assert.deepEqual(args.slice(2,5),before);
  }
});

test('Orra’s referral has a reply, and the blue envelope never needs delivering twice',()=>{
  assert.match(talk('orra',{},0,0),/Framed it.*lucky/);
  assert.match(talk('net',{'voyage/chart':true}),/tarpaulin/);
  assert.doesNotMatch(talk('net',{'voyage/chart':true}),/two keels|Seventeen/);
  assert.match(talk('net',{},2),/when I hauled it up/);
  const done={'envelope/take':true,'envelope/open':true};
  assert.match(talk('post',done),/receipt/);
  assert.doesNotMatch(talk('post',done),/Delivered|Mind the stamp/);
  done['envelope/reply']=true;
  for(const count of [0,1,2]) assert.doesNotMatch(talk('post',done,0,count),/Could you take|Mind the stamp/);
  assert.match(dawn('passenger',{'sounder/key':'admit'}),/you signed/);
});

test('the court slip stays separate from the letter and the signed receipt throughout the round',()=>{
  const q=storyState({}), t=taleById.envelope;
  const [take,open,reply]=t.steps;
  assert.match(dispatchHandoff(q.done),/blue envelope.*in his bag/);
  assert.ok(solveAction(q,t,take));
  assert.match(dispatchHandoff(q.done),/separate pocket.*blue envelope/);
  assert.ok(solveAction(q,t,open));
  assert.match(open.result,/her copy.*hands you the signed receipt/);
  assert.match(dispatchHandoff(q.done),/Keeper’s sill.*signed receipt/);
  assert.match(talk('window',q.done),/blue envelope on the sill/);
  assert.ok(solveAction(q,t,reply));
  assert.match(dispatchHandoff(q.done),/receipt in his own book/);
});

test('the Academy keeps memory separate from a new choice and each repair has its own props',()=>{
  assert.match(talk('brother1',{},2),/Was I alone/);
  assert.doesNotMatch(talk('brother1',{},2),/cut the pear|remember sharing/);
  assert.match(talk('brother1',{'brothers/stone':'shared'},2),/This time I cut the pear in three/);
  assert.match(devices['brothers/stone'].impressions[1],/remembers/);
  assert.match(devices['mountain/traverse'].start,/survey mark.*same shore/);
  const colour={'colour/light':true};
  assert.doesNotMatch(talk('choir',colour),/on the ferry/);
  assert.doesNotMatch(talk('astronomer',colour),/if the moon blinks/);
  assert.match(dawn('choir',colour),/frame sang/);
  assert.match(devices['envelope/open'].prompt,/fixed glass/);
  assert.match(dawn('pockets',{'window/pane':true}),/chart key/);
  assert.match(talk('window',{'window/rubbing':true},4),/empty frame/);
});

test('the Pilgrim can move before the trail is repaired and Pearl owns the blank log',()=>{
  const moved=conversation({...person('tired'),moved:true},{count:3},memory('tired'),[],{done:{}}).join(' ');
  assert.match(moved,/Another clearing/);
  assert.doesNotMatch(moved,/My heel doesn’t fit/);
  const done={'children/forecast':true};
  assert.match(talk('student',done),/Little Pearl has a clean page at the nursery/);
  assert.doesNotMatch(talk('student',done),/what tomorrow smells like/);
  done['children/bed']='split';
  assert.match(talk('student',done),/what tomorrow smells like/);
  assert.match(talk('pearl',done),/page each/);
  assert.match(dawn('pearl',done),/left bed.*Nothing on the right/);
  const shoots=[];
  const g={save(){},restore(){},translate(){},scale(){},beginPath(){},stroke(){},moveTo(){},fillRect(){},
    lineTo(x,y){if(y===-21)shoots.push(x);}};
  drawAftermath(g,'children',false,0,0,32,1,0,done);
  assert.ok(shoots.length && shoots.every(x=>x<15));
  assert.match(dawn('garden',{'children/bed':'next'}),/sealed packet/);
  assert.match(taleById.ember.steps.at(-1).result,/Say it again.*already running.*thumbprint/);
});

test('the Scribe restores the receipt only after the relay, and the hospital records two crossings for one stay',()=>{
  const done={'hands/ledger':true};
  assert.match(talk('scribe',done,2),/register bare/);
  assert.doesNotMatch(talk('scribe',done,2),/untidiness/);
  done['hands/relay']=true;
  for(const count of [0,1,2]) {
    const text=talk('scribe',done,2,count);
    assert.match(text,/untidiness/);
    assert.doesNotMatch(text,/register bare|you’ll find two/);
  }
  assert.doesNotMatch(talk('village',{'blanket/boat':true},4),/Forty-one came home/);
  const reply=dawn('hospital',{'blanket/return':true});
  assert.match(reply,/One arrival. One departure.*One breakfast/);
  const [ward]=directorateLeaves({ward:true,returned:true});
  assert.match(ward.back,/crossing slips for patient 41/);
  assert.doesNotMatch([reply,ward.back,devices['blanket/return'].finish,taleById.blanket.steps.at(-1).prompt].join(' '),/visits/);
});

test('the Operator and Sounder repeat the promise and put the key safely above the water',()=>{
  const choice=taleById.sounder.steps.at(-1);
  assert.match(devices['sounder/key'].start,/on the table/);
  assert.match(choice.choices.find(([id])=>id==='listen')[2],/repeat the words.*hang the key/);
  assert.match(dawn('operator',{'sounder/key':'listen'}),/hung the key/);
});
