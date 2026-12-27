// Each monster is a blob with its own number of eyes, spikes and tentacles.
export const LOOK = {
  'noise-gremlin': { eyes: 2, spikes: 9, wobble: 0.22, tentacles: 0, ears: true, fill: '--s3' },
  'outlier': { eyes: 1, spikes: 0, wobble: 0.04, tentacles: 0, satellite: true, fill: '--s2' },
  'base-rate-basilisk': { eyes: 2, spikes: 5, wobble: 0.1, tentacles: 0, crest: true, fill: '--s5' },
  'forking-paths-hydra': { eyes: 2, spikes: 0, wobble: 0.08, heads: 3, fill: '--s6' },
  'overfit-kraken': { eyes: 2, spikes: 0, wobble: 0.06, tentacles: 6, fill: '--s4' },
  'confounder': { eyes: 3, spikes: 0, wobble: 0.05, tentacles: 0, arms: true, fill: '--s1' },
  'collider-golem': { eyes: 2, spikes: 4, wobble: 0.0, tentacles: 0, blocky: true, fill: '--s2' },
  'simpsons-chimera': { eyes: 2, spikes: 7, wobble: 0.12, tentacles: 2, heads: 2, fill: '--s3' },
  'commutator-imp': { eyes: 2, spikes: 0, wobble: 0.1, tentacles: 0, ears: true, fill: '--s4' },
  'singular-shade': { eyes: 2, spikes: 0, wobble: 0.03, tentacles: 0, fill: '--s5' },
  'saddle-wyvern': { eyes: 2, spikes: 5, wobble: 0.1, tentacles: 0, crest: true, fill: '--s1' },
  'dimension-leviathan': { eyes: 3, spikes: 0, wobble: 0, tentacles: 0, blocky: true, fill: '--s2' },
  'flat-prior-phantom': { eyes: 2, spikes: 0, wobble: 0.03, tentacles: 0, fill: '--s6' },
  'overdispersion-ogre': { eyes: 2, spikes: 6, wobble: 0.12, tentacles: 0, arms: true, fill: '--s3' },
  'divergence-djinn': { eyes: 2, spikes: 0, wobble: 0.15, tentacles: 2, fill: '--s5' },
  'mediator-mimic': { eyes: 2, spikes: 0, wobble: 0, tentacles: 0, blocky: true, fill: '--s4' },
};

// Monsters with a painted picture in game/img/monsters/<id>.png (three masks
// side by side, made with tools/mascot-split.sh), tinted with their LOOK colour.
// A monster added later is drawn as a blob until its file exists.
export const PAINTED_MONSTERS = new Set(Object.keys(LOOK));
export const monsterFill = id => (LOOK[id] || LOOK['noise-gremlin']).fill;
