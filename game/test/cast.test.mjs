import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_VOICES, keeperCue, keeperVoice, line } from '../lib/cast.js';
import { tracks, unitEntries } from '../../content/course.js';
import { keeperFor, isStation, rosters } from '../lib/keepers.js';
import { guardianSpeaker, keeperSpeaker } from '../lib/speakers.js';
import { cases } from '../lib/concordance.js';
import { readFileSync } from 'node:fs';

const KEEPER_POOLS = ['greetFirst', 'greetAgain', 'greetDone', 'intro', 'hook', 'explore', 'name', 'example', 'practice', 'transfer', 'recap', 'right', 'wrong', 'finishLearned', 'finishPractised', 'farewell', 'leave'];
const KEEPERS = ['Heron Archivist', 'Hermit Crab', 'Old Turtle', 'Cuttlefish Copyist', 'Lantern Eel', 'Seahorse Cartographer', 'Barnacled Librarian', 'Index Ray'];

test('every keeper has every line pool, a pace and a pause', () => {
  for (const name of KEEPERS) {
    const v = keeperVoice(name);
    assert.equal(v.label, name);
    for (const pool of KEEPER_POOLS) assert.ok(v[pool]?.length >= 1, `${name} lacks ${pool}`);
    assert.ok(v.pace > 0 && v.pause >= 0);
  }
});

test('no line shouts: no exclamation marks anywhere in the cast', () => {
  for (const [who, v] of Object.entries(ALL_VOICES))
    for (const [pool, list] of Object.entries(v)) if (Array.isArray(list))
      for (const l of list) assert.ok(!l.includes('!'), `${who}.${pool}: ${l}`);
});

test('lines are deterministic and fill their placeholders', () => {
  const v = keeperVoice('Index Ray');
  assert.equal(line(v, 'finishLearned', 'x', { right: 4, of: 5 }), line(v, 'finishLearned', 'x', { right: 4, of: 5 }));
  assert.doesNotMatch(line(v, 'greetFirst', 'y', { title: 'Some lesson' }), /\{\w+\}/);
  assert.equal(line(v, 'no-such-pool', 'z'), '');
});

test('keeper instructions follow the task even when steps share a phase', () => {
  const voice = keeperVoice('Index Ray');
  const cue = (kind, phase) => keeperCue(voice, {kind, phase}, 'seed');
  assert.equal(cue('read', 'hook'), '');
  assert.equal(cue('predict', 'hook'), line(voice, 'hook', 'seed'));
  assert.equal(cue('predict', 'explore'), line(voice, 'hook', 'seed'));
  assert.equal(cue('recall', 'recap'), line(voice, 'recap', 'seed'));
  assert.notEqual(cue('recap', 'recap'), cue('recall', 'recap'));
  assert.match(cue('table', 'transfer'), /cell/);
  assert.match(cue('order', 'practice'), /arrows/);
});

test('every line in a voice pool uses only placeholders supplied by the game', () => {
  for (const [name, voice] of Object.entries(ALL_VOICES)) {
    for (const [pool, lines] of Object.entries(voice)) {
      if (!Array.isArray(lines)) continue;
      const vars = pool.startsWith('greet') ? {title:'The Signalman’s Coin', district:'The Strand'}
        : pool.startsWith('finish') ? {right:3, of:4}
        : pool === 'carry' ? {title:'The Signalman’s Coin', questions:'1 question'} : {};
      for (const template of lines) {
        const where = name + '.' + pool;
        for (const [,key] of template.matchAll(/\{(\w+)\}/g)) assert.ok(key in vars, where + ' needs ' + key);
        assert.ok(line({[pool]:[template]},pool,'seed',vars).trim(),where);
      }
    }
  }
});

test('32 local keepers have matching lesson voices and portrait cells', () => {
  const names = new Set(), pictures = new Set();
  for (const track of tracks) {
    const seen = new Set();
    for (const unit of track.units) for (const entry of unitEntries(track,unit)) {
      const k = keeperFor(entry.id, track.id);
      if (entry.linked) assert.notEqual(k.name, keeperFor(entry.id).name);
      else assert.deepEqual(k, keeperFor(entry.id));
      seen.add(k.name);
      const voice = keeperVoice(k.name);
      assert.equal(voice.label, k.name);
      for (const pool of KEEPER_POOLS) assert.ok(voice[pool]?.length, k.name + ' ' + pool);
      if (names.has(k.name)) continue;
      names.add(k.name);
      pictures.add(k.art.src);
      const png = readFileSync(new URL(k.art.src.replace('/octopi/game/', '../'), import.meta.url));
      assert.equal(png.readUInt32BE(16), 3 * png.readUInt32BE(20));
      assert.ok(png.readUInt32BE(20) >= 384);
    }
    assert.deepEqual(seen, new Set(rosters[track.id]));
  }
  assert.equal(names.size, 32);
  assert.equal(pictures.size, 32);
});

test('keeper voices stay personal across every lesson phase, including corrections and returns', () => {
  const voices = Object.values(rosters).flat().map(name => keeperVoice(name));
  for (const pool of KEEPER_POOLS) {
    assert.equal(new Set(voices.map(v => JSON.stringify(v[pool]))).size, voices.length, pool);
  }
  assert.doesNotMatch(keeperVoice('Spore Widow').right.join(' '), /predict/i);
  assert.doesNotMatch(keeperVoice('Pendulum Headsman').hook.join(' '), /before the blade/i);
  for (const name of rosters.maths) assert.doesNotMatch(keeperVoice(name).transfer.join(' '), /stars have shifted/);
});

test('all 119 correspondence desks keep the local teacher but use letters for visits, returns and departures', () => {
  let stations = 0, homes = 0;
  for (const track of tracks) for (const unit of track.units) for (const { id } of unitEntries(track, unit)) {
    const { name, voice } = keeperSpeaker(id, track.id);
    const home = keeperVoice(keeperFor(id, track.id).name);
    assert.equal(voice.label, home.label);
    if (!isStation(id, track.id)) {
      assert.equal(voice, home);
      homes++;
      continue;
    }
    stations++;
    for (const pool of KEEPER_POOLS) {
      if (['greetFirst','greetAgain','greetDone','farewell','leave'].includes(pool)) {
        assert.notDeepEqual(voice[pool], home[pool], name + ' ' + pool);
        assert.doesNotMatch(line(voice,pool), /!|\{\w+\}|welcome back to the|mind the path/i);
      } else assert.deepEqual(voice[pool], home[pool]);
    }
    assert.equal(new Set(['greetFirst','greetAgain','greetDone'].map(pool => line(voice,pool))).size, 3);
  }
  assert.deepEqual({ homes, stations }, { homes: 32, stations: 119 });
});

test('each district has a personal greeting and a distinct closing, with common rules and neutral test cues', () => {
  const all = tracks.flatMap(t => t.units.map((_, i) => guardianSpeaker(t.id, i, cases[t.id].names[i]).voice));
  for (const pool of ['greet', 'passed']) {
    const lines = all.map(v => line(v,pool));
    assert.equal(new Set(lines).size, 25);
    for (const text of lines) assert.ok(text && !text.includes('!'));
  }
  for (const pool of ['waiting', 'ready', 'frame', 'right', 'wrong', 'failed']) {
    for (const v of all) assert.deepEqual(v[pool], all[0][pool]);
  }
});
