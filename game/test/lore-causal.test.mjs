import test from 'node:test';
import assert from 'node:assert/strict';
import {findTrack,unitEntries} from '../../content/course.js';
import {cases} from '../lib/concordance.js';
import {ROSTERS} from '../lib/battle.js';
import {landings} from '../lib/landings.js';
import {keeperFor} from '../lib/keepers.js';
import {taleById} from '../lib/quests.js';
import {conversation,residents} from '../lib/remnants.js';
import {directorateLeaves,keysMargin} from '../lib/keys-watch.js';
import {evidenceAt} from '../lib/record-table.js';
import {recipients,studyTrail} from '../lib/dispatches.js';
import {readFragment} from '../lib/chamber-records.js';

const people=residents.filter(p=>p.island==='causal');
const speak=(id,done,count=0,passed=[])=>conversation(people.find(p=>p.id===id),{count,passed},{voices:{}},[],{done}).join(' ');

test('the first crossing points to the right keeper, rope and night book',()=>{
  const landing=landings.causal;
  assert.match(landing.lines.join(' '),/Maro.*rope.*Reservoir Tender.*night book/);
  assert.ok(landing.topics.flat(2).join(' ').includes(keeperFor('c01-confounding','causal').name));
  assert.equal(people.length,10);
});

test('each of the 35 Keys comparisons has a distinct question and an earned local case',()=>{
  const track=findTrack('causal');
  const ids=track.units.flatMap(u=>unitEntries(track,u).map(l=>l.id));
  const links=recipients('causal');
  assert.equal(ids.length,35);
  assert.equal(new Set(ids.map(keysMargin)).size,35);
  for(const id of ids){
    assert.ok(keysMargin(id)?.length>60,id);
    const {record,person}=links.find(x=>x.record.id===id);
    assert.equal(person.island,'causal');
    const before=studyTrail(record,{});
    assert.equal(before.fragment,null);
    assert.equal(before.next,record.tale.steps[0]);
    const after=studyTrail(record,{game:{battle:{foes:{causal:{monster:4}}}}});
    assert.equal(after.boss,ROSTERS.causal[record.tale.index].name);
    assert.equal(after.link,null);
    assert.equal(after.next,before.next);
  }
  assert.match(keysMargin('c04-counterfactuals'),/Gate Operator/);
  assert.match(keysMargin('c28-hidden-confounding'),/Ferryman/);
});

function leaves(n,g,done={}) {
  const record={id:'causal',districts:cases.causal.clues.map((clue,i)=>({clue:i<g?clue:null})),fragments:Array(n)};
  return Object.fromEntries(directorateLeaves(evidenceAt(record,done)).map(l=>[l.id,l.back]));
}

test('the four Directorate folios depend on the precise source, across all 30 guardian and boss prefixes',()=>{
  for(let n=0;n<=4;n++)for(let g=0;g<=5;g++){
    const index=leaves(n,g);
    assert.equal('keys-relay' in index,g>=2);
    assert.equal('keys-petitions' in index,g>=3);
    assert.equal('keys-ward' in index,g>=4);
    assert.equal('keys-carbon' in index,n>=4);
    if(g>=2)assert.equal(index['keys-relay'].includes('ministerial signature'),n>=2);
    if(n===4)assert.equal(index['keys-carbon'].includes('Use the outlet model'),g>=5);
    assert.doesNotMatch(Object.values(index).join(' '),/patient 41|restored the courier|wet cast|new roll/);
  }
  const order=resolved=>directorateLeaves({order:true,resolved}).find(leaf=>leaf.id==='keys-carbon').front;
  assert.match(order(false),/keeps issuing/);
  assert.match(order(true),/cut the wire/);
  assert.doesNotMatch(order(true),/keeps issuing/);
  const done={'plans/outside':'refused','blanket/return':true,'hands/relay':true};
  const filed=leaves(4,5,done);
  assert.match(filed['keys-relay'],/restored the courier/);
  assert.match(filed['keys-ward'],/patient 41/);
  assert.match(filed['keys-petitions'],/new roll/);
  assert.match(leaves(4,5,{'plans/outside':'pavement'})['keys-petitions'],/wet cast/);
});

test('each chamber joins a separate guardian record and personal account in either order',()=>{
  const refs=['bell/rain','hands/ledger','plans/rule','blanket/boat'];
  ROSTERS.causal.forEach(({id},i)=>{
    const source=refs[i],done={[source]:true},passed=Array(5).fill(false);
    const noEvidence=readFragment(id,{},passed);
    const witness=readFragment(id,done,passed);
    assert.equal(witness.testimony,true);
    assert.notEqual(witness.note,noEvidence.note);
    assert.equal(witness.finding,noEvidence.finding);
    passed[[0,1,2,4][i]]=true;
    const final=readFragment(id,{},passed);
    assert.notEqual(final.finding,noEvidence.finding);
    assert.equal(final.note,noEvidence.note);
    assert.equal(readFragment(id,done,passed).finding,final.finding);
  });
});

test('resident directions follow partial errands without assuming a repair, a guardian or a victory',()=>{
  assert.match(speak('maro',{'bell/rope':true}),/Reservoir Tender/);
  assert.match(speak('courier',{'hands/wax':true}),/Scribe.*harbour/);
  assert.match(speak('scribe',{'hands/ledger':true}),/dispatch sluice/);
  assert.match(speak('engineer',{'plans/chalk':true}),/Clerk/);
  assert.match(speak('village',{'blanket/hem':true}),/Emergency Outlets/);
  assert.match(speak('hospital',{'blanket/boat':true}),/transfer ward/);
  for(const id of ['village','hospital'])assert.doesNotMatch(speak(id,{},4),/send a boat through|Forty-one|exchange letters/);
  assert.doesNotMatch(speak('engineer',{'plans/outside':'refused'},4),/brought the pavement|chalk gives/);
  assert.match(speak('engineer',{'plans/outside':'refused'},4,Array(5).fill(true)),/no water levels/);
  assert.match(speak('operator',{'bell/timeline':true},0,[true]),/Sluice Works/);
  assert.doesNotMatch(speak('operator',{},4,[true]),/Sluice Works/);
  assert.match(speak('ferry',{'blanket/return':true}),/doctors/);
  assert.match(taleById.blanket.steps[1].result,/arrival and one departure/);
});
