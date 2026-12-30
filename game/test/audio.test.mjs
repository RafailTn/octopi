import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { buildings } from '../lib/buildings.js';
import { rooms, creatures, islands, sounds, soundDefaults } from '../lib/audio-manifest.js';
import { SoundDirector, wellReply } from '../lib/audio.js';
import { restorePrefs } from '../lib/preferences.js';
import { ROSTERS } from '../lib/battle.js';
import { campaign } from '../lib/concordance.js';

const flush=()=>new Promise(resolve=>setImmediate(resolve));
function setup(t) {
  const events=[];
  const mix={
    active:true, now:10, voices:new Set(), prefs:{...soundDefaults},
    load:async id=>({duration:id==='stop'?.84:5}),
    play(id,buffer,opts) {
      const voice={id,buffer,...opts,stop(){this.stopped=true;},adjust(volume,cutoff){Object.assign(this,{volume,cutoff});}};
      events.push(voice);
      this.voices.add(voice);
      return voice;
    },
  };
  const director=new SoundDirector(mix);
  t.after(()=>clearTimeout(director.timer));
  return {director,mix,events};
}

test('the production manifest matches the files, workplaces and chamber rosters',()=>{
  const files=readdirSync(new URL('../media/audio/',import.meta.url));
  assert.deepEqual(files.sort(),Object.keys(sounds).map(id=>id+'.mp3').sort());
  assert.deepEqual(Object.keys(rooms).sort(),buildings.map(b=>b.id).sort());
  for (const [bed,floor] of Object.values(rooms)) {
    assert.equal(sounds[bed].bus,'ambience');
    assert.equal(sounds[floor+'1'].bus,'effects');
  }
  assert.deepEqual(Object.keys(creatures).sort(),Object.values(ROSTERS).flat().map(m=>m.id).sort());
  assert.deepEqual(Object.keys(creatures).filter(id=>!creatures[id]),['outlier']);
  assert.equal(islands.foundations.bed,'coast');
  for (const id of ['rooms','title-screen','reel','drift','sunrise','chamber']) assert.ok(!sounds[id]);
});

test('audio preferences recover per field and preserve other local controls',()=>{
  const valid={sound:false,music:0,ambience:100,effects:2,cinematics:43,studyAudio:'Silence',zoom:2};
  assert.deepEqual(restorePrefs(valid),{...restorePrefs(),...valid});
  for (const bad of [101,-1,50.5,NaN,'0',true,null]) {
    const restored=restorePrefs({music:bad,studyAudio:'noise',weather:false});
    assert.deepEqual(restored,{...restorePrefs(),weather:false});
  }
});

test('the four island themes survive doors, then leave 90–150 seconds of sea',async t=>{
  const {director:d,mix,events}=setup(t);
  for (const [place,{bed,theme}] of Object.entries(islands)) {
    d.scene(place);
    await flush();
    const music=d.layers.get('score').voice, outside=d.layers.get('bed').voice;
    assert.equal(music.id,theme);
    assert.equal(outside.id,bed);
    for (const b of buildings.filter(b=>b.island===place)) {
      d.building(b.id);
      await flush();
      assert.equal(d.layers.get('room').voice.id,rooms[b.id][0]);
      assert.ok(outside.cutoff<1000);
      assert.equal(d.layers.get('score').voice,music);
      d.building(null);
      assert.equal(outside.cutoff,20000);
      assert.equal(d.layers.get('score').voice,music);
    }
    music.ended();
    assert.ok(d.nextTheme>=mix.now+90 && d.nextTheme<=mix.now+150);
    mix.now=d.nextTheme-.01;
    d.refresh();
    assert.ok(!d.layers.has('score'));
    mix.now+=.02;
    d.refresh();
    await flush();
    assert.equal(events.filter(v=>v.id===theme).length,2);
  }
});

test('switching islands while muted cannot revive the previous score on unmute',async t=>{
  const {director:d,mix,events}=setup(t);
  d.scene('foundations');
  await flush();
  mix.active=false;
  d.scene('causal');
  assert.ok(events.every(e=>e.stopped));
  mix.active=true;
  d.refresh();
  await flush();
  assert.equal(d.layers.get('score').voice.id,'gates');
});

test('all chambers have tension and controls, only 15 have a creature',async t=>{
  const {director:d,mix,events}=setup(t);
  for (const [island,roster] of Object.entries(ROSTERS)) {
    d.scene(island);
    for (const monster of roster) {
      events.length=0;
      mix.now+=20;
      d.chamber(monster.id);
      await flush();
      assert.deepEqual(events.filter(e=>e.group==='creature').map(e=>e.id),[creatures[monster.id]].filter(Boolean));
      assert.ok(!d.layers.has('score'));
      d.puzzle(true);
      d.mechanical('gears');
      d.mechanical('gears');
      await flush();
      assert.equal(d.layers.get('score').id,'tension');
      assert.equal(events.filter(e=>e.group==='control').length,1);
      d.victory(false);
      d.chamber(null);
      await flush();
      assert.equal(events.filter(e=>e.id==='solved').length,1);
      assert.ok(!d.layers.has('machinery'));
    }
  }
});

test('all study modes and a late response from a previous island',async t=>{
  const {director:d,mix,events}=setup(t);
  d.scene('foundations');
  d.scene('maths');
  d.study(true);
  d.answer(true);
  await flush();
  assert.deepEqual(events.map(v=>v.id),['lattice','correct']);
  assert.ok(d.layers.get('bed').volume<.2);
  mix.prefs.studyAudio='Soft study music';
  d.refresh();
  assert.equal(d.layers.get('score').id,'study');
  mix.prefs.studyAudio='Silence';
  d.study(true);
  d.answer(false);
  await flush();
  assert.equal(d.layers.size,0);
  assert.ok(events.every(e=>e.stopped));
  d.study(false);
  assert.equal(d.layers.get('bed').id,'lattice');
});

test('well controls discard stale depth replies, retain real strikes and distinguish silt',async t=>{
  const {director:d,events}=setup(t);
  for (let i=0;i<6;i++) assert.ok(wellReply(i).cutoff<wellReply(i+1).cutoff);
  for (let i of [7,8]) assert.ok(wellReply(i).cutoff<500);
  for (let depth=0;depth<=6;depth++) d.well('depth',{depth,across:true});
  await flush();
  const replies=events.filter(e=>e.id==='reply');
  assert.equal(replies.length,1);
  assert.equal(replies[0].cutoff,18000);
  for (let i of [1,2,0]) d.well('strike',{depth:6},i);
  await flush();
  assert.deepEqual(events.slice(-3).map(e=>e.id),['first','second','blow']);
  d.endWell();
  assert.ok(events.every(e=>e.stopped));
});

const orders=ids=>ids.length?ids.flatMap(id=>orders(ids.filter(i=>i!==id)).map(tail=>[id,...tail])):[[]];
test('the key loses one note per resolution in all 24 island orders, with either last requirement',()=>{
  const permutations=orders(Object.keys(islands));
  assert.equal(permutations.length,24);
  for (const order of permutations) for (let mask=0;mask<16;mask++) {
    const d=new SoundDirector(), played=[], passed=new Set();
    d.cue=id=>played.push(id);
    const foes=Object.fromEntries(order.map(id=>[id,{monster:3}]));
    const count=()=>campaign({battle:{foes}},key=>passed.has(key.split('/')[0])?1:0).filter(c=>c.complete).length;
    for (const [i,id] of order.entries()) {
      const steps=[()=>passed.add(id),()=>foes[id].monster++];
      if (mask & 1<<i) steps.reverse();
      for (const action of steps) {
        const before=count();
        action();
        d.discovery(before,count(),1);
        d.discovery(count(),count(),1);
      }
    }
    assert.deepEqual(played,['drawing','key4','drawing','key3','drawing','key2','drawing','key1']);
  }
});

test('the final contact precedes two full seconds of silence exactly once',async t=>{
  const {director:d,events}=setup(t);
  d.observatory(false);
  await flush();
  await d.sunrise();
  await d.sunrise();
  d.observatory(true);
  const [stop,birds,kettle,dawn]=events.slice(-4);
  assert.deepEqual(events.map(e=>e.id),['engine','council','stop','birds','kettle','dawn']);
  assert.ok(events.slice(0,2).every(e=>e.stopped));
  assert.equal(birds.when,stop.when+stop.buffer.duration+2);
  assert.equal(kettle.when,birds.when+4.38);
  assert.equal(dawn.when,birds.when+6.07);
  d.scene('foundations');
  assert.ok(events.every(e=>e.stopped));
});
