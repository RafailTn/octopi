// Row-major portrait order. A linked shelf has its own local keeper, while
// a direct lesson URL uses the island that owns the lesson.
import { keeperArt } from './scenery.js';
import { tracks } from '../../content/course.js';
import { RNG } from '../../engine/rng.js';

export const rosters = {
  foundations: ['Heron Archivist', 'Hermit Crab', 'Old Turtle', 'Cuttlefish Copyist', 'Lantern Eel', 'Seahorse Cartographer', 'Barnacled Librarian', 'Index Ray'],
  maths: ['Hollow Astronomer', 'Many-Eyed Sphere', 'Glacier Sentinel', 'Blind Surveyor', 'Bishop of the Crescent', 'Porcelain Oracle', 'Prism Wraith', 'Keeper of the Last Cube'],
  modelling: ['Antlered Witness', 'Spore Widow', 'Specimen Keeper', 'Hollow Elder', 'Eyed Moth', 'Pitcher Bloom', 'Masked Naturalist', 'Fen Lantern'],
  causal: ['Brass Engineer', 'Walking Clock', 'Iron Raven', 'Pendulum Headsman', 'Stringless Puppet', 'Cinder Smith', 'Broken Lancer', 'Last Watchmaker'],
};
const descriptions = ['the heron archivist', 'the hermit crab who shelves the scrolls', 'the old turtle at the reading desk', 'the cuttlefish copyist', 'the lantern eel', 'the seahorse cartographer', 'the barnacled librarian', 'the ray who keeps the index'];
const home = new Map(), shelves = new Map();
for (const track of tracks) {
  const local = new Map(), roster = rosters[track.id];
  shelves.set(track.id, local);
  const uses = roster.map(() => 0), recent = [];
  // Seed the tie-break by lesson, favouring the least used local character.
  for (const lesson of track.units.flatMap(u => u.lessons)) {
    const id = lesson.id || lesson.ref;
    if (lesson.id) home.set(id, track.id);
    if (local.has(id)) continue;
    const start = new RNG('keeper#' + id).int(roster.length);
    let cell;
    for (let i = 0; i < roster.length; i++) {
      const candidate = (start + i) % roster.length;
      if (recent.includes(candidate)) continue;
      if (cell === undefined || uses[candidate] < uses[cell]) cell = candidate;
    }
    uses[cell]++;
    recent.push(cell);
    if (recent.length > 3) recent.shift();
    local.set(id, cell);
  }
}

export function keeperFor(id, island = home.get(id) || 'foundations') {
  const cell = shelves.get(island).get(id) ?? new RNG('keeper#' + id).int(8);
  const name = rosters[island][cell];
  const description = island === 'foundations' ? descriptions[cell] : 'the ' + name;
  const fill = { maths: '--s5', modelling: '--s6', causal: '--s3' }[island];
  const art = island === 'foundations' ? keeperArt(description)
    : { src: `/octopi/game/img/keepers/${island}-${cell}.png`, fill };
  return { name, description, cell, island, art };
}

// Assignment follows the printed course, independent of discovery order or save.
// Only one desk per keeper has a resident operator.
export const keeperHomes = new Map();
for (const track of tracks) {
  const local = shelves.get(track.id);
  const own = new Set(track.units.flatMap(u=>u.lessons.map(l=>l.id)));
  for (const [id,cell] of [...local].sort(([a],[b])=>Number(own.has(b))-Number(own.has(a)))) {
    const key=track.id+'/'+cell;
    if(!keeperHomes.has(key))keeperHomes.set(key,id);
  }
}
export function isStation(id,island) {
  const cell=shelves.get(island)?.get(id);
  return cell!==undefined && keeperHomes.get(island+'/'+cell)!==id;
}
