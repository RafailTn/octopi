import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_VOICES, keeperCue, keeperVoice, line } from '../lib/cast.js';
import { tracks, unitEntries } from '../../content/course.js';
import { keeperFor, rosters } from '../lib/keepers.js';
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
