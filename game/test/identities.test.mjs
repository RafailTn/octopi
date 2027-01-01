import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {identities} from '../lib/identities.js';
import {keeperFor,isStation} from '../lib/keepers.js';
import {tracks,unitEntries} from '../../content/course.js';

test('canonical identities have complete and distinct source references',()=>{
  const keys=new Set(),faces=new Set(),sprites=new Set();
  for(const p of identities){
    assert.ok(p.history&&p.name&&!keys.has(p.key),p.key);
    keys.add(p.key);
    for(const [ref,all] of [[p.portrait,faces],[p.sprite,sprites]]){
      const path=new URL('../../'+ref.src.slice('/octopi/'.length),import.meta.url);
      const digest=createHash('sha256').update(readFileSync(path)).digest('hex')+'/'+ref.cell;
      assert.ok(!all.has(digest),p.key);
      all.add(digest);
    }
    if(p.kind==='companion'){
      assert.equal(p.motion,'float');
      assert.deepEqual(p.sprite,{src:'/octopi/game/img/night/spirits.png',cell:p.cell,columns:3});
    }
    else assert.ok(p.motion,p.key);
    if(p.kind==='resident')assert.ok(p.stories.length,p.name);
  }
  assert.equal(keys.size,153);
});
for(const track of tracks)test(track.id+' has one physical home per keeper, including linked records',()=>{
  const homes=new Set();
  for(const unit of track.units)for(const {id} of unitEntries(track,unit)){
    if(isStation(id,track.id))continue;
    const {cell}=keeperFor(id,track.id);
    assert.ok(!homes.has(cell),id);
    homes.add(cell);
  }
  assert.equal(homes.size,8);
});

import { keeperSpeaker, monsterSpeaker, guardianSpeaker } from '../lib/speakers.js';
import { ROSTER } from '../lib/battle.js';

test('named encounters keep their canonical portraits and link each boss to its own chamber sheet',()=>{
  for(const entry of identities){
    const {kind,key,cell,island,name,portrait,sprite}=entry;
    if(kind==='keeper'||kind==='guardian'){
      const speaker=kind==='keeper'?keeperSpeaker(entry.home,island):guardianSpeaker(island,cell,name);
      assert.equal(speaker.art.src,sprite.src,key);
      assert.deepEqual(portrait,sprite,key);
    }
    if(kind==='boss'){
      const id=key.split('/')[1];
      assert.deepEqual(monsterSpeaker(id,name).art.boss,portrait,key);
      assert.equal(ROSTER[portrait.cell].id,id,key);
      assert.deepEqual(sprite,{src:'/octopi/game/img/bosses/'+id+'.png',cell:0,columns:6},key);
      const sheet=readFileSync(new URL('../img/bosses/'+id+'.png',import.meta.url));
      assert.deepEqual([sheet.readUInt32BE(16),sheet.readUInt32BE(20)],[768,768],key);
    }
  }
});
