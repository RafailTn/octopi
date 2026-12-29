import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {campaignCels,campaignKey,celDirector,frameAt,loadCels,pilotCels} from '../lib/pilot-cels.js';
import {identities} from '../lib/identities.js';
import {puzzles} from '../lib/puzzles.js';
import {mobSpeaker} from '../lib/speakers.js';
import {mobFor} from '../lib/bestiary.js';
import {tracks} from '../../content/course.js';

const required={
  keeper:['work','greet','resume'],
  guardian:['waiting','ready','pending','passed'],
  creature:['idle','walk','alert','settle'],
  boss:['idle','notice','lift','dial','warning','released']
};
const entries=Object.entries(campaignCels);
test('the 85 canonical homes have separate archive sheets, leaving residents and companions alone',()=>{
  const roster=identities.filter(a=>required[a.kind]);
  assert.equal(roster.length,85);
  assert.deepEqual(new Set(roster.map(a=>a.key)),new Set(Object.keys(campaignCels)));
  assert.equal(new Set(entries.map(([,s])=>s.src)).size,85);
  for(const a of identities){
    const key=campaignKey({...a,id:a.key.split('/')[1]});
    assert.equal(key,required[a.kind]?a.key:undefined);
    if(key)assert.ok(existsSync(new URL('../'+a.portrait.src.slice('/octopi/game/'.length),import.meta.url)));
  }
  assert.equal(loadCels('scout/foundations/7'),null);
});
test('only the six restored chamber bosses bypass their replacement sheets',()=>{
  const restored=entries.filter(([,s])=>s.originalRig).map(([key])=>key);
  assert.deepEqual(restored.sort(),[
    'boss/confounder','boss/dimension-leviathan','boss/flat-prior-phantom',
    'boss/overdispersion-ogre','boss/simpsons-chimera','boss/singular-shade'
  ]);
  for(const key of restored)assert.equal(loadCels(key),null);
});
test('all 1,422 additional drawings have positive holds and valid archive coordinates',()=>{
  let total=0;
  for(const [key,s] of entries){
    const data=readFileSync(new URL('../'+s.src.slice('/octopi/game/'.length),import.meta.url));
    assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20)],[s.size*s.cols,s.size*s.rows],key);
    for(const action of required[key.split('/')[0]])assert.ok(s.clips[action],key+' '+action);
    const used=new Set();
    for(const seq of Object.values(s.clips)){
      let t=0;
      for(const {id,ms} of seq.frames){
        assert.ok(Number.isInteger(ms)&&ms>0&&Number.isInteger(id)&&id>=0&&id<s.cols*s.rows,key);
        assert.equal(frameAt(seq,t),id);assert.equal(frameAt(seq,t+ms-1),id);
        assert.equal(frameAt(seq,t,true),seq.still);
        used.add(id);t+=ms;
      }
      assert.ok(seq.frames.some(f=>f.id===seq.still));
      assert.equal(t,seq.duration);
      assert.equal(frameAt(seq,t),seq.loop?seq.frames[0].id:seq.frames.at(-1).id);
    }
    assert.equal(used.size,s.cols*s.rows,key);
    if(!pilotCels[key])total+=used.size;
  }
  assert.equal(total,1422);
});
test('keeper contacts close on approach and repeated simulation times freeze the same pose',()=>{
  for(const [,s] of entries.filter(([,s])=>s.clips.work)){
    const play=celDirector(s);
    play(0);
    const at=s.clips.work.frames.slice(0,4).reduce((t,f)=>t+f.ms,0);
    assert.equal(play(at,{near:true}).id,4);
    assert.equal(play(at+250,{near:true}).id,9);
    assert.equal(play(at+300,{near:true}).name,'greet');
    assert.equal(play(at+1200,{near:true}).id,13);
    assert.equal(play(at+1250).name,'resume');
    assert.deepEqual(play(at+1350),play(at+1350));
    assert.equal(play(at+1900).name,'work');
  }
});
test('every passage still requires passed, even after long waits and re-entry',()=>{
  for(const [,s] of entries.filter(([,s])=>s.clips.passed)){
    const play=celDirector(s);
    for(const gate of ['waiting','ready','pending','passed','waiting']){
      play(0,{gate});
      for(let ms=0;ms<5000;ms+=50)assert.equal(play(ms,{gate}).id>=14,gate==='passed');
      assert.equal(play(5000,{gate,still:true}).id,s.clips[gate].still);
    }
  }
});
test('all 12 encounter portraits match their speakers and walk cels advance with distance only',()=>{
  const seen=new Set();
  for(const {units} of tracks)for(const {lessons} of units)for(const {id} of lessons){
    if(!id)continue;
    const mob=mobFor(id),speaker=mobSpeaker(id);
    assert.equal(speaker.art.src,mob.img);assert.equal(speaker.name,mob.name);
    const key='creature/'+mob.id;
    assert.equal(identities.find(a=>a.key===key).portrait.src,mob.img);
    seen.add(key);
  }
  assert.equal(seen.size,12);
  for(const key of seen){
    const s=campaignCels[key],play=celDirector(s);
    for(let i=0;i<8;i++){
      const state={distance:(i+.1)*(s.stride||1.15)/8,right:true,mode:'walk'};
      const step=play(i*100,state);
      assert.equal(step.id,i+4);assert.deepEqual(step,play(i*100+80,state));
      assert.equal(play(i*100+90,{...state,right:false}).flip,!step.flip);
      assert.equal(play(i*100+95,{...state,still:true}).id,4);
    }
  }
});
test('each chamber instrument can reverse, reset, warn, release, and hold a quiet still',()=>{
  for(const [id,puzzle] of Object.entries(puzzles)){
    const s=campaignCels['boss/'+id];
    if(s.controls)assert.equal(s.controls.length,puzzle.controls.length,id);
    for(const index of puzzle.controls.keys()){
      const play=celDirector(s);
      play(0,{challenge:true});
      const stroke={index,direction:1},mode={challenge:true,stroke};
      const name=['','lift','dial','notice'][Math.abs(s.controls?.[index]??(index?2:1))];
      assert.equal(play(100,mode).name,name);
      const mid=play(280,mode);
      const opposite={challenge:true,stroke:{index,direction:-1}};
      assert.equal(play(281,opposite).id,mid.id,id);
      assert.equal(play(300,{challenge:true,stroke:null}).name,'idle');
      assert.equal(play(350,{...mode,still:true}).id,s.clips[name].still);
      assert.equal(play(4500,{...mode,still:true}).id,s.clips[name].still);
      assert.equal(play(4600,{reaction:'warning'}).id,18);
      assert.equal(play(4700,{reaction:'released'}).id,22);
      assert.equal(play(7000,{reaction:'released'}).id,27);
      assert.equal(play(7100).name,'idle');
    }
  }
});
test('a scene can discard pending, invalid and decoded images without repainting a departed world',t=>{
  const images=[];
  const old=globalThis.Image;
  globalThis.Image=class {
    constructor(){images.push(this)}
    removeAttribute(key){delete this[key]}
  };
  t.after(()=>{if(old)globalThis.Image=old;else delete globalThis.Image});
  let calls=0;
  for(const [key,s] of entries){
    if(s.originalRig)continue;
    const sheet=loadCels(key,()=>calls++);
    const img=images.at(-1),late=img.onload;
    assert.equal(img.src,s.src);
    img.naturalHeight=s.rows*s.size;img.naturalWidth=1;
    const before=calls;
    img.onload();assert.equal(calls,before);
    img.naturalWidth=s.cols*s.size;
    img.onload();assert.equal(calls,before+1);
    sheet.dispose();sheet.dispose();late();
    assert.equal(calls,before+1);assert.equal(img.src,undefined);
    assert.equal(img.onload,null);
    const pending=loadCels(key,()=>calls++);
    const callback=images.at(-1).onload;
    pending.dispose();callback();assert.equal(calls,before+1);
  }
});
