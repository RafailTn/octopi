// The walkable world, generated from the course. Pure: no DOM, no dates; the
// same course always gives the same map.
//
// One island per track, laid out top to bottom:
//   the harbour (dock, Tide Pool, camp, spawn point), then one district per unit.
// A district is entered through a gap in a rock ridge. A winding path runs down
// it; each lesson's keeper stands beside the path with a clear tile between, and
// an investigation site (if the lesson has one) stands just beyond its keeper.
// The district ends with a sign and the gate guardian of its checkpoint.
// Every object touches a clear tile that touches the path, so everything is
// reachable whatever trees the decoration pass scatters.
//
// Each keeper also has a "slot": a reserved clear tile below it where the
// monster or a review creature can stand without blocking the way.

import { RNG } from '../../engine/rng.js';

export const TILE = { WATER: 0, SAND: 1, GRASS: 2, PATH: 3, ROCK: 4, TREE: 5, REED: 6, PLANK: 7 };
const { WATER, SAND, GRASS, PATH, ROCK, TREE, REED, PLANK } = TILE;
const WALK = new Set([SAND, GRASS, PATH, REED, PLANK]);
export const WIDTH = 23;
const LEFT = 3, RIGHT = 19, MID = 11, PX_MIN = 7, PX_MAX = 15;

// track: { id, units: [{ title, entries: [{ id, linked? }] }] }
// caseIds: lesson ids that have an investigation; extraCases: investigations
// with no lesson, placed in this island's harbour.
export function generate(track, { caseIds = [], extraCases = [] } = {}) {
  const rng = new RNG(`world#${track.id}`);
  const rows = [], objects = [], reserved = new Set(), districts = [];
  const hasCase = new Set(caseIds);
  const key = (x, y) => `${x},${y}`;
  const row = fill => {
    const r = new Array(WIDTH).fill(WATER);
    for (let x = 2; x <= 20; x++) r[x] = x === 2 || x === 20 ? SAND : fill;
    rows.push(r);
    return rows.length - 1;
  };
  const set = (x, y, t) => { rows[y][x] = t; };
  const keep = (x, y) => reserved.add(key(x, y));
  const place = (o, ...clear) => { objects.push(o); keep(o.x, o.y); for (const [x, y] of clear) keep(x, y); };

  // ---- the harbour
  rows.push(new Array(WIDTH).fill(WATER));
  const jetty = rows.push(new Array(WIDTH).fill(WATER)) - 1;
  set(MID, jetty, PLANK);
  const top = rows.length;
  for (let i = 0; i < 7; i++) row(SAND);
  place({ kind: 'dock', x: MID, y: jetty }, [MID, top]);
  place({ kind: 'pool', x: 6, y: top + 1 }, [6, top + 2]);
  place({ kind: 'camp', x: 16, y: top + 1 }, [16, top + 2]);
  const spawn = { x: MID, y: top + 3 };
  keep(spawn.x, spawn.y);
  const harbourSlot = { x: 15, y: top + 5 };
  keep(harbourSlot.x, harbourSlot.y);
  const caseSpots = [[6, top + 5], [4, top + 3], [18, top + 3]];
  extraCases.slice(0, caseSpots.length).forEach((id, i) => place({ kind: 'case', id, x: caseSpots[i][0], y: caseSpots[i][1] }, [caseSpots[i][0], caseSpots[i][1] - 1]));
  for (let y = top + 4; y < rows.length; y++) set(MID, y, PATH);

  // ---- districts
  let px = MID;
  const pathRow = y => set(px, y, PATH);
  track.units.forEach((u, ui) => {
    const ridge = row(ROCK);
    set(2, ridge, ROCK); set(20, ridge, ROCK);   // the ridge runs down to the water: no way round by the beach
    for (let x = px - 1; x <= px + 1; x++) set(x, ridge, PATH);
    const gate = [px - 1, px, px + 1].map(x => ({ x, y: ridge }));
    pathRow(row(GRASS));
    const entries = u.entries.filter(Boolean);
    for (let b = 0; b < Math.ceil(entries.length / 2); b++) {
      const y0 = rows.length;
      for (let k = 0; k < 4; k++) pathRow(row(GRASS));
      [entries[2 * b], entries[2 * b + 1]].forEach((e, side) => {
        if (!e) return;
        const dir = side ? 1 : -1, kx = px + 2 * dir, ky = y0 + 1;
        place({ kind: 'keeper', id: e.id, linked: Boolean(e.linked), unit: ui, x: kx, y: ky, slot: { x: kx, y: ky + 1 } },
          [px + dir, ky], [kx, ky + 1], [px + dir, ky + 1]);
        // the site's approach joins the path along the clear top row of the band
        if (!e.linked && hasCase.has(e.id)) place({ kind: 'case', id: e.id, x: px + 4 * dir, y: ky }, [px + 3 * dir, ky], [px + dir, y0], [px + 2 * dir, y0], [px + 3 * dir, y0]);
      });
      // wind the path on the last row of the band
      const npx = Math.max(PX_MIN, Math.min(PX_MAX, px + rng.int(7) - 3));
      for (let x = Math.min(px, npx); x <= Math.max(px, npx); x++) set(x, y0 + 3, PATH);
      px = npx;
    }
    const y0 = rows.length;
    for (let k = 0; k < 3; k++) pathRow(row(GRASS));
    place({ kind: 'sign', unit: ui, x: px - 2, y: y0 + 1 }, [px - 1, y0 + 1]);
    place({ kind: 'guardian', unit: ui, x: px + 2, y: y0 + 1 }, [px + 1, y0 + 1]);
    districts.push({ unit: ui, title: u.title, y0: ridge, y1: rows.length - 1, gate });
  });

  // ---- the far shore
  for (let i = 0; i < 2; i++) row(SAND);
  set(px, rows.length - 2, PATH);
  rows.push(new Array(WIDTH).fill(WATER), new Array(WIDTH).fill(WATER));

  // ---- decoration: trees and reeds on free grass, never on a reserved tile
  for (let y = 0; y < rows.length; y++) for (let x = LEFT; x <= RIGHT; x++) {
    if (rows[y][x] !== GRASS || reserved.has(key(x, y))) continue;
    const u = rng.uniform();
    if (u < 0.13) rows[y][x] = TREE;
    else if (u < 0.2) rows[y][x] = REED;
  }
  // a few rocks on the beaches of the harbour, for shape
  for (let y = top; y < top + 7; y++) for (const x of [3, 19]) if (!reserved.has(key(x, y)) && rng.uniform() < 0.3) rows[y][x] = ROCK;

  return { track: track.id, width: WIDTH, height: rows.length, tiles: rows, objects, spawn, harbourSlot, districts };
}

export const tileAt = (map, x, y) => (y >= 0 && y < map.height && x >= 0 && x < map.width ? map.tiles[y][x] : WATER);
export const walkable = (map, x, y) => WALK.has(tileAt(map, x, y));

// occupied(x, y): true where something stands (objects, the monster, creatures).
export function blockedFn(map, extra = []) {
  const taken = new Set([...map.objects, ...extra].map(o => `${o.x},${o.y}`));
  return (x, y) => !walkable(map, x, y) || taken.has(`${x},${y}`);
}

const STEPS = [[0, 1], [1, 0], [0, -1], [-1, 0]];

// Shortest path (4-neighbour) from `from` to any tile for which goal(x, y) is
// true, stepping only where blocked(x, y) is false. Returns the tiles after the
// start, or null. A path to the start itself is [].
export function findPath(map, from, goal, blocked) {
  if (goal(from.x, from.y)) return [];
  const prev = new Map([[`${from.x},${from.y}`, null]]);
  const queue = [[from.x, from.y]];
  for (let qi = 0; qi < queue.length; qi++) {
    const [x, y] = queue[qi];
    for (const [dx, dy] of STEPS) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (prev.has(k) || blocked(nx, ny)) continue;
      prev.set(k, `${x},${y}`);
      if (goal(nx, ny)) {
        const out = [];
        for (let c = k; c && c !== `${from.x},${from.y}`; c = prev.get(c)) { const [a, b] = c.split(',').map(Number); out.unshift({ x: a, y: b }); }
        return out;
      }
      queue.push([nx, ny]);
    }
  }
  return null;
}

// Tiles next to (x, y), where someone can stand to talk to whatever is there.
export const around = (x, y) => STEPS.map(([dx, dy]) => ({ x: x + dx, y: y + dy }));

// Each district is entered only through the gap in its ridge (`gate`): close
// those tiles and nothing in or below the district can be reached.

// The district a row belongs to (or null in the harbour).
export const districtAt = (map, y) => map.districts.find(d => y >= d.y0 && y <= d.y1) || null;
