// The island's ground, drawn like an old engraved map: hatched water with
// ripples along the shore, stippled sand, tufted grass, cobbled paths, hatched
// crags, engraved trees and reeds, and planked bridges. Everything is drawn
// once into a canvas for one tile size and palette (the world blits it every
// frame), so it can afford the detail. Line colours come from the palette, so
// it reads as ink on paper in light themes and as a scratchboard in dark ones.
//
// engraveGround(map, T, col, makeCanvas, art, rows) -> canvas of map.width*T by
// the rows' height. rows = { y0, y1 } (inclusive) engraves one strip of the
// map, the whole of it by default; tiles just outside the strip are drawn too,
// so shores, crowns and shadows that cross its edge meet the next strip exactly.

import { TILE } from './worldgen.js';

const { WATER, SAND, GRASS, PATH, ROCK, TREE, REED, PLANK, SHALLOW, FLOOR, FLOWER } = TILE;

// deterministic noise: a hash per lattice point, and smooth value noise between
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

// art(name, x, y): an optional tinted sprite canvas for 'tree', 'crag' or
// 'reeds' at that tile, or null to engrave the shape in code
export function engraveGround(map, T, col, makeCanvas, art = () => null, { x0 = 0, x1 = map.width - 1, y0 = 0, y1 = map.height - 1 } = {}) {
  const W = (x1 - x0 + 1) * T, H = (y1 - y0 + 1) * T;
  const canvas = makeCanvas(W, H);
  const g = canvas.getContext('2d');
  g.translate(-x0 * T, -y0 * T);
  const ya = Math.max(0, y0 - 2), yb = Math.min(map.height, y1 + 3), xa = Math.max(0, x0 - 2), xb = Math.min(map.width, x1 + 3);
  const at = (x, y) => (x < 0 || y < 0 || x >= map.width || y >= map.height ? WATER : map.tiles[y][x]);
  const wet = t => t === WATER || t === PLANK;
  // what lies under a tree, crag or reed: the ground most of its neighbours stand on
  const baseCache = new Map();
  const kind = t => (t === SAND ? SAND : t === PATH ? PATH : wet(t) ? WATER : t === GRASS || t === FLOWER ? GRASS : t === SHALLOW ? SHALLOW : t === FLOOR ? FLOOR : null);
  const groundAt = (x, y) => {
    const t = at(x, y), k = kind(t);
    if (k !== null) return k;
    const key = y * map.width + x;
    if (!baseCache.has(key)) {
      const n = { [SAND]: 0, [GRASS]: 0 };
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const q = kind(at(x + dx, y + dy)); if (q === SAND || q === GRASS) n[q]++; }
      baseCache.set(key, n[SAND] > n[GRASS] ? SAND : GRASS);
    }
    return baseCache.get(key);
  };
  const lw = Math.max(0.8, T / 34);
  g.lineCap = 'round';
  g.lineJoin = 'round';

  // ---- base fills
  const FILL = { [WATER]: col.water, [SAND]: col.sand, [GRASS]: col.grass, [PATH]: col.path, [SHALLOW]: col.shallow, [FLOOR]: col.floor };
  for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) {
    g.fillStyle = FILL[groundAt(x, y)];
    g.fillRect(x * T, y * T, T + 0.5, T + 0.5);
  }

  // ---- water: horizontal engraved lines, unbroken near land, sparse out at sea
  const near = (x, y) => { // distance to land in tiles, capped at 3
    for (let r = 1; r <= 3; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (!wet(at(x + dx, y + dy))) return r;
    return 4;
  };
  const gap = Math.max(3, T / 8);
  g.strokeStyle = col.wave;
  g.lineWidth = lw * 0.8;
  for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) {
    if (!wet(at(x, y))) continue;
    const d = near(x, y);
    for (let py = y * T + gap / 2; py < (y + 1) * T; py += gap) {
      g.beginPath();
      let drawing = false;
      for (let px = x * T; px <= (x + 1) * T; px += 2) {
        const on = vnoise(px / (T * 0.9), py / gap, 7) > 0.18 + d * 0.13;
        const wy = py + Math.sin(px / (T * 0.45) + py * 0.7) * gap * 0.18;
        if (on && !drawing) { g.moveTo(px, wy); drawing = true; } else if (on) g.lineTo(px, wy); else drawing = false;
      }
      g.stroke();
    }
  }
  // ripples: lines that follow the shore, one, two and three steps out
  g.strokeStyle = col.ink;
  for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) {
    if (at(x, y) !== WATER) continue;
    const X = x * T, Y = y * T;
    const sides = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    for (const [dx, dy] of sides) {
      if (wet(at(x + dx, y + dy))) continue;
      for (let k = 1; k <= 3; k++) {
        const o = k * T * 0.15;
        g.globalAlpha = 1 - k * 0.25;
        g.lineWidth = lw * (k === 1 ? 1.2 : 0.8);
        g.beginPath();
        for (let s = 0; s <= 1.001; s += 0.1) {
          const wob = (vnoise(x * 4 + s * 4 + dx * 3, y * 4 + s * 4 + dy * 3, k) - 0.5) * T * 0.08;
          const px = dx === 0 ? X + s * T : dx > 0 ? X + T - o + wob : X + o + wob;
          const py = dy === 0 ? Y + s * T : dy > 0 ? Y + T - o + wob : Y + o + wob;
          s === 0 ? g.moveTo(px, py) : g.lineTo(px, py);
        }
        g.stroke();
      }
    }
  }
  g.globalAlpha = 1;

  // ---- sand: stipple, thicker towards the sea
  g.fillStyle = col.sandDot;
  for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) {
    if (groundAt(x, y) !== SAND) continue;
    const shore = [[0, -1], [1, 0], [0, 1], [-1, 0]].some(([dx, dy]) => wet(at(x + dx, y + dy)));
    const n = Math.round((T * T) / (shore ? 22 : 40));
    for (let k = 0; k < n; k++) {
      const r = lw * (0.45 + hash(x, y, k + 300) * 0.55);
      g.beginPath(); g.arc(x * T + hash(x, y, k) * T, y * T + hash(x, y, k + 100) * T, r, 0, Math.PI * 2); g.fill();
    }
  }

  // ---- grass: tufts, with broad patches of darker hatching for depth
  for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) {
    if (groundAt(x, y) !== GRASS) continue;
    const X = x * T, Y = y * T;
    // diagonal hatching where the slow noise is low (shade under the hills)
    g.strokeStyle = col.grassDot;
    g.lineWidth = lw * 0.6;
    g.beginPath();
    for (let s = -T; s < T; s += Math.max(3, T / 9)) {
      for (let t = 0; t < T; t += 3) {
        const px = X + s + t, py = Y + t;
        if (px < X || px > X + T) continue;
        if (vnoise(px / (T * 2.2), py / (T * 2.2), 3) < 0.36) { g.moveTo(px, py); g.lineTo(px + 2, py + 2); }
      }
    }
    g.stroke();
    // tufts: little fans of three blades
    g.strokeStyle = col.ink;
    g.lineWidth = lw * 0.9;
    const n = hash(x, y, 9) < 0.45 ? 0 : 1 + Math.floor(hash(x, y, 8) * 2);
    for (let k = 0; k < n; k++) {
      const bx = X + hash(x, y, k + 20) * T * 0.8 + T * 0.1, by = Y + hash(x, y, k + 40) * T * 0.8 + T * 0.2, h = T * (0.12 + hash(x, y, k + 60) * 0.1);
      g.beginPath();
      for (const a of [-0.5, 0, 0.45]) { g.moveTo(bx, by); g.quadraticCurveTo(bx + a * h * 0.5, by - h * 0.6, bx + a * h, by - h); }
      g.stroke();
    }
  }

  // ---- edges between kinds of ground: a wavering inked line
  g.strokeStyle = col.ink;
  g.lineWidth = lw * 1.1;
  for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) {
    const here = groundAt(x, y);
    if (here === WATER) continue;
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const there = groundAt(x + dx, y + dy);
      if (there === here) continue;
      if (there !== WATER && dx + dy < 0) continue;   // shared land edges once
      const X = x * T, Y = y * T;
      g.beginPath();
      for (let s = 0; s <= 1.001; s += 0.125) {
        const wob = (vnoise(x * 3 + s * 3 + dx * 7, y * 3 + s * 3 + dy * 7, 11) - 0.5) * T * 0.12;
        const px = dx === 0 ? X + s * T : dx > 0 ? X + T + wob : X + wob;
        const py = dy === 0 ? Y + s * T : dy > 0 ? Y + T + wob : Y + wob;
        s === 0 ? g.moveTo(px, py) : g.lineTo(px, py);
      }
      g.stroke();
    }
  }

  // ---- paths: cobbles
  for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) {
    if (at(x, y) !== PATH) continue;
    const n = 3, c = T / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const off = j % 2 ? c / 2 : 0;
      const cx = x * T + i * c + off + (hash(x * 9 + i, y * 9 + j, 1) - 0.5) * c * 0.25;
      const cy = y * T + j * c + c / 2 + (hash(x * 9 + i, y * 9 + j, 2) - 0.5) * c * 0.25;
      if (cx > (x + 1) * T - c * 0.2) continue;
      const rx = c * (0.34 + hash(x * 9 + i, y * 9 + j, 3) * 0.1), ry = c * (0.28 + hash(x * 9 + i, y * 9 + j, 4) * 0.1);
      g.fillStyle = col.pathEdge;
      g.beginPath(); g.ellipse(cx, cy, rx, ry, hash(x + i, y + j, 5) - 0.5, 0, Math.PI * 2); g.fill();
      g.strokeStyle = col.ink; g.lineWidth = lw * 0.8; g.stroke();
      // a shade stroke on the lower right of each stone
      g.beginPath(); g.ellipse(cx, cy, rx * 0.8, ry * 0.75, hash(x + i, y + j, 5) - 0.5, 0.2, 1.6); g.stroke();
    }
  }

  // ---- shallows: a few short ripples; flagged ways: squared stones; flowers
  for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) {
    const t = at(x, y), X = x * T, Y = y * T;
    if (t === SHALLOW) {
      g.strokeStyle = col.wave; g.lineWidth = lw * 0.9;
      for (let k = 0; k < 4; k++) {
        const px = X + hash(x, y, k + 70) * T * 0.7, py = Y + (k + 0.5) * T / 4 + (hash(x, y, k + 80) - 0.5) * T * 0.1, w = T * (0.18 + hash(x, y, k + 90) * 0.25);
        g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + w / 2, py - T * 0.04, px + w, py); g.stroke();
      }
      // a pebble or two showing through
      g.fillStyle = col.sandDot;
      for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(X + hash(x, y, k + 110) * T, Y + hash(x, y, k + 120) * T, lw * 1.6, lw, 0, 0, Math.PI * 2); g.fill(); }
    } else if (t === FLOOR) {
      // two courses of flags to a tile, the joints staggered
      g.strokeStyle = col.ink; g.lineWidth = lw * 0.8;
      for (let j = 0; j < 2; j++) {
        const off = (y * 2 + j) % 2 ? T / 2 : 0;
        for (let i = -1; i < 2; i++) {
          const a = Math.max(X, X + i * T + off) + 1, bx = Math.min(X + T, X + (i + 1) * T + off) - 1;
          if (bx - a < 3) continue;
          const top = Y + j * T / 2 + 1, hh = T / 2 - 2;
          g.fillStyle = hash(x * 2 + i, y * 2 + j, 3) < 0.5 ? col.pathEdge : col.floorLight;
          g.fillRect(a, top, bx - a, hh); g.strokeRect(a, top, bx - a, hh);
          if (hash(x * 2 + i, y * 2 + j, 4) < 0.3) { g.beginPath(); g.moveTo(a + (bx - a) * 0.3, top + hh * 0.2); g.lineTo(a + (bx - a) * 0.55, top + hh * 0.75); g.stroke(); }
        }
      }
    } else if (t === FLOWER) {
      for (let k = 0; k < 3; k++) {
        const fx = X + T * (0.15 + hash(x, y, k + 130) * 0.7), fy = Y + T * (0.2 + hash(x, y, k + 140) * 0.65), r = T * 0.045;
        g.strokeStyle = col.ink; g.lineWidth = lw * 0.7;
        g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + T * 0.02, fy + T * 0.11); g.stroke();
        g.fillStyle = hash(x, y, k + 150) < 0.5 ? col.petal : col.petal2;
        for (let q = 0; q < 5; q++) { const a = (q / 5) * Math.PI * 2; g.beginPath(); g.arc(fx + Math.cos(a) * r, fy + Math.sin(a) * r, r * 0.75, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = col.ink; g.beginPath(); g.arc(fx, fy, r * 0.5, 0, Math.PI * 2); g.fill();
      }
    }
  }

  // ---- planks, and the shadows of what stands up (the things themselves are
  // drawn each frame by the world, back to front with everyone on the island)
  for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) {
    const t = at(x, y), X = x * T, Y = y * T;
    if (t === ROCK || t === TREE || t === REED) standing(g, t, x, y, T, col, art(t === ROCK ? 'crag' : t === TREE ? 'tree' : 'reeds', x, y), 'shadow');
    else if (t === PLANK) {
      // a bridge: planks across the way you walk, with grain and pegs
      const across = wet(at(x - 1, y)) && wet(at(x + 1, y)) ? false : true;   // water left and right: walking up and down
      for (let k = 0; k < 4; k++) {
        const [a, b, w, hh] = across ? [X + k * T / 4 + 1, Y + T * 0.08, T / 4 - 2, T * 0.84] : [X + T * 0.08, Y + k * T / 4 + 1, T * 0.84, T / 4 - 2];
        g.fillStyle = col.plank; g.strokeStyle = col.ink; g.lineWidth = lw;
        g.fillRect(a, b, w, hh); g.strokeRect(a, b, w, hh);
        g.lineWidth = lw * 0.5; g.beginPath();
        if (across) { g.moveTo(a + w * 0.5, b + hh * 0.1); g.bezierCurveTo(a + w * 0.2, b + hh * 0.4, a + w * 0.8, b + hh * 0.6, a + w * 0.5, b + hh * 0.9); }
        else { g.moveTo(a + w * 0.1, b + hh * 0.5); g.bezierCurveTo(a + w * 0.4, b + hh * 0.2, a + w * 0.6, b + hh * 0.8, a + w * 0.9, b + hh * 0.5); }
        g.stroke();
        g.fillStyle = col.ink;
        for (const f of [0.1, 0.9]) { g.beginPath(); across ? g.arc(a + w * 0.5, b + hh * f, lw * 0.9, 0, Math.PI * 2) : g.arc(a + w * f, b + hh * 0.5, lw * 0.9, 0, Math.PI * 2); g.fill(); }
      }
    }
  }
  return canvas;
}

// One thing that stands on a tile: a crag, a tree or a clump of reeds. mode
// 'shadow' draws only its hatched shadow (into the engraved ground), 'body'
// only the thing (each frame, so the traveller can pass behind it). sp is its
// sprite, or null to engrave the shape in code.
export function standing(g, t, x, y, T, col, sp, mode = 'body') {
  const X = x * T, Y = y * T, lw = Math.max(0.8, T / 34);
  const want = part => mode === part;
  g.lineCap = 'round'; g.lineJoin = 'round';
  const hatchIn = (clip, angle, step) => {
    g.save(); clip(); g.clip();
    g.beginPath();
    const s = Math.sin(angle), c = Math.cos(angle);
    for (let k = -2 * T; k < 2 * T; k += step) { g.moveTo(-2 * T * c - k * s, -2 * T * s + k * c); g.lineTo(2 * T * c - k * s, 2 * T * s + k * c); }
    g.stroke(); g.restore();
  };
  const shadow = (cx, cy, rx, ry) => {
    if (!want('shadow')) return;
    g.save(); g.translate(cx, cy);
    g.strokeStyle = col.ink; g.lineWidth = lw * 0.6; g.globalAlpha = 0.7;
    hatchIn(() => { g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); }, -0.75, Math.max(2.5, T / 12));
    g.restore();
  };
  // a sprite stands on the tile's lower edge, centred, larger than the tile
  const stand = (sp, X, Y, size, sw) => {
    shadow(X + T * 0.55, Y + T * 0.94, T * sw, T * 0.11);
    g.imageSmoothingQuality = 'high';
    g.drawImage(sp, X + (T - size) / 2, Y + T * 0.98 - size * 0.97, size, size);
  };
  if (mode === 'shadow') { shadow(X + T * 0.55, Y + T * 0.94, T * (t === TREE ? 0.36 : t === ROCK ? 0.55 : 0.3), T * 0.11); return; }
  // What the climate grows in place of some of the broadleaves: firs under
  // snow on the heights, palms in the wet forest, cactus on the dry keys. Drawn
  // in the three tones the sprites are printed in (shadow, body, highlight).
  const kind = t !== TREE ? null : col.climate === 'alpine' ? (hash(x, y, 70) < 0.72 ? 'fir' : null) : col.climate === 'tropic' ? (hash(x, y, 70) < 0.45 ? 'palm' : null) : col.climate === 'arid' ? (hash(x, y, 70) < 0.6 ? 'cactus' : null) : null;
  if (kind) {
    const [dk, md, lt] = col.treeTone, cx = X + T * (0.5 + (hash(x, y, 1) - 0.5) * 0.12), base = Y + T * 0.95, big = 0.9 + hash(x, y, 2) * 0.25;
    // strokes across a shape, from lower left to upper right, between x0 and x1
    const shade = (path, x0, x1, y0, y1, step = Math.max(1.8, T / 16)) => {
      g.save(); g.beginPath(); path(); g.clip();
      g.strokeStyle = dk; g.lineWidth = lw * 0.7; g.beginPath();
      for (let k = x0 - (y1 - y0); k < x1; k += step) { g.moveTo(k, y1); g.lineTo(k + (y1 - y0), y0); }
      g.stroke(); g.restore();
    };
    g.strokeStyle = dk; g.lineWidth = lw * 1.2;
    if (kind === 'fir') {
      g.fillStyle = dk; g.fillRect(cx - T * 0.045, base - T * 0.3, T * 0.09, T * 0.3);
      for (let k = 0; k < 3; k++) {
        const yb = base - T * (0.18 + k * 0.36) * big, yt = yb - T * 0.62 * big, hw = T * (0.44 - k * 0.1) * big;
        const tier = () => { g.moveTo(cx, yt); g.lineTo(cx + hw, yb); for (let i = 0; i < 4; i++) { g.lineTo(cx + hw - (i + 0.5) * hw / 2, yb - T * 0.08); g.lineTo(cx + hw - (i + 1) * hw / 2, yb); } g.closePath(); };
        g.fillStyle = md; g.beginPath(); tier(); g.fill();
        shade(() => { g.moveTo(cx + hw * 0.05, yt); g.lineTo(cx + hw, yb); g.lineTo(cx - hw * 0.1, yb); g.closePath(); }, cx - hw, cx + hw, yt, yb);
        // snow lies on the weather side of each tier
        g.fillStyle = lt; g.beginPath(); g.moveTo(cx, yt); g.lineTo(cx - hw * 0.78, yt + (yb - yt) * 0.8); g.lineTo(cx - hw * 0.4, yt + (yb - yt) * 0.66); g.lineTo(cx - hw * 0.22, yt + (yb - yt) * 0.8); g.lineTo(cx + hw * 0.04, yt + (yb - yt) * 0.5); g.lineTo(cx + hw * 0.2, yt + (yb - yt) * 0.36); g.closePath(); g.fill();
        g.strokeStyle = dk; g.lineWidth = lw * 1.2; g.beginPath(); tier(); g.stroke();
      }
    } else if (kind === 'palm') {
      const bend = (hash(x, y, 3) - 0.5) * T * 0.4, tx = cx + bend, ty = base - T * 1.15 * big;
      const trunk = () => { g.beginPath(); g.moveTo(cx, base); g.quadraticCurveTo(cx - bend * 0.3, base - T * 0.6, tx, ty); };
      g.lineCap = 'butt';
      g.strokeStyle = dk; g.lineWidth = T * 0.11 + lw * 2; trunk(); g.stroke();
      g.strokeStyle = md; g.lineWidth = T * 0.11; trunk(); g.stroke();
      g.strokeStyle = dk; g.lineWidth = lw * 0.7;                          // the rings of old fronds
      for (let k = 1; k < 9; k++) { const q = k / 9, px = (1 - q) * (1 - q) * cx + 2 * q * (1 - q) * (cx - bend * 0.3) + q * q * tx, py = (1 - q) * (1 - q) * base + 2 * q * (1 - q) * (base - T * 0.6) + q * q * ty; g.beginPath(); g.moveTo(px - T * 0.055, py); g.lineTo(px + T * 0.055, py - T * 0.02); g.stroke(); }
      g.lineCap = 'round';
      const fronds = [-2.9, -2.3, -1.75, -1.3, -0.8, -0.25, 0.3, 3.4].map((a, i) => a + (hash(x, y, 20 + i) - 0.5) * 0.25);
      for (const a of fronds) {
        const reach = T * (0.52 + hash(x, y, a * 10 | 0) * 0.14) * big, ex = tx + Math.cos(a) * reach, ey = ty + Math.sin(a) * reach * 0.45 + T * 0.26, mx = tx + Math.cos(a) * reach * 0.6, my = ty - T * 0.2 + Math.sin(a) * T * 0.08;
        // a frond is a rib with leaflets hanging from it, like the barbs of a feather
        const at = q => [(1 - q) * (1 - q) * tx + 2 * q * (1 - q) * mx + q * q * ex, (1 - q) * (1 - q) * ty + 2 * q * (1 - q) * my + q * q * ey];
        for (let k = 1; k <= 13; k++) {
          const q = k / 13, [px, py] = at(q), len = T * 0.15 * Math.sin(q * Math.PI * 0.9 + 0.25), lean = Math.cos(a) * T * 0.05;
          g.strokeStyle = dk; g.lineWidth = lw * 2.4; g.beginPath(); g.moveTo(px, py); g.lineTo(px + lean, py + len); g.stroke();
          g.strokeStyle = k % 3 === 0 ? lt : md; g.lineWidth = lw * 1.3; g.beginPath(); g.moveTo(px, py); g.lineTo(px + lean, py + len * 0.92); g.stroke();
        }
        g.strokeStyle = dk; g.lineWidth = lw * 1.5; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
      }
      g.fillStyle = dk; g.beginPath(); g.arc(tx, ty, T * 0.06, 0, Math.PI * 2); g.fill();
    } else {
      // a ribbed column with an arm or two, each a rounded stroke
      const hgt = T * (0.85 + hash(x, y, 3) * 0.35), w = T * 0.17, arms = [];
      if (hash(x, y, 4) < 0.8) arms.push([-1, 0.35 + hash(x, y, 5) * 0.15, 0.3]);
      if (hash(x, y, 6) < 0.6) arms.push([1, 0.5 + hash(x, y, 7) * 0.15, 0.24]);
      const limbs = () => {
        g.beginPath(); g.moveTo(cx, base); g.lineTo(cx, base - hgt);
        for (const [s, at, up] of arms) { const ay = base - hgt * at; g.moveTo(cx, ay); g.lineTo(cx + s * T * 0.24, ay); g.lineTo(cx + s * T * 0.24, ay - T * up); }
      };
      g.lineJoin = 'round';
      g.strokeStyle = dk; g.lineWidth = w + lw * 2.2; limbs(); g.stroke();
      g.strokeStyle = md; g.lineWidth = w; limbs(); g.stroke();
      g.strokeStyle = dk; g.lineWidth = lw * 0.6;                          // ribs, closer on the shaded side
      for (const dx of [-0.02, 0.035, 0.07]) { g.beginPath(); g.moveTo(cx + T * dx, base - T * 0.02); g.lineTo(cx + T * dx, base - hgt + T * 0.04); g.stroke(); }
      for (const [s, at, up] of arms) { const ay = base - hgt * at, ax = cx + s * T * 0.24; g.beginPath(); g.moveTo(ax + T * 0.035, ay - T * 0.02); g.lineTo(ax + T * 0.035, ay - T * up + T * 0.03); g.stroke(); }
      // spines: short ticks off the lit side, and a hatched shadow down the other
      for (let k = 0; k < 9; k++) { const py = base - hgt * (0.08 + k * 0.1); g.beginPath(); g.moveTo(cx - w * 0.5, py); g.lineTo(cx - w * 0.5 - T * 0.035, py - T * 0.02); g.stroke(); }
      shade(() => g.rect(cx + T * 0.02, base - hgt - T * 0.05, w * 0.5, hgt + T * 0.05), cx, cx + w, base - hgt - T * 0.05, base, Math.max(1.5, T / 20));
      g.strokeStyle = lt; g.lineWidth = lw * 0.9;                          // the lit edge
      g.beginPath(); g.moveTo(cx - T * 0.06, base - T * 0.06); g.lineTo(cx - T * 0.06, base - hgt + T * 0.05); g.stroke();
      for (const [s, at, up] of arms) { const ay = base - hgt * at, ax = cx + s * T * 0.24; g.beginPath(); g.moveTo(ax - T * 0.05, ay - T * 0.04); g.lineTo(ax - T * 0.05, ay - T * up + T * 0.03); g.stroke(); }
    }
    return;
  }
  {
    if (sp) {
      if (t === TREE) stand(sp, X, Y, T * (1.3 + hash(x, y, 2) * 0.15), 0.36);
      else if (t === ROCK) stand(sp, X, Y, T * 1.25, 0.55);
      else stand(sp, X, Y, T * 0.95, 0.3);
    } else if (t === ROCK) {
      // a crag, wider than its tile so a ridge reads as one range: two peaks lit
      // from the upper left, the shadowed faces hatched
      const h1 = 0.05 + hash(x, y, 3) * 0.2, h2 = 0.3 + hash(x, y, 4) * 0.2, sx = hash(x, y, 1) * 0.12;
      const pts = [[-0.18, 1], [0.02 + sx, 0.5], [0.3 + sx, h1], [0.55, 0.45], [0.75, h2], [1.18, 1]].map(([a, b]) => [X + a * T, Y + b * T]);
      shadow(X + T * 0.6, Y + T * 0.98, T * 0.6, T * 0.12);
      g.fillStyle = col.rock;
      g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.fill();
      g.strokeStyle = col.ink; g.lineWidth = lw * 0.8;
      for (const [p, q] of [[pts[2], pts[3]], [pts[4], pts[5]]]) {
        hatchIn(() => { g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.lineTo(q[0], Y + T); g.lineTo(p[0] + T * 0.06, Y + T); g.closePath(); }, 1.15, Math.max(2.2, T / 14));
      }
      g.lineWidth = lw * 1.5;
      g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke();
      g.lineWidth = lw * 0.8;
      for (const p of [pts[2], pts[4]]) { g.beginPath(); g.moveTo(...p); g.quadraticCurveTo(p[0] - T * 0.02, p[1] + T * 0.3, p[0] + T * 0.05, Y + T * 0.97); g.stroke(); }
    } else if (t === TREE) {
      // an engraved tree: a scalloped crown, shaded below right, on a hatched trunk
      const cx = X + T * (0.46 + hash(x, y, 1) * 0.08), cy = Y + T * 0.3, R = T * (0.5 + hash(x, y, 2) * 0.08);
      shadow(cx + T * 0.12, Y + T * 0.92, T * 0.36, T * 0.1);
      g.fillStyle = col.trunk; g.strokeStyle = col.ink; g.lineWidth = lw;
      g.beginPath(); g.moveTo(cx - T * 0.06, Y + T * 0.92); g.lineTo(cx - T * 0.04, cy + R * 0.3); g.lineTo(cx + T * 0.04, cy + R * 0.3); g.lineTo(cx + T * 0.07, Y + T * 0.92); g.closePath(); g.fill(); g.stroke();
      const lobes = 7, crown = [];
      for (let k = 0; k < lobes; k++) { const a = (k / lobes) * Math.PI * 2 + hash(x, y, 3); crown.push([cx + Math.cos(a) * R * 0.62, cy + Math.sin(a) * R * 0.55, R * (0.42 + hash(x, y, k + 10) * 0.12)]); }
      crown.push([cx, cy, R * 0.6]);
      const crownPath = () => { g.beginPath(); for (const [a, b, r] of crown) { g.moveTo(a + r, b); g.arc(a, b, r, 0, Math.PI * 2); } };
      g.fillStyle = col.canopy; crownPath(); g.fill();
      g.strokeStyle = col.ink; g.lineWidth = lw * 0.7; g.globalAlpha = 0.75;
      g.save(); crownPath(); g.clip();
      hatchIn(() => { g.beginPath(); g.ellipse(cx + R * 0.35, cy + R * 0.35, R * 0.95, R * 0.75, 0, 0, Math.PI * 2); }, 0.9, Math.max(2.2, T / 13));
      g.restore(); g.globalAlpha = 1;
      g.strokeStyle = col.ink; g.lineWidth = lw * 1.6;
      for (const [a, b, r] of crown.slice(0, lobes)) { const out = Math.atan2(b - cy, a - cx); g.beginPath(); g.arc(a, b, r, out - 1.5, out + 1.5); g.stroke(); }
      // a few leaf flecks
      g.lineWidth = lw * 0.8;
      for (let k = 0; k < 6; k++) { const a = cx + (hash(x, y, k + 30) - 0.5) * R * 1.2, b = cy + (hash(x, y, k + 40) - 0.6) * R; g.beginPath(); g.moveTo(a, b); g.lineTo(a + T * 0.05, b - T * 0.03); g.stroke(); }
    } else if (t === REED) {
      g.strokeStyle = col.ink; g.lineWidth = lw * 0.9;
      for (let k = 0; k < 5; k++) {
        const bx = X + T * (0.15 + k * 0.17 + (hash(x, y, k) - 0.5) * 0.08), by = Y + T * 0.92, h = T * (0.5 + hash(x, y, k + 5) * 0.3), lean = (hash(x, y, k + 9) - 0.5) * T * 0.2;
        g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx, by - h * 0.6, bx + lean, by - h); g.stroke();
        if (k % 2 === 0) { g.fillStyle = col.trunk; g.beginPath(); g.ellipse(bx + lean * 0.9, by - h * 0.9, T * 0.035, T * 0.09, lean / T, 0, Math.PI * 2); g.fill(); g.stroke(); }
      }
    }
  }
}

// The few lines of sparkle that move on the water, drawn each frame on top.
export function glints(g, x, y, T, clock, col) {
  if (hash(x, y, 50) > 0.18) return;
  const ph = (clock / 1800 + hash(x, y, 51)) % 1;
  g.strokeStyle = col.waveHi;
  g.globalAlpha = Math.sin(ph * Math.PI) * 0.9;
  g.lineWidth = Math.max(1, T / 30);
  const px = x * T + T * (0.2 + hash(x, y, 52) * 0.4), py = y * T + T * (0.3 + hash(x, y, 53) * 0.4);
  g.beginPath(); g.moveTo(px, py); g.lineTo(px + T * 0.28, py); g.stroke();
  g.globalAlpha = 1;
}
