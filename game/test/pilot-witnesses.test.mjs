import test from 'node:test';
import assert from 'node:assert/strict';
import { residents,conversation,residentLines } from '../lib/remnants.js';
import { landings } from '../lib/landings.js';
import { drawFenTable } from '../lib/fen-table.js';

function speak(id,count,done={},lessons=[]) {
  return conversation(residents.find(r=>r.id===id),{count},{voices:{}},[],{done},id=>lessons.includes(id)).join(' ');
}

test('the first crossing raises the register question before the lamp uncovers its heading',()=>{
  const {lines}=landings.foundations;
  assert.match(lines[1],/two holes.*All home/);
  assert.equal(lines[2].id,'fenCups');
  assert.doesNotMatch(lines.join(' '),/Returns/);
  assert.doesNotMatch(speak('passenger',2),/no hull visible|Returns/);
  assert.match(speak('passenger',0,{},['f01-randomness']),/no hull visible/);
  assert.match(speak('passenger',0,{},['f02-conditional']),/Returns/);
});

test('the Passenger explains the watch book and reply signal before offering a way ashore',()=>{
  const {lines}=landings.foundations;
  const crossing=lines.map(l=>l.text ?? l).join(' ');
  assert.match(crossing,/Predict.*experiment.*example.*Scored.*watch book/);
  assert.match(crossing,/correct first try without help.*Ask a companion.*glows.*hint.*joke/);
  assert.match(lines.at(-1),/first commission.*signal log.*Pip/);
});

test('Fen points to the next unresolved action when the beacon is restored first',()=>{
  const done={};
  assert.match(speak('fen',1,done),/Ask Pip/);
  for(const [key,cue] of [['shell',/ear to that shell/],['code',/Passenger/],['crossing',/lighthouse well/],['wreck',/hatch.*bell/]]) {
    done['knocking/'+key]=true;
    assert.doesNotMatch(speak('fen',1,done),/Ask Pip/);
    assert.match(speak('fen',1,done),cue);
  }
  for(const [choice,details] of [['name',/rubbing by the second cup/],['hatch',/shell between the cups/]]) {
    done['knocking/answer']=choice;
    assert.match(speak('fen',0,done),details);
    assert.doesNotMatch(speak('fen',0,done),/bell/);
    assert.match(speak('fen',1,done),/bell.*other cup/);
  }
});

test('Fen keeps the shape of the Keepers optional and only discusses the Gremlin after the beacon is restored',()=>{
  const fen=residents.find(p=>p.id==='fen');
  const visit=(count,done={})=>residentLines(fen,{count},{voices:{},portClues:{fenCups:true}},[],{done});
  const first=visit(0);
  assert.match(first.story.at(-1),/second cup/);
  assert.doesNotMatch(first.story.join(' '),/Living Ink|Gremlin/);
  const shapes=first.topics.find(t=>t.label.includes('Keepers'));
  assert.match(shapes.lines.join(' '),/Heron Archivist.*Living Ink.*My brother/);
  for(const answer of [undefined,'name','hatch']) {
    const done=answer ? {'knocking/answer':answer} : {};
    assert.ok(!visit(0,done).topics.some(t=>t.label.includes('Gremlin')));
    const lit=visit(1,done);
    assert.match(lit.story.at(-1),answer ? /other cup/ : /Ask Pip/);
    const gremlin=lit.topics.find(t=>t.label.includes('Gremlin'));
    assert.match(gremlin.lines.join(' '),/rain on a bucket.*Noise gives it a body/);
    assert.doesNotMatch(gremlin.lines.join(' '),/brother|hatch|bell/);
  }
});

test('the chart, the tide mark and the tag can arrive in either order without leaking later facts',()=>{
  const lessons=['f03-discrete','f04-continuous','f05-summaries'];
  const pins={'voyage/wreckage':true,'voyage/pins':true};
  assert.doesNotMatch(speak('orra',2,{},lessons),/struck|two keels/);
  assert.match(speak('orra',0,pins,lessons),/licence.*struck/);
  assert.doesNotMatch(speak('net',0,pins),/tide mark|index/);
  assert.match(speak('net',0,pins,lessons),/stamp on the wood/);
  assert.doesNotMatch(speak('net',2,{},lessons),/tide mark|Seventeen/);
  assert.match(speak('net',2,{},lessons),/Eel’s ledger/);
  assert.match(speak('net',2,pins),/Seventeen.*index/);
});

test('Fen keeps two places set and marks the player’s choice in the rendered table',()=>{
  function paint(choice) {
    const pixels=[];
    drawFenTable({save(){},restore(){},translate(){},scale(){},fillRect(...a){pixels.push([this.fillStyle,...a]);}},0,0,45,choice);
    return pixels;
  }
  const cups=paint(), plate=paint('name'), shell=paint('hatch');
  assert.deepEqual(cups.filter(([c])=>c==='#8c5142').map(([,x])=>x),[-13,9]);
  assert.ok(plate.length>cups.length && shell.length>cups.length);
  assert.notDeepEqual(plate,shell);
});
