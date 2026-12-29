import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findLesson } from '../../content/course.js';
import { commission } from '../lib/commissions.js';
import { guides } from '../lib/boss-guides.js';
import { beaconFrame, BEACON, shutter } from '../lib/beacon.js';
import { weightPosition } from '../lib/boss-instruments.js';
import { alarmMass, oracleScores, initialBoard, puzzles } from '../lib/puzzles.js';

const answers=JSON.parse(readFileSync(new URL('./boards.json',import.meta.url)));
test('every boss has an independent worked example and a related real commission',()=>{
  assert.deepEqual(Object.keys(guides).sort(),Object.keys(puzzles).sort());
  for(const g of Object.values(guides)) {
    assert.ok(findLesson(g.lesson));
    assert.ok(commission(g.lesson).title);
    assert.ok(g.concept && g.example && g.warn && g.release);
  }
  assert.equal(new Set(Object.values(guides).map(g=>g.release)).size,16);
});

function frame(board,time,mode,still) {
  const commands=[];
  beaconFrame((...args)=>commands.push(args),board,time,mode,still);
  return commands;
}
test('the 16 shutter locations, saved states and renderer inputs agree',()=>{
  const solved=answers['noise-gremlin'];
  const f=frame(solved,256,'watch',true);
  const lamps=f.filter(([id])=>id.startsWith('lamp'));
  assert.equal(lamps.length,16);
  assert.equal(lamps.filter(([id])=>id==='lamp1').length,5);
  assert.equal(lamps.filter(([id])=>id==='lamp2').length,1);
  lamps.forEach(([key,x,y,w,h],i)=>{
    const centre=shutter(i);
    assert.equal(key,'lamp'+solved[i]);
    assert.ok(Math.abs(centre.x-(x+w/2))<1 && Math.abs(centre.y-(y+h/2))<1);
    assert.ok(x>=0 && x+w<BEACON.width && y>=0 && y+h<BEACON.height);
  });
  assert.deepEqual(f,frame(solved,9845,'watch',true));
  assert.notDeepEqual(f,frame(solved,256,'warning',true));
  assert.notDeepEqual(f,frame(solved,256,'released',true));
  assert.notDeepEqual(f,frame(solved,256,'watch',false));
  const start=frame(initialBoard('noise-gremlin'),0,'watch',true);
  assert.equal(start.filter(([id])=>id==='lamp0').length,16);
});
test('lifting a net weight raises its hook, changing the load changes the sag',()=>{
  const a=initialBoard('outlier');
  for(let i=0;i<5;i++){
    const idle=weightPosition(a,i), held=weightPosition([i+1,0],i);
    assert.ok(held.lifted && held.top<idle.top && held.sag<idle.sag);
    assert.ok(weightPosition([i+1,15],i).sag>held.sag);
  }
});
test('instruments agree with the reported complement and forecast scores',()=>{
  const mass=alarmMass(20);
  assert.ok(Math.abs(mass[2]-.26416047505615)<1e-10);
  assert.ok(Math.abs(mass.reduce((a,b)=>a+b)-1)<1e-10);
  const [a,b]=oracleScores(answers['overfit-kraken']);
  assert.ok(Math.abs(a-.1)<1e-10 && Math.abs(b-.064)<1e-10);
});

test('all Beacon poses stand between the traveller and the left doorpost',()=>{
  for(let head=0;head<8;head++){
    const commands=[];
    beaconFrame((...args)=>commands.push(args),initialBoard('noise-gremlin'),0,'watch',false,{head});
    const [,x,y,w,h]=commands.find(([id])=>id==='gremlin'+head);
    // Source illustration coordinates, including the traveller’s lantern.
    assert.ok(x>720 && x+w<1040);
    assert.ok(y+h>=610 && y+h<=650);
  }
});
