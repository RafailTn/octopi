import { drawDie } from './spirit-die.js';
import { CELL, COLUMNS, TURN_CELL, canvas, colours, mids, tails, profileTips, rearTips, shape, pieces, rearPieces, curls } from './spirit-art.js';
import { makeActor, makeRearHead } from './spirit-face.js';
import { makeTail, FRAME_SIZE } from './spirit-tail.js';
import { phase, clamp, ease, gate, swell, tau, spiritPose, spiritHeading } from './spirit-poses.js';

function point(c, x, y, r, col, a = 1) {
  c.save();
  c.globalAlpha *= clamp(a);
  c.fillStyle = col;
  c.fillRect(Math.round(x - r / 2), Math.round(y - r / 2), r, r);
  c.restore();
}
function shine(c, x, y, r, col, a = 1) {
  if (a <= 0.01 || r < 0.4) return;
  c.save();
  c.globalAlpha *= clamp(a);
  const gr = c.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, col + 'a0');
  gr.addColorStop(0.46, col + '40');
  gr.addColorStop(1, col + '00');
  c.fillStyle = gr;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
}
function spark(c, x, y, r, col, a = 1) {
  if (a <= 0.01) return;
  shine(c, x, y, r * 1.95, col, a * 0.55);
  c.save();
  c.globalAlpha *= clamp(a);
  c.fillStyle = col;
  const w = Math.max(2, r * 0.31);
  c.fillRect(x - w / 2, y - r, w, r * 2);
  c.fillRect(x - r * 0.8, y - w / 2, r * 1.6, w);
  point(c, x, y, r * 0.54, '#dae5e7', 0.76);
  c.restore();
}
function line(c, pts, color, width = 2, a = 1) {
  c.save();
  c.globalAlpha *= clamp(a);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  for (const [x, y] of pts) c.lineTo(x, y);
  c.stroke();
  c.restore();
}

// Separate the moving prop once. Patch the sleeve or coat behind it so
// the moving die, glider, star, quill or pendulum never leaves a hole.
function separateProp(base, i) {
  const g = base.getContext('2d');
  const part = pieces[i];
  if (part) {
    const piece = i === 2 ? null : canvas();
    if (piece) {
      const d = piece.getContext('2d');
      shape(d, part.outline);
      d.clip();
      d.drawImage(base, 0, 0);
    }
    g.save();
    shape(g, part.outline);
    if (i === 10) {
      g.fillStyle = part.under;
      g.fill();
      g.clip();
      line(
        g,
        [
          [115, 328],
          [155, 248],
        ],
        '#284248',
        12,
        0.6
      );
    } else {
      g.clip();
      g.clearRect(0, 0, CELL, CELL);
    }
    g.restore();
    if (i === 2) {
      // Continue the fingertip outlines and the shoulder revealed by the toss.
      line(g, part.rim, '#20111e', 4.2);
      g.beginPath();
      g.moveTo(96, 210);
      g.bezierCurveTo(105, 235, 97, 250, 80, 269);
      g.lineTo(101, 260);
      g.lineTo(105, 219);
      g.fillStyle = '#211222';
      g.fill();
      line(g, [[81, 270], [93, 259], [101, 253]], '#301727', 4);
    }
    if (i === 5) {
      line(
        g,
        [
          [33, 255],
          [35, 248],
          [46, 246],
          [51, 252],
          [58, 251],
          [66, 257],
          [73, 255],
          [82, 261],
          [97, 265],
        ],
        '#0c1828',
        6
      );
    }
    if (i === 9) {
      g.clearRect(132, 170, 42, 34);
    }
    if (i === 6) {
      g.clearRect(79, 142, 18, 51);
      g.clearRect(149, 139, 28, 29);
    }
    return piece;
  }
}
const pages = new Map();
function makeLeaf(k) {
  const t = k / 40;
  let j = 1;
  while (t > curls[j][0]) j++;
  const a = curls[j - 1],
    b = curls[j],
    r = (t - a[0]) / (b[0] - a[0]);
  const p = a.map((v, n) => v + (b[n] - v) * r);
  const [, ax, ay, bx, by, x, y, fx, fy, cx, cy, dx, dy] = p;
  const card = canvas(72, 45),
    c = card.getContext('2d');
  c.scale(0.5, 0.5);
  c.translate(-32, -140);
  c.save();
  // Silhouette of the two leather boards and the raised binding in front of the leaf.
  c.beginPath();
  c.moveTo(48, 142);
  c.lineTo(162, 142);
  c.lineTo(162, 205);
  c.bezierCurveTo(142, 205, 127, 209, 105, 219);
  c.lineTo(92, 217);
  c.bezierCurveTo(83, 206, 64, 200, 48, 197);
  c.closePath();
  c.clip();
  const warm = '#dbaeb5',
    edge = '#352034',
    mid = '#bd8d9f',
    dark = '#80576e';
  const reveal = Math.min(1, gate(t, 0, 0.13), gate(t, 1, 0.91));
  c.globalAlpha = reveal;
  c.lineJoin = 'round';
  c.lineCap = 'round';

  const startX = 100,
    startY = 211;
  const curve = () => {
    c.beginPath();
    c.moveTo(startX, startY);
    c.bezierCurveTo(ax, ay, bx, by, x, y);
    c.quadraticCurveTo(fx + (t < 0.53 ? 1 : 3), fy - 4, fx, fy);
    c.bezierCurveTo(cx, cy, dx, dy, 98, 218);
    c.closePath();
  };
  // A fine fold shadow falls on the page stack as the raised corner crosses the gutter.
  c.save();
  c.translate(1, 3);
  curve();
  c.fillStyle = '#56334b';
  c.globalAlpha *= 0.53;
  c.fill();
  c.restore();
  curve();
  c.fillStyle = t < 0.51 ? mid : '#bf8f9e';
  c.fill();
  c.lineWidth = 3.3;
  c.strokeStyle = edge;
  c.stroke();
  c.save();
  curve();
  c.clip();
  c.fillStyle = dark;
  c.beginPath();
  c.moveTo(98, 218);
  c.bezierCurveTo(dx, dy, cx, cy, fx, fy);
  c.lineTo(x, y);
  c.bezierCurveTo((bx + cx) * 0.5, (by + cy) * 0.5, (ax + dx) * 0.5, (ay + dy) * 0.5, 100, 215);
  c.closePath();
  c.fill();
  c.restore();
  c.beginPath();
  c.moveTo(100, 210);
  c.bezierCurveTo(ax, ay, bx, by, x, y);
  c.lineWidth = 5;
  c.strokeStyle = edge;
  c.stroke();
  c.beginPath();
  c.moveTo(100, 211);
  c.bezierCurveTo(ax, ay + 1.6, bx, by + 1.6, x, y + 1.6);
  c.lineWidth = 2.9;
  c.strokeStyle = warm;
  c.stroke();
  c.restore();
  return card;
}
function turnLeaf(c, u) {
  if (u <= 0.282 || u >= 0.548) return;
  const t = gate(u, 0.282, 0.548),
    k = Math.round(ease(t) * 40);
  if (k < 1 || k >= 40) return;
  if (!pages.has(k)) pages.set(k, makeLeaf(k));
  c.save();
  c.imageSmoothingEnabled = false;
  c.drawImage(pages.get(k), 32, 140, 144, 90);
  c.restore();
}
function articulate(c, i, u, a, piece, rear = false) {
  const {
    pivot: [x, y],
  } = pieces[i];
  c.save();
  if (pieces[i].frontClip && !rear) {
    // Let the fingertips hide the bottom edge only while the die is cupped.
    shape(c, pieces[i].frontClip);
    c.clip();
  }
  c.translate(x, y);
  if (i === 2) {
    const k = gate(u, 0.18, 0.47);
    c.translate(-9 * Math.sin(k * Math.PI), -194 * k * (1 - k));
    drawDie(c, tau * (0.65 * k + 0.35 * ease(k)));
    c.restore();
    return;
  }
  if (i === 5) {
    const k = gate(u, 0.1, 0.76),
      air = swell(k);
    c.translate(-29 * air, -39 * air - 10 * Math.sin(tau * k) * air);
    c.rotate(-0.27 * Math.sin(tau * k) * air);
  }
  if (i === 6) {
    c.translate(0, -16 * a);
    c.rotate((Math.PI / 3) * swell(gate(u, 0.1, 0.86)));
  }
  if (i === 9) c.rotate(0.13 * a * Math.sin(tau * 5 * u));
  if (i === 10) c.rotate(0.31 * Math.sin(tau * 3 * u));
  c.drawImage(piece, -x, -y);
  c.restore();
}
function motion(c, i, u, col, piece) {
  const t = tau * u,
    h = gate(u, 0.1, 0.78),
    a = swell(h);
  const glint = (x, y, n = 14, q = a) => spark(c, x, y, n, col, q);
  if (pieces[i]) articulate(c, i, u, a, piece);
  switch (i) {
    // laplace
    case 0: {
      const x = 129 + 58 * Math.cos(t),
        y = 199 + 18 * Math.sin(t) - 12 * Math.cos(t);
      if (Math.sin(t) > 0 || Math.abs(x - 129) > 41) {
        shine(c, x, y, 17, col, 0.86);
        point(c, x, y, 9, '#b1bee1');
        point(c, x - 1, y - 2, 4, '#e1e4eb');
      }
      glint(132, 156, 11, swell(gate(u, 0.58, 0.82)));
      break;
    }
    // bernoulli
    case 1: {
      const path = [];
      for (let n = 0; n < 12; n++) {
        const q = Math.min(1, Math.max(0, h - 0.006 * n)),
          r = 40 * (1 - q) + 2,
          angle = q * 10 - 1.6;
        path.push([108 + Math.cos(angle) * r, 239 + Math.sin(angle) * r]);
      }
      line(c, path, col, 4, a * 0.85);
      glint(...path[0], 10, a);
      break;
    }
    // pascal
    case 2:
      glint(57, 251, 12, swell(gate(u, 0.44, 0.58)));
      break;
    // bayes
    case 3: {
      const q = gate(u, 0.2, 0.62);
      shine(c, 186, 287, 36, col, a * 0.95);
      glint(171 + 28 * q, 296 - 20 * q, 10, swell(q));
      line(
        c,
        [
          [139, 249],
          [185, 280],
          [225, 254],
        ],
        col,
        2,
        a * 0.58
      );
      break;
    }
    // gosset
    case 4:
      for (let k = 0; k < 4; k++) {
        const v = phase(u * 2 - k * 0.18);
        const x = 93 + 14 * (k % 3) + 4 * Math.sin(6 * v + k),
          y = 185 - 54 * v;
        c.save();
        c.globalAlpha *= swell(v) * 0.84;
        c.strokeStyle = '#e2b592';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(x, y, 3 + v * 3, 0, tau);
        c.stroke();
        c.restore();
      }
      break;
    // wald
    case 5:
      glint(126, 185, 10, swell(gate(u, 0.69, 0.88)));
      break;
    // noether
    case 6:
      glint(129, 185 - 16 * a, 15, 0.2 + 0.65 * a);
      break;
    // cayley
    case 7:
      for (let j = 0; j < 4; j++) {
        const v = gate(u, 0.12 + j * 0.09, 0.24 + j * 0.09),
          k = v * (1 - ease(gate(u, 0.68, 0.85)));
        point(c, 97 + (j % 2) * 18, 205 + Math.floor(j / 2) * 18, 8, '#122535', k);
        point(c, 99 + (j % 2) * 18, 203 + Math.floor(j / 2) * 18, 3, col, k);
      }
      glint(133, 192, 9, swell(gate(u, 0.5, 0.75)));
      break;
    // grassmann
    case 8: {
      const x = 57 + h * 54,
        y = 225 - 21 * h - 8 * Math.sin(h * Math.PI);
      c.save();
      c.globalAlpha *= 0.84 * a;
      c.strokeStyle = col;
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(57, 225);
      c.quadraticCurveTo(57 + h * 23, 225 - 20 * h, x, y);
      c.stroke();
      c.restore();
      glint(x, y, 7, a);
      glint(249, 231, 10, swell(gate(u, 0.05, 0.22)));
      break;
    }
    // euler
    case 9: {
      const v = gate(u, 0.47, 0.77);
      point(c, 178, 293 + 30 * v * v, 6, col, swell(v));
      glint(123, 158, 9, swell(gate(u, 0.13, 0.4)));
      break;
    }
    // lagrange
    case 10: {
      const angle = 0.31 * Math.sin(t * 3);
      glint(
        127 - 87 * Math.sin(angle) - 5,
        201 + 86 * Math.cos(angle) - 5,
        9,
        0.3 + 0.44 * Math.cos(t * 3) ** 4
      );
      break;
    }
    // agnesi
    case 11:
      turnLeaf(c, u);
      break;
    // gauss
    case 12: {
      const q = gate(u, 0.2, 0.68);
      glint(104, 171, 13, 0.22 + 0.73 * swell(q));
      glint(59 + 9 * q, 138 - 13 * q, 15, swell(q));
      glint(31 + 10 * q, 109 - 10 * q, 7, swell(gate(u, 0.35, 0.71)));
      break;
    }
    // legendre
    case 13: {
      const q = gate(u, 0.17, 0.69),
        points = [];
      for (let n = 0; n <= 32; n++) {
        const r = (n / 32) * q;
        points.push([106 + 116 * Math.sin(-0.42 + r * 0.84), 176 + 116 * Math.cos(-0.42 + r * 0.84)]);
      }
      line(c, points, col, 3, Math.min(1, a * 3) * 0.84);
      glint(...points.at(-1), 8, a);
      break;
    }
    // nightingale
    case 14: {
      const f = 0.46 + 0.23 * Math.sin(t * 5) + 0.17 * Math.sin(t * 11) + 0.09 * Math.cos(t * 19);
      shine(c, 106, 279, 38 + f * 10, col, 0.6 + f * 0.42);
      point(c, 106 + 2 * Math.sin(t * 6), 277 - f * 5, 7, '#b4d7ed', 0.5 + f * 0.48);
      for (let j = 0; j < 2; j++) {
        const k = phase(u * 2 + 0.48 * j);
        point(c, 89 + Math.sin(7 * k) * 7, 263 - 39 * k, 4, col, swell(k) * 0.88);
      }
      break;
    }
    // wright
    case 15: {
      const q = swell(gate(u, 0.24, 0.33));
      if (q > 0.02) {
        c.save();
        c.globalAlpha *= q;
        c.fillStyle = '#808b6f';
        c.fillRect(162, 196, 16, 14);
        line(
          c,
          [
            [163, 203],
            [170, 205],
            [177, 203],
          ],
          '#20222a',
          3
        );
        c.restore();
      }
      for (const k of [-1, 0, 1])
        line(
          c,
          [
            [199, 224],
            [221 + 3 * k, 222 + k * 7 + Math.sin(t * 9) * a * 4],
          ],
          '#b4bb9b',
          1.8,
          0.66
        );
      break;
    }
    // snow
    case 16: {
      const pts = [
        [83, 223],
        [101, 237],
        [113, 229],
        [137, 249],
        [155, 238],
        [177, 251],
      ];
      for (let j = 0; j < pts.length; j++) {
        let v = ease(gate(u, 0.12 + j * 0.075, 0.21 + j * 0.075)) * (1 - ease(gate(u, 0.7, 0.89)));
        point(c, ...pts[j], 7, '#152c36', v);
      }
      glint(177, 251, 11, swell(gate(u, 0.54, 0.73)));
      break;
    }
    // alhaytham
    case 17: {
      const q = gate(u, 0.16, 0.63);
      glint(106 + 22 * q, 170 - 16 * q, 15, swell(q));
      for (let n = -1; n <= 1; n++)
        line(
          c,
          [
            [104, 159],
            [50, 130 + n * 12],
          ],
          col,
          2.4,
          swell(gate(u, 0.32, 0.72)) * 0.69
        );
      break;
    }
  }
}

// Use the original prop and its timing behind the shoulder, so the
// glider, die and star are whole as they lift.
function behindShoulder(c, i, u, piece) {
  const [x, y, scale] = rearPieces[i].at;
  const [px, py] = pieces[i].pivot;
  c.save();
  c.translate(x, y);
  if (i === 2) {
    // Pascal's die clears his wide curls only at the top of the toss.
    const toss = swell(gate(u, 0.18, 0.47));
    c.translate(44 * toss, -17 * toss);
  }
  if (i === 10) c.rotate(-0.29);
  c.scale(-scale, scale);
  c.translate(-px, -py);
  articulate(c, i, u, swell(gate(u, 0.1, 0.78)), piece, true);
  c.restore();
}

function rearMotion(c, i, u, col) {
  const a = swell(gate(u, 0.1, 0.78));
  switch (i) {
    case 0: // Laplace's orbit disappears behind his hair.
      if (Math.cos(tau * u) > -0.5 || Math.sin(tau * u) > 0)
        point(c, 295 + 41 * Math.cos(tau * u), 212 + 13 * Math.sin(tau * u), 8, col);
      break;
    case 4: // Bubbles above Gosset's glass.
      for (let k = 0; k < 3; k++) {
        const f = phase(u * 2 - k * 0.18);
        point(c, 276 + k * 11, 173 - 39 * f, 5, col, swell(f));
      }
      break;
    case 6:
      spark(c, 296, 202 - 12 * a, 13, col, 0.2 + 0.65 * a);
      break;
    case 10: {
      const swing = 0.29 + 0.31 * Math.sin(tau * 3 * u);
      spark(c, 309 + 58 * Math.sin(swing), 175 + 58 * Math.cos(swing), 9, col, a);
      break;
    }
    case 11: // Pin the turning leaf to the spine on the far side of the book.
      c.save();
      c.translate(280, 211);
      c.scale(-1.04, 0.96);
      c.translate(-100, -211);
      turnLeaf(c, u);
      c.restore();
      break;
    case 12:
      spark(c, 326, 191, 14, col, swell(gate(u, 0.2, 0.68)));
      break;
    case 14:
      shine(c, 304, 232, 44, col, 0.56 + 0.3 * Math.sin(tau * u * 5));
      break;
    case 17:
      spark(c, 315, 166, 15, col, swell(gate(u, 0.16, 0.63)));
      break;
  }
}

function travelView(sheet, i, profile) {
  const body = canvas();
  const x = (i % COLUMNS + (profile ? 0 : COLUMNS)) * TURN_CELL;
  const y = Math.floor(i / COLUMNS) * TURN_CELL;
  const source = body.getContext('2d', { willReadFrequently: true });
  source.drawImage(sheet, x, y, TURN_CELL, TURN_CELL, 0, 0, CELL, CELL);
  if (profile && i === 2) {
    // Remove the flat die, then tuck the replacement behind the cupped hand.
    source.save();
    shape(source, pieces[i].profileCut);
    source.clip();
    source.clearRect(0, 0, CELL, CELL);
    source.restore();
    source.save();
    // Restore the shadow between the thumb and index finger.
    line(source, [[60, 276], [68, 282], [78, 281], [83, 278], [85, 270], [90, 267]], '#251423', 6.5);
    source.globalCompositeOperation = 'destination-over';
    source.translate(65, 246);
    source.scale(1.1, 1.04);
    drawDie(source, 0);
    source.restore();
  }
  if (!profile && rearPieces[i]?.cut) {
    source.save();
    shape(source, rearPieces[i].cut);
    source.clip();
    source.clearRect(0, 0, CELL, CELL);
    if (i === 10) {
      // Complete the epaulette hidden behind Lagrange's swinging weight.
      line(source, [[318,224],[323,229],[325,239],[331,250]], '#102529', 8);
      line(source, [[316,227],[322,243],[326,249]], '#586e6b', 5);
    }
    source.restore();
  }
  const head = profile ? null : makeRearHead(i, body);
  const tail = profile
    ? makeTail(body, profileTips[i], tails[i][1] - 18, true)
    : makeTail(body, rearTips[i], tails[i][1] + 6);
  return { body, head, tail, mid: profile ? 228 : CELL / 2 };
}

export function makeSpirit(sheet, i, turns) {
  const body = canvas(),
    source = body.getContext('2d', { willReadFrequently: true });
  source.drawImage(sheet, (i % COLUMNS) * CELL, Math.floor(i / COLUMNS) * CELL, CELL, CELL, 0, 0, CELL, CELL);
  const piece = separateProp(body, i);
  const actor = makeActor(i, body);
  const front = { tail: makeTail(body, ...tails[i]), mid: mids[i] };
  const heading = spiritHeading();
  const col = colours[i];
  const frame = canvas(FRAME_SIZE),
    ink = frame.getContext('2d');
  let profile, rear, lastView, lastDirection, lastWave, lastGesture, lastCycle, tx, ty;
  function viewFor(direction) {
    if (!turns?.naturalWidth) return front;
    if (direction === 'back') return rear ??= travelView(turns, i, false);
    if (direction === 'left' || direction === 'right') return profile ??= travelView(turns, i, true);
    return front;
  }
  // Draw from a single composited frame so that downsampling preserves
  // the fine lines between a cheek, a lens and an eyelid at distant zoom.
  return function drawSpirit(c, x, y, size, clock, traveller, reduced, particles, position) {
    const { hover: u, wave, gesture, cycle } = spiritPose(i, clock, traveller.idle, reduced);
    const direction = heading(traveller, reduced, position);
    const view = viewFor(direction);
    if (view !== lastView || direction !== lastDirection || wave !== lastWave || gesture !== lastGesture || cycle !== lastCycle) {
      ink.clearRect(0, 0, frame.width, frame.height);
      ink.globalAlpha = 0.95;
      [tx, ty] = view.tail(ink, wave);
      if (view === rear && rearPieces[i]) behindShoulder(ink, i, gesture, piece);
      if (view.body) ink.drawImage(view.body, 0, 0);
      if (view === rear) rearMotion(ink, i, gesture, col);
      view.head?.(ink, gesture, cycle);
      ink.globalAlpha = 1;
      if (view === front) {
        actor(ink, gesture, cycle, direction);
        motion(ink, i, gesture, col, piece);
      }
      lastView = view;
      lastDirection = direction;
      lastWave = wave;
      lastGesture = gesture;
      lastCycle = cycle;
    }
    const t = u * tau;
    const lift = reduced ? 0 : Math.sin(2 * t + i * 0.71) * 11 + 3 * Math.sin(t + i);
    const sway = reduced ? 0 : 4 * Math.sin(t + i * 0.4);
    c.save();
    c.translate(x, y);
    c.scale(size / CELL, size / CELL);
    shine(c, 0, 0, 295, col, 0.23);
    c.save();
    c.scale(1, 0.17);
    shine(c, 0, 1240, 98 - lift * 0.58, col, 0.2 + lift * 0.003);
    c.restore();
    c.translate(sway, lift);
    // Turn the complete pose so the book, hand and turning page stay together.
    if (direction === 'right' || direction === 'idle-right') c.scale(-1, 1);
    c.translate(-view.mid, -CELL / 2);
    shine(c, tx, ty - 15, 84, col, 0.107 + 0.034 * Math.cos(t * 2));
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'medium';
    c.drawImage(frame, 0, 0);
    if (particles && !reduced) {
      for (let k = 0; k < 3; k++) {
        const f = phase(u * 2 + k * 0.3333),
          r = 18 + f * 62,
          angle = -0.28 * Math.PI + f * 1.35;
        const px = tx + r * Math.cos(angle),
          py = ty - 26 - f * 68 + 12 * Math.sin(angle);
        point(c, px, py, 4 + (k === 1 ? 2 : 0), col, swell(f) * 0.72);
      }
    }
    c.restore();
  };
}
