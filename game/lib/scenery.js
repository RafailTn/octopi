// Engraved sprites for the island: Octopi, the keepers, the landmarks and the
// scenery. Each is a three-mask picture (silhouette, body, highlights side by
// side, made with tools/mascot-split.sh) in game/img/scenery/, tinted on the
// canvas with a palette variable. A name missing from PAINTED, or a picture
// that fails to load, falls back to the shape drawn in code.

export const PAINTED = new Set([
  'octopi-down', 'octopi-up', 'octopi-side',
  'keeper-heron', 'keeper-crab', 'keeper-turtle', 'keeper-cuttlefish', 'keeper-eel', 'keeper-seahorse', 'keeper-barnacle', 'keeper-ray',
  'pool', 'camp', 'dock', 'sign', 'desk', 'gate',
  'tree-0', 'tree-1', 'tree-2', 'crag-0', 'crag-1', 'reeds',
]);

// the palette variable each picture is filled with
const FILL = {
  octopi: '--mascot', keeper: '--s4', pool: '--s2', camp: '--accent', dock: '--note', sign: '--note',
  desk: '--s5', gate: '--text-soft', tree: '--ok', crag: '--text-soft', reeds: '--ok',
};

export const scenery = name => PAINTED.has(name)
  ? { src: `/octopi/game/img/scenery/${name}.png`, fill: FILL[name.split('-')[0]] }
  : null;

// story.js names the keepers in words; each word picks its picture
const KEEPER_ART = [['heron', 'heron'], ['hermit crab', 'crab'], ['turtle', 'turtle'], ['cuttlefish', 'cuttlefish'], ['eel', 'eel'], ['seahorse', 'seahorse'], ['barnacled', 'barnacle'], ['ray', 'ray']];
export function keeperArt(keeper) {
  const hit = KEEPER_ART.find(([word]) => keeper.includes(word));
  return hit ? scenery(`keeper-${hit[1]}`) : null;
}

// Octopi on the map faces the way it last moved; right is the side view mirrored
export function octopiArt([fx, fy]) {
  if (fy < 0) return { ...scenery('octopi-up'), flip: false };
  if (fx !== 0) return { ...scenery('octopi-side'), flip: fx > 0 };
  return { ...scenery('octopi-down'), flip: false };
}

export const keeperCell = keeper => KEEPER_ART.findIndex(([word]) => keeper.includes(word));
