import { CELL, canvas, shape, plates, napes, sockets, folds, ridges } from './spirit-art.js';
import { tau, clamp, expression } from './spirit-poses.js';

function detach(body, edge, palette, { collarStart = -1, rear = false } = {}) {
  const head = canvas(),
    ctx = body.getContext('2d'),
    hc = head.getContext('2d', { willReadFrequently: true });
  const src = ctx.getImageData(0, 0, CELL, CELL),
    dst = hc.createImageData(CELL, CELL);
  const coat = parseInt(palette.slice(0, 6), 16),
    A = src.data,
    B = dst.data;
  // Preserve the full opaque outline and extend the shadow under the collar for the nod.
  for (let x = 0, j = 2; x < CELL; x++) {
    while (x > edge[j]) j += 2;
    let split = Math.round(
      edge[j - 1] + ((edge[j + 1] - edge[j - 1]) * (x - edge[j - 2])) / (edge[j] - edge[j - 2])
    );
    // At the sides of the nape, follow the last ink of each curl or
    // tassel into the clear space above the shoulder.
    if (rear) {
      for (let y = split; y < split + 18; y++) {
        if (A[(y * CELL + x) * 4 + 3] < 16) {
          split = y;
          break;
        }
      }
    }
    const seam = (split * CELL + x) * 4;
    const below = seam + 3 * CELL * 4;
    const attached = A[below + 3] > 180 && (!rear || A[seam + 3] > 100);
    for (let y = 0; y < split; y++) {
      const k = (y * CELL + x) * 4;
      B[k] = A[k];
      B[k + 1] = A[k + 1];
      B[k + 2] = A[k + 2];
      B[k + 3] = A[k + 3];
      if (attached && y > split - 13 && x > collarStart) {
        // Extend the colour of the collar behind the longer wigs.
        A[k] = rear ? A[below] : coat >> 16;
        A[k + 1] = rear ? A[below + 1] : (coat >> 8) & 255;
        A[k + 2] = rear ? A[below + 2] : coat & 255;
      } else A[k + 3] = 0;
    }
  }
  ctx.putImageData(src, 0, 0);
  hc.putImageData(dst, 0, 0);
  return head;
}

// Seen from behind, the same glance, nod and head tilt move the hair
// relative to the collar. The face and its features stay hidden.
export function makeRearHead(i, body) {
  const head = detach(body, napes[i], plates[i][1], { rear: true });
  const x = CELL / 2, y = 175;
  return function drawRearHead(c, u, lap) {
    const s = expression(i, u, lap);
    c.save();
    c.translate(x - 3 * s.x, y - 5 * s.bow);
    c.rotate((1.6 * s.bow - 3.85 * s.tilt - 1.25 * s.x) * Math.PI / 180);
    c.drawImage(head, -x, -y);
    c.restore();
  };
}
// Build small eyelid cels from the lashes and skin already in the sprite.
// Reuse each combination of gaze, closure and smile for this spirit.

function fitLid(head, i, side) {
  const spec = sockets[i][side];
  if (!spec) return null;
  const [x0, x1, high, low, iris, strength] = spec,
    w = x1 - x0,
    top = Math.min(...high) - 3,
    floor = Math.max(...low);
  const get = head.getContext('2d'),
    h = floor - top + 1;
  const art = get.getImageData(x0, top, w, h + 6).data;
  const pixel = (x, y) => (Math.min(h + 5, Math.max(0, y - top)) * w + Math.min(w - 1, Math.max(0, x))) * 4;
  const rgb = (x, y) => {
    const a = pixel(x, y);
    return [art[a], art[a + 1], art[a + 2]];
  };
  const lum = (a) => a[0] * 0.25 + a[1] * 0.6 + a[2] * 0.15;
  const blend = (a, b, k) => a.map((n, j) => Math.round(n + (b[j] - n) * k));
  const at = (path, t) => {
    const p = Math.min(3, Math.floor(t * 4));
    return Math.round(path[p] + (path[p + 1] - path[p]) * (t * 4 - p));
  };
  const sorted = (list, q) => list.sort((a, b) => lum(a) - lum(b))[Math.floor((list.length - 1) * q)];
  const rows = Array.from({ length: w }, (_, x) => {
    const u = (x + 0.5) / w;
    return { u, up: at(high, u), base: at(low, u) };
  });
  const pigment = [],
    complexion = [];
  for (let x = 0; x < w; x++) {
    const { up, base } = rows[x];
    for (let y = up; y < base; y++) pigment.push(rgb(x, y));
    for (let y = base + 1; y <= base + 5; y++) complexion.push(rgb(x, y));
  }
  const lash = sorted(pigment, 0.1),
    tone = sorted(complexion, 0.56),
    shadow = sorted(complexion, 0.19),
    bright = sorted(complexion, 0.83);
  const light = lum(bright),
    dark = lum(shadow);
  for (let x = 0; x < w; x++) {
    const r = rows[x];
    const cl = sorted(
      [1, 2, 3, 4, 5].map((d) => rgb(x, r.base + d)),
      0.5
    );
    const local = lum(cl) > light + 7 || lum(cl) < dark - 6 ? tone : cl;
    r.skin = blend(tone, local, 0.63);
    r.fold = blend(r.skin, lash, side ? 0.39 : 0.49);
    r.half = blend(r.skin, lash, side ? 0.22 : 0.32);
  }
  const cache = new Map();
  function cel(lid, sx, sy, cheer) {
    if (!lid && !sx && !sy) return null;
    if (lid === 5) {
      sx = 0;
      sy = 0;
    }
    const key = [lid, sx, sy, cheer ? 1 : 0].join(':');
    if (cache.has(key)) return cache.get(key);
    const tile = canvas(w, h),
      g = tile.getContext('2d'),
      pixels = g.createImageData(w, h),
      raw = pixels.data;
    for (let x = 0; x < w; x++) {
      const { u, up, base, skin, fold, half } = rows[x];
      const edge = Math.min(1, (x + 1) / 2, (w - x) / 2);
      const v = (u * 2 - 1) ** 2;
      const step = i === 14 ? 3 : 2;
      const t = Math.min(1, (Math.floor(x / step) * step + step * 0.5) / w);
      const closed = at(folds[i][side], t) - (cheer ? Math.round(4.8 * (1 - v)) : 0);
      const distance = closed - up,
        lip = up + Math.round(distance * [0, 0.2, 0.4, 0.61, 0.79, 1][lid]);
      const lineWidth = strength - (v > 0.6 ? 1 : 0);
      for (let y = up - 3; y <= base; y++) {
        const n = (x + (y - top) * w) * 4;
        let color = null;
        // Keep the painted upper lash and glint. Translate the original iris by at most two source pixels.
        if ((sx || sy) && y >= up + strength - 1 && y < base && Math.abs(x + x0 - iris) < (side ? 10 : 7)) {
          const ox = Math.max(0, Math.min(w - 1, x - sx));
          const oy = Math.max(rows[ox].up + strength - 1, Math.min(rows[ox].base, y - sy));
          const fade = Math.min(1, (base - y) / 2, (y - up - strength + 2) / 2, edge);
          color = blend(rgb(x, y), rgb(ox, oy), fade);
        }
        if (lid) {
          if (y < lip) {
            const cover = clamp((y - up + 4) / 3) * (lid === 1 ? 0.68 : lid === 2 ? 0.88 : 1);
            const crease = y < up ? fold : y < up + 3 ? half : blend(skin, half, 0.4);
            color = blend(rgb(x, y), crease, cover);
          } else if (y < lip + lineWidth) {
            color = lash;
          } else if (lid === 5) {
            color = skin;
          } else if (lid >= 3 && y >= lip + lineWidth) {
            color = blend(
              color || rgb(x, y),
              skin,
              (lid === 3 ? 0.15 : 0.59) * clamp((y - lip - lineWidth + 1) / 2)
            );
          }
          if (color) color = blend(rgb(x, y), color, Math.min(1, edge * 1.52));
        }
        if (color) {
          raw[n] = color[0];
          raw[n + 1] = color[1];
          raw[n + 2] = color[2];
          raw[n + 3] = 255;
        }
      }
    }
    g.putImageData(pixels, 0, 0);
    cache.set(key, tile);
    return tile;
  }
  return function draw(c, s) {
    const lid = Math.round(5 * clamp(side ? s.right : s.left));
    const dx = Math.abs(s.x) < 0.45 ? 0 : Math.sign(s.x) * (side && Math.abs(s.x) > 0.79 ? 2 : 1);
    const dy = Math.abs(s.y) > 0.62 ? Math.sign(s.y) : 0;
    const tile = cel(
      lid,
      dx,
      dy,
      (i === 2 || i === 4 || i === 7 || i === 15 || i === 6) && s.joy > 0.28
    );
    if (tile) c.drawImage(tile, x0, top);
  };
}

function browCel(head, i, up) {
  const [first, end, ...path] = ridges[i],
    width = end - first;
  const y = Math.min(...path) - 15,
    h = Math.max(...path) + 5 - y;
  const source = head.getContext('2d').getImageData(first, y, width, h);
  const tile = canvas(width, h),
    g = tile.getContext('2d'),
    out = g.createImageData(width, h);
  for (let x = 0; x < width; x++) {
    const t = (x + 0.5) / width,
      k = Math.floor(t * 4);
    const bound = Math.round(path[k] + (path[k + 1] - path[k]) * (4 * t - k)) - y;
    const light = (row) => {
      const a = 4 * (row * width + x);
      return source.data[a] + source.data[a + 1] * 2 + source.data[a + 2];
    };
    // Stop at the brightest strip of skin below the brow without picking up the lens or the eye.
    let foot = bound - 1;
    for (let n = bound; n <= bound + 3; n++) if (light(n) > light(foot) + 2) foot = n;
    const amount = Math.round(up * Math.min(1, Math.min(x, width - 1 - x) / 7));
    if (!amount) continue;
    for (let row = bound - 11 - amount; row < foot; row++) {
      const src = 4 * (Math.min(foot, row + amount) * width + x),
        dest = 4 * (row * width + x);
      out.data.set(source.data.subarray(src, src + 4), dest);
    }
  }
  g.putImageData(out, 0, 0);
  return { first, y, tile };
}
function liftBrow(c, i, s, head, book) {
  if (!ridges[i]) return;
  const up = Math.min(i === 9 ? 1 : i === 14 ? 2 : 3, Math.round(2.6 * (s.arch + s.brow * 0.8)));
  if (up <= 0) return;
  const { tile, first, y } = (book[up] ??= browCel(head, i, up));
  c.drawImage(tile, first, y);
}
// Tiny feature cels drawn at the same resolution as the ink. Leave the frames of the spectacles intact.
function stepped(c, p, ink, diameter = 3) {
  c.fillStyle = ink;
  for (let h = 2; h < p.length; h += 2) {
    const x = p[h - 2],
      y = p[h - 1],
      dx = p[h] - x,
      dy = p[h + 1] - y,
      len = Math.ceil(Math.max(1, Math.abs(dx), Math.abs(dy)));
    for (let n = 0; n <= len; n++) {
      c.fillRect(
        Math.round(x + (dx * n) / len - diameter / 2),
        Math.round((y + (dy * n) / len) / 1.8) * 1.8 - Math.floor(diameter / 2),
        diameter,
        diameter
      );
    }
  }
}
function drawMouth(c, i, S, { mouth, colors }) {
  if (!mouth) return;
  const [ink, , shade, skin, light] = colors,
    [x, y, w] = mouth;
  const weight = (Math.round(S.smile * 5) / 5) * (i === 14 ? 0.69 : 1),
    side = Math.round(S.smirk * 4) / 4;
  if (!weight && !side) return;
  c.save();
  c.translate(x, y);
  const born = [2, 6, 9, 10, 11, 14, 15].includes(i) ? 2.5 : [7, 13, 16].includes(i) ? -2 : 0;
  const round = (n) => Math.round(n / 1.5) * 1.5;
  const left = round(-born * 0.51 - weight * 2.7),
    right = round(-born - weight * 3.4 - side * 3.7),
    centre = round(weight * 1.1);
  const width = w * (weight < 0 ? 0.84 : 1.04);
  const hue = i === 7 ? shade : skin;
  c.globalAlpha = 0.91;
  stepped(c, [-w + 2, 0, -w * 0.4, 1, w * 0.55, 0.6, w - 1, -born], hue, 6.8);
  c.globalAlpha = 1;
  if (weight > 0.75 && [2, 7, 9, 11, 15].includes(i)) {
    c.fillStyle = ink;
    shape(c, [
      [-width, left],
      [0, centre - 1],
      [width, right],
      [width * 0.52, centre + 4],
      [-width * 0.38, centre + 4],
    ]);
    c.fill();
    stepped(c, [-width * 0.56, centre - 1, width * 0.39, centre - 1, width * 0.66, centre - 2], light, 2.6);
  }
  stepped(
    c,
    [
      -width,
      left,
      -width * 0.48,
      centre,
      width * 0.34,
      centre,
      width * 0.78,
      (centre + right) * 0.49,
      width,
      right,
    ],
    ink,
    3.4
  );
  c.restore();
}

// Only the current lead owns a set of layers and facial cels.
export function makeActor(i, body) {
  const [mouth, palette, [px, py], edge] = plates[i];
  const head = detach(body, edge, palette, { collarStart: { 6: 186, 9: 197, 13: 143 }[i] });
  const face = { mouth, colors: palette.split(' ').map((s) => '#' + s) };
  const eyes = [fitLid(head, i, 0), fitLid(head, i, 1)].filter(Boolean);
  const brows = [];
  const faceCel = canvas(),
    g = faceCel.getContext('2d');
  return function drawActor(c, u, lap, direction) {
    const s = expression(i, u, lap, direction);
    g.clearRect(0, 0, CELL, CELL);
    g.drawImage(head, 0, 0);
    liftBrow(g, i, s, head, brows);
    for (const paint of eyes) paint(g, s);
    drawMouth(g, i, s, face);
    c.save();
    c.globalAlpha = 0.95;
    c.drawImage(body, 0, 0);
    // A small head turn comes after the eye movement. Keep the neck anchored and the props independent.
    const beat = Math.sin(tau * u + i * 0.7),
      theta = ((s.tilt * 3.85 - s.bow * 2.15 + 0.45 * beat + s.x * 0.62 - s.y * 0.57) * Math.PI) / 180;
    c.translate(px - 0.98 * s.bow + s.x * 0.82, py + 4.9 * s.bow + beat * 0.72 + s.y * 0.92);
    c.rotate(theta);
    c.drawImage(faceCel, -px, -py);
    c.restore();
  };
}
