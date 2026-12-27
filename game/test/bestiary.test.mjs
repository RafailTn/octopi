import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { tracks } from '../../content/course.js';
import { GUARDIANS, MOBS, guardianOf, mobFor } from '../lib/bestiary.js';

const file = src => new URL(`../${src.replace('/octopi/game/', '')}`, import.meta.url);

test('every district has its own guardian, described and painted', () => {
  const ids = tracks.flatMap(t => t.units.map((_, i) => guardianOf(t.id, i)));
  assert.equal(ids.length, Object.keys(GUARDIANS).length);
  for (const g of ids) {
    assert.ok(g.look, g.id);
    assert.equal(fs.existsSync(file(g.img)), g.painted, g.img);
  }
});

test('every lesson in a unit gets one of its island\'s three mobs, the same across a district', () => {
  for (const t of tracks) {
    assert.equal(MOBS[t.id].length, 3);
    t.units.forEach((u, i) => {
      const own = u.lessons.filter(l => l.id).map(l => mobFor(l.id));
      for (const m of own) {
        assert.equal(m.id, `${t.id}-${i % 3}`);
        assert.equal(m.island, t.id);
        assert.equal(m.cell, i % 3);
        assert.equal(fs.existsSync(file(m.img)), m.painted, m.img);
      }
    });
  }
  assert.equal(mobFor('not-a-lesson'), null);
});
