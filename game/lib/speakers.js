// Named speakers share their tinted engraving with the world renderer.
import { creatureFor } from './story.js';
import { keeperFor } from './keepers.js';
import { guardianOf, mobFor } from './bestiary.js';
import { PAINTED_MONSTERS, monsterFill } from './monster-look.js';
import { keeperVoice, guardianVoice, mobVoice, creatureVoice, monsterVoice } from './cast.js';

const cap = t => t.charAt(0).toUpperCase() + t.slice(1);

export function keeperSpeaker(lessonId, island) {
  const { name, art } = keeperFor(lessonId, island);
  return { kind: 'keeper', name, art, voice: keeperVoice(name) };
}

export function guardianSpeaker(trackId, unit, district, fill = '--s1') {
  const g = guardianOf(trackId, unit);
  return { kind: 'guardian', name: `Guardian of ${district}`, art: g.painted ? { src: g.img, fill } : null, voice: guardianVoice(), look: g.look };
}

export function mobSpeaker(lessonId) {
  const m = mobFor(lessonId);
  return { kind: 'mob', name: m ? m.name : cap(creatureFor(lessonId)), art: m?.painted ? { src: m.img, fill: '--s3' } : null, voice: mobVoice() };
}

// A review portrait could reveal the concept being tested.
export function creatureSpeaker(seed) {
  return { kind: 'creature', name: cap(creatureFor(seed)), art: null, voice: creatureVoice() };
}

export function monsterSpeaker(id, name) {
  const art = PAINTED_MONSTERS.has(id) ? { src: `/octopi/game/img/monsters/${id}.png`, fill: monsterFill(id) } : null;
  return { kind: 'monster', name, art, voice: monsterVoice() };
}
