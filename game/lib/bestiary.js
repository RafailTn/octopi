// Gate guardians and wandering mobs: who they are and which picture they use.
// Pure data and lookups. Pictures are three-mask PNGs (like the monsters) in
// game/img/guardians/<track>-<unit>.png and game/img/mobs/<track>-<k>.png.
//
// Every district's checkpoint has its own guardian. Each island has three mobs;
// the one standing by a keeper whose riddles are due depends on the lesson's
// district, with a second species in late Sampling. Review sessions keep their
// generic creatures (story.js): naming the mob there would give away the topic.

import { tracks } from '../../content/course.js';
import { home } from './gates.js';

export const REVIEW_SIZE = 10;

export const GUARDIANS = {
  'foundations-0': 'An armoured sentinel with a helm shaped like a die, holding a balance scale.',
  'foundations-1': 'A hooded warden with a sieve and an hourglass lantern.',
  'maths-0': 'A knight in plates laid out like a grid, holding an arrow-tipped lance.',
  'maths-1': 'A geometer-warden leaning on a staff shaped like a pair of compasses.',
  'maths-2': 'A stone golem of stacked blocks, split cleanly into parts.',
  'maths-3': 'A winged sentinel with a spiral blade, wind curling round its cloak.',
  'maths-4': 'A veiled oracle with an urn of marbles.',
  'maths-5': 'A mountaineer-warden braced on a steep slope, ice axe in hand.',
  'maths-6': 'An archivist knight with a lantern and a ledger for a shield.',
  'maths-7': 'A lancer with a prism in its helm, its spear along a single axis.',
  'maths-8': 'A three-headed hooded guardian, each head looking a different way.',
  'maths-9': 'A warden whose tower shield divides two groups like a wall.',
  'modelling-0': 'An elderly armoured monk with a lantern and a book being rewritten.',
  'modelling-1': 'A guardian with a perfectly straight staff held at a slant.',
  'modelling-2': 'A guardian whose shield bears a branching tree of arrows.',
  'modelling-3': 'A stern ranger cutting back an overgrown vine.',
  'modelling-4': 'A pilgrim-guardian trailing a long iron chain and its own footprints.',
  'modelling-5': 'A bronze automaton with a crank and gears in its chest.',
  'modelling-6': 'A towering guardian in tiered armour, small figures on every tier.',
  'modelling-7': 'A cloaked sea-captain with a sextant and a torn map.',
  'causal-0': 'A guardian on the top rung of a three-rung ladder, holding a lantern.',
  'causal-1': 'A guardian cloaked in circles joined by arrows.',
  'causal-2': 'A gatekeeper with a huge iron key before a barred back door.',
  'causal-3': 'A guardian with a raised crossbow, aiming steadily.',
  'causal-4': 'An explorer-knight with a spyglass and a compass.',
};

export const MOBS = {
  foundations: ['Dice Mite', 'Coin Sprite', 'Tally Rat'],
  maths: ['Vector Wasp', 'Gradient Slug', 'Matrix Crab'],
  modelling: ['Prior Moth', 'Markov Toad', 'Residual Eel'],
  causal: ['Arrow Lizard', 'Knot Ferret', 'Twin Newt'],
};

// On the map the creature can meddle with its island's trade. Keep these
// entrances out of the mixed review, where the subject must stay hidden.
const FLOURISHES = {
  'Dice Mite': 'The Dice Mite prises a dot off a die and scurries away with it.',
  'Coin Sprite': 'The Coin Sprite rolls a counter under the ledger with one bare toe.',
  'Tally Rat': 'The Tally Rat tears a page from the court ledger and drags it off by one corner.',
  'Vector Wasp': 'The Vector Wasp lands on the compass needle. North swings round to meet it.',
  'Gradient Slug': 'The Gradient Slug leaves a silver trail. A drop of rain slides uphill along it.',
  'Matrix Crab': 'The Matrix Crab sidles across a survey grid, dragging the lines sideways.',
  'Prior Moth': 'The Prior Moth has eaten a neat round hole in tomorrow’s forecast.',
  'Markov Toad': 'The Markov Toad hops back into its own wet footprints, deepening each one.',
  'Residual Eel': 'The Residual Eel flicks its tail. A spray of fresh dots lands on the tide chart.',
  'Arrow Lizard': 'The Arrow Lizard twists a signpost. The arrow for the court now points out to sea.',
  'Knot Ferret': 'The Knot Ferret ties two message cords together. A bell rings in the wrong house.',
  'Twin Newt': 'The Twin Newt takes a loose end in each mouth. From here the cord looks whole.',
};

export function mobFlourish(lessonId) {
  return FLOURISHES[mobFor(lessonId)?.name] || '';
}

// Which pictures exist yet; the others are drawn as plain shapes.
export const PAINTED = new Set([
  'guardian-causal-0', 'guardian-causal-1', 'guardian-causal-2', 'guardian-causal-3', 'guardian-causal-4',
  'guardian-foundations-0', 'guardian-foundations-1', 'guardian-maths-0', 'guardian-maths-1',
  'guardian-maths-2', 'guardian-maths-3', 'guardian-maths-4', 'guardian-maths-5', 'guardian-maths-6',
  'guardian-maths-7', 'guardian-maths-8', 'guardian-maths-9', 'guardian-modelling-0', 'guardian-modelling-1',
  'guardian-modelling-2', 'guardian-modelling-3', 'guardian-modelling-4', 'guardian-modelling-5',
  'guardian-modelling-6', 'guardian-modelling-7', 'mob-causal-0', 'mob-causal-1', 'mob-causal-2',
  'mob-foundations-0', 'mob-foundations-1', 'mob-foundations-2', 'mob-maths-0', 'mob-maths-1', 'mob-maths-2',
  'mob-modelling-0', 'mob-modelling-1', 'mob-modelling-2'
]);

export const guardianOf = (trackId, unit) => ({
  painted: PAINTED.has(`guardian-${trackId}-${unit}`),
  id: `${trackId}-${unit}`, look: GUARDIANS[`${trackId}-${unit}`] || '', img: `/octopi/game/img/guardians/${trackId}-${unit}.png`,
});

// The mob for a lesson's due riddles, or null for a lesson outside every unit.
export function mobFor(lessonId) {
  const at = home(tracks, lessonId);
  if (!at) return null;
  // The final four Sampling commissions tow a tally. This lookup is purely
  // visual and is shared by the map, the interaction prompt and the speaker.
  const k = at.track.id==='foundations' && /^f(09|1[012])-/.test(lessonId) ? 2 : at.unit % 3, name = MOBS[at.track.id][k];
  return { id: `${at.track.id}-${k}`, island:at.track.id, cell:k, name, painted: PAINTED.has(`mob-${at.track.id}-${k}`), img: `/octopi/game/img/mobs/${at.track.id}-${k}.png` };
}
