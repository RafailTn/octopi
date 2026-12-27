// The island's ground, drawn like an old engraved map: hatched water with
// ripples along the shore, stippled sand, tufted grass, cobbled paths, hatched
// crags, engraved trees and reeds, and planked bridges. Everything is drawn
// once into a canvas for one tile size and palette (the world blits it every
// frame), so it can afford the detail. Line colours come from the palette, so
// it reads as ink on paper in light themes and as a scratchboard in dark ones.
//
// engraveGround(map, T, col, makeCanvas) -> canvas of map.width*T x map.height*T

import { TILE } from './worldgen.js';

const { WATER, SAND, GRASS, PATH, ROCK, TREE, REED, PLANK } = TILE;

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
export function engraveGround(map, T, col, makeCanvas, art = () => null) {
  const W = map.width * T, H = map.height * T;
  const canvas = makeCanvas(W, H);
  const g = canvas.getContext('2d');
  const at = (x, y) => (x < 0 || y < 0 || x >= map.width || y >= map.height ? WATER : map.tiles[y][x]);
  const wet = t => t === WATER || t === PLANK;
  // what lies under a tree, crag or reed: the ground most of its neighbours stand on
  const baseCache = new Map();
  const kind = t => (t === SAND ? SAND : t === PATH ? PATH : wet(t) ? WATER : t === GRASS ? GRASS : null);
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
  const FILL = { [WATER]: col.water, [SAND]: col.sand, [GRASS]: col.grass, [PATH]: col.path };
  for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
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
  for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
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
  for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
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
  for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
    if (groundAt(x, y) !== SAND) continue;
    const shore = [[0, -1], [1, 0], [0, 1], [-1, 0]].some(([dx, dy]) => wet(at(x + dx, y + dy)));
    const n = Math.round((T * T) / (shore ? 22 : 40));
    for (let k = 0; k < n; k++) {
      const r = lw * (0.45 + hash(x, y, k + 300) * 0.55);
      g.beginPath(); g.arc(x * T + hash(x, y, k) * T, y * T + hash(x, y, k + 100) * T, r, 0, Math.PI * 2); g.fill();
    }
  }

  // ---- grass: tufts, with broad patches of darker hatching for depth
  for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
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
  for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
    const here = groundAt(x, y);
    if (here === WATER) continue;
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const there = groundAt(x + dx, y + dy);
      if (there === here || (there !== WATER && here === GRASS && there !== SAND && there !== PATH)) continue;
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
  for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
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

  // ---- things that stand up: drawn row by row so lower ones overlap upper ones
  const hatchIn = (clip, angle, step) => {
    g.save(); clip(); g.clip();
    g.beginPath();
    const s = Math.sin(angle), c = Math.cos(angle);
    for (let k = -2 * T; k < 2 * T; k += step) { g.moveTo(-2 * T * c - k * s, -2 * T * s + k * c); g.lineTo(2 * T * c - k * s, 2 * T * s + k * c); }
    g.stroke(); g.restore();
  };
  const shadow = (cx, cy, rx, ry) => {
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
  for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
    const t = at(x, y), X = x * T, Y = y * T;
    const sp = t === ROCK ? art('crag', x, y) : t === TREE ? art('tree', x, y) : t === REED ? art('reeds', x, y) : null;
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
    } else if (t === PLANK) {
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
