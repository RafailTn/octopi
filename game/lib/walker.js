// The traveller you play on the island: a person in a long coat, wide hat and
// satchel, drawn in code so the walk can be animated limb by limb. Printed the
// way the engraved sprites are: one colour in three tones (shadow, body,
// highlight), shaded with hatching rather than with other colours, so the
// traveller belongs with the keepers and monsters.
//
// drawWalker(g, fx, fy, T, { face, phase, moving, idle, wading, col })
// draws them with their feet at (fx, fy). face is [dx, dy]; phase is the walk
// cycle in radians (the world advances it by distance covered, so the feet
// never slide); moving says whether the legs are swinging at all.
// idle is how long they have stood still, in ms (they breathe, and now
// and then look about); wading hides the boots under a ring of water.


let plate = null;                            // the small canvas the figure is printed on before it goes on the map

export function drawWalker(g, fx, fy, T, { face = [0, 1], phase = 0, moving = false, idle = 0, wading = false, col }) {
  const u = T / 32;                          // drawing units: 32 to a tile, feet at 0, hat at about -40
  // The figure is drawn on its own plate so that the engraver's shading can be
  // laid across the whole of it afterwards, whatever is underneath on the map.
  const G = g, tm = G.getTransform(), sc = Math.hypot(tm.a, tm.b) || 1, ox = fx, oy = fy;
  const pw = Math.ceil(52 * u * sc), ph = Math.ceil(58 * u * sc);
  if (typeof document !== 'undefined') {
    plate ||= document.createElement('canvas');
    if (plate.width !== pw || plate.height !== ph) { plate.width = pw; plate.height = ph; }
    g = plate.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, pw, ph);
    g.setTransform(sc, 0, 0, sc, pw / 2, 51 * u * sc);
    fx = 0; fy = 0;
  }
  const side = face[0] !== 0, back = !side && face[1] < 0;
  const s = moving ? Math.sin(phase) : 0;
  const breathe = !moving && idle ? Math.sin(idle / 900) * 0.35 + 0.35 : 0;
  const bob = moving ? Math.abs(Math.sin(phase)) * 1.1 : breathe;
  // every seven seconds or so of standing, a glance to one side
  const glance = !moving && idle > 2500 && idle % 7000 < 1300 ? (Math.floor(idle / 7000) % 2 ? 1 : -1) : 0;
  const [dark, mid, light] = col.me, shadeTone = col.meShade;
  const ink = dark, coat = mid, coatShade = shadeTone, strap = light;
  const SKIN = light, SKIN_SHADE = shadeTone, HAIR = dark, BOOT = dark, TROUSER = shadeTone, HAT = shadeTone;
  const LW = 0.8;
  g.save();
  g.translate(fx, fy);
  g.scale(side && face[0] > 0 ? -u : u, u);  // drawn facing left; mirrored for right
  if (wading) { g.beginPath(); g.rect(-20, -60, 40, 55.5); g.clip(); }
  // thin strokes across a shape's shaded half, as an engraver would shade it
  const hatch = (path, x0, x1, y0, y1) => {
    g.save(); g.beginPath(); path(); g.clip();
    g.strokeStyle = dark; g.lineWidth = 0.5; g.globalAlpha = 0.85; g.beginPath();
    for (let k = x0 - (y1 - y0); k < x1; k += 1.35) { g.moveTo(k, y1); g.lineTo(k + (y1 - y0), y0); }
    g.stroke(); g.restore();
  };
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.lineWidth = LW; g.strokeStyle = ink;
  const shape = (fill, path) => { g.fillStyle = fill; g.beginPath(); path(); g.fill(); g.stroke(); };
  const limb = (x0, y0, x1, y1, w, fill) => {
    // a rounded limb from (x0, y0) to (x1, y1), outlined
    g.lineWidth = w + 1.7; g.strokeStyle = ink; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.lineWidth = w; g.strokeStyle = fill; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.lineWidth = LW; g.strokeStyle = ink;
  };
  // a thin stroke of highlight along a lit edge, and a fold line in shadow
  const lit = path => { g.save(); g.strokeStyle = light; g.lineWidth = 0.7; g.globalAlpha = 0.9; g.beginPath(); path(); g.stroke(); g.restore(); };
  const fold = path => { g.save(); g.strokeStyle = dark; g.lineWidth = 0.5; g.globalAlpha = 0.8; g.beginPath(); path(); g.stroke(); g.restore(); };
  const hipY = -13 - bob;

  if (side) {
    // ---- profile, facing left: far limbs first, darker
    const swing = s * 0.55, fly = Math.abs(s) * 1.2;
    const leg = (a, fill, boot) => {
      const kx = Math.sin(a) * -11, ky = Math.cos(a) * 11;
      limb(0, hipY, kx, hipY + ky, 4.2, fill);
      shape(boot, () => g.roundRect(kx - 3.6, hipY + ky - 2.4, 6, 3.4, 1.4));
    };
    const arm = (a, fill) => {
      const hx = Math.sin(a) * -10, hy = Math.cos(a) * 10;
      limb(0, -26 - bob, hx, -26 - bob + hy, 3.6, fill);
      shape(SKIN, () => g.arc(hx, -26 - bob + hy + 0.6, 1.9, 0, Math.PI * 2));
    };
    arm(-swing, coatShade);
    leg(swing, dark, BOOT);
    leg(-swing, TROUSER, BOOT);
    // coat, flaring behind as they walk
    shape(coat, () => {
      g.moveTo(-4.6, -28 - bob); g.lineTo(4.2, -28 - bob);
      g.lineTo(6.2 + fly, -9 - bob - fly * 0.25); g.lineTo(-5.4, -9.5 - bob); g.closePath();
    });
    hatch(() => { g.moveTo(0.5, -28 - bob); g.lineTo(4.2, -28 - bob); g.lineTo(6.2 + fly, -9 - bob - fly * 0.25); g.lineTo(1, -9.3 - bob); g.closePath(); }, 0, 10, -28 - bob, -9 - bob);
    lit(() => { g.moveTo(-3.9, -26.5 - bob); g.lineTo(-4.7, -11 - bob); });
    fold(() => { g.moveTo(-1.2, -22 - bob); g.lineTo(-1.8, -10 - bob); });
    // satchel on the near hip
    g.strokeStyle = strap; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-2.5, -27.5 - bob); g.lineTo(2.8, -15 - bob); g.stroke();
    g.strokeStyle = ink; g.lineWidth = LW;
    shape(strap, () => g.roundRect(0.5, -17 - bob, 5.2, 5, 1.2));
    arm(swing, coat);
    // head in profile: nose to the left
    g.save(); g.translate(0, -29 - bob); g.scale(0.84, 0.84); g.translate(0, 29 + bob);
    shape(SKIN, () => { g.arc(0, -32.5 - bob, 5, 0, Math.PI * 2); });
    shape(SKIN, () => { g.moveTo(-4.4, -33.5 - bob); g.lineTo(-6.4, -31.6 - bob); g.lineTo(-4.4, -30.6 - bob); });
    shape(HAIR, () => { g.moveTo(-1, -37 - bob); g.quadraticCurveTo(5.8, -37 - bob, 5.4, -30 - bob); g.lineTo(2.6, -30.5 - bob); g.quadraticCurveTo(2.2, -34 - bob, -1, -34.5 - bob); g.closePath(); });
    g.fillStyle = ink; g.beginPath(); g.arc(-2.6, -33.2 - bob, 0.75, 0, Math.PI * 2); g.fill();
    hat(-1.6, -36.4 - bob, 9.6, true);
    g.restore();
  } else {
    // ---- front or back: legs step in place, the lifted foot rises
    const liftL = moving ? Math.max(0, s) * 2.4 : 0, liftR = moving ? Math.max(0, -s) * 2.4 : 0;
    limb(-2.6, hipY, -2.8, -1.8 - liftL, 4.2, TROUSER);
    limb(2.6, hipY, 2.8, -1.8 - liftR, 4.2, TROUSER);
    shape(BOOT, () => g.roundRect(-5.3, -3 - liftL, 5, 3.4, 1.4));
    shape(BOOT, () => g.roundRect(0.3, -3 - liftR, 5, 3.4, 1.4));
    // arms swing forward and back, which from the front reads as a little rise and fall
    const armY = (k) => -15.5 - bob + k * 1.6;
    limb(-6.4, -26 - bob, -8, armY(s), 3.6, back ? coat : coatShade);
    limb(6.4, -26 - bob, 8, armY(-s), 3.6, back ? coatShade : coat);
    shape(SKIN, () => g.arc(-8.1, armY(s) + 0.8, 1.9, 0, Math.PI * 2));
    shape(SKIN, () => g.arc(8.1, armY(-s) + 0.8, 1.9, 0, Math.PI * 2));
    const hem = s * 0.9;                // the hem swings a little behind the stride
    shape(coat, () => {
      g.moveTo(-5.8, -28 - bob); g.lineTo(5.8, -28 - bob);
      g.lineTo(7.4 + hem, -9 - bob); g.lineTo(-7.4 + hem, -9 - bob); g.closePath();
    });
    hatch(() => { g.moveTo(2.6, -28 - bob); g.lineTo(5.8, -28 - bob); g.lineTo(7.4 + hem, -9 - bob); g.lineTo(3, -9 - bob); g.closePath(); }, 2, 9, -28 - bob, -9 - bob);
    lit(() => { g.moveTo(-5, -26.5 - bob); g.lineTo(-6.3 + hem, -10.5 - bob); });
    fold(() => { g.moveTo(-3.4, -20 - bob); g.lineTo(-4 + hem, -9.6 - bob); });
    if (!back) {
      // the coat hangs open over a waistcoat; the strap crosses the chest
      g.fillStyle = coatShade; g.beginPath(); g.moveTo(-1.6, -27 - bob); g.lineTo(1.6, -27 - bob); g.lineTo(2.4, -9.5 - bob); g.lineTo(-2.4, -9.5 - bob); g.closePath(); g.fill();
      g.strokeStyle = strap; g.lineWidth = 1.3; g.beginPath(); g.moveTo(-5, -27.5 - bob); g.lineTo(5.5, -14 - bob); g.stroke();
      g.strokeStyle = ink;
      shape(strap, () => g.roundRect(4.2, -16 - bob, 4.6, 4.6, 1.2));
    } else {
      g.strokeStyle = strap; g.lineWidth = 1.3; g.beginPath(); g.moveTo(5, -27.5 - bob); g.lineTo(-5.5, -14 - bob); g.stroke();
      g.strokeStyle = ink;
      g.beginPath(); g.moveTo(0, -20 - bob); g.lineTo(0, -9.2 - bob); g.stroke();   // the vent of the coat
    }
    g.save(); g.translate(0, -29 - bob); g.scale(0.84, 0.84); g.translate(0, 29 + bob);
    // collar
    shape(SKIN_SHADE, () => g.roundRect(-1.8, -29.5 - bob, 3.6, 2.4, 1));
    // head
    shape(back ? HAIR : SKIN, () => g.arc(0, -33 - bob, 5.2, 0, Math.PI * 2));
    if (!back) {
      shape(HAIR, () => { g.moveTo(-5.2, -33 - bob); g.quadraticCurveTo(-5, -38.4 - bob, 0, -38.4 - bob); g.quadraticCurveTo(5, -38.4 - bob, 5.2, -33 - bob); g.quadraticCurveTo(2, -35.6 - bob, -5.2, -33 - bob); g.closePath(); });
      g.fillStyle = ink;
      for (const dx of [-2, 2]) { g.beginPath(); g.arc(dx + glance * 0.7, -32.2 - bob, 0.6, 0, Math.PI * 2); g.fill(); }
      // the brim's shadow falls across the brow
      hatch(() => g.rect(-5.2, -37 - bob, 10.4, 4), -6, 6, -37 - bob, -33 - bob);
    }
    hat(0, -36.8 - bob, 10.4, false);
    g.restore();
  }
  g.restore();
  if (g !== G) {
    // the engraver's pass over the finished figure, lit from the upper left:
    // hatching over the right of it, crossed at the far edge, and bright
    // scratches down the lit side
    g.save(); g.scale(u, u); g.globalCompositeOperation = 'source-atop'; g.lineCap = 'butt';
    const lines = (x0, x1, step, slope, style, width, alpha, dash = []) => {
      g.save(); g.beginPath(); g.rect(x0, -50, x1 - x0, 52); g.clip();
      g.strokeStyle = style; g.lineWidth = width; g.globalAlpha = alpha; g.setLineDash(dash); g.beginPath();
      for (let k = x0 - 52; k < x1 + 52; k += step) { g.moveTo(k, 2); g.lineTo(k + 52 * slope, -50); }
      g.stroke(); g.restore();
    };
    lines(0.6, 16, 1.25, 0.8, dark, 0.42, 0.75);
    lines(3.4, 16, 1.5, -0.8, dark, 0.42, 0.6);
    lines(-16, -2.2, 1.9, 0.8, light, 0.5, 0.7, [2.6, 2.2]);
    g.restore();
    G.imageSmoothingQuality = 'high';
    G.drawImage(plate, ox - pw / 2 / sc, oy - 51 * u, pw / sc, ph / sc);
  }
  if (wading) {
    G.save(); G.strokeStyle = col.waveHi; G.lineWidth = Math.max(1, T / 30);
    G.beginPath(); G.ellipse(ox, oy - 4.5 * u, 8 * u, 2.6 * u, 0, 0, Math.PI * 2); G.stroke();
    G.restore();
  }

  // a wide-brimmed hat; in profile its brim reaches further forward
  function hat(x, y, brim, profile) {
    shape(HAT, () => g.ellipse(x, y, brim, 2.1, 0, 0, Math.PI * 2));
    shape(HAT, () => { g.moveTo(x - 4.6 + (profile ? 0.8 : 0), y - 0.6); g.lineTo(x - 3.8, y - 5.6); g.quadraticCurveTo(x, y - 7, x + 3.8, y - 5.6); g.lineTo(x + 4.6, y - 0.6); g.closePath(); });
    hatch(() => { g.moveTo(x, y - 0.6); g.lineTo(x + 0.4, y - 6.6); g.lineTo(x + 3.8, y - 5.6); g.lineTo(x + 4.6, y - 0.6); g.closePath(); }, x, x + 5, y - 7, y - 0.6);
    hatch(() => g.ellipse(x + brim * 0.45, y + 0.5, brim * 0.55, 1.7, 0, 0, Math.PI * 2), x, x + brim, y - 1.5, y + 2.2);
    lit(() => { g.moveTo(x - brim + 1.6, y - 0.4); g.quadraticCurveTo(x - brim * 0.5, y - 1.7, x - 4.4, y - 1.5); });
    g.strokeStyle = strap; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 4.4, y - 1.8); g.lineTo(x + 4.4, y - 1.8); g.stroke();
    g.strokeStyle = ink; g.lineWidth = LW;
  }
}
