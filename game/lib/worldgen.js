import { LAMPS, CAMP_SIZE, FACADE_SIZE, landmarkSize } from './props.js';
import { districtLandmark, repairDisplay } from './landmarks.js';
import { outpostLessons, postId } from './territories.js';
import { buildings, buildingFor } from './buildings.js';
import { connectBuildingApproaches, makeApproachPlanner } from './building-approaches.js';
// The walkable world, generated from the course and a hand-made layout
// (islands.js). Pure: no DOM, no dates; the same course always gives the same map.
//
// An island is a set of rooms on a coarse grid: the harbour, one district per
// unit, and extra rooms with no lessons. Each room is a piece of land whose
// size follows from what it holds. Rooms are parted by water or by a ridge and
// joined only by connectors (bridges, gaps); a connector between two
// districts is a gate of the later one, so closing a district's gates, and
// those of every district after it, cuts it off entirely.
//
// Inside a room, places stand on a loose lattice of plots. A keeper has a
// clear walkway in front, a "slot" beside it where the monster or a mob can
// stand, and its investigation (if any) on the other side. Roads are routed
// from the way in, through a square with the room's landmark, to the way out,
// with a lane to every plot and a second way through for a loop. Woods fill
// the ground away from the roads, so the roads run through clearings. Spare
// plots become ponds, groves and the nooks where things can be found.
//
// Every object stands next to a reserved clear tile that is joined to a road,
// so everything can be reached whatever the scenery does.

import { RNG } from '../../engine/rng.js';
import { layoutFor, THEMES } from './islands.js';

export const TILE = { WATER: 0, SAND: 1, GRASS: 2, PATH: 3, ROCK: 4, TREE: 5, REED: 6, PLANK: 7, SHALLOW: 8, FLOOR: 9, FLOWER: 10, WALL: 11 };
const { WATER, SAND, GRASS, PATH, ROCK, TREE, REED, PLANK, SHALLOW, FLOOR, FLOWER } = TILE;
const WALK = new Set([SAND, GRASS, PATH, REED, PLANK, SHALLOW, FLOOR, FLOWER]);
const ROAD = new Set([PATH, FLOOR]);
const CW = 5, CH = 4, BORDER = 5;

const hash = (x, y, k = 0) => {
  let n = (x * 374761393 + y * 668265263 + k * 1442695041) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
const smooth = t => t * t * (3 - 2 * t);
function vnoise(x, y, k = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = smooth(x - xi), yf = smooth(y - yi);
  const a = hash(xi, yi, k), b = hash(xi + 1, yi, k), c = hash(xi, yi + 1, k), d = hash(xi + 1, yi + 1, k);
  return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
}

// track: { id, units: [{ title, entries: [{ id, linked? }] }] }
// caseIds: lesson ids that have an investigation; extraCases: investigations
// with no lesson, placed in this island's harbour.
export function generate(track, { caseIds = [], extraCases = [], halls = [], posts = [] } = {}) {
  const L = layoutFor(track.id, track.units.length), th = THEMES[L.theme];
  const rng = new RNG(`world2#${track.id}`);
  const hasCase = new Set(caseIds);
  const base = TILE[th.base], roadT = TILE[th.road], bridgeT = TILE[th.bridge];
  const specOf = k => (L.rooms || {})[k] || {};

  // ---- rooms and their sizes
  const rooms = [{ key: 'h', kind: 'harbour', unit: -1, at: L.harbour.at, title: 'Harbour', spec: specOf('h'), entries: [] }];
  track.units.forEach((u, i) => rooms.push({ key: String(i), kind: 'district', unit: i, at: L.districts[i], title: u.title, spec: specOf(i), entries: u.entries.filter(Boolean) }));
  (L.extras || []).forEach((e, i) => {
    const unit = e.of === 'h' ? -1 : e.of;
    if (unit < track.units.length) rooms.push({ key: `x${i}`, kind: 'extra', unit, parent: String(e.of), at: e.at, title: e.name, spec: e, entries: [] });
  });
  const byKey = new Map(rooms.map(r => [r.key, r]));
  const cellKey = c => `${c[0]},${c[1]}`;
  const atCell = new Map(rooms.map(r => [cellKey(r.at), r]));
  if (atCell.size !== rooms.length) throw new Error(`two rooms of ${track.id} share a cell`);
  const extras = r => (r.spec.finds || []).length + (r.spec.site ? 1 : 0);
  const lattice = r => {
    const slots = r.kind === 'harbour' ? 3 + Math.min(3, extraCases.length) + extras(r) : r.kind === 'extra' ? 2 + extras(r) : r.entries.length + 2 + extras(r);
    let best = null;
    for (let cols = 2; cols <= 7; cols++) {
      const rows = Math.max(2, Math.ceil(slots / cols)), score = Math.abs(cols * CW - rows * CH * 1.45) + (cols * rows - slots) * 0.8;
      if (!best || score < best.score) best = { cols, rows, score };
    }
    return best;
  };
  const edge = th.pad + 2 + th.shore;                // from the cell's side to the lattice
  for (const r of rooms) { r.lat = lattice(r); r.needW = r.lat.cols * CW + 2 * edge; r.needH = r.lat.rows * CH + 2 * edge; }
  const nx = Math.max(...rooms.map(r => r.at[0])) + 1, ny = Math.max(...rooms.map(r => r.at[1])) + 1;
  const colW = Array.from({ length: nx }, (_, c) => Math.max(0, ...rooms.filter(r => r.at[0] === c).map(r => r.needW)));
  const rowH = Array.from({ length: ny }, (_, c) => Math.max(0, ...rooms.filter(r => r.at[1] === c).map(r => r.needH)));
  const X0 = colW.map((_, c) => BORDER + colW.slice(0, c).reduce((s, v) => s + v, 0)), Y0 = rowH.map((_, c) => BORDER + rowH.slice(0, c).reduce((s, v) => s + v, 0));
  const width = BORDER * 2 + colW.reduce((s, v) => s + v, 0), height = BORDER * 2 + rowH.reduce((s, v) => s + v, 0);

  const tiles = Array.from({ length: height }, () => new Array(width).fill(WATER));
  const beachRocks = new Set();
  const region = Array.from({ length: height }, () => new Array(width).fill(-1));
  const objects = [], props = [], reserved = new Set(), solid = new Set(), noRoad = new Set();
  const key = (x, y) => y * width + x;
  const inMap = (x, y) => x >= 0 && y >= 0 && x < width && y < height;
  const at = (x, y) => (inMap(x, y) ? tiles[y][x] : WATER);
  const set = (x, y, t) => { tiles[y][x] = t; };
  const keep = (x, y) => reserved.add(key(x, y));
  const place = (o, ...clear) => { objects.push(o); keep(o.x, o.y); solid.add(key(o.x, o.y)); noRoad.add(key(o.x, o.y)); for (const [x, y] of clear) keep(x, y); return o; };
  const prop = (kind, x, y, more = {}) => { props.push({ kind, x, y, ...more }); keep(x, y); solid.add(key(x, y)); noRoad.add(key(x, y)); };

  // ---- land: each room's cell, drawn in from its sides, with a wavering coast
  const SIDES = { w: [-1, 0], e: [1, 0], n: [0, -1], s: [0, 1] };
  rooms.forEach((r, ri) => {
    const [cx, cy] = r.at;
    r.index = ri;
    r.cell = { x0: X0[cx], y0: Y0[cy], x1: X0[cx] + colW[cx] - 1, y1: Y0[cy] + rowH[cy] - 1 };
    r.nb = Object.fromEntries(Object.entries(SIDES).map(([s, [dx, dy]]) => [s, atCell.get(cellKey([cx + dx, cy + dy])) || null]));
    const inset = s => (r.nb[s] ? th.gapHalf : th.shore);
    r.land = { x0: r.cell.x0 + inset('w'), y0: r.cell.y0 + inset('n'), x1: r.cell.x1 - inset('e'), y1: r.cell.y1 - inset('s') };
    r.anchors = [];
    const wet = s => !(th.sep === 'ridge' && r.nb[s]);       // this side meets water
    const { x0, y0, x1, y1 } = r.land;
    for (let y = r.cell.y0; y <= r.cell.y1; y++) for (let x = r.cell.x0; x <= r.cell.x1; x++) region[y][x] = ri;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const d = { w: x - x0, e: x1 - x, n: y - y0, s: y1 - y };
      let land = true;
      for (const s of ['w', 'e', 'n', 's']) {
        if (!wet(s) || !th.wob) continue;
        const along = s === 'w' || s === 'e' ? y : x;
        if (d[s] < Math.floor(vnoise(along / 2.7, ri * 3.1 + 0.5, 20 + 'wens'.indexOf(s)) * (th.wob + 1))) land = false;
      }
      for (const [a, b] of [['n', 'w'], ['n', 'e'], ['s', 'w'], ['s', 'e']]) if (th.round && wet(a) && wet(b) && d[a] + d[b] < th.round) land = false;
      if (!land) continue;
      set(x, y, base);
      if (th.sep === 'ridge' && ['w', 'e', 'n', 's'].some(s => r.nb[s] && d[s] === 0)) set(x, y, ROCK);
    }
  });

  // ---- joins between rooms
  const districts = track.units.map((u, i) => ({ unit: i, title: u.title, gate: [], room: byKey.get(String(i)).index, rect: byKey.get(String(i)).cell }));
  const links = [];
  const link = (a, b, main) => { const ra = byKey.get(String(a)), rb = byKey.get(String(b)); if (ra && rb) links.push({ a: ra, b: rb, main }); };
  if (track.units.length) link('h', 0, true);
  for (let i = 0; i + 1 < track.units.length; i++) link(i, i + 1, true);
  for (const r of rooms) if (r.kind === 'extra') link(r.parent, r.key, false);
  for (const [a, b] of L.shortcuts || []) link(a, b, false);
  for (const lk of links) {
    const { a, b } = lk, dx = b.at[0] - a.at[0], dy = b.at[1] - a.at[1];
    if (Math.abs(dx) + Math.abs(dy) !== 1) throw new Error(`${track.id}: rooms ${a.key} and ${b.key} are joined but are not neighbours`);
    const horiz = dx !== 0, first = dx > 0 || dy > 0 ? a : b, second = first === a ? b : a, w = lk.main ? 2 : 1;
    const P = (al, c) => (horiz ? [al, c] : [c, al]);
    const lo = horiz ? Math.max(first.land.y0, second.land.y0) : Math.max(first.land.x0, second.land.x0);
    const hi = horiz ? Math.min(first.land.y1, second.land.y1) : Math.min(first.land.x1, second.land.x1);
    const m = th.pad + 3, span = Math.max(0, hi - m - w + 1 - (lo + m));
    const cross = lo + m + Math.floor(span * (0.2 + 0.6 * rng.uniform()));
    const e1 = horiz ? first.land.x1 : first.land.y1, e2 = horiz ? second.land.x0 : second.land.y0;
    for (let al = e1 - th.pad; al <= e2 + th.pad; al++) for (let k = 0; k < w; k++) {
      const [x, y] = P(al, cross + k);
      set(x, y, at(x, y) === WATER ? bridgeT : roadT);
      keep(x, y);
    }
    const a1 = P(e1 - th.pad, cross), a2 = P(e2 + th.pad, cross);
    first.anchors.push({ x: a1[0], y: a1[1], lk, horiz, w, cross, to: second });
    second.anchors.push({ x: a2[0], y: a2[1], lk, horiz, w, cross, to: first });
    if (a.unit !== b.unit) {
      const later = a.unit > b.unit ? a : b, gap = e2 - e1 - 1;
      const g = later === second ? e2 - (gap > 0 ? 1 : 0) : e1 + (gap > 0 ? 1 : 0);
      // All blocking tiles share one gatehouse, anchored at the bridge edge.
      const [left, top] = P(g, cross);
      const centre = left + (horiz ? .5 : w / 2), foot = top + (horiz ? w : 1) - .05;
      for (let part = 0; part < w; part++) {
        const [x, y] = P(g, cross + part);
        districts[later.unit].gate.push({ x, y, shortcut: !lk.main, part, centre, foot, span: w, vertical: horiz, size: lk.main ? 3.6 : 2.8 });
      }
    }
  }

  // ---- beaches: land near the water turns to sand
  if (th.beach) {
    const sand = [];
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      if (tiles[y][x] !== base) continue;
      let near = 9;
      for (let dy = -th.beach; dy <= th.beach; dy++) for (let dx = -th.beach; dx <= th.beach; dx++) if (at(x + dx, y + dy) === WATER) near = Math.min(near, Math.max(Math.abs(dx), Math.abs(dy)));
      if (near <= th.beach && (near < th.beach || hash(x, y, 31) < 0.55)) sand.push([x, y]);
    }
    for (const [x, y] of sand) set(x, y, SAND);
  }

  // ---- routing roads inside a room: cheapest way over the land, with a
  // price on turning (high for straight flagged ways, low for winding paths)
  const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  function route(r, from, goal, { reuse = 0.3, avoid = null } = {}) {
    const { x0, y0, x1, y1 } = r.land;
    const cost = (x, y) => {
      if (x < x0 || y < y0 || x > x1 || y > y1 || noRoad.has(key(x, y))) return Infinity;
      const t = tiles[y][x];
      if (ROAD.has(t)) return avoid?.has(key(x, y)) ? 7 : reuse;
      if (t !== base && t !== SAND && t !== FLOWER) return Infinity;
      const shore = Math.min(x - x0, x1 - x, y - y0, y1 - y) < th.pad ? 3 : 0;
      return 1 + th.wind * vnoise(x / 2.3, y / 2.3, 77) + shore + (t === SAND ? 1.5 : 0) + (reserved.has(key(x, y)) ? 0 : 0.3);
    };
    const best = new Map(), prev = new Map(), heap = [];
    const push = (c, x, y, d, p) => { const k = key(x, y) * 4 + d; if (best.has(k) && best.get(k) <= c) return; best.set(k, c); prev.set(k, p); heap.push([c, x, y, d]); let i = heap.length - 1; while (i > 0) { const q = (i - 1) >> 1; if (heap[q][0] <= heap[i][0]) break; [heap[q], heap[i]] = [heap[i], heap[q]]; i = q; } };
    const pop = () => { const top = heap[0], end = heap.pop(); if (heap.length) { heap[0] = end; let i = 0; for (;;) { const l = 2 * i + 1, rr = l + 1; let s = i; if (l < heap.length && heap[l][0] < heap[s][0]) s = l; if (rr < heap.length && heap[rr][0] < heap[s][0]) s = rr; if (s === i) break; [heap[s], heap[i]] = [heap[i], heap[s]]; i = s; } } return top; };
    for (let d = 0; d < 4; d++) push(0, from.x, from.y, d, -1);
    while (heap.length) {
      const [c, x, y, d] = pop(), k = key(x, y) * 4 + d;
      if (best.get(k) < c) continue;
      if (goal(x, y) && !(x === from.x && y === from.y)) {
        const out = [];
        for (let q = k; q !== -1; q = prev.get(q)) { const t = q >> 2; const p = { x: t % width, y: Math.floor(t / width) }; if (!out.length || out[0].x !== p.x || out[0].y !== p.y) out.unshift(p); }
        return out;
      }
      for (let e = 0; e < 4; e++) {
        const nx2 = x + DIR[e][0], ny2 = y + DIR[e][1], step = cost(nx2, ny2);
        if (step === Infinity) continue;
        push(c + step + (e === d ? 0 : th.turn), nx2, ny2, e, k);
      }
    }
    return null;
  }
  const pave = (path, wide = false) => {
    if (!path) return;
    path.forEach((p, i) => {
      const lay = (x, y) => { const t = at(x, y); if (t === base || t === SAND || t === FLOWER) set(x, y, roadT); keep(x, y); };
      lay(p.x, p.y);
      if (!wide || !i) return;
      const q = path[i - 1], [wx, wy] = q.x !== p.x ? [p.x, p.y + 1] : [p.x + 1, p.y];
      const t = at(wx, wy);
      if (!noRoad.has(key(wx, wy)) && (t === base || t === SAND || t === FLOWER || ROAD.has(t))) lay(wx, wy);
    });
  };
  const isRoad = (x, y) => ROAD.has(at(x, y));

  // ---- the harbour's jetty
  const hr = rooms[0], dockSide = L.harbour.dock || 'n';
  if (hr.nb[dockSide]) throw new Error(`${track.id}: the dock faces another room`);
  let spawn, dockFoot;
  {
    const [dx, dy] = SIDES[dockSide], horiz = dx !== 0;
    const mid = horiz ? Math.floor((hr.land.y0 + hr.land.y1) / 2) : Math.floor((hr.land.x0 + hr.land.x1) / 2);
    const e = dockSide === 'n' ? hr.land.y0 : dockSide === 's' ? hr.land.y1 : dockSide === 'w' ? hr.land.x0 : hr.land.x1;
    const out = dockSide === 'n' || dockSide === 'w' ? -1 : 1;
    const P = al => (horiz ? [al, mid] : [mid, al]);
    for (let k = -th.pad; k <= 3; k++) { const [x, y] = P(e + out * k); set(x, y, at(x, y) === WATER ? PLANK : roadT); keep(x, y); }
    const [qx, qy] = P(e + out * 4);
    set(qx, qy, PLANK);
    place({ kind: 'dock', x: qx, y: qy });
    const [sx, sy] = P(e + out * 2), [fx, fy] = P(e - out * th.pad);
    spawn = { x: sx, y: sy, face: [-dx, -dy] };
    dockFoot = { x: fx, y: fy };
    keep(sx, sy);
  }

  // ---- inside each room
  let harbourSlot = null;
  const trunks = [], facades = [];
  for (const r of rooms) {
    const { land } = r, pad = th.pad + 2;
    const U = { x0: land.x0 + pad, y0: land.y0 + pad, x1: land.x1 - pad, y1: land.y1 - pad };
    const cols = Math.floor((U.x1 - U.x0 + 1) / CW), rows = Math.floor((U.y1 - U.y0 + 1) / CH);
    const offX = U.x0 + Math.floor((U.x1 - U.x0 + 1 - cols * CW) / 2), offY = U.y0 + Math.floor((U.y1 - U.y0 + 1 - rows * CH) / 2);
    const cells = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) cells.push({ i, j, ox: offX + i * CW, oy: offY + j * CH, cx: offX + i * CW + 2, cy: offY + j * CH + 1 });
    // the ways in and out
    const main = r.anchors.filter(a => a.lk.main);
    const entry = r.kind === 'harbour' ? dockFoot : r.kind === 'extra' ? r.anchors[0] : main.find(a => a.to.unit < r.unit) || r.anchors[0];
    const exit = r.kind === 'extra' ? null : main.find(a => a.to.unit > r.unit) || null;
    // the square: the plot nearest the middle
    const mx = (land.x0 + land.x1) / 2, my = (land.y0 + land.y1) / 2;
    const plaza = cells.reduce((b, c) => (Math.hypot(c.cx - mx, c.cy - my) < Math.hypot(b.cx - mx, b.cy - my) ? c : b));
    plaza.used = true;
    const pc = { x: plaza.cx, y: plaza.cy + 1 };
    r.centre = pc;
    // Most landmarks occupy the upper-right corner. The customs stones
    // stand farther east on the grass, leaving that corner open to traffic.
    const kind = r.spec.landmark || 'stones';
    const landmarkX = pc.x + (r.spec.landmarkDx ?? 1);
    const facade = {x:landmarkX+.5, y:pc.y-.14, size:landmarkSize(kind,districtLandmark(track.id,r.key))};
    const display=repairDisplay(track.id,r.key,facade);
    prop(kind, landmarkX, pc.y - 1, { landmark: true, room: r.index, facade, display });
    // Outside the plaza, keep the whole arch clear of lanes passing behind it.
    if (Math.abs(landmarkX - pc.x) > 1) {
      for (let x = Math.floor(facade.x-facade.size/2); x < facade.x+facade.size/2; x++)
        for (let y = Math.floor(facade.y-facade.size); y < facade.y; y++) noRoad.add(key(x,y));
    }
    // Keep pond edges off the full base, including any reward stand.
    // These reservations do not block the plaza or its approaches.
    for(const part of display ? [facade,display] : [facade]){
      facades.push(part);
      for(let x=Math.floor(part.x-part.size/2);x<part.x+part.size/2;x++)
        keep(x,Math.floor(part.y));
    }
    for (let y = pc.y-1; y <= pc.y+1; y++) for (let x = pc.x-1; x <= pc.x+1; x++) {
      if (x === landmarkX && y === pc.y-1) continue;
      set(x, y, roadT);
      keep(x, y);
    }
    const square = { x: pc.x, y: pc.y };
    // the sign at the way in, the guardian at the way out (or by the square, in the last district)
    const beside = (a, k) => (a.horiz ? [a.x, a.cross + k] : [a.cross + k, a.y]);
    if (r.kind === 'district') {
      const sa = main.find(a => a.to.unit < r.unit) || r.anchors[0];
      const [sx, sy] = beside(sa, sa.w + 1), [cx2, cy2] = beside(sa, sa.w);
      place({ kind: 'sign', unit: r.unit, x: sx, y: sy }, [cx2, cy2]);
      if (exit) {
        const [gx, gy] = beside(exit, -2), [dx2, dy2] = beside(exit, -1);
        place({ kind: 'guardian', unit: r.unit, x: gx, y: gy }, [dx2, dy2]);
      } else {
        place({ kind: 'guardian', unit: r.unit, x: pc.x - 2, y: pc.y - 1 }, [pc.x - 2, pc.y]);
        set(pc.x - 2, pc.y, roadT);
      }
    }
    // plots, in order along the way through
    const far = exit || { x: entry.x < mx ? land.x1 : land.x0, y: entry.y < my ? land.y1 : land.y0 };
    const ax = far.x - entry.x, ay = far.y - entry.y, al = Math.hypot(ax, ay) || 1;
    const along = c => ((c.cx - entry.x) * ax + (c.cy - entry.y) * ay) / al;
    const free = () => cells.filter(c => !c.used).sort((p, q) => along(p) - along(q) || p.j - q.j || p.i - q.i);
    const take = n => { const f = free(); if (f.length < n) throw new Error(`${track.id}: room ${r.key} has ${f.length} plots for ${n} places`); const out = n === 1 ? [f[Math.floor(f.length / 2)]] : Array.from({ length: n }, (_, k) => f[Math.round((k * (f.length - 1)) / (n - 1))]); for (const c of out) c.used = true; return out; };
    const walkways = [];
    // a plot: the thing at (kx, ky), a clear walkway along the row below it
    const plot = (c, make, { wide = 1, site = false } = {}) => {
      const kx = c.cx;
      let ky = c.cy + rng.int(2);
      // A telescope one plot behind a tall roof can disappear under the eaves.
      if (site && footprintsOverlap(facade,{x:kx+.5,y:ky+.86,size:1.8})) {
        ky = Math.floor(facade.y - facade.size - .86);
      }
      for (let x = kx - wide; x <= kx + wide; x++) keep(x, ky + 1);
      walkways.push({ x: kx, y: ky + 1 });
      return make(kx, ky);
    };
    if (r.kind === 'district') {
      const chosen = take(r.entries.length);
      r.entries.forEach((e, k) => plot(chosen[k], (kx, ky) => {
        const s = rng.int(2) ? 1 : -1, cased = !e.linked && hasCase.has(e.id);
        keep(kx + s, ky + 1); keep(kx + 2 * s, ky + 1); keep(kx - s, ky + 1);
        const slot = { x: kx - s, y: ky };
        keep(slot.x, slot.y); noRoad.add(key(slot.x, slot.y));
        place({ kind: 'keeper', id: e.id, linked: Boolean(e.linked), unit: r.unit, x: kx, y: ky, slot, look: [0, 1] }, [kx + s, ky]);
        noRoad.add(key(kx + s, ky));
        if (cased) place({ kind: 'case', id: e.id, x: kx + 2 * s, y: ky });
      }, { wide: 2 }));
    }
    if (r.kind === 'harbour') {
      const things = [{ kind: 'pool' }, { kind: 'camp' }, ...extraCases.slice(0, 3).map(id => ({ kind: 'case', id }))];
      const chosen = take(things.length);
      things.forEach((o, k) => plot(chosen[k], (kx, ky) => place({ ...o, x: kx, y: ky })));
      harbourSlot = { x: pc.x - 2, y: pc.y - 1 };
      keep(harbourSlot.x, harbourSlot.y); noRoad.add(key(harbourSlot.x, harbourSlot.y));
      keep(pc.x - 2, pc.y);
    }
    // a fieldwork site, and nooks with something to find; the rest of the plots are scenery
    if (r.spec.site) plot(take(1)[0], (kx, ky) => place({ kind: 'site', id: r.spec.site, x: kx, y: ky, room: r.index }), {site:true});
    const nooks = [];
    for (const id of r.spec.finds || []) {
      // furthest from the way in: something to go looking for
      const c = free().reverse()[0];
      if (!c) throw new Error(`${track.id}: room ${r.key} has no plot for ${id}`);
      c.used = true;
      plot(c, (kx, ky) => { place({ kind: 'find', id, x: kx, y: ky, room: r.index }); nooks.push({ x: kx, y: ky }); });
    }
    const spare = free();
    // ---- roads: the trunk from the way in through the square to the way out
    const hits = p => (x, y) => x === p.x && y === p.y;
    const trunk = [route(r, entry, hits(square)), exit ? route(r, square, hits(exit)) : null].filter(Boolean);
    for (const t of trunk) pave(t, true);
    trunks.push({ r, tiles: trunk.flat() });
    for (const a of r.anchors) if (a !== entry && a !== exit) pave(route(r, a, isRoadNot(a)));
    for (const w of walkways) if (!isRoad(w.x, w.y)) pave(route(r, w, (x, y) => isRoad(x, y)));
    // a second way through, for a loop
    if (exit && r.entries.length >= 4) pave(route(r, entry, hits(exit), { avoid: new Set(trunk.flat().map(p => key(p.x, p.y))) }));
    function isRoadNot(a) { return (x, y) => isRoad(x, y) && !(x === a.x && y === a.y) && Math.abs(x - a.x) + Math.abs(y - a.y) > 2; }

    // ---- scenery in the spare plots
    for (const c of spare) {
      const u = hash(c.cx, c.cy, 91);
      if (u < th.ponds * 0.5) {
        // a pond to wade through, fringed with reeds
        for (let dy = -1; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const x = c.cx + dx, y = c.cy + dy, e = (dx * dx) / 5.2 + ((dy - 0.5) * (dy - 0.5)) / 2.6;
          if (reserved.has(key(x, y)) || at(x, y) !== base) continue;
          if (e < 1) set(x, y, SHALLOW); else if (e < 1.9 && hash(x, y, 92) < 0.6) set(x, y, REED);
        }
        c.pond = true;
      } else if (u < 0.75) c.grove = true;
      else c.meadow = true;
    }
    r.cells = cells; r.nooks = nooks;
  }

  // Anchor the lodge on the first strip of solid shore beside the pier.
  // The irregular tidal edge can be several tiles inland of its nominal line.
  const inland = spawn.face[1];
  let quay = spawn.y;
  while (Math.abs(quay-spawn.y)<8 && [2,3,4,5].some(dx=>at(spawn.x+dx,quay)===WATER)) quay+=inland;
  const lodge = { x: spawn.x + 4, y: quay + .85, size: 4.25 };
  const structures = [lodge,
    ...facades,
    ...objects.filter(o => ['camp','dock','case','site'].includes(o.kind)).map(o => ({
      x:o.x+.5, y:o.y+.86, size:o.kind==='camp' ? CAMP_SIZE : 1.8,
    })),
    ...districts.flatMap(d => d.gate.filter(p => !p.part).map(p => ({
      x:p.centre, y:p.foot, size:p.size,
    }))),
  ];

  // ---- lamps along the trunk roads: they light as the district is learned
  const lampSize = LAMPS[th.lamp][2];
  // The guardian can be taller than a roadside lamp even one row back.
  const clearance = {sign:1.05, pool:1.85, guardian:1.6, find:.85};
  const occupiedArt = [...structures, ...objects.filter(o=>clearance[o.kind])
    .map(o=>({x:o.x+.5,y:o.y+.86,size:clearance[o.kind]}))];
  for (const { r, tiles: way } of trunks) {
    let n = 0;
    way.forEach((p, i) => {
      if (i % 6 !== 3) return;
      const spot = [[0,-1],[-1,0],[0,1],[1,0],[0,-2],[-2,0],[0,2],[2,0]]
        .map(([dx,dy])=>[p.x+dx,p.y+dy]).find(([x,y])=>
          !reserved.has(key(x,y)) && (at(x,y)===base || at(x,y)===SAND) &&
          x>r.land.x0+1 && x<r.land.x1-1 && y>r.land.y0+1 && y<r.land.y1-1 &&
          !occupiedArt.some(s=>footprintsOverlap(s,{x:x+.5,y:y+.95,size:lampSize})));
      if (spot) {
        prop(th.lamp, spot[0], spot[1], { lamp: true, room: r.index, n: n++ });
        occupiedArt.push({x:spot[0]+.5,y:spot[1]+.95,size:lampSize});
      }
    });
    r.lamps = n;
  }

  // ---- woods, reeds, flowers and rocks: by how far the ground is from a road
  const dist = new Map(), queue = [];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (reserved.has(key(x, y)) || ROAD.has(tiles[y][x])) { dist.set(key(x, y), 0); queue.push([x, y]); }
  for (let qi = 0; qi < queue.length; qi++) {
    const [x, y] = queue[qi], d = dist.get(key(x, y));
    for (const [dx, dy] of DIR) { const k = key(x + dx, y + dy); if (inMap(x + dx, y + dy) && !dist.has(k)) { dist.set(k, d + 1); queue.push([x + dx, y + dy]); } }
  }
  const cellOf = (x, y) => { const r = rooms[region[y][x]]; return r?.cells.find(c => x >= c.ox && x < c.ox + CW && y >= c.oy && y < c.oy + CH) || null; };
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const t = tiles[y][x], k = key(x, y);
    if (reserved.has(k)) continue;
    const d = dist.get(k) ?? 9;
    if (t === SAND) {
      if (th.rocks && d >= 2 && hash(x, y, 41) < th.rocks) {
        set(x, y, ROCK);
        beachRocks.add(k);
      }
      continue;
    }
    if (t !== base) continue;
    const c = cellOf(x, y);
    const grove = c?.grove ? 0.22 : 0, meadow = c?.meadow;
    if (th.orchard) {
      // planted rows: a tree on every third tile of every third row, in blocks
      if (d >= 2 && !meadow && x % 3 === 0 && y % 2 === 0 && vnoise(x / 7, y / 7, 5) + grove > th.woods) { set(x, y, TREE); continue; }
    } else if (d >= 2 && !meadow && vnoise(x / 4.2, y / 4.2, 5) + Math.min(d, 7) * 0.04 + grove > th.woods && hash(x, y, 42) < 0.78) { set(x, y, TREE); continue; }
    if (d >= 1 && d <= 4 && vnoise(x / 3.1, y / 3.1, 13) > th.reeds) { set(x, y, REED); continue; }
    if (vnoise(x / 2.9, y / 2.9, 9) > (meadow ? th.flowers - 0.2 : th.flowers)) set(x, y, FLOWER);
  }
  // a nook is ringed with trees, with a gap where its lane comes in
  for (const r of rooms) for (const n of r.nooks) for (let dy = -2; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) {
    const x = n.x + dx, y = n.y + dy;
    if ((Math.abs(dx) <= 1 && dy >= -1) || reserved.has(key(x, y)) || at(x, y) !== base && at(x, y) !== FLOWER && at(x, y) !== REED) continue;
    set(x, y, TREE);
  }

  // Self-thin competing crowns in a stable priority order. Leave low
  // undergrowth at grove edges, with no new obstacles on reserved lanes.
  const trees = [], crowns = new Set();
  for (let y=0; y<height; y++) for (let x=0; x<width; x++) {
    if (at(x,y) === TREE) trees.push({x,y,rank:hash(x,y,87)});
  }
  for (const {x,y,rank} of trees.sort((a,b) => b.rank-a.rank)) {
    const crowded = [-1,0,1].some(dx => [-1,0,1].some(dy => crowns.has(key(x+dx,y+dy))));
    if (crowded || overlapsStructure(structures,x,y) || objects.some(o => Math.abs(x-o.x)<=1 && y>=o.y && y<=o.y+2)) {
      set(x,y,base);
    } else crowns.add(key(x,y));
  }
  for (let y=0; y<height; y++) for (let x=0; x<width; x++) {
    if (at(x,y) === REED && (hash(x,y,93)<.35 || DIR.some(([a,b]) => at(x+a,y+b)===TREE))) set(x,y,base);
  }
  for (const r of rooms) { delete r.cells; delete r.nb; delete r.anchors; delete r.nooks; delete r.lat; delete r.spec; delete r.entries; delete r.needW; delete r.needH; }
  const map = { lodge, structures, track: track.id, theme: L.theme, climate: th.climate || 'coast', width, height, tiles, beachRocks, region, objects, props, spawn, harbourSlot, districts, rooms };
  if (halls.length) distribute(map,halls,posts,occupiedArt);
  // Keepers and field desks may have moved off their original plots into
  // encounter grass. Reserve their final silhouettes before clearing the view.
  for (const o of objects) if (o.kind==='keeper' || o.kind==='scout')
    occupiedArt.push({x:o.x+.5,y:o.y+.86,size:1.2});
  clearScenery(map,occupiedArt);
  // Keep the final silhouettes for larger crowns. Protect review slots
  // even when empty, without clearing any extra tiles from the map.
  map.occupiedArt=occupiedArt.concat(reviewPlots(map));
  if (halls.length) connectBuildingApproaches(map);
  return map;
}

export const tileAt = (map, x, y) => (y >= 0 && y < map.height && x >= 0 && x < map.width ? map.tiles[y][x] : WATER);
export const walkable = (map, x, y) => WALK.has(tileAt(map, x, y));

// occupied(x, y): true where something stands (objects, landmarks, the monster, creatures).
export function blockedFn(map, extra = []) {
  const taken = new Set([...map.objects, ...(map.props || []), ...extra].map(o => `${o.x},${o.y}`));
  return (x, y) => !walkable(map, x, y) || taken.has(`${x},${y}`);
}

const STEPS = [[0, 1], [1, 0], [0, -1], [-1, 0]];

// Shortest path (4-neighbour) from `from` to any tile for which goal(x, y) is
// true, stepping only where blocked(x, y) is false. Returns the tiles after the
// start, or null. A path to the start itself is [].
export function findPath(map, from, goal, blocked) {
  if (goal(from.x, from.y)) return [];
  const W = map.width, start = from.y * W + from.x;
  const prev = new Map([[start, -1]]);
  const queue = [start];
  for (let qi = 0; qi < queue.length; qi++) {
    const c = queue[qi], x = c % W, y = (c - x) / W;
    for (const [dx, dy] of STEPS) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= map.height) continue;
      const k = ny * W + nx;
      if (prev.has(k) || blocked(nx, ny)) continue;
      prev.set(k, c);
      if (goal(nx, ny)) {
        const out = [];
        for (let q = k; q !== start; q = prev.get(q)) out.unshift({ x: q % W, y: Math.floor(q / W) });
        return out;
      }
      queue.push(k);
    }
  }
  return null;
}

// Tiles next to (x, y), where someone can stand to talk to whatever is there.
export const around = (x, y) => STEPS.map(([dx, dy]) => ({ x: x + dx, y: y + dy }));

// The room a tile belongs to (the harbour, a district or an extra room), and
// the district, if it is in one.
export const roomAt = (map, x, y) => (y >= 0 && y < map.height && x >= 0 && x < map.width && map.region[y][x] >= 0 ? map.rooms[map.region[y][x]] : null);
export const districtAt = (map, x, y) => { const r = roomAt(map, x, y); return r && r.kind === 'district' ? map.districts[r.unit] : null; };

// A three-tile centre distance leaves room for silhouettes and status plaques.
export function spaced(x, y, people, self = null) {
  return people.every(p => p === self || (x-p.x)**2 + (y-p.y)**2 >= 9);
}

// Pick a verge on the same side of the gates as the player. A clear 3×3
// neighbourhood gives every path through the chosen cell a local detour.
export function encounterSpot(map, anchor, actors, saved, watcher = false) {
  const people = [...map.objects.filter(o => o.kind === 'keeper' || o.kind === 'guardian' || o.kind === 'monster' || o.kind === 'scout' || o.kind === 'building'), ...actors.filter(o => o.kind !== 'gate')];
  const blocked = blockedFn(map, actors);
  const candidates = [];
  const room = roomAt(map, anchor.x, anchor.y);
  const near=watcher && distances(map,blocked,people);
  const gates=actors.filter(a=>a.kind==='gate');
  const watched=new Set();
  for(const a of actors.filter(a=>a.kind==='creature'))
    for(let i=1;i<=4;i++) watched.add((a.y+i*a.face[1])*map.width+a.x+i*a.face[0]);
  for (let y = room.land.y0; y <= room.land.y1; y++) for (let x = room.land.x0; x <= room.land.x1; x++) {
    if (!spaced(x,y,people) || (saved?.x === x && saved.y === y)) continue;
    if (![GRASS,FLOWER,SAND,PATH,FLOOR].includes(tileAt(map,x,y))) continue;
    // A watcher needs a clear silhouette as well as a walking detour.
    // Reeds are walkable, and a crown can reach back across two rows.
    if ([-1,0,1].some(dx => tileAt(map,x+dx,y+2)===TREE ||
        [-1,0,1].some(dy => blocked(x+dx,y+dy) || tileAt(map,x+dx,y+dy)===REED))) continue;
    if(watcher && (roomAt(map,x,y)!==room || !spaced(x,y,gates) || watched.has(y*map.width+x) || overlapsStructure(map.structures,x,y))) continue;
    const face = STEPS.find(([a,b]) => [1,2,3,4].every(k=>!watched.has((y+k*b)*map.width+x+k*a)) && [1,2,3].every(k => !blocked(x+k*a,y+k*b)) &&
      [1,2,3].some(k => ROAD.has(tileAt(map,x+k*a,y+k*b))));
    if (watcher && !face) continue;
    const score = (watcher ? -Math.min(9,near[y*map.width+x]) + hash(x,y,52) : Math.hypot(anchor.x-x,anchor.y-y)) + (ROAD.has(tileAt(map,x,y)) ? 4 : 0);
    candidates.push({ x, y, face, score });
  }
  candidates.sort((a,b) => a.score-b.score);
  if (!watcher) return candidates.find(p=>findPath(map,map.spawn,(x,y)=>x===p.x && y===p.y,blocked));
  // An ordinary walk must remain possible without crossing any watcher's gaze.
  const baseline=distances(map,blocked,[map.spawn]);
  const reachable=(o,d)=>around(o.x,o.y).some(p=>d[p.y*map.width+p.x]>=0);
  const destinations=[...map.objects,...actors.filter(a=>a.kind!=='gate'),...map.props.filter(o=>o.landmark)]
    .filter(o=>reachable(o,baseline));
  return candidates.find(p=>{
    if(baseline[p.y*map.width+p.x]<1) return false;
    const avoid=new Set(watched);
    for(let i=0;i<=4;i++) {
      const x=p.x+i*p.face[0], y=p.y+i*p.face[1];
      if(blocked(x,y)) break;
      avoid.add(y*map.width+x);
    }
    if(avoid.has(map.spawn.y*map.width+map.spawn.x)) return false;
    const safe=distances(map,(x,y)=>blocked(x,y)||avoid.has(y*map.width+x),[map.spawn]);
    return reachable(p,safe) && destinations.every(o=>reachable(o,safe));
  });
}

// Reserve the original grove footprint when generating terrain, including
// the late boss clearings. sceneryLayout fits larger crowns in open space.
export const sceneryExtent = {[TREE]:2.5, [ROCK]:1.4, [REED]:1.35};

function reviewPlots(map) {
  const slots=[map.harbourSlot,...map.objects.filter(o=>o.slot).map(o=>o.slot)];
  return slots.map(p=>({x:p.x+.5,y:p.y+.86,size:1}));
}

// A ridge is a progression barrier, so use low stones at a gate
// instead of opening a path or drawing a tall crag over the gatepost.
function clearScenery(map,occupiedArt) {
  for(const s of occupiedArt){
    const radius=(s.size+sceneryExtent[TREE])/2;
    for(let y=Math.floor(s.y-s.size);y<s.y+sceneryExtent[TREE]-1;y++){
      for(let x=Math.floor(s.x-radius);x<s.x+radius;x++){
        const tile=tileAt(map,x,y), size=sceneryExtent[tile];
        // A pond in a neighbouring plot can reach the foot of a desk.
        if(tile===SHALLOW && y===Math.floor(s.y) && Math.abs(x+.5-s.x)<(s.size+1)/2)map.tiles[y][x]=GRASS;
        if(!size || !footprintsOverlap(s,{x:x+.5,y:y+1,size})) continue;
        // A coastal boulder can be cleared back to sand even on Golem Reef.
        // The rock forming a district boundary must remain impassable.
        if(tile===ROCK) map.tiles[y][x]=map.beachRocks.delete(y*map.width+x) ? SAND : TILE.WALL;
        else map.tiles[y][x]=GRASS;
      }
    }
  }
  // A tree immediately south of a lane can hide the entire walking tile.
  for(let y=1;y<map.height;y++) for(let x=0;x<map.width;x++) {
    if(map.tiles[y][x]===TREE && ROAD.has(map.tiles[y-1][x])) map.tiles[y][x]=GRASS;
  }
}

// Projected sprite rectangles use the centre of the base as their anchor.
export function footprintsOverlap(a,b) {
  return Math.abs(a.x-b.x)<(a.size+b.size)/2 && a.y-a.size<b.y && b.y-b.size<a.y;
}

// Test the crown, not just the trunk tile. A tree behind a roof can peek
// over it, but a foreground crown must leave the entire facade clear.
export function overlapsStructure(structures,x,y) {
  return structures.some(s => Math.abs(x+.5-s.x) < s.size/2+1.25 &&
    y+1 >= s.y-s.size && y+1-2.5 < s.y);
}

// Multi-source walking distances. Occupied destinations seed the wave but
// cannot be crossed. Use the same four neighbours as click-to-walk.
export function distances(map, blocked, starts) {
  const d = new Int32Array(map.width*map.height).fill(-1), q=[];
  for (const p of starts) {
    const k=p.y*map.width+p.x;
    d[k]=0; q.push(k);
  }
  for(let i=0;i<q.length;i++) {
    const k=q[i], x=k%map.width, y=(k-x)/map.width;
    for(const [a,b] of STEPS) {
      const n=k+a+b*map.width;
      if(d[n]!==-1 || blocked(x+a,y+b)) continue;
      d[n]=d[k]+1; q.push(n);
    }
  }
  return d;
}

export function settleResidents(map, cast, saved, victories=0, accessible=()=>true, reserved=[]) {
  const placed=[], gates=map.districts.flatMap(d=>d.gate);
  for(const person of cast.filter(p=>p.island===map.track)) {
    if(buildingFor(person.id)) continue;
    const moved=person.id==='tired' && victories>=3 && accessible(4);
    const r=map.rooms.find(r=>r.key===(moved?'4':person.room));
    const blocked=blockedFn(map,placed);
    const reach=distances(map,blocked,[map.spawn]);
    const points=[...map.objects,...placed,...map.props.filter(o=>o.landmark),...gates,map.spawn];
    const nearest=distances(map,blocked,points);
    const station=person.station ? (person.cell%2 ? 1 : -1) : 0;
    let best, verge;
    for(let y=r.land.y0;y<=r.land.y1;y++) for(let x=r.land.x0;x<=r.land.x1;x++) {
      const k=y*map.width+x;
      if(reach[k]<1 || roomAt(map,x,y)!==r || (saved?.x===x && saved.y===y) || reserved.includes(k)) continue;
      const tile=tileAt(map,x,y);
      if(![GRASS,FLOWER,SAND,PATH,FLOOR].includes(tile) || !spaced(x,y,points) || overlapsStructure(map.structures,x,y)) continue;
      if([-1,0,1].some(a=>[-1,0,1].some(b=>blocked(x+a,y+b)))) continue;
      // Reeds and ponds are walkable. A reed directly behind a head or
      // under a bench has no room to fit, even at its smallest size.
      if(tileAt(map,x,y-1)===REED) continue;
      if(station && [REED,SHALLOW].includes(tileAt(map,x+station,y))) continue;
      const crowd=points.filter(p=>Math.hypot(x-p.x,y-p.y)<6).length;
      const shore=tile===SAND && map.climate==='coast';
      const score=Math.min(9,nearest[k])-crowd*.55+(shore?2:0)+hash(x,y,person.cell+123);
      // If an old save occupies the last clearing, a wide stretch of
      // paving with the same clear walking ring is a safe alternative.
      if(ROAD.has(tile)) {
        if(!verge || score>verge.score) verge={x,y,score};
      } else if(!best || score>best.score) best={x,y,score};
    }
    best ??= verge;
    if(!best) throw new Error('No safe clearing for '+person.name);
    const trail=person.station ? findPath(map,best,(x,y)=>ROAD.has(tileAt(map,x,y)),blocked) : [];
    placed.push({...person,...best,moved,room:r.index,unit:r.unit,trail:(trail||[]).slice(0,7)});
  }
  return placed;
}

export function dueOrder(keepers, actors) {
  const counts=new Map();
  for(const a of actors) if(a.kind==='creature') counts.set(a.unit,(counts.get(a.unit)||0)+1);
  const rank = k => counts.get(k.unit)||0;
  const pending=keepers.slice(), out=[];
  while(pending.length) {
    pending.sort((a,b)=>rank(a)-rank(b) || hash(a.x,a.y,17)-hash(b.x,b.y,17));
    const k=pending.shift();
    out.push(k); counts.set(k.unit,rank(k)+1);
  }
  return out;
}

// Trees and reeds are cleared after siting, without filling ponds or
// breaking the ridges between districts.
const dryGround = new Set([GRASS,FLOWER,SAND,REED,PATH,FLOOR,TREE]);

// The outer half-tile of each wing needs a dry foundation. Reject
// offshore ledges and foreground crags. Trees are cleared after siting.
function dryFoundation(map,p) {
  const radius=Math.ceil((FACADE_SIZE-1)/2);
  for(let x=p.x-radius;x<=p.x+radius;x++){
    for(let y=p.y-1;y<=p.y;y++){
      if(!dryGround.has(tileAt(map,x,y)))return false;
    }
    if(tileAt(map,x,p.y+1)===ROCK)return false;
  }
  return true;
}

// Move from the original roadside plots only after the woods and roads have
// settled. A clear ring gives walkers a detour around each new obstacle.
// Keep each lesson on its original side of every checkpoint, including the
// side islands served by that checkpoint. The harbour shares the first tier.
function distribute(map,halls,posts,occupiedArt) {
  const {objects,rooms,structures,width,spawn} = map;
  const keepers = objects.filter(o=>o.kind==='keeper');
  const fixed = [...objects.filter(o=>o.kind!=='keeper'), ...map.props, spawn,
    ...map.districts.flatMap(d=>d.gate)];
  const blocked = blockedFn(map, [...keepers.map(k=>k.slot),map.harbourSlot]);
  const reach = distances(map,blocked,[spawn]);
  const collectPlots = (r,blocked,reach)=>{
    const out=[];
    const {x0,y0,x1,y1}=r.land;
    for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++) {
      if(roomAt(map,x,y)!==r || reach[y*width+x]<1 || overlapsStructure(structures,x,y)) continue;
      if(![GRASS,SAND,FLOWER,REED].includes(tileAt(map,x,y))) continue;
      const clear = dx=>[-1,0,1].every(dy=>!blocked(x+dx,y+dy));
      if(![-1,0,1].every(clear) || !spaced(x,y,fixed)) continue;
      const side=clear(2)?1:clear(-2)?-1:0;
      const wild=around(x,y).every(p=>!ROAD.has(tileAt(map,p.x,p.y)));
      out.push({x,y,side,wild});
    }
    return out;
  };
  const candidates = rooms.map(r=>collectPlots(r,blocked,reach));
  const distance=(p,points)=>{
    let best=Infinity;
    for(const q of points) best=Math.min(best,(q.x-p.x)**2+(q.y-p.y)**2);
    return Math.sqrt(best);
  };
  const occupied = [...fixed,...keepers];
  for(const hall of halls) {
    for (const region of rooms) if (hall.regions.includes(region.key)) region.territory=hall.index;
    const r=rooms.find(r=>r.key===hall.key);
    let best,score=-Infinity;
    for(const p of candidates[r.index]) {
      const d=distance(p,occupied);
      if(d<3 || [-1,0,1].some(dx=>blocked(p.x+dx,p.y-2))) continue;
      if(!dryFoundation(map,p)) continue;
      const facade={x:p.x+.5,y:p.y+.86,size:FACADE_SIZE};
      if(occupiedArt.some(s=>footprintsOverlap(s,facade)))continue;
      const value=d+Number(p.wild)+Math.min(30,reach[p.y*width+p.x])*.04;
      if(value>score) { best=p; score=value; }
    }
    if(!best) throw new Error('No clearing for '+hall.title);
    const door={...hall,x:best.x,y:best.y,unit:r.unit};
    objects.push(door);
    occupied.push(door);
    const facade={x:door.x+.5,y:door.y+.86,size:FACADE_SIZE};
    structures.push(facade);
    occupiedArt.push(facade);
  }
  // Retain a roadside introduction to each district. Spread the rest
  // farthest-first across clearings, favouring unpaved approaches.
  const introduced=new Set();
  for(const k of keepers) {
    if(!introduced.has(k.unit)) { introduced.add(k.unit); continue; }
    let best,score=-Infinity;
    for(const r of rooms) {
      if(Math.max(0,r.unit)!==k.unit) continue;
      // Give a boss outpost a local commission before filling further
      // clearings in the parent district. Never move a lesson past its gate.
      const quota=outpostLessons[map.track]?.[r.key] ?? Number(r.kind==='extra' && halls.some(h=>h.key===r.key));
      const firstPost=quota>0 && keepers.filter(q=>roomAt(map,q.x,q.y)===r && !q.linked).length<quota;
      for(const p of candidates[r.index]) {
        if(!p.side || overlapsStructure(structures,p.x,p.y)) continue;
        const d=distance(p,occupied);
        if(d<4) continue;
        const value=d+Number(p.wild)*1.5+hash(p.x,p.y,142)*.25+(firstPost && !k.linked?10:0);
        if(value>score) { best=p; score=value; }
      }
    }
    if(best) {
      k.x=best.x; k.y=best.y;
      k.slot={x:k.x+best.side,y:k.y};
    }
  }

  // Read each district in course order. Assign contiguous runs to rooms
  // in boss order, walking from the entrance toward the outposts. Move
  // review slots with their plots and leave cross-track links independent.
  const route=halls.flatMap(h=>h.regions);
  for(const unit of introduced) {
    const owned=keepers.filter(k=>k.unit===unit && !k.linked);
    const plots=owned.map(({x,y,slot})=>({x,y,slot}));
    const rank=p=>route.indexOf(roomAt(map,p.x,p.y).key);
    const walk=p=>Math.min(...around(p.x,p.y).map(q=>reach[q.y*width+q.x]).filter(d=>d>=0));
    plots.sort((a,b)=>rank(a)-rank(b) || walk(a)-walk(b));
    owned.forEach((k,i)=>Object.assign(k,plots[i]));
  }

  // Give the sparsest territories a field keeper. Use the same clear-ring
  // rule, keeping the previously selected doors and course placements stable.
  for(const [key,title] of posts) {
    const r=rooms.find(r=>r.key===key);
    const clearings=candidates[r.index].filter(p=>!overlapsStructure(structures,p.x,p.y))
      .map(p=>({...p,d:distance(p,occupied)})).filter(p=>p.d>=3)
      .sort((a,b)=>b.d-a.d);
    if (!clearings.length) throw new Error('No clearing for '+title);
    const {x,y}=clearings[0];
    const post={kind:'scout',id:postId(map.track,key),title,x,y,unit:r.unit};
    objects.push(post);
    occupied.push(post);
  }

  // The squares, gates, halls and field posts are fixed before siting homes.
  // A review can occupy the tile beside a keeper, including under the eaves.
  const desks=objects.filter(o=>o.kind==='keeper' || o.kind==='scout')
    .map(o=>({x:o.x+.5,y:o.y+.86,size:1.6}));
  desks.push(...reviewPlots(map));
  // The boss title and house sign project above their respective roofs.
  const strongholds=objects.filter(o=>o.kind==='monster');
  const nearHall=p=>strongholds.some(o=>Math.abs(p.x-o.x)<FACADE_SIZE+1 && Math.abs(p.y-o.y)<FACADE_SIZE+2);
  const frontage=makeApproachPlanner(map);
  const workplaces=buildings.filter(b=>b.island===map.track);
  for(const p of map.props.filter(p=>p.landmark)) {
    const r=rooms[p.room];
    const home=workplaces.find(b=>b.existing && b.key===r.key);
    if(home) p.buildingId=home.id;
    // Keep freestanding instruments at their work sites. The public
    // buildings and workshops can take a quieter edge of the same square.
    if(home || (p.kind==='hut' && !districtLandmark(map.track,r.key)?.sprite))
      faceSquare(map,p,r,occupied.filter(o=>o!==p),[...occupiedArt,...desks],nearHall,frontage);
  }
  const approach=makeApproachPlanner(map);
  for(const b of workplaces.filter(b=>!b.existing)) {
    const r=rooms.find(r=>r.key===b.key);
    let best,score=-Infinity;
    const consider=p=>{
      const d=distance(p,occupied);
      if(d<3 || !dryFoundation(map,p) || nearHall(p)) return;
      const facade={x:p.x+.5,y:p.y+.86,size:b.size};
      // The entrance icon belongs above the roof, clear of the landmark
      // behind it even when the walls themselves would fit.
      const sign={x:facade.x,y:facade.y-facade.size,size:1};
      if(occupiedArt.some(s=>footprintsOverlap(s,facade) || footprintsOverlap(s,sign)) ||
         desks.some(s=>footprintsOverlap(s,facade))) return;
      const path=approach(p);
      if(!path) return;
      const value=siteScore(map,b,p,r.centre,d,path.length);
      if(value>score) { best={x:p.x,y:p.y,facade}; score=value; }
    };
    candidates[r.index].forEach(consider);
    if(!best) {
      // In a dense district the only safe frontage can be a plot vacated
      // when the keepers and their review slots moved into clearings.
      const current=blockedFn(map,[...keepers.map(k=>k.slot),map.harbourSlot]);
      collectPlots(r,current,distances(map,current,[spawn])).forEach(consider);
    }
    if(!best) throw new Error('No clearing for '+b.name);
    const door={kind:'building',id:b.id,x:best.x,y:best.y,room:r.index,unit:r.unit,size:b.size};
    objects.push(door);
    occupied.push(door);
    structures.push(best.facade);
    occupiedArt.push(best.facade);
  }
  for(const o of objects) o.territory=roomAt(map,o.x,o.y)?.territory;
}

// A roof projects north of its anchor. Count the through-street tiles
// that would disappear under the central three columns of the artwork.
function hiddenRoad(map,p) {
  let count=0;
  for(let x=p.x-1;x<=p.x+1;x++) for(let y=p.y-3;y<=p.y;y++)
    if(ROAD.has(tileAt(map,x,y))) count++;
  return count;
}

function faceSquare(map,prop,room,neighbours,art,nearHall,frontage) {
  const {facade,display}=prop;
  const fixed=art.filter(s=>s!==facade && s!==display);
  let best,score=hiddenRoad(map,prop);
  // Keep the existing corner unless moving along the square exposes a
  // street. Keep the entrance on the square or a short spur beside it.
  for(let y=prop.y-4;y<=prop.y;y++) for(let x=prop.x-4;x<=prop.x+4;x++) {
    const p={x,y};
    const offset=Math.hypot(x-prop.x,y-prop.y);
    if(offset<2 || ROAD.has(tileAt(map,x,y))) continue;
    const cost=hiddenRoad(map,p)+.5*offset;
    if(cost>=score) continue;
    if(roomAt(map,x,y)!==room || !dryFoundation(map,p) || nearHall(p) || !spaced(x,y,neighbours)) continue;
    const front={x:x+.5,y:y+.86,size:facade.size};
    const stand=repairDisplay(map.track,room.key,front);
    if(fixed.some(s=>footprintsOverlap(s,front) || (stand && footprintsOverlap(s,stand)))) continue;
    if(stand && ![-1,0,1].every(dx=>dryGround.has(tileAt(map,Math.floor(stand.x)+dx,y)))) continue;
    // The existing plaza paving can run under the roof we are moving.
    // Only resident buildings get new approach lanes.
    const lane=ROAD.has(tileAt(map,x,y+1)) ? [] : prop.buildingId && frontage(p);
    if(!lane || lane.length>2 || cost+lane.length>=score) continue;
    best={x,y,front,stand};
    score=cost+lane.length;
  }
  if(!best) return;
  map.tiles[prop.y][prop.x]=TILE[THEMES[map.theme].road];
  prop.x=best.x;
  prop.y=best.y;
  Object.assign(facade,best.front);
  if(display) Object.assign(display,best.stand);
}

// Public exhibits cluster around the square. Cottages sit a few steps up
// a side lane, while waterfront trades favour the dry bank near the shore.
const cottages=new Set(['widow','neris','nurse']);
const waterfront=new Set(['net','post','bottle','rain']);
function siteScore(map,b,p,square,clearance,lane) {
  const setback=cottages.has(b.id) ? 3 : 0;
  const radius=b.exhibit ? 5 : cottages.has(b.id) ? 10 : 7;
  const fromSquare=Math.hypot(p.x-square.x,p.y-square.y);
  const cost=waterfront.has(b.id) ? .65 : 1.5;
  let score=Math.min(clearance,6)-cost*Math.abs(lane-setback)-.35*Math.abs(fromSquare-radius);
  const hidden=hiddenRoad(map,p);
  score-=3*hidden;
  if(waterfront.has(b.id)) {
    let shore=6,landing=false;
    for(let x=p.x-5;x<=p.x+5;x++) for(let y=p.y-5;y<=p.y+5;y++) {
      const t=tileAt(map,x,y);
      if(t===WATER) shore=Math.min(shore,Math.hypot(p.x-x,p.y-y));
      if(t===PLANK && y>p.y && y<=p.y+2) landing=true;
    }
    // A landing is a good place for a waterside business only when
    // passing traffic can see the way across the bridge.
    score+=(landing && !hidden ? 3 : 0)-2*Math.abs(shore-3);
  }
  return score;
}
