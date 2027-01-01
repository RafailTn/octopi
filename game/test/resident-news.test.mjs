import test from 'node:test';
import assert from 'node:assert/strict';
import { tracks } from '../../content/course.js';
import { investigate } from '../lib/concordance.js';
import { crossingLine } from '../lib/crossings.js';
import { residents } from '../lib/remnants.js';
import { conversationFor, unreadConversations, victoryNotice } from '../lib/resident-news.js';

function voyage(id,met=[]) {
  const track=tracks.find(t=>t.id===id);
  const voices=Object.fromEntries(met.map(who=>[who,{count:1,lines:[]}]));
  const foe={monster:0}, ledger={done:{}};
  const state={game:{battle:{foes:{[id]:foe}},memories:{voices},quests:{stories:ledger}},
    lessons:{},checkpoints:Object.fromEntries(track.units.map((_,i)=>[id+'/'+i,{best:1}]))};
  const story=()=>investigate(track,key=>state.checkpoints[key]?.best,foe.monster,true);
  const news=()=>unreadConversations(story(),state);
  const readAll=()=>{
    for(const [who,lines] of news())voices[who].lines.push(...lines);
    assert.equal(news().size,0);
  };
  return {state,story,news,readAll,voices,foe,ledger};
}

test('all 48 residents can signal a new conversation after a first victory without marking it read',()=>{
  const seen=new Set();
  for(const {id} of tracks) {
    const locals=residents.filter(p=>p.island===id);
    const {state,story,news,readAll,foe}=voyage(id,locals.map(p=>p.id));
    for(let i=0;i<4;i++) {
      readAll();
      const before=news();
      foe.monster++;
      const snapshot=structuredClone(state);
      const after=news();
      for(const person of locals.filter(p=>p.index===i)) {
        assert.ok(after.has(person.id),person.id);
        seen.add(person.id);
      }
      assert.match(victoryNotice(before,story(),state),/New conversation/);
      assert.equal(victoryNotice(after,story(),state),'');
      assert.deepEqual(state,snapshot);
    }
    readAll();
    foe.monster++;
    assert.equal(news().size,0);
  }
  assert.equal(seen.size,48);
});

test('an unfinished Fen answer survives a reload, and a new Gremlin topic can join an existing marker',()=>{
  const {state,story,news,foe,voices,readAll}=voyage('foundations');
  const fen=residents.find(p=>p.id==='fen');
  assert.equal(news().size,0);
  state.game.memories.portClues={fenCups:true};
  const {lines,topics}=conversationFor(fen,story(),state);
  const shapes=topics.find(t=>t.label.includes('Keepers')).lines;
  voices.fen={count:1,lines:[lines[0],...shapes.slice(0,-1)]};
  const before=unreadConversations(story(),structuredClone(state));
  assert.deepEqual(before.get('fen'),new Set([lines[1],shapes.at(-1)]));
  foe.monster++;
  assert.match(victoryNotice(before,story(),state),/Old Fen.*Lighthouse/);
  assert.ok(!news().get('fen').has(lines[1]));
  readAll();
  assert.equal(victoryNotice(before,story(),state),'');
});

test('only available testimony counts, including field notes, crossed stories and new morning replies',()=>{
  const {state,story,news,readAll,voices,ledger}=voyage('maths',['window']);
  const keeper=residents.find(p=>p.id==='window');
  for(const count of [1,2,3]) {
    voices.window.count=count;
    assert.equal(conversationFor(keeper,story(),state,'Next stop').unheard.size,0);
  }
  state.lessons['mm28-pca']={done:true};
  assert.ok(news().has('window'));
  readAll();
  ledger.done['window/pane']=true;
  readAll();
  ledger.done['envelope/reply']=true;
  assert.deepEqual(news().get('window'),new Set([crossingLine('window',ledger)]));
  readAll();
  state.game.memories.sunrise=true;
  assert.ok(news().has('window'));
  readAll();
});

test('a relocated Pilgrim gets a new greeting only when the Casting Library opens',()=>{
  const {state,news,readAll,foe,ledger}=voyage('modelling',['tired']);
  foe.monster=3;
  ledger.done['footprints/trail']=true;
  delete state.checkpoints['modelling/4'];
  assert.match([...news().get('tired')].join(' '),/Casting Library/);
  readAll();
  state.checkpoints['modelling/4']={best:1};
  assert.match([...news().get('tired')].join(' '),/boots off by the door/);
  readAll();
});
