import test from 'node:test';
import assert from 'node:assert/strict';
import {findTrack,unitEntries} from '../../content/course.js';
import {investigate} from '../lib/concordance.js';
import {residents,conversation} from '../lib/remnants.js';
import {morningLine} from '../lib/first-morning.js';
import {keeperFor,isStation} from '../lib/keepers.js';
import {landings} from '../lib/landings.js';
import {fragmentNote,recipients} from '../lib/dispatches.js';
import {comments} from '../lib/quest-voices.js';
import {readFragment} from '../lib/chamber-records.js';
import {solveAction,storyState,taleById} from '../lib/quests.js';
import {residentBuilding} from '../lib/buildings.js';
import {destination} from '../lib/destination.js';
import {ROSTERS} from '../lib/battle.js';
import {territories} from '../lib/territories.js';
import {HYPOTHESES} from '../lib/fieldwork/models.js';

const reef=findTrack('modelling');
const locals=residents.filter(p=>p.island===reef.id);
const story=(bosses=0,passed=0)=>investigate(reef,key=>Number(key.split('/')[1]) < passed ? .8 : 0,bosses,true);
const speak=(id,done={},s=story(),lessons=[])=>conversation(locals.find(p=>p.id===id),s,
  {voices:{[id]:{count:1}}},[],{done},lesson=>lessons.includes(lesson)).join(' ');

test('Reef residents move only after their story and every gate on the way to the exhibit',()=>{
  for(const trail of [false,true]) for(const bed of [false,'next','split']) {
    const done={'footprints/broom':true,'children/forecast':true};
    if(trail)done['footprints/trail']=true;
    if(bed)done['children/bed']=bed;
    for(let passed=0;passed<=8;passed++) {
      const state={game:{quests:{stories:{done}}},checkpoints:{}};
      for(let i=0;i<passed;i++)state.checkpoints['modelling/'+i]={best:.8};
      const expected=[
        ['crier','bellpress',trail && passed>=2],
        ['student','archive',!!bed && passed>=3],
        ['tired','casting',trail && passed>=5],
      ];
      for(const [id,room,moved] of expected)
        assert.equal(residentBuilding(id,state)?.id,moved ? room : undefined,id+' after '+passed+' gates');
      const hosts=locals.map(p=>residentBuilding(p.id,state)?.id).filter(Boolean);
      assert.equal(new Set(hosts).size,6+expected.filter(([, ,moved])=>moved).length);
    }
  }
});

test('a saved trail repair sends the Pilgrim indoors on opening the Vault, in either boss order',()=>{
  const done={'footprints/trail':true,'children/bed':'split'};
  const foe={monster:2};
  const state={game:{quests:{stories:{done}},battle:{foes:{modelling:foe}}},checkpoints:{}};
  for(let i=0;i<5;i++)state.checkpoints['modelling/'+i]={best:1};
  state.checkpoints['modelling/3'].best=.79;
  assert.match(speak('tired',done,story(2,4)),/When the Vault of Many Moulds opens.*Casting Library/);
  assert.match(destination('tired',state),/The Testing Beds · Golem Reef$/);
  assert.match(destination('crier',state),/Bell Press · Orchard of Clay · Golem Reef$/);
  assert.match(destination('student',state),/Weather Archive · The Testing Beds · Golem Reef$/);
  foe.monster=3;
  assert.match(destination('tired',state),/The Testing Beds · Golem Reef$/);
  state.checkpoints['modelling/3'].best=.8;
  for(const n of [2,3,4]) {
    foe.monster=n;
    assert.match(destination('tired',state),/Casting Library · Vault of Many Moulds · Golem Reef$/);
  }
  delete done['footprints/trail'];
  assert.match(destination('tired',state),/Aisle of Wandering Feet · Golem Reef$/);
});

test('new indoor greetings reflect both gardens and the Foundry while keeping field notes',()=>{
  const done={'footprints/trail':true,'children/bed':'split'};
  const inside=(id,s=story(2,5))=>{
    const p=locals.find(p=>p.id===id);
    const lines=conversation({...p,indoors:true},s,{voices:{[id]:{count:1}}},[],{done},()=>true);
    assert.ok(lines.includes(comments[id][1]));
    assert.doesNotMatch(lines.join(' '),/When the Vault of Many Moulds opens/);
    return lines[0];
  };
  assert.match(inside('student'),/peas on the left/);
  done['children/bed']='next';
  assert.match(inside('student'),/sealed the beans.*raining here.*her garden/);
  assert.match(inside('crier'),/same village/);
  assert.match(inside('crier',story(4,8)),/nothing to announce/);
  assert.match(inside('tired'),/ear to the clay/);
  assert.match(inside('tired',story(4,8)),/tea was still warm/);
});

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

test('Reef boss and Journal clues follow each errand without asking for the same items twice',()=>{
  const record={id:reef.id,fragments:ROSTERS.modelling,districts:reef.units.map(()=>({}))};
  for(const [id,opening,steps] of [
    ['unfinished',/Offer a lump of clay/,[/Mould Maker/,/forecast kiln/,/Blank chose/]],
    ['cathedral',/Ask for the dry loads/,[/Fern Custodian/,/Frog Pond Attendant/,/Mushroom Shepherd/,/roof braces/,/repaired roof/]],
    ['children',/Ask the Gardener/,[/Perfect Student/,/Little Pearl/,/fresh planting record/]],
  ]) {
    const t=taleById[id],boss=ROSTERS.modelling[t.index].id;
    for(const choice of [0,1]) {
      const q=storyState({});
      const initial=readFragment(boss);
      assert.match(initial.note,opening);
      for(const [i,s] of t.steps.entries()) {
        assert.ok(solveAction(q,t,s,s.choices?.[choice][0]??s.order));
        const clue=readFragment(boss,q.done);
        assert.deepEqual(fragmentNote(record,t.index,q.done),clue);
        assert.equal(clue.record,initial.record);
        assert.equal(clue.finding,initial.finding);
        assert.doesNotMatch(clue.note,opening);
        assert.match(clue.note,steps[i]);
      }
    }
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
