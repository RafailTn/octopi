// Named speakers share their tinted engraving with the world renderer.
import { creatureFor } from './story.js';
import { keeperFor, isStation } from './keepers.js';
import { guardianOf, mobFor } from './bestiary.js';
import { bossPortrait } from './boss-portrait.js';
import { keeperVoice, guardianVoice, mobVoice, creatureVoice, monsterVoice } from './cast.js';

const cap = t => t.charAt(0).toUpperCase() + t.slice(1);

export function keeperSpeaker(lessonId, island) {
  const keeper = keeperFor(lessonId, island);
  const { name, art } = keeper;
  return { kind: 'keeper', name, art, voice: keeperVoice(name, isStation(lessonId, keeper.island)) };
}

export function guardianSpeaker(trackId, unit, district, fill = '--s1') {
  const g = guardianOf(trackId, unit);
  return { kind: 'guardian', name: `Guardian of ${district}`, art: g.painted ? { src: g.img, fill } : null, voice: guardianVoice(trackId, unit), look: g.look };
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
  const portrait=bossPortrait(id);
  const art=portrait ? {boss:portrait} : null;
  return { kind: 'monster', name, art, voice: monsterVoice() };
}
