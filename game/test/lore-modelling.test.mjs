import test from 'node:test';
import assert from 'node:assert/strict';
import {findTrack,unitEntries} from '../../content/course.js';
import {investigate} from '../lib/concordance.js';
import {residents,conversation} from '../lib/remnants.js';
import {morningLine} from '../lib/first-morning.js';
import {keeperFor,isStation} from '../lib/keepers.js';
import {landings} from '../lib/landings.js';
import {recipients} from '../lib/dispatches.js';
import {comments} from '../lib/quest-voices.js';
import {readFragment} from '../lib/chamber-records.js';
import {taleById} from '../lib/quests.js';
import {ROSTERS} from '../lib/battle.js';
import {territories} from '../lib/territories.js';
import {HYPOTHESES} from '../lib/fieldwork/models.js';

const reef=findTrack('modelling');
const locals=residents.filter(p=>p.island===reef.id);
const story=(bosses=0,passed=0)=>investigate(reef,key=>Number(key.split('/')[1]) < passed ? .8 : 0,bosses,true);
const speak=(id,done={},s=story(),lessons=[])=>conversation(locals.find(p=>p.id===id),s,
  {voices:{[id]:{count:1}}},[],{done},lesson=>lessons.includes(lesson)).join(' ');

test('the crossing leads to the real keeper, eight home desks and three explanations',()=>{
  const offices=unitEntries(reef,reef.units[0]);
  assert.equal(new Set(offices.map(l=>keeperFor(l.id,reef.id).name)).size,8);
  assert.ok(offices.every(l=>!isStation(l.id,reef.id)));
  const intro=landings.modelling.topics.flat(2).join(' ');
  assert.ok(intro.includes(keeperFor('m02-forking-data',reef.id).name));
  assert.equal(HYPOTHESES.length,3);
  assert.match(story().clues[0],/Three explanations/);
});

test('each Reef record goes to a witness with a specific lesson connection or a local station',()=>{
  const records=recipients(reef.id);
  assert.equal(records.length,56);
  assert.equal(locals.length,14);
  for(const {record,person} of records) {
    const {index,id,tale}=record;
    const keeper=keeperFor(id,reef.id);
    assert.ok(keeper.name);
    assert.equal(isStation(id,reef.id),index!==0);
    if(comments[person.id]?.[0]!==id) {
      assert.ok(person.station,id);
      assert.ok(territories.modelling[tale.index].includes(String(index)),id);
    }
    assert.equal(person.index,tale.index,id);
  }
  for(const p of locals) {
    const [lesson,line]=comments[p.id];
    assert.ok(!speak(p.id).includes(line));
    assert.ok(speak(p.id,{},story(),[lesson]).includes(line));
  }
});

test('the four Foundry fragments react independently to a specific guardian and a local repair',()=>{
  for(const [i,index] of [0,1,4,7].entries()) {
    const id=ROSTERS.modelling[i].id;
    const q=['unfinished/fire','cathedral/roof','footprints/trail','children/bed'][i];
    const done={[q]:['ring',true,true,'next'][i]};
    const before=readFragment(id,{},story(4,index).passed);
    const after=readFragment(id,{},story(4,index+1).passed);
    const repaired=readFragment(id,done,story(4,index+1).passed);
    assert.ok(before.finding && after.finding);
    assert.notEqual(before.finding,after.finding);
    assert.equal(before.note,after.note);
    assert.notEqual(after.note,repaired.note);
    assert.equal(after.finding,repaired.finding);
    assert.equal(repaired.testimony,true);
  }
});

test('the stamp explains the abandoned orders while awakening requires the receipt and every guardian',()=>{
  for(let n=0;n<=8;n++) for(let b=0;b<=4;b++) {
    const s=story(b,n);
    const named=speak('name',{'ember/offer':true},s,['m01-golems']);
    assert.match(named,/Ember reporting/);
    assert.ok(named.includes(comments.name[1]));
    assert.equal(named.includes('bell that signs'),n>=3 && !s.complete);
    assert.equal(named.includes('No order came'),s.complete);
    const pearl=speak('pearl',{},s);
    assert.equal(pearl.includes('Mother asked'),s.complete);
    assert.equal(pearl.includes('clasp'),n===8 && b<4);
    assert.doesNotMatch(pearl,/peas|beans|wet cuff/);
  }
  assert.doesNotMatch(story(0,8).clues[7],/signed at midnight|still has the council’s receipt/);
  assert.match(story(4,8).resolution,/order stamp/);
});

test('the kiln, speaking tube and nursery retain both choices after a boss-first visit',()=>{
  const end=story(4,8);
  assert.doesNotMatch(locals.find(p=>p.id==='nurse').first,/Ember/);
  assert.match(speak('name',{'ember/nurse':true},end),/Two beats/);
  assert.doesNotMatch(speak('name',{'ember/nurse':true},end),/Ember reporting/);
  assert.doesNotMatch(speak('mould',{},end),/mark on the lintel/);
  assert.doesNotMatch(taleById.unfinished.change,/thumbprint fired/);
  assert.match(speak('blank',{'unfinished/fire':'ring'},end),/rim still fits/);
  assert.match(speak('blank',{'unfinished/fire':'print'},end),/hasn’t moved/);
  const next={'children/bed':'next'};
  assert.match(speak('pearl',next,end),/beans rattle/);
  assert.match(speak('pearl',{'children/bed':'split'},end),/page each/);
  assert.match(morningLine('pearl',{sunrise:true,voices:{pearl:{count:1}}},next),/open the beans/);
});
