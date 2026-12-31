// Count only the home lessons a traveller can reach by the territory’s last
// district. Never borrow spare solves, linked appearances or review credit.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tracks, unitEntries, unitKey } from '../../content/course.js';
import { cases } from '../../content/investigations.js';
import { GRADED, stepKey } from '../../app/runtime/steps.js';
import { islandInput } from '../lib/world-data.js';
import { generate, blockedFn, distances, around, settleResidents } from '../lib/worldgen.js';
import { residents } from '../lib/remnants.js';
import { lessonGate } from '../lib/gates.js';
import { canSkipPractice, fieldKeeper, fieldLimit, fieldProblem } from '../lib/territories.js';
import { bossArea } from '../lib/clearance.js';
import * as B from '../lib/battle.js';

const available=new Set(JSON.parse(readFileSync(new URL('../../content/available.json',import.meta.url))));
const today='2026-01-01';
const rows=[];
for(const track of tracks) {
  const id=track.id, map=generate(...islandInput(track,{tracks,unitEntries,cases}));
  for(const door of map.objects.filter(o=>o.kind==='monster').sort((a,b)=>a.index-b.index)) {
    const i=door.index, last=bossArea(id,i).last;
    const gates=map.districts.filter(d=>d.unit>last).flatMap(d=>d.gate);
    const locals=settleResidents(map,residents,null,i,j=>j<=last);
    const d=distances(map,blockedFn(map,[...gates,...locals]),[map.spawn]);
    const reachable=o=>around(o.x,o.y).some(p=>d[p.y*map.width+p.x]>=0);
    const best=key=>track.units.slice(0,last).some((_,j)=>unitKey(track,j)===key)?1:0;
    assert.ok(reachable(door),door.title);
    const posts=map.objects.filter(o=>o.territory===i && fieldKeeper(o) && reachable(o) &&
      (o.kind==='scout'||(available.has(o.id)&&!lessonGate(tracks,o.id,best,unitKey))));
    const lessons=posts.filter(o=>o.kind==='keeper');
    assert.ok(lessons.length>=2,door.title);
    function start() {
      const b=B.fresh(today);
      b.foes[id].monster=i;
      return b;
    }
    const riddles=start(), commissions=start(), field=start();
    let full=0;
    for(const k of lessons) {
      assert.equal(B.commissionTerritory(id,k.id),i,k.id);
      for(const b of [riddles,commissions]) B.visit(b,id,'keeper:'+k.id);
      B.creditCommission(commissions,id,k.id);
      const lesson=(await import('../../content/lessons/'+id+'/'+k.id+'.js')).default;
      lesson.steps.forEach((s,j)=>{
        if(!GRADED.has(s.kind))return;
        full++;
        if(canSkipPractice(id,s))return;
        assert.ok(B.payLessonStep(riddles,k.id,stepKey(s,j)));
        B.strike(riddles,B.TUNING.lessonAnswer,today,null,id);
      });
    }
    const target=B.view(field,today,id).required;
    const questions=new Set();
    for(let n=0;n<target;n++) {
      const post=posts[Math.floor(n/fieldLimit)%posts.length];
      B.visit(field,id,post.kind+':'+post.id);
      questions.add(fieldProblem(id,i,n)[0]);
      assert.ok(B.attemptField(field,id,i,n,post.id,true));
    }
    assert.equal(questions.size,target);
    for(const b of [riddles,field]) assert.equal(B.view(b,today,id).pending,false,door.title);
    const tubes=posts.filter(p=>p.kind==='scout');
    assert.equal(B.view(commissions,today,id).pending,!tubes.length,door.title);
    for(const [n,p] of tubes.entries()) assert.ok(B.attemptField(commissions,id,i,n,p.id,true));
    assert.ok(B.view(commissions,today,id).pending,door.title);
    rows.push([door.title,lessons.length,full,riddles.foes[id].solved,target,tubes.length]);
  }
}
assert.equal(rows.length,16);
console.log('| Door | Commissions | Graded | Without skippable practice | Base quota | Speaking tubes |');
console.log('| --- | ---: | ---: | ---: | ---: | ---: |');
for(const row of rows)console.log('| '+row.join(' | ')+' |');
