import { tracks } from '../../content/course.js';
import { ROSTER } from '../lib/battle.js';
import { keeperSpeaker, guardianSpeaker, monsterSpeaker, mobSpeaker, creatureSpeaker } from '../lib/speakers.js';

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { THEMES } from '../lib/islands.js';
import { keeperCell } from '../lib/scenery.js';
import { palette } from '../lib/night.js';

test('local night assets have the dimensions used for sampling and portraits', () => {
  for (const [name, w, h = w] of [['bosses',512], ['strongholds',384], ['chambers',1536,1024], ['structures',288,192], ['gateposts',320,128], ['travellers',384], ['stride',384,192], ['places', 384], ['keepers', 384], ['cast', 256], ['ground', 384], ['horizon', 660, 220]]) {
    const png = readFileSync(new URL('../img/night/' + name + '.png', import.meta.url));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [w, h], name);
  }
});

test('the eight keeper portraits occupy the first two rows, in story order', () => {
  const names = ['heron', 'hermit crab', 'turtle', 'cuttlefish', 'eel', 'seahorse', 'barnacled librarian', 'ray'];
  assert.deepEqual(names.map(keeperCell), [0, 1, 2, 3, 4, 5, 6, 7]);
});

test('all island climates have distinct ground and water colours', () => {
  const colours = Object.values(THEMES).map(t => palette(t.climate));
  for (const key of ['grass', 'water']) {
    assert.equal(new Set(colours.map(c => c[key])).size, colours.length);
  }
});

test('dialogues use the three-layer engravings for all named speakers', () => {
  function check(sp, folder) {
    const { src, fill } = sp.art;
    assert.ok(src.startsWith('/octopi/game/img/' + folder + '/'), src);
    const file = readFileSync(new URL(src.replace('/octopi/game/', '../'), import.meta.url));
    const w = file.readUInt32BE(16), h = file.readUInt32BE(20);
    assert.equal(w, 3 * h);
    assert.match(fill, /^--s[0-9]+$/);
  }
  for (const t of tracks) for (const [i,u] of t.units.entries()) {
    check(guardianSpeaker(t.id,i,u.title), 'guardians');
    for (const lesson of u.lessons) {
      check(keeperSpeaker(lesson.id || lesson.ref,t.id), t.id === 'foundations' ? 'scenery' : 'keepers');
      if (lesson.id) check(mobSpeaker(lesson.id), 'mobs');
    }
  }
  for (const m of ROSTER) {
    const sp = monsterSpeaker(m.id,m.name);
    check(sp, 'monsters');
    assert.equal(sp.art.src, '/octopi/game/img/monsters/' + m.id + '.png');
  }
  assert.equal(creatureSpeaker('warm-up').art, null);
});
