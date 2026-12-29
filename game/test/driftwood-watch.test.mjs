import test from 'node:test';
import assert from 'node:assert/strict';
import { watchLamp, watchNotes, skiffBerth } from '../lib/driftwood-watch.js';
import { generate, TILE } from '../lib/worldgen.js';
import { islandInput } from '../lib/world-data.js';
import { tracks, unitEntries } from '../../content/course.js';
import { cases } from '../../content/investigations.js';
import { conversation, residents } from '../lib/remnants.js';

test('watch strip matches the harbour light before and after repair, independently of the drum',()=>{
  const g={fillRect(){}};
  const replay=(restored,run)=>Array.from({length:16},(_,i)=>{
    let bright=0;
    watchLamp(g,0,0,32,i*530,restored,run,()=>bright++);
    return bright;
  });
  const practice=[1,0,1,1,0,0,1,0,1,0,1,1,1,1,1,0];
  for(const fixed of [false,true]) {
    const notes=watchNotes(fixed,practice);
    assert.ok(notes[fixed?2:0].endsWith(replay(fixed,null).join(' ')));
    assert.equal(notes.join(' ').includes('distress'),fixed);
    assert.deepEqual(replay(fixed,practice),practice);
  }
  assert.notDeepEqual(replay(false,null),replay(true,null));
});

test('the real skiff floats between the two banks and stays out of the other islands',()=>{
  for(const t of tracks) {
    const map=generate(...islandInput(t,{tracks,unitEntries,cases}));
    const site=skiffBerth(map);
    if(t.id!=='foundations'){assert.equal(site,null);continue;}
    const {x,y,size}=site.boat;
    for(let j=Math.floor(y-size*.91);j<=Math.floor(y+.2);j++)
      for(let i=Math.floor(x-size/2);i<=Math.floor(x+size/2);i++)
        assert.equal(map.tiles[j][i],TILE.WATER);
  }
});

test('Orra needs the chart, while the mender can debrief a loft victory without it',()=>{
  function hear(id,count,done={}) {
    return conversation(residents.find(p=>p.id===id),{count},{voices:{}},[],{done}).join(' ');
  }
  assert.doesNotMatch(hear('orra',2),/two keels/);
  assert.match(hear('orra',0,{'voyage/pins':true}),/two keels/);
  assert.doesNotMatch(hear('net',1),/false reading/);
  assert.match(hear('net',2),/false reading/);
});
