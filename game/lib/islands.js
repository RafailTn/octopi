// How each island is laid out, by hand. Pure data: worldgen.js turns a layout
// and the course into a map.
//
// An island is a few "rooms" set on a coarse grid of cells: the harbour, one
// room per unit of the track (a district), and extra rooms that hold no
// lessons (a headland, a works, an observatory). Rooms in neighbouring cells
// can be joined:
//   - the harbour to the first district and each district to the next, always;
//   - an extra room to the room it belongs to (`of`);
//   - `shortcuts`, between any two neighbours.
// A join between rooms of different districts is a gate of the later district,
// so a shortcut opens with that district and never before it.
//
// The size of a room follows from how many lessons it holds, so the course can
// grow without a layout being edited; a track with more units than its layout
// lists gets the rest set out in a line (see layoutFor).
//
// rooms[key] says what else stands in a room: a landmark (props.js), things to
// find (discoveries.js) and a fieldwork site (fieldwork/).

// Each island has its own climate, which sets the colour of its ground and
// water, what grows there and what the weather does (world.js, engrave.js,
// ambient.js): a windy temperate coast, a snowbound height, a wet forest and
// dry keys.
export const THEMES = {
  // Driftwood Isle: low islets with wide beaches, joined by plank bridges
  drift: { climate: 'coast', base: 'GRASS', sep: 'water', shore: 3, gapHalf: 2, wob: 2, round: 3, beach: 2, pad: 3, bridge: 'PLANK', road: 'PATH', turn: 0.4, wind: 2.6, woods: 0.7, reeds: 0.7, flowers: 0.74, rocks: 0.07, ponds: 0.8, lamp: 'lamp', orchard: false },
  // The Lattice: square terraces between straight canals, flagged ways, planted rows
  lattice: { climate: 'alpine', base: 'GRASS', sep: 'water', shore: 2, gapHalf: 1, wob: 0, round: 0, beach: 0, pad: 2, bridge: 'FLOOR', road: 'FLOOR', turn: 6, wind: 0, woods: 0.5, reeds: 0.86, flowers: 0.84, rocks: 0, ponds: 0.3, lamp: 'stone', orchard: true },
  // Golem Reef: one wooded island, its valleys parted by ridges
  reef: { climate: 'tropic', base: 'GRASS', sep: 'ridge', shore: 3, gapHalf: 0, wob: 2, round: 3, beach: 1, pad: 3, bridge: 'PLANK', road: 'PATH', turn: 0.4, wind: 3.2, woods: 0.46, reeds: 0.6, flowers: 0.74, rocks: 0.04, ponds: 0.6, lamp: 'lamp', orchard: false },
  // Arrowhead Keys: sandy keys with channels, joined by bridges
  keys: { climate: 'arid', base: 'GRASS', sep: 'water', shore: 3, gapHalf: 2, wob: 2, round: 4, beach: 3, pad: 3, bridge: 'PLANK', road: 'PATH', turn: 1.2, wind: 1.6, woods: 0.8, reeds: 0.84, flowers: 0.9, rocks: 0.1, ponds: 1, lamp: 'post', orchard: false },
};

export const LAYOUTS = {
  foundations: {
    theme: 'drift',
    harbour: { at: [1, 0], dock: 'n' },
    districts: [[1, 1], [2, 1]],
    extras: [
      { at: [0, 0], of: 'h', name: 'Lantern Point', landmark: 'lighthouse', site: 'long-run', finds: ['bernoulli-1713'] },
      { at: [0, 1], of: 0, name: 'The Flats', landmark: 'stage', site: 'two-nets', finds: ['laplace-1774'] },
      { at: [2, 0], of: 1, name: 'The Weather Station', landmark: 'vane', finds: ['fisher-1935'] },
    ],
    shortcuts: [['h', 'x2']],
    rooms: {
      h: { landmark: 'well' },
      0: { landmark: 'stones', landmarkDx: 4, finds: ['kolmogorov-1933'] },
      1: { landmark: 'well', finds: ['gosset-1908'] },
    },
  },
  maths: {
    theme: 'lattice',
    harbour: { at: [0, 0], dock: 'n' },
    districts: [[1, 0], [2, 0], [3, 0], [3, 1], [2, 1], [1, 1], [0, 1], [0, 2], [1, 2], [2, 2]],
    extras: [{ at: [3, 2], of: 9, name: 'Frost Observatory', landmark: 'observatory', finds: ['cortes-vapnik-1995'] }],
    shortcuts: [['h', 6], [0, 5], [1, 4], [5, 8], [4, 9]],
    rooms: {
      h: { landmark: 'stones' }, 0: { landmark: 'orrery', site: 'beam-frame', finds: ['cayley-1858'] }, 1: { landmark: 'stones', finds: ['descartes-1637'] },
      2: { landmark: 'column' }, 3: { landmark: 'orrery' }, 4: { landmark: 'column' }, 5: { landmark: 'stones', finds: ['cauchy-1847'] },
      6: { landmark: 'column', finds: ['legendre-1805'] }, 7: { landmark: 'orrery', finds: ['pearson-1901'] }, 8: { landmark: 'stones', finds: ['dempster-1977'] }, 9: { landmark: 'column' },
    },
  },
  modelling: {
    theme: 'reef',
    harbour: { at: [0, 0], dock: 'n' },
    districts: [[1, 0], [2, 0], [2, 1], [1, 1], [0, 1], [0, 2], [1, 2], [2, 2]],
    extras: [{ at: [3, 0], of: 1, name: 'The Gauge House', landmark: 'gauge', site: 'tide-gauge', finds: ['galton-1886'] }],
    shortcuts: [['h', 4], [0, 3], [3, 6]],
    rooms: {
      h: { landmark: 'well' }, 0: { landmark: 'hut', site: 'lighthouse-log', finds: ['bayes-1763'] }, 1: { landmark: 'well' }, 2: { landmark: 'hut', finds: ['simpson-1951'] },
      3: { landmark: 'stones', finds: ['akaike-1974'] }, 4: { landmark: 'hut', finds: ['metropolis-1953'] }, 5: { landmark: 'well', finds: ['nelder-1972'] },
      6: { landmark: 'hut', finds: ['stein-1956'] }, 7: { landmark: 'stones', finds: ['box-1976'] },
    },
  },
  causal: {
    theme: 'keys',
    harbour: { at: [0, 3], dock: 's' },
    districts: [[0, 2], [0, 1], [0, 0], [1, 0], [1, 1]],
    extras: [{ at: [1, 2], of: 0, name: 'The Sluice Works', landmark: 'sluice', site: 'sluices', finds: ['snow-1854'] }],
    shortcuts: [[1, 4]],
    rooms: {
      h: { landmark: 'well' }, 0: { landmark: 'wheel' }, 1: { landmark: 'sluice', finds: ['wright-1921'] }, 2: { landmark: 'wheel', finds: ['neyman-1923'] },
      3: { landmark: 'sluice', finds: ['rosenbaum-1983'] }, 4: { landmark: 'wheel', finds: ['spirtes-1993'] },
    },
  },
};

// The layout for a track with n units. A track with no layout of its own, or
// with more units than its layout lists, has the rest set out below the last
// one (or wherever the nearest free cell is), so nothing is ever left unplaced.
export function layoutFor(trackId, n) {
  const base = LAYOUTS[trackId] || { theme: 'drift', harbour: { at: [0, 0], dock: 'n' }, districts: [], extras: [], shortcuts: [], rooms: {} };
  const districts = base.districts.slice(0, n).map(c => [...c]);
  const taken = new Set([base.harbour.at, ...districts, ...(base.extras || []).map(e => e.at)].map(c => c.join(',')));
  let last = districts[districts.length - 1] || base.harbour.at;
  while (districts.length < n) {
    const next = [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([dx, dy]) => [last[0] + dx, last[1] + dy]).find(c => c[0] >= 0 && c[1] >= 0 && !taken.has(c.join(',')));
    if (!next) throw new Error(`no room left to lay out unit ${districts.length} of ${trackId}`);
    taken.add(next.join(','));
    districts.push(next);
    last = next;
  }
  return { ...base, districts };
}
