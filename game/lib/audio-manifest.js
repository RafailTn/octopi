// Only isolated cues belong here. The audition mixes contain scripted actions.
export const islands = {
  foundations: { bed:'coast', theme:'harbour', greeting:'passenger', detail:'netting' },
  maths:       { bed:'lattice', theme:'sky', greeting:'astronomer', detail:'horology' },
  modelling:   { bed:'reef', theme:'kiln', greeting:'greeting', detail:'nursery' },
  causal:      { bed:'keys', theme:'gates', greeting:'boat', detail:'reservoir' },
};

// Permanent room IDs match buildings.js. Rooms sharing a recording can
// differ in pitch, perspective and flooring.
export const rooms = {
  fen:          ['hearth',    'stone', .94],
  net:          ['netting',   'wood',  1],
  post:         ['letters',   'wood',  1],
  bottle:       ['optics',    'stone', 1.08],
  widow:        ['hearth',    'wood',  1.06],
  window:       ['optics',    'stone', .9],
  apprentice:   ['horology',  'wood',  1],
  neris:        ['hearth',    'wood',  .85],
  cartographer: ['letters',   'wood',  .91],
  prism:        ['optics',    'stone', 1],
  astronomer:   ['optics',    'wood',  .83],
  miner:        ['horology',  'stone', .78],
  pilgrim:      ['hearth',    'wood',  1.12],
  pockets:      ['letters',   'wood',  .84],
  snow:         ['optics',    'stone', 1.14],
  garden:       ['nursery',   'wood',  1],
  mould:        ['furnace',   'stone', 1],
  shepherd:     ['nursery',   'stone', .83],
  counter:      ['reservoir', 'wood',  1.08],
  nurse:        ['furnace',   'wood',  .89],
  name:         ['nursery',   'stone', 1.13],
  bellpress:    ['horology',  'stone', .87],
  archive:      ['reservoir', 'wood',  .92],
  casting:      ['furnace',   'stone', .8],
  hospital:     ['ward',      'stone', .95],
  scribe:       ['scribe',    'wood',  1],
  clerk:        ['scribe',    'stone', .89],
  village:      ['ward',      'wood',  1.06],
  rain:         ['reservoir', 'stone', 1],
};

export const creatures = {
  'noise-gremlin':'gremlin', outlier:null, 'base-rate-basilisk':'basilisk', 'forking-paths-hydra':'hydra',
  'commutator-imp':'imp', 'singular-shade':'shade', 'saddle-wyvern':'wyvern', 'dimension-leviathan':'leviathan',
  'flat-prior-phantom':'phantom', 'overdispersion-ogre':'ogre', 'divergence-djinn':'djinn', 'overfit-kraken':'kraken',
  confounder:'confounder', 'mediator-mimic':'mimic', 'collider-golem':'golem', 'simpsons-chimera':'chimera',
};

const groups = {
  music: ['title','study','council','dawn','tension',...Object.values(islands).map(i=>i.theme)],
  ambience: ['tide','engine','birds','idle',...Object.values(islands).map(i=>i.bed),...Object.values(rooms).map(r=>r[0])],
  effects: [
    'swing','shut','sand1','stone1','grass1','wood1','snow1','journal','map','select','save',
    'chirp','ink','hint','correct','again','evidence','seal','unlock',
    'gears','release','shutters','chain','solved','shell','first','second','blow','reply','hatch',
    'offshore','submerge','drawing','key4','key3','key2','key1','stop','kettle',
    ...Object.values(islands).map(i=>i.greeting),...Object.values(creatures).filter(Boolean),
  ],
};
export const sounds = Object.fromEntries(Object.entries(groups).flatMap(([bus,keys]) =>
  keys.map(id => [id, {bus, url:'/octopi/game/media/audio/'+id+'.mp3'}])));

export const soundDefaults = {
  sound:true, music:65, ambience:55, effects:70, cinematics:85, studyAudio:'Quiet ambience',
};
