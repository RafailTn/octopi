// The story wrapper. Lessons stay exactly as written; this supplies one short
// framing line to show above a step, so that a question reads as a riddle set by
// someone in the drowned library. Pure and deterministic: the same step always
// gets the same line.
//
// The plot: Octopi arrives at a library sunk across four islands, one per track.
// A fog called the Noise has scrambled the shelves, and creatures named after
// statistical pitfalls feed on the confusion. Each lesson has a keeper who
// teaches and then sets riddles; each unit is a district; each checkpoint has a
// gate guardian. Echoes of great scientists wait in ink bottles at the Tide Pool.

import { RNG } from '../../engine/rng.js';

export const ISLANDS = {
  foundations: { name: 'Driftwood Isle', blurb: 'Where the first shelves washed up. Chance and sampling.' },
  maths: { name: 'The Lattice', blurb: 'An island of grids and slopes, built on the old geometry.' },
  modelling: { name: 'Golem Reef', blurb: 'Where the model-makers kept their workshops.' },
  causal: { name: 'Arrowhead Keys', blurb: 'Islands joined by one-way bridges.' },
};

const KEEPERS = ['the heron archivist', 'the hermit crab who shelves the scrolls', 'the old turtle at the reading desk', 'the cuttlefish copyist', 'the lantern eel', 'the seahorse cartographer', 'the barnacled librarian', 'the ray who keeps the index'];
const CREATURES = ['A Noise wisp', 'A fog eel', 'A static jelly', 'A drift sprite', 'A murk crab', 'A rumour minnow'];

const pick = (list, seed) => list[new RNG(seed).int(list.length)];
export const keeperOf = lessonId => pick(KEEPERS, `keeper#${lessonId}`);
export const creatureFor = key => pick(CREATURES, `creature#${key}`);

const LESSON = {
  hook: [
    '{Keeper} holds a page shut. Guess first; it opens after.',
    '{Keeper} will not let you read on until you commit to a guess.',
    'A page flips by itself and stops on a question. Say what you expect before you turn it.',
  ],
  explore: [
    'A shelf in {district} rearranges itself as you touch it. Find what makes it settle.',
    'The fog parts over a working model. Push it and watch.',
    '{Keeper} hands you a working model from the shelves of {district}. Make it do what the page says.',
  ],
  name: [
    '{Keeper} names the thing you just saw.',
    'A plaque surfaces from the silt. {Keeper} reads it to you.',
    '{Keeper} writes its name in ink that glows through the fog.',
  ],
  example: [
    '{Keeper} works one through in the sand on the floor.',
    'An old worked page, recovered whole. Follow it line by line.',
    '{Keeper} solves one slowly, saying each step aloud.',
  ],
  practice: [
    'A torn page drifts down. Mend it: the Noise thins with every right answer.',
    '{Keeper} sets a riddle. Answer it and a lamp in {district} relights.',
    'The page is half washed out. Fill in what is missing.',
    'A lamp in {district} flickers. A right answer steadies it.',
  ],
  transfer: [
    'Same idea, a different room. {Keeper} waits to see if you recognise it.',
    'A riddle from another wing of the library. Does the idea still hold?',
    '{Keeper} opens a door to a room you have not seen. The same idea lives here too.',
  ],
  recap: [
    'Before you leave, say it back in your own words. {Keeper} is listening.',
    '{Keeper} asks what you will carry out of {district}.',
    '{Keeper} closes the book. Tell it what was inside.',
  ],
};

const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const fill = (t, vars) => t.replace(/\{(\w+)\}/g, (_, k) => (k === 'Keeper' ? cap(vars.keeper) : vars[k] ?? ''));

// mode: 'lesson' | 'review' | 'checkpoint' | 'trial'. Returns '' when a step
// needs no framing line (plain reading steps in a lesson).
export function frame({ mode = 'lesson', lessonId = '', stepId = '', phase = '', kind = '', district = '' }) {
  const seed = `${mode}#${lessonId}#${stepId}`;
  const vars = { keeper: keeperOf(lessonId), district: district || 'this district' };
  // Review never names the district: recognising which idea applies is part of the question.
  if (mode === 'review') return `${creatureFor(seed)} rises out of the fog with a riddle.`;
  if (mode === 'checkpoint') return `The guardian of ${vars.district} will not move until you choose the right approach.`;
  if (mode === 'trial') return fill(pick(['{Keeper} sets a harder trial from the old books.', 'A sealed trial from the deep shelves of {district}.'], seed), vars);
  if (kind === 'read') return '';
  const lines = LESSON[phase];
  return lines ? fill(pick(lines, seed), vars) : '';
}
