import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PAINTED, scenery, keeperArt, octopiArt } from '../lib/scenery.js';

const file = src => fileURLToPath(new URL(`../..${src.replace('/octopi', '')}`, import.meta.url));

test('every painted scenery picture exists', () => {
  for (const name of PAINTED) assert.ok(existsSync(file(scenery(name).src)), name);
});

test('every keeper named in the story has a picture', () => {
  for (const k of ['the heron archivist', 'the hermit crab who shelves the scrolls', 'the old turtle at the reading desk', 'the cuttlefish copyist', 'the lantern eel', 'the seahorse cartographer', 'the barnacled librarian', 'the ray who keeps the index']) {
    assert.ok(keeperArt(k), k);
  }
});

test('Octopi faces the way it moves', () => {
  assert.match(octopiArt([0, 1]).src, /octopi-down/);
  assert.match(octopiArt([0, -1]).src, /octopi-up/);
  assert.equal(octopiArt([-1, 0]).flip, false);
  assert.equal(octopiArt([1, 0]).flip, true);
});

test('the game mascot poses exist', () => {
  for (const pose of ['wave', 'think', 'read', 'cheer', 'look']) assert.ok(existsSync(file(`/octopi/game/img/mascot/${pose}.png`)), pose);
});
