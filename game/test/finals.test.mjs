import { guardianNote } from '../lib/guardian-notes.js';
import { footPose, STEP_LENGTH } from '../lib/profile.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { tracks, unitEntries } from '../../content/course.js';
import { cases } from '../../content/investigations.js';
import { guardians, correct } from '../lib/riddles.js';
import { walkFrame } from '../lib/night.js';
import { islandInput } from '../lib/world-data.js';
import { generate, overlapsStructure, spaced, encounterSpot, TILE } from '../lib/worldgen.js';

test('every chapter has a gradeable final with feedback', () => {
  for (const t of tracks) assert.equal(guardians[t.id].length, t.units.length);
  for (const p of Object.values(guardians).flat()) {
    assert.ok(p[0] && p[2] && p[3]);
    assert.ok(correct(p, p[1].toFixed(4)));
    for (const bad of ['', 'NaN','1/0', String(p[1] + 1)]) assert.ok(!correct(p,bad));
  }
});

test('both travellers alternate contact frames through a planted stance', () => {
  for (const female of [true,false]) for (const dy of [-1,1]) {
    const frame = p => walkFrame(female,0,dy,p,true);
    assert.equal(new Set([frame(0),frame(Math.PI/2),frame(-Math.PI/2)]).size,3);
    assert.equal(frame(0), walkFrame(female,0,dy,2,false));
  }
});

test('walking keeps the ankles under the coat at passing and limits the stride', () => {
  const pose = i => footPose(i*Math.PI/16);
  assert.equal(pose(8).x, pose(24).x);
  for (let i=0; i<32; i++) {
    assert.ok(Math.abs(pose(i).x - pose(i+16).x) <= 28);
    assert.ok(pose(i).lift <= 8);
  }
});

test('side steps roll through contact, support, recovery and the next contact', () => {
  const pose = i => footPose(i*Math.PI/8);
  const [start,end] = [3,5];
  assert.ok(pose(0).pitch < 0 && pose(8).pitch > 0);
  assert.equal(pose(start).lift,0);
  assert.equal(pose(end).lift,0);
  // During flat support the sole should slip by less than a sprite pixel.
  const distance = (end-start)*STEP_LENGTH/8*96/1.48;
  assert.ok(Math.abs(pose(start).x-pose(end).x-distance) < 1);
  assert.ok(pose(12).lift > 6);
  assert.deepEqual(pose(16),pose(0));
  for (let i=0;i<32;i++) {
    const foot = pose(i/2);
    assert.ok(Math.abs(foot.x) < 32 && foot.lift >= 0);
  }
});

for (const t of tracks) test(t.id + ' keeps encounters separated and crowns apart', () => {
  const map = generate(...islandInput(t, { tracks, unitEntries, cases }));
  const people = map.objects.filter(o => ['keeper','guardian','monster'].includes(o.kind));
  const keepers = people.filter(o => o.kind === 'keeper');
  const actors = [];
  for (const k of keepers) {
    const mob = encounterSpot(map,k,actors,null,true);
    if (mob && actors.length<5) actors.push({...mob,kind:'creature'});
  }
  assert.ok(actors.length>1);
  for (const p of [...people,...actors]) assert.ok(spaced(p.x,p.y,[...people,...actors],p));
  for (const [y,row] of map.tiles.entries()) for (const [x,v] of row.entries()) {
    if (v !== TILE.TREE) continue;
    assert.ok(!overlapsStructure(map.structures,x,y), 'tree in front of a structure at ' + [x,y]);
    for (const dx of [-1,0,1]) for (const dy of [-1,0,1])
      if (dx || dy) assert.notEqual(map.tiles[y+dy]?.[x+dx],TILE.TREE);
  }
});

test('each final has a method tied to a reachable local commission',()=>{
  for(const track of tracks) for(const [i] of track.units.entries()){
    const note=guardianNote(track.id,i);
    assert.ok(note.method.length>70 && note.title.length>0,note.id);
    assert.ok(track.units.slice(0,i+1).some(u=>u.lessons.some(l=>l.id===note.id)),note.id);
  }
});
