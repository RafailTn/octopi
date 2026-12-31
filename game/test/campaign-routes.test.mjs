import { districtProgress } from '../lib/clearance.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tracks, unitEntries, unitKey } from '../../content/course.js';
import { cases } from '../../content/investigations.js';
import * as B from '../lib/battle.js';
import { guides } from '../lib/boss-guides.js';
import { campaign } from '../lib/concordance.js';
import { hearings, adviceResult } from '../lib/council-evidence.js';
import { barrier, lessonGate, PASS } from '../lib/gates.js';
import { beatKey, finished, offers, solveAction, storyState, tales, taleById } from '../lib/quests.js';
import { residents } from '../lib/remnants.js';
import { guardians, correct } from '../lib/riddles.js';
import { islandInput } from '../lib/world-data.js';
import { generate } from '../lib/worldgen.js';

const maps = new Map(tracks.map(track => [track.id, generate(...islandInput(track,{tracks,unitEntries,cases}))]));
const answers = JSON.parse(readFileSync(new URL('./boards.json', import.meta.url)));
const day = '2026-12-28';

// Existing save keys and their speakers. Keep this independent of live story
// construction so renames and reassignments require an explicit migration review.
const routes = {
  knocking: 'shell@pip code@fen crossing@passenger wreck@foundations/x0 answer@fen',
  voyage: 'chart@orra wreckage@net pins@foundations/x1',
  boots: 'cloth@sella glass@bottle clean@foundations/0 appeal@sella',
  nine: 'bundle@widow carbon@post page@foundations/1',
  colour: 'eclipse@astronomer thread@prism fork@choir marks@apprentice light@maths/0',
  brothers: 'blade@brother1 sound@brother2 chalk@miner peel@brother3 stone@maths/2',
  mountain: 'cord@neris knots@pilgrim plumb@hermit traverse@maths/5',
  window: 'key@pockets plate@cartographer rubbing@snow pane@maths/x0',
  unfinished: 'clay@blank permission@mould fire@modelling/0',
  cathedral: 'sacks@counter cut@fern marsh@frog rafters@shepherd roof@modelling/1',
  footprints: 'boot@tired echo@crier broom@tender trail@modelling/4',
  children: 'seeds@garden forecast@student bed@pearl',
  bell: 'rope@maro rain@rain timeline@causal/0',
  hands: 'wax@courier ledger@scribe relay@causal/1',
  plans: 'chalk@engineer rule@clerk outside@causal/2',
  blanket: 'hem@village boat@hospital return@causal/4',
  envelope: 'take@post open@window reply@post',
  ember: 'ask@name nurse@nurse offer@name',
  thimble: 'red@orra blue@neris mast@tender home@ferry file@foundations/h',
  sounder: 'ink@passenger chair@window cuff@pearl key@operator'
};

test('75 saved actions keep their targets and every local witness belongs to the right boss territory', () => {
  assert.deepEqual(Object.fromEntries(tales.map(t => [t.id,t.steps.map(s => s.id+'@'+s.at).join(' ')])),routes);
  assert.deepEqual(tales.filter(t => !t.island).map(t => t.id).sort(), ['ember','envelope','sounder','thimble']);
  const people = new Map(residents.map(p => [p.id,p]));
  assert.equal(people.size,48);
  const local = tales.filter(t => t.island);
  assert.equal(local.length,16);
  for (const t of local) {
    const map = maps.get(t.island);
    const landmarks = map.props.filter(p => p.landmark).map(p => map.rooms[p.room].key);
    assert.ok(t.change && landmarks.some(key => t.island+'/'+key === t.landmark), t.id);
    for (const s of t.steps) {
      if (s.at.includes('/')) assert.equal(s.at,t.landmark);
      else {
        const p = people.get(s.at);
        assert.equal(p.island,t.island,p.id);
        assert.equal(p.boss,B.ROSTERS[t.island][t.index].id,p.id);
      }
    }
    if (t.shortcut) {
      const [a,b,label] = t.shortcut;
      assert.ok(label && a !== b && [a,b].every(key => landmarks.includes(key)),t.id);
    }
  }
  assert.deepEqual(new Set(tales.flatMap(t => t.steps.filter(s => !s.at.includes('/')).map(s => s.at))),new Set(people.keys()));
});

test('each of the six hearings has its own institutional answer and the intended optional witnesses', () => {
  assert.deepEqual(hearings.map(h => h.witnesses), [
    ['knocking','voyage','nine','thimble'], ['colour','window','mountain','envelope'],
    ['children','unfinished','cathedral','ember'], ['bell','hands','plans'],
    ['blanket','boots'], ['sounder','brothers','footprints']
  ]);
  assert.deepEqual(hearings.flatMap(h => h.witnesses).sort(),Object.keys(routes).sort());
  for (const [stage,h] of hearings.entries()) {
    const accepted = h.evidence.filter(([id]) => adviceResult(stage,id,1,1,'') === null);
    assert.deepEqual(accepted.map(([id]) => id),[h.key]);
  }
});

test('bosses available before their teaching district are explicitly reviewed for a demonstration', () => {
  const early = [];
  for (const track of tracks) {
    const {id} = track;
    for (const boss of B.ROSTERS[id]) {
      const door = maps.get(id).objects.find(o => o.kind === 'monster' && o.id === boss.id);
      const passed = new Set(track.units.slice(0,Math.max(0,door.unit)).map((_,i) => unitKey(track,i)));
      const guide = guides[boss.id];
      assert.ok(guide.example.trim() && guide.concept.trim(),boss.id);
      if (lessonGate(tracks,guide.lesson,k => passed.has(k) ? PASS : 0,unitKey)) {
        early.push([boss.id,guide.lesson]);
      }
    }
  }
  assert.deepEqual(early,[['overdispersion-ogre','m35-overdispersion']]);
});

function permutations(ids) {
  return ids.length ? ids.flatMap(id => permutations(ids.filter(x => x !== id)).map(rest => [id,...rest])) : [[]];
}

// Exhaust only offers reachable on islands already explored, including return
// visits. Re-evaluate the offers after each action to catch circular dependencies.
function followLeads(q, explored, resolved) {
  const targets = residents.filter(p => explored.has(p.island)).map(p => p.id);
  for (const id of explored) {
    const map = maps.get(id);
    for (const p of map.props.filter(p => p.landmark)) targets.push(id+'/'+map.rooms[p.room].key);
  }
  let changed;
  do {
    changed = false;
    for (const at of targets) for (const {t,s} of offers(q,at,resolved)) {
      assert.ok(solveAction(q,t,s,s.choices?.[0][0] ?? s.order,resolved),beatKey(t,s));
      changed = true;
    }
  } while (changed);
}

test('all 24 campaign orders allow 25 finals and 16 boss victories with or without the 20 stories', () => {
  const orders = permutations(tracks.map(t => t.id));
  assert.equal(orders.length,24);
  assert.equal(PASS,0.8);
  for (const order of orders) for (const optional of [false,true]) {
    const game = {battle:B.fresh(day), quests:{}};
    const q = storyState(game.quests);
    const passed = new Set(), explored = new Set();
    const best = key => passed.has(key) ? PASS : 0;
    for (const id of order) {
      const track = tracks.find(t => t.id === id);
      explored.add(id);
      if (optional) followLeads(q,explored,explored.size-1);
      const map = maps.get(id), foe = game.battle.foes[id], done = new Set();
      for (const i of track.units.keys()) {
        assert.equal(barrier(track,i,best,unitKey),-1);
        assert.equal(barrier(track,i+1,best,unitKey),i);
        const guard = () => districtProgress(id,i,foe,key=>done.has(key));
        const locals = map.objects.filter(o=>Math.max(0,o.unit)===i &&
          (o.kind==='scout' || (o.kind==='keeper' && !o.linked)));
        assert.equal(guard().total,locals.filter(o=>o.kind==='keeper').length);
        assert.equal(guard().posts.length,locals.filter(o=>o.kind==='scout').length);
        while (foe.monster < 4) {
          const index = foe.monster, boss = B.ROSTERS[id][index];
          for (const k of locals.filter(o=>o.territory===index)) {
            assert.equal(guard().ready,false,k.id);
            B.visit(game.battle,id,k.kind+':'+k.id);
            if (k.kind==='scout') {
              assert.ok(B.attemptField(game.battle,id,index,foe.field.attempt,k.id,true));
            } else {
              assert.ok(B.creditCommission(game.battle,id,k.id));
              done.add(k.id);
            }
          }
          // Derive the last district independently from the generated map.
          const continues = map.rooms.some(r=>r.territory===index && r.unit>i);
          if (continues) {
            assert.equal(B.setPuzzle(game.battle,id,index,answers[boss.id]),false);
            break;
          }
          assert.equal(guard().ready,false,boss.id);
          assert.equal(campaign(game,best).filter(c=>c.complete).length,explored.size-1);
          assert.ok(B.setPuzzle(game.battle,id,index,answers[boss.id]),boss.id);
          assert.ok(B.completePuzzle(game.battle,id,index));
          if (!guard().bosses) break;
        }
        assert.ok(guard().ready,unitKey(track,i));
        const final = guardians[id][i];
        assert.ok(final[0] && final[2] && final[3] && correct(final,String(final[1])),unitKey(track,i));
        passed.add(unitKey(track,i));
      }
      const resolved = campaign(game,best).filter(c => c.complete);
      assert.deepEqual(new Set(resolved.map(c => c.id)),explored);
      if (optional) {
        followLeads(q,explored,resolved.length);
        for (const t of tales.filter(t => t.island)) assert.equal(finished(q,t),explored.has(t.island),t.id);
        assert.equal(finished(q,taleById.envelope),explored.has('foundations') && explored.has('maths'));
        // Both the patient and the nurse currently live on Golem Reef.
        assert.equal(finished(q,taleById.ember),explored.has('modelling'));
        assert.equal(finished(q,taleById.thimble),explored.size === 4);
        assert.equal(finished(q,taleById.sounder),explored.size === 4);
      }
    }
    assert.equal(passed.size,25);
    assert.equal(Object.keys(q.done).length,optional ? 75 : 0,order.join(' → '));
    for (const id of hearings.flatMap(h => h.witnesses)) assert.equal(finished(q,taleById[id]),optional,id);
  }
});
