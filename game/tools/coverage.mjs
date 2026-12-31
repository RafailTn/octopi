// Run from the repository root. Writes Markdown to stdout and never touches a save.
import { tracks, unitEntries } from '../../content/course.js';
import { cases } from '../../content/investigations.js';
import { islandInput } from '../lib/world-data.js';
import { generate, blockedFn, distances, settleResidents, roomAt, around, TILE } from '../lib/worldgen.js';
import { residents } from '../lib/remnants.js';
import { keeperFor } from '../lib/keepers.js';
import { commission } from '../lib/commissions.js';
import { GRADED } from "../../app/runtime/steps.js";
import { canSkipPractice, fieldBudget, fieldKeeper } from '../lib/territories.js';
import { ROSTERS } from '../lib/battle.js';
import { ISLANDS } from '../lib/story.js';
import { localTrack } from '../lib/concordance.js';
import { buildingFor } from '../lib/buildings.js';

function survey(map,people,last) {
  const gates=map.districts.filter(d=>d.unit>last).flatMap(d=>d.gate);
  const blocked=blockedFn(map,[...people,...gates]);
  const reachable=distances(map,blocked,[map.spawn]);
  const points=[...map.objects,...people,...map.props.filter(o=>o.landmark)];
  const nearest=distances(map,blocked,points);
  const walks=Array.from(nearest).filter((d,i)=>d>=0 && reachable[i]>=0).sort((a,b)=>a-b);
  const clusters=points.filter(o=>points.filter(p=>Math.hypot(o.x-p.x,o.y-p.y)<=5).length>=4);
  return [walks.length,(100*walks.filter(d=>d<=6).length/walks.length).toFixed(1)+'%',walks[Math.floor(.9*walks.length)],walks.at(-1),clusters.length];
}
console.log(`# Walking survey and commission checklist

Rebuild with \`node game/tools/coverage.mjs > game/docs/sea/coverage.md\`. The control uses the same terrain without residents. Neither side has reviews. Columns show reachable floor tiles, share within six cardinal steps of an object, landmark, resident or stronghold, 90th percentile and longest walk. Count the destination tile as the last step. The final column counts points across the whole island with at least three other points within a five-tile radius, including scenery. It measures local crowding independently of gates.

| Island | Open districts | Residents | Tiles | Within six | P90 | Max | Crowded points |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|`);
const distribution=[], territories=[];
for(const track of tracks) {
  const map=generate(...islandInput(localTrack(track),{tracks,unitEntries,cases}));
  const people=settleResidents(map,residents,null);
  for(const door of map.objects.filter(o=>o.kind==='monster')) {
    const required=ROSTERS[track.id][door.index].riddles;
    const local=map.objects.filter(o=>fieldKeeper(o) && o.territory===door.index);
    const home=local.filter(k=>roomAt(map,k.x,k.y).key===door.key);
    const names=door.regions.map(key=>map.rooms.find(r=>r.key===key).title);
    let solves=0;
    const lessons=local.filter(k=>k.kind==='keeper' && k.unit<=Math.max(0,door.unit));
    for (const k of lessons) {
      const lesson=(await import('../../content/lessons/'+track.id+'/'+k.id+'.js')).default;
      solves+=lesson.steps.filter(s=>GRADED.has(s.kind) && !canSkipPractice(track.id,s)).length;
    }
    territories.push([door.name,names.join(' · '),home.length,local.length,lessons.length,solves,required,fieldBudget(required),fieldBudget(required)-required]);
  }
  for(const room of map.rooms) {
    const here=[...map.objects,...people].filter(o=>roomAt(map,o.x,o.y)===room);
    const keepers=here.filter(o=>o.kind==='keeper' || o.kind==='scout');
    const off=keepers.filter(o=>around(o.x,o.y).every(p=>![TILE.PATH,TILE.FLOOR].includes(map.tiles[p.y][p.x])));
    const door=here.find(o=>o.kind==='monster');
    const homes=[...here.filter(o=>o.kind==='building'),...map.props.filter(o=>o.buildingId && o.room===room.index)]
      .map(o=>buildingFor(o.buildingId ?? o.id));
    distribution.push([ISLANDS[track.id].name,room.title,keepers.length,off.length,
      here.filter(o=>o.kind==='resident').length,homes.map(b=>b.name+(b.exhibit?' (self-guided)':'')).join(' · ') || '—',
      here.filter(o=>o.kind==='guardian').length,
      door ? door.title+' · '+door.name : '—']);
  }
  for(const last of new Set([0,Math.floor(track.units.length/2),track.units.length-1])) {
    for(const group of [[],people]) console.log('| '+[track.id,last+1,group.length?'present':'absent',...survey(map,group,last)].join(' | ')+' |');
  }
}
console.log(`
## Boss territories

Home keepers stand in the region containing the door. Territory keepers include nearby regions. Both counts exclude linked commissions. Lessons and ordinary solves count only local commissions available when the door first becomes reachable, with all eligible guided practice skipped. The browser test uses only home keepers with every lesson completed. It spends the listed misses first. More prompts remain available beyond the tested allowance.

| Boss | Regions | Home keepers | Territory keepers | Lessons | Ordinary solves | Required | Attempts tested | Misses tested |
|---|---|---:|---:|---:|---:|---:|---:|---:|`);
for(const row of territories) console.log('| '+row.join(' | ')+' |');
console.log(`
## Initial placements by region

Includes linked commissions and dedicated field keepers. Off-road keepers have no road tile directly beside them. Each civilian building starts with one resident except the three self-guided exhibits. On Golem Reef, the Crier, Student and Pilgrim can move into those buildings as their stories unfold. Roaming reviews are excluded. The last column reveals the boss locations.

| Island | Region | Keepers | Off road | Outdoor residents | Enterable buildings | Guardians | Room and boss |
|---|---|---:|---:|---:|---|---:|---|`);
for(const row of distribution) console.log('| '+row.join(' | ')+' |');
console.log('\n## All local appearances\n\nEach row identifies the game assignment and its source. Linked rows use the same progress key. Step totals include worked examples, recall and summaries. This inventory measures coverage of the presentation layer, not a count of individually rewritten steps.');
for(const t of tracks) {
  console.log('\n### '+t.id+'\n\n| Course district | Keeper | Assignment | Key | Steps | Linked |\n|---|---|---|---|---:|---|');
  for(const [i,unit] of t.units.entries()) for(const e of unitEntries(t,unit).filter(Boolean)){
    const home=tracks.find(t=>t.units.some(u=>u.lessons.some(l=>l.id===e.id)));
    const lesson=(await import('../../content/lessons/'+home.id+'/'+e.id+'.js')).default;
    console.log('| '+[localTrack(t).units[i].title,keeperFor(e.id,t.id).name,commission(e.id).title,e.id,lesson.steps.length,e.linked?'yes':''].join(' | ')+' |');
  }
}
