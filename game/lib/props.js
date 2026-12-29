// Sprite sheet, cell and display size in tiles. The engraved versions below
// cover a missing sheet or a frame before it loads.
export const LANDMARKS = {
  lighthouse: ['places', 1, 4.75], observatory: ['places', 4, 4.15],
  hut: ['places', 5, 3.55], gauge: ['places', 0, 3.95],
  well: ['keepers', 8, 1.48], stones: ['keepers', 11, 1.48],
  column: ['keepers', 14, 2.25], orrery: ['keepers', 15, 2.12],
  stage: ['structures', 0, 2.85], vane: ['structures', 1, 2.95],
  sluice: ['structures', 2, 3.4], wheel: ['structures', 5, 2.75],
};

// A traveller is about 1.4 tiles tall. The kiln, sluice and infirmary
// need a full-height doorway. A mirror frame is closer to human scale.
export const CAMP_SIZE = 2.75, FACADE_SIZE = 3.85;
export const landmarkSize = (kind, site) => site?.size ?? LANDMARKS[kind][2];

// The last pair gives the center of the light relative to the foot, in tiles.
export const LAMPS = {
  lamp: ['places', 14, 1.1, .2, .85],
  stone: ['structures', 3, 1.22, .06, .81],
  post: ['structures', 4, 1.5, 0, 1.18],
};

// Slide the foreground post out of sight as the traveller crosses behind
// it. Both the reflected light and the ironwork follow the same envelope.
export function lampOpacity(post,x,feet,lit) {
  const d=post.y+.95-feet, side=Math.abs(x-post.x-.5);
  const height=LAMPS[post.kind][2];
  const visible=Math.min(1,Math.max(0,(side-.16)/.4,(d-height)/.32,-d/.3));
  return (lit?1:.55)*(.18+.82*visible);
}


// Landmarks and lamps, engraved in code: ink outlines, flat fills from the
// palette, and hatching on the side away from the light (upper left), to sit
// with the engraved sprites and the ground. Each stands on one tile.
//
// drawProp(g, kind, fx, fy, T, col, { lit, clock, still }) draws it with its
// foot at (fx, fy). lit: a lamp that is burning. still: nothing moves.
// HEIGHT says how tall each is, in tiles, for anything drawn over it.

export const HEIGHT = { lighthouse: 3.3, observatory: 2.3, hut: 1.7, vane: 2.3, gauge: 1.9, wheel: 1.7, sluice: 1.4, orrery: 1.8, column: 1.9, stones: 1.4, well: 1.3, stage: 1.5, lamp: 1.5, post: 1.4, stone: 1.1 };
export const NAME = {
  lighthouse: 'The lighthouse', observatory: 'The observatory', hut: 'A research hut', vane: 'The weather vane', gauge: 'The tide gauge', wheel: 'A water wheel',
  sluice: 'A sluice gate', orrery: 'An orrery', column: 'A broken column', stones: 'Standing stones', well: 'The well', stage: 'A drying stage',
};

export function drawProp(g, kind, fx, fy, T, col, { lit = false, clock = 0, still = false } = {}) {
  const u = T / 32, lw = Math.max(1, T / 30);
  const turn = still ? 0 : clock / 1000;
  g.save();
  g.translate(fx, fy);
  g.scale(u, u);                       // 32 units to a tile; y is up when negative
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.strokeStyle = col.inkDark; g.lineWidth = lw / u * 0.9;
  const fill = (c, path) => { g.fillStyle = c; g.beginPath(); path(); g.fill(); g.stroke(); };
  const line = path => { g.beginPath(); path(); g.stroke(); };
  // hatch inside a shape: thin parallel strokes at an angle
  const hatch = (path, step = 3, angle = 0.9, alpha = 0.6) => {
    g.save(); g.beginPath(); path(); g.clip();
    g.globalAlpha = alpha; g.lineWidth = lw / u * 0.55; g.strokeStyle = col.inkDark;
    const s = Math.sin(angle), c = Math.cos(angle);
    g.beginPath();
    for (let k = -160; k < 160; k += step) { g.moveTo(-160 * c - k * s, -160 * s + k * c); g.lineTo(160 * c - k * s, 160 * s + k * c); }
    g.stroke(); g.restore();
  };
  const rect = (x, y, w, h) => () => g.rect(x, y, w, h);
  const poly = pts => () => { pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  const glow = (x, y, r) => {
    if (!lit) return;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, col.glow); gr.addColorStop(1, col.glow0);
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  };
  const stone = col.rockTop, shade = col.rock, wood = col.plank, dark = col.plankEdge;

  switch (kind) {
    case 'lighthouse': {
      const tower = poly([[-11, 0], [-7, -78], [7, -78], [11, 0]]);
      fill(col.raised, tower);
      // two dark bands and the shaded side
      for (const [a, b] of [[-22, -36], [-52, -64]]) fill(col.accent, poly([[-10.2 + (-a) * 0.05, a], [-9.6 + (-b) * 0.05 - 0.6, b], [9.6 - (-b) * 0.05 + 0.6, b], [10.2 - (-a) * 0.05, a]]));
      hatch(poly([[2, 0], [2, -78], [7, -78], [11, 0]]), 3);
      fill(shade, rect(-13, -82, 26, 4));
      fill(col.well, rect(-7, -96, 14, 14));
      glow(0, -89, 30);
      fill(lit ? col.noteMark : col.raised, rect(-4, -94, 8, 10));
      fill(col.accent, poly([[-10, -96], [0, -108], [10, -96]]));
      line(() => { g.moveTo(0, -108); g.lineTo(0, -114); });
      fill(dark, () => g.roundRect(-3.5, -12, 7, 12, 3));
      // the beam sweeps slowly round
      if (!still) { const a = Math.sin(turn * 0.5) * 1.1; g.save(); g.globalAlpha = 0.16; g.fillStyle = col.noteMark; g.beginPath(); g.moveTo(0, -89); g.lineTo(Math.cos(a - 0.12) * 120, -89 + Math.sin(a - 0.12) * 40 - 14); g.lineTo(Math.cos(a + 0.12) * 120, -89 + Math.sin(a + 0.12) * 40 + 14); g.closePath(); g.fill(); g.restore(); }
      break;
    }
    case 'observatory': {
      fill(stone, rect(-20, -30, 40, 30));
      hatch(rect(4, -30, 16, 30));
      fill(col.raised, () => { g.moveTo(-21, -30); g.arc(0, -30, 21, Math.PI, 0); g.closePath(); });
      hatch(() => { g.moveTo(3, -30); g.arc(0, -30, 21, -Math.PI / 2 + 0.15, 0); g.closePath(); }, 2.6);
      fill(col.well, poly([[-3, -51], [3, -51], [5, -31], [-5, -31]]));        // the slit
      g.save(); g.translate(0, -44); g.rotate(-0.7);
      fill(dark, rect(-2.5, -22, 5, 22)); g.restore();                           // the telescope
      fill(dark, () => g.roundRect(-4.5, -14, 9, 14, 4));
      for (const x of [-13, 13]) fill(col.well, rect(x - 2.5, -22, 5, 7));
      break;
    }
    case 'hut': {
      fill(wood, rect(-17, -24, 34, 24));
      hatch(rect(4, -24, 13, 24), 3.2);
      for (let x = -13; x < 17; x += 6) line(() => { g.moveTo(x, -24); g.lineTo(x, 0); });
      fill(col.accent, poly([[-21, -24], [0, -44], [21, -24]]));
      hatch(poly([[0, -44], [21, -24], [2, -24]]), 2.6, 2.2);
      fill(col.well, () => g.roundRect(-4, -15, 8, 15, 1.5));
      fill(lit ? col.noteMark : col.well, rect(7, -17, 6, 6));
      // a chimney with a thread of smoke
      fill(shade, rect(9, -44, 5, 12));
      if (!still) { g.save(); g.globalAlpha = 0.5; line(() => { g.moveTo(11.5, -45); g.bezierCurveTo(8 + Math.sin(turn) * 3, -52, 15 + Math.sin(turn * 1.3) * 3, -58, 11 + Math.sin(turn * 0.7) * 4, -66); }); g.restore(); }
      break;
    }
    case 'vane': {
      fill(shade, poly([[-9, 0], [-5, -8], [5, -8], [9, 0]]));
      fill(wood, rect(-1.5, -62, 3, 54));
      // the cups of an anemometer turn; the arrow swings
      const a = turn * 2.2;
      for (let k = 0; k < 3; k++) { const x = Math.cos(a + k * 2.094) * 12; line(() => { g.moveTo(0, -46); g.lineTo(x, -46); }); fill(col.raised, () => g.arc(x, -46, 3, 0, Math.PI * 2)); }
      g.save(); g.translate(0, -62); g.rotate(still ? -0.3 : Math.sin(turn * 0.6) * 0.5 - 0.2);
      fill(col.accent, poly([[-14, 0], [-8, -4], [-8, -1.2], [10, -1.2], [10, -5], [17, 0], [10, 5], [10, 1.2], [-8, 1.2], [-8, 4]]));
      g.restore();
      for (const [l, x, y] of [['N', 0, -70], ['E', 9, -55]]) { g.fillStyle = col.inkDark; g.font = '700 6px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(l, x, y); }
      break;
    }
    case 'gauge': {
      // a tide staff in a frame, with a float
      fill(wood, rect(-12, -52, 4, 52)); fill(wood, rect(8, -52, 4, 52));
      fill(dark, rect(-14, -56, 28, 5));
      fill(col.raised, rect(-3.5, -50, 7, 48));
      for (let y = -46; y < -4; y += 5) line(() => { g.moveTo(-3.5, y); g.lineTo(y % 10 === -6 ? 1.5 : -0.5, y); });
      const f = still ? -22 : -22 + Math.sin(turn * 0.8) * 5;
      fill(col.accent, poly([[3.5, f], [9, f - 3], [9, f + 3]]));
      hatch(rect(8, -52, 4, 52), 2.6);
      break;
    }
    case 'wheel': {
      fill(wood, poly([[-16, 0], [-10, -26], [-6, -26], [-11, 0]])); fill(wood, poly([[16, 0], [10, -26], [6, -26], [11, 0]]));
      g.save(); g.translate(0, -26); g.rotate(turn * 0.7);
      fill(col.raised, () => g.arc(0, 0, 20, 0, Math.PI * 2));
      fill(col.well, () => g.arc(0, 0, 15, 0, Math.PI * 2));
      for (let k = 0; k < 8; k++) { g.rotate(Math.PI / 4); line(() => { g.moveTo(0, 0); g.lineTo(0, -20); }); fill(dark, rect(-3, -23, 6, 4)); }
      fill(dark, () => g.arc(0, 0, 3, 0, Math.PI * 2));
      g.restore();
      break;
    }
    case 'sluice': {
      fill(stone, rect(-18, -28, 7, 28)); fill(stone, rect(11, -28, 7, 28));
      hatch(rect(13, -28, 5, 28), 2.6);
      fill(dark, rect(-20, -34, 40, 6));
      fill(wood, rect(-11, -20, 22, 18));
      for (let x = -6; x < 11; x += 5) line(() => { g.moveTo(x, -20); g.lineTo(x, -2); });
      line(() => { g.moveTo(0, -20); g.lineTo(0, -40); });
      g.save(); g.translate(0, -40); g.rotate(turn * 0.4);
      fill(col.accent, () => g.arc(0, 0, 5, 0, Math.PI * 2));
      for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); line(() => { g.moveTo(0, 0); g.lineTo(0, -8); }); }
      g.restore();
      break;
    }
    case 'orrery': {
      fill(stone, poly([[-12, 0], [-8, -10], [8, -10], [12, 0]]));
      fill(dark, rect(-1.5, -34, 3, 24));
      for (const [r, sp, c, size] of [[20, 0.5, col.accent, 3.4], [13, 0.9, col.s5, 2.6], [7, 1.6, col.noteMark, 2]]) {
        g.save(); g.translate(0, -34); g.scale(1, 0.42);
        line(() => g.arc(0, 0, r, 0, Math.PI * 2));
        g.restore();
        const a = turn * sp + r;
        fill(c, () => g.arc(Math.cos(a) * r, -34 + Math.sin(a) * r * 0.42, size, 0, Math.PI * 2));
      }
      fill(col.noteMark, () => g.arc(0, -34, 4.2, 0, Math.PI * 2));
      break;
    }
    case 'column': {
      fill(stone, rect(-11, -5, 22, 5));
      fill(col.raised, poly([[-7, -5], [-6.5, -46], [-2, -50], [2, -44], [6.5, -48], [7, -5]]));
      for (const x of [-3.5, 0, 3.5]) line(() => { g.moveTo(x, -8); g.lineTo(x, -42); });
      hatch(poly([[2, -5], [2, -44], [6.5, -48], [7, -5]]), 2.4);
      // the fallen drum beside it
      fill(col.raised, () => g.ellipse(17, -4, 6, 4, 0, 0, Math.PI * 2));
      break;
    }
    case 'stones': {
      for (const [x, w, h, lean] of [[-12, 8, 30, -0.06], [0, 9, 40, 0.03], [12, 7, 26, 0.08]]) {
        g.save(); g.translate(x, 0); g.rotate(lean);
        const p = poly([[-w / 2, 0], [-w / 2 + 0.5, -h + 4], [-w / 6, -h], [w / 3, -h + 2], [w / 2, 0]]);
        fill(stone, p); hatch(poly([[w / 8, 0], [w / 8, -h], [w / 3, -h + 2], [w / 2, 0]]), 2.4);
        g.restore();
      }
      break;
    }
    case 'well': {
      fill(wood, rect(-13, -34, 3, 26)); fill(wood, rect(10, -34, 3, 26));
      fill(col.accent, poly([[-17, -32], [0, -42], [17, -32]]));
      fill(stone, () => g.ellipse(0, -8, 14, 6, 0, 0, Math.PI * 2));
      fill(stone, () => { g.moveTo(-14, -8); g.lineTo(-14, 0); g.ellipse(0, 0, 14, 5, 0, Math.PI, 0, true); g.lineTo(14, -8); g.ellipse(0, -8, 14, 6, 0, 0, Math.PI); });
      fill(col.well, () => g.ellipse(0, -8, 10, 4, 0, 0, Math.PI * 2));
      hatch(rect(3, -8, 11, 12), 2.4);
      line(() => { g.moveTo(-10, -30); g.lineTo(10, -30); });
      line(() => { g.moveTo(0, -30); g.lineTo(0, -12); });
      break;
    }
    case 'stage': {
      // a fish-drying stage: poles, a rail, and fish hung along it
      for (const x of [-16, 16]) fill(wood, rect(x - 1.5, -36, 3, 36));
      fill(wood, rect(-19, -37, 38, 3));
      for (let k = 0; k < 5; k++) { const x = -12 + k * 6, sway = still ? 0 : Math.sin(turn * 1.4 + k) * 0.8; line(() => { g.moveTo(x, -34); g.lineTo(x + sway, -28); }); fill(col.raised, () => g.ellipse(x + sway, -22, 2, 6, 0, 0, Math.PI * 2)); }
      break;
    }
    case 'stone': {
      // a waymark of the Lattice: a squared stone with a light set in it
      glow(0, -22, 22);
      fill(stone, poly([[-6, 0], [-5, -26], [0, -31], [5, -26], [6, 0]]));
      hatch(poly([[1, 0], [1, -30], [5, -26], [6, 0]]), 2.4);
      fill(lit ? col.noteMark : col.well, poly([[0, -26], [3, -22], [0, -18], [-3, -22]]));
      break;
    }
    case 'post': {
      glow(0, -36, 24);
      fill(wood, rect(-1.6, -34, 3.2, 34));
      fill(wood, rect(-8, -30, 16, 2.6));
      fill(lit ? col.noteMark : col.well, () => g.roundRect(-3.5, -42, 7, 9, 2));
      line(() => { g.moveTo(-3.5, -42); g.lineTo(0, -46); g.lineTo(3.5, -42); });
      break;
    }
    default: {   // 'lamp': an iron lantern on a post
      glow(0, -38, 26);
      fill(dark, rect(-1.5, -32, 3, 32));
      fill(shade, poly([[-5, 0], [-3, -4], [3, -4], [5, 0]]));
      fill(lit ? col.noteMark : col.well, poly([[-4.5, -32], [-3.5, -42], [3.5, -42], [4.5, -32]]));
      fill(dark, poly([[-6, -42], [0, -48], [6, -42]]));
    }
  }
  g.restore();
}
