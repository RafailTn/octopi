// The little that moves on the island of its own accord, and its weather (snow
// on the heights, showers in the wet forest, dust on the dry keys): the shadows of gulls
// crossing, a leaf coming down from a tree now and then, a butterfly over
// flowers. Sparse on purpose, and never drawn with reduced motion (the world
// does not call draw() then). Everything is a function of the clock, so there
// is nothing to keep or update.

import { TILE } from './worldgen.js';

const hash = (x, y, k = 0) => { let n = (x * 374761393 + y * 668265263 + k * 1442695041) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

export function ambient(map, scenery) {
  return {
    // view: { x0, x1, y0, y1 } in tiles
    draw(g, T, clock, col, view) {
      // leaves and butterflies belong to particular tiles
      for (let y = view.y0; y <= Math.min(map.height - 1, view.y1); y++) for (let x = view.x0; x <= view.x1; x++) {
        const t = map.tiles[y][x];
        if (t === TILE.TREE && scenery[y][x].plant.leaves && hash(x, y, 60) < 0.1) {
          const p = (clock / 5200 + hash(x, y, 61)) % 1;
          if (p > 0.55) continue;                                 // most of the time nothing falls
          const tree=scenery[y][x], q=p/.55;
          const lx=(tree.x+Math.sin(q*9+x)*.25+q*.3)*T;
          const ly=(tree.y-.08-tree.size*.68*(1-q))*T;
          g.save(); g.translate(lx, ly); g.rotate(q * 7 + x);
          g.fillStyle = col.canopy; g.strokeStyle = col.inkDark; g.lineWidth = Math.max(0.8, T / 44); g.globalAlpha = q > 0.85 ? (1 - q) / 0.15 : 1;
          g.beginPath(); g.ellipse(0, 0, T * 0.075, T * 0.035, 0, 0, Math.PI * 2); g.fill(); g.stroke();
          g.restore();
        } else if (t === TILE.FLOWER && hash(x, y, 62) < 0.09) {
          const a = clock / 900 + hash(x, y, 63) * 20, bx = (x + 0.5 + Math.sin(a) * 0.55) * T, by = (y + 0.2 + Math.sin(a * 2) * 0.22) * T, flap = Math.abs(Math.sin(clock / 70 + x));
          g.save(); g.translate(bx, by);
          g.fillStyle = hash(x, y, 64) < 0.5 ? col.petal2 : col.strong;
          for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(s * T * 0.13 * (0.25 + flap * 0.75), -T * 0.1); g.lineTo(s * T * 0.11 * (0.25 + flap * 0.75), T * 0.07); g.closePath(); g.fill(); }
          g.restore();
        }
      }
      // ---- the weather of the place. Every flake, drop and mote belongs to a
      // cell of the map and repeats inside it, so nothing has to be remembered.
      const climate = map.climate, cells = (step, f) => { for (let cy = Math.floor(view.y0 / step) * step; cy <= view.y1 + 1; cy += step) for (let cx = Math.floor(view.x0 / step) * step; cx <= view.x1 + 1; cx += step) f(cx, cy); };
      if (climate === 'alpine') {
        // snow, slow and steady, drifting a little as it comes down
        g.save(); g.fillStyle = col.strong;
        cells(2, (cx, cy) => {
          for (let k = 0; k < 2; k++) {
            const q = (clock / (5200 + hash(cx, cy, 70 + k) * 3000) + hash(cx, cy, 72 + k)) % 1;
            const px = (cx + hash(cx, cy, 74 + k) * 2 + Math.sin(clock / 1500 + cx + k * 3) * 0.22) * T, py = (cy + q * 2) * T;
            g.globalAlpha = Math.sin(q * Math.PI) * 0.75;
            g.beginPath(); g.arc(px, py, T * (0.022 + hash(cx, cy, 76 + k) * 0.02), 0, Math.PI * 2); g.fill();
          }
        });
        g.restore();
      } else if (climate === 'tropic') {
        // showers that come and go: slanted streaks, and rings where drops land
        const wet = Math.max(0, Math.min(1, (Math.sin(clock / 21000) - 0.1) * 2.2));
        if (wet > 0) {
          g.save(); g.strokeStyle = col.waveHi; g.lineWidth = Math.max(1, T / 40); g.lineCap = 'round';
          cells(2, (cx, cy) => {
            const q = (clock / (620 + hash(cx, cy, 80) * 260) + hash(cx, cy, 81)) % 1, lap = Math.floor(clock / 880 + hash(cx, cy, 81));
            const px = (cx + hash(cx, cy, 82 + (lap % 5)) * 2 - q * 0.35) * T, py = (cy + q * 2) * T;
            g.globalAlpha = wet * 0.4;
            g.beginPath(); g.moveTo(px, py); g.lineTo(px - T * 0.07, py + T * 0.34); g.stroke();
            const r = (clock / 1100 + hash(cx, cy, 88)) % 1, rx = (cx + hash(cx, cy, 89) * 2) * T, ry = (cy + hash(cx, cy, 90) * 2) * T;
            g.globalAlpha = wet * (1 - r) * 0.45;
            g.beginPath(); g.ellipse(rx, ry, T * 0.16 * r, T * 0.06 * r, 0, 0, Math.PI * 2); g.stroke();
          });
          g.restore();
        }
      } else if (climate === 'arid') {
        // dust carried low on a dry wind
        g.save(); g.fillStyle = col.sandDot;
        cells(3, (cx, cy) => {
          const q = (clock / (4200 + hash(cx, cy, 91) * 2600) + hash(cx, cy, 92)) % 1;
          const px = (cx + q * 3) * T, py = (cy + hash(cx, cy, 93) * 3 + Math.sin(q * 9 + cx) * 0.12) * T;
          g.globalAlpha = Math.sin(q * Math.PI) * 0.6;
          g.beginPath(); g.ellipse(px, py, T * 0.07, T * 0.02, 0, 0, Math.PI * 2); g.fill();
        });
        g.restore();
      }
      // gulls keep to the sea coasts
      if (climate === 'alpine' || climate === 'arid') return;
      // two gulls cross the island high up; only their shadows touch the ground
      for (let k = 0; k < 2; k++) {
        const span = map.width + 30, gx = ((clock / (1700 + k * 500) + k * 37) % span) - 15, gy = map.height * (0.3 + 0.4 * k) + Math.sin(clock / 4000 + k * 2) * 6;
        if (gx < view.x0 - 2 || gx > view.x1 + 2 || gy < view.y0 - 4 || gy > view.y1 + 2) continue;
        const flap = Math.sin(clock / 240 + k) * 0.12, px = gx * T, py = gy * T;
        g.save();
        g.fillStyle = col.inkDark; g.globalAlpha = 0.16;
        g.beginPath(); g.ellipse(px, py, T * 0.34, T * 0.09, 0, 0, Math.PI * 2); g.fill();
        g.globalAlpha = 0.9; g.strokeStyle = col.strong; g.lineWidth = Math.max(1.4, T / 22); g.lineCap = 'round'; g.lineJoin = 'round';
        const by = py - T * 2.4;
        g.beginPath(); g.moveTo(px - T * 0.36, by - T * (0.05 + flap)); g.quadraticCurveTo(px - T * 0.16, by - T * (0.2 + flap), px, by); g.quadraticCurveTo(px + T * 0.16, by - T * (0.2 + flap), px + T * 0.36, by - T * (0.05 + flap)); g.stroke();
        g.restore();
      }
    },
  };
}
