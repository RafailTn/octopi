import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pilotCels,pilotKey,celDirector,frameAt} from '../lib/pilot-cels.js';
import {beaconPose} from '../lib/beacon.js';
import {identities} from '../lib/identities.js';
import {keeperFor,isStation} from '../lib/keepers.js';
import {tracks} from '../../content/course.js';

test('pilot production covers exactly five homes, the first gate, one review species and two bosses',()=>{
  const keys=Object.keys(pilotCels);
  assert.equal(keys.length,9);
  for(const key of keys)assert.ok(identities.some(c=>c.key===key),key);
  for(const l of tracks[0].units[0].lessons){
    assert.ok(!isStation(l.id,'foundations'));
    assert.ok(pilotCels[pilotKey({kind:'keeper',...keeperFor(l.id,'foundations')})]);
  }
  assert.equal(pilotKey({kind:'guardian',island:'maths',cell:0}),undefined);
});

test('all 172 painted cels have valid sheet bounds, timing and clip coverage',()=>{
  let total=8;
  function size(file){
    const data=readFileSync(new URL('../img/pilot/'+file+'.png',import.meta.url));
    return [data.readUInt32BE(16),data.readUInt32BE(20)];
  }
  assert.deepEqual(size('beacon-head'),[512,256]);
  for(const {file,cols,rows,clips,size:n} of Object.values(pilotCels)){
    const used=new Set();
    assert.deepEqual(size(file),[n*cols,n*rows]);
    for(const c of Object.values(clips)){
      let t=0;
      for(const {id,ms} of c.frames){
        assert.ok(id>=0&&id<cols*rows&&Number.isInteger(ms)&&ms>0,file);
        assert.equal(frameAt(c,t),id);
        assert.equal(frameAt(c,t,true),c.still);
        used.add(id);t+=ms;
      }
      assert.equal(c.duration,t);
      assert.equal(frameAt(c,t),c.loop?c.frames[0].id:c.frames.at(-1).id);
    }
    assert.equal(used.size,cols*rows,file);
    total+=used.size;
  }
  assert.equal(total,172);
});

test('approach, retreat, pending final and permanent passage are separate states',()=>{
  const ray=celDirector(pilotCels['keeper/foundations/7']);
  assert.equal(ray(0).id,0);
  assert.equal(ray(800,{near:true}).id,10);
  assert.equal(ray(2100,{near:true}).id,13);
  assert.equal(ray(2200).name,'resume');
  assert.equal(ray(2800).name,'work');
  const gate=celDirector(pilotCels['guardian/foundations-0']);
  for(const [gateState,id] of [['waiting',0],['ready',9],['pending',12],['passed',17]]){
    assert.equal(gate(0,{gate:gateState,still:true}).id,id);
  }
  assert.equal(gate(10000,{gate:'passed'}).id,17);
});

test('scuttle steps follow distance including stops and direction changes',()=>{
  const mite=celDirector(pilotCels['creature/foundations-0']);
  assert.equal(mite(0,{mode:'alert'}).id,12);
  for(let i=0;i<8;i++){
    const step={mode:'walk',distance:1.15*(i+.1)/8,right:true};
    assert.deepEqual(mite(700+i*30,step),{id:i+4,name:'walk',flip:true});
    assert.equal(mite(720+i*30,step).id,i+4);
  }
  assert.equal(mite(1600,{mode:'settle'}).id,16);
  assert.equal(mite(2240,{mode:'settle'}).id,19);
});

test('rapid mechanism changes hold contact, warning interrupts and release stays held',()=>{
  const play=celDirector(pilotCels['boss/outlier']);
  play(0,{challenge:true});
  for(let ms=40;ms<800;ms+=40){
    const cel=play(ms,{challenge:true,stroke:{index:1,direction:1}});
    if(ms>360)assert.equal(cel.id,17);
  }
  assert.equal(play(800,{challenge:true,stroke:{index:0,direction:-1}}).id,13);
  assert.equal(play(900,{reaction:'warning'}).id,18);
  assert.equal(play(930,{reaction:'released'}).id,22);
  assert.equal(play(9000,{reaction:'released'}).id,27);
  for(let i=0;i<16;i++)assert.equal(beaconPose(500,'watch',false,i,200),i%4<2?2:3);
  assert.equal(beaconPose(1000,'warning',true,1,0),5);
  assert.equal(beaconPose(1200,'released',true,1,0),7);
});

test('a contact finishes before greeting and the Heron recognises only recovered leaves',()=>{
  const ray=celDirector(pilotCels['keeper/foundations/7']);
  ray(0);
  assert.equal(ray(1470,{near:true}).id,4);
  assert.equal(ray(1720,{near:true}).id,9);
  assert.equal(ray(1770,{near:true}).id,10);
  const heron=celDirector(pilotCels['keeper/foundations/0']);
  assert.equal(heron(0,{near:true}).name,'greet');
  heron(1200);
  assert.equal(heron(2300,{near:true,record:true}).name,'acknowledge');
  assert.equal(heron(3300,{near:true,record:true}).id,13);
});

test('the Outlier keeps the hook in place on an immediate reversal',()=>{
  const play=celDirector(pilotCels['boss/outlier']);
  const stroke={index:0,direction:1};
  play(0,{stroke});
  const mid=play(200,{stroke});
  assert.equal(play(201,{stroke:{index:0,direction:-1}}).id,mid.id);
});
