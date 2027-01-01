// Time in milliseconds. Floating continues during travel and between gestures.
// Delay the gesture until the traveller settles, then leave some breathing
// room before the next performance. All timing follows the world clock.
export function spiritPose(i, clock, idle, reduced) {
  if (reduced) return { hover: 0, wave: null, gesture: 0, cycle: 0 };
  const time = Math.max(0, idle - 800 - (i % 5) * 100);
  const interval = 8500 + (i % 4) * 450;
  const elapsed = time % interval;
  return {
    hover: phase(clock / 6000 + i * 0.381966),
    // Keep the tail's own rhythm across stops, turns and idle gestures.
    wave: Math.floor(phase(clock / (2100 + (i % 5) * 94) + i * 0.381966) * 40) / 40,
    gesture: elapsed < 6000 ? Math.floor(elapsed / 25) / 240 : 0,
    cycle: Math.floor(time / interval) % 3,
  };
}

export const tau = 2 * Math.PI;
export const phase = (x) => x - Math.floor(x);
export const clamp = (x) => Math.min(1, Math.max(0, x));
export const ease = (t) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(t));
export const gate = (v, a, b) => clamp((v - a) / (b - a));
export const swell = (t) => Math.sin(Math.PI * clamp(t)) ** 2;

// Compare the two sets of feet in tile space, independent of hover,
// camera and zoom. At rest the three-quarter views keep both eyes visible.
function idleHeading(hero, spirit) {
  if (!spirit) return 'front';
  const dx = hero.x - spirit.x, dy = hero.y - spirit.y;
  if (Math.hypot(dx, dy) < 0.05) return 'front';
  if (-dy > Math.abs(dx) * 1.1) return 'back';
  if (Math.abs(dx) < dy * 0.4) return 'front';
  return dx < 0 ? 'idle-left' : 'idle-right';
}

// Hold the travel pose through short pauses, but never carry it across rooms.
export function spiritHeading() {
  let lastTraveller, heading;
  return (traveller, reduced, position) => {
    if (traveller.moving) {
      const [x, y] = traveller.face;
      heading = x < 0 ? 'left' : x > 0 ? 'right' : y < 0 ? 'back' : 'front';
      lastTraveller = traveller;
    } else if (reduced || traveller !== lastTraveller || traveller.idle >= 350) {
      heading = idleHeading(traveller.b, position);
      lastTraveller = null;
    }
    return heading;
  };
}

const resting = [
  0.83, 0.87, 0.876, 0.755, 0.835, 0.825, 0.81, 0.851, 0.84, 0.83, 0.797, 0.87, 0.89, 0.848, 0.82, 0.862,
  0.84, 0.85,
];
// Each gesture has anticipation, a hold for the thought to register and its own recovery.
export function expression(i, u, cycle = 0, direction = 'front') {
  const between = (a, b, c, d) => ease(gate(u, a, b)) * (1 - ease(gate(u, c, d)));
  const focus = between(0.064, 0.12, 0.43, 0.5),
    reply = between(0.42, 0.53, 0.685, 0.81);
  const follow = between(0.14, 0.28, 0.46, 0.58);
  const blink = (at, width = 1) =>
    between(at - 0.013 * width, at - 0.002 * width, at + 0.013 * width, at + 0.032 * width);
  const offset = cycle === 0 ? 0 : cycle === 1 ? 0.027 : -0.042;
  const spontaneous = blink(resting[i] + offset, 0.84 + (i % 4) * 0.1);
  let left = 0,
    right = 0,
    x = 0,
    y = 0,
    brow = 0,
    arch = 0,
    smile = 0,
    smirk = 0,
    bow = 0,
    tilt = 0,
    joy = 0;
  const down = (f) => {
    x = -0.48 * f;
    y = 0.95 * f;
    bow = follow * 0.86;
  };
  switch (i) {
    // laplace
    case 0:
      x = 0.91 * Math.cos(tau * u) * between(0.03, 0.13, 0.61, 0.76);
      y = 0.76 * focus;
      bow = 0.46 * follow;
      tilt = 0.76 * reply;
      arch = 1.14 * reply;
      smirk = 0.68 * reply;
      break;
    // bernoulli
    case 1:
      down(focus);
      x += Math.sin(u * 11) * 0.4 * focus;
      left = right = between(0.434, 0.5, 0.602, 0.682);
      smile = 0.72 * reply;
      bow += 0.55 * reply;
      break;
    // pascal
    case 2: {
      const track = between(0.14, 0.22, 0.33, 0.46),
        wink = between(0.537, 0.567, 0.615, 0.661);
      x = -0.94 * focus;
      y = focus - 0.83 * track;
      brow = 0.95 * track;
      bow = 0.43 * follow + between(0.42, 0.498, 0.509, 0.57) * 0.86;
      right = wink;
      arch = -0.65 * wink;
      tilt = reply;
      smile = 0.7 * reply;
      smirk = 0.98 * reply;
      joy = wink;
      break;
    }
    // bayes
    case 3:
      y = focus;
      x = 0.51 * focus - 0.72 * reply;
      left = right = 0.48 * focus;
      bow = 0.93 * follow;
      smile = -0.9 * focus;
      arch = 1.14 * reply;
      tilt = -0.68 * reply;
      smirk = 0.34 * reply;
      break;
    // gosset
    case 4: {
      const rise = between(0.16, 0.33, 0.4, 0.5),
        chuckle = between(0.384, 0.452, 0.516, 0.633);
      x = -0.91 * focus;
      y = 0.84 * focus - 0.96 * rise;
      tilt = 0.48 * follow;
      brow = 0.97 * rise;
      left = right = 0.98 * chuckle;
      joy = chuckle;
      bow = -0.69 * chuckle + 0.47 * between(0.51, 0.58, 0.608, 0.69);
      break;
    }
    // wald
    case 5: {
      const lost = between(0.456, 0.503, 0.687, 0.748);
      x = -focus - 0.99 * lost;
      y = focus - 0.74 * follow - 0.35 * lost;
      left = 0.52 * lost;
      right = 0.34 * lost;
      brow = -0.48 * lost;
      arch = 1.43 * lost;
      smile = -0.85 * lost;
      tilt = -1.05 * lost;
      bow = 0.63 * follow;
      break;
    }
    // noether
    case 6: {
      const joke = between(0.413, 0.52, 0.694, 0.761);
      down(focus);
      x = -focus - 0.22 * reply;
      arch = 1.13 * joke;
      smirk = 1.07 * joke;
      smile = 0.81 * joke;
      tilt = 0.96 * joke;
      // Her left eye is on the viewer’s right. The other eye stays open throughout the wink.
      right = between(0.536, 0.558, 0.618, 0.655);
      joy = reply;
      break;
    }
    // cayley
    case 7:
      down(focus);
      x += 0.9 * focus * (phase(u * 5) > 0.52 ? 1 : -0.5);
      brow = 1.08 * reply;
      smile = 1.05 * reply;
      left = right = 0.88 * between(0.55, 0.588, 0.645, 0.704);
      joy = reply;
      bow -= 0.94 * reply;
      break;
    // grassmann
    case 8:
      down(focus);
      x += 0.94 * focus * gate(u, 0.12, 0.36) - 0.75 * reply;
      y -= 1.1 * reply;
      tilt = -0.88 * reply;
      bow -= 1.08 * reply;
      brow = reply;
      break;
    // euler
    case 9: {
      const busy = between(0.145, 0.197, 0.356, 0.418),
        solved = between(0.345, 0.446, 0.575, 0.704);
      left = busy;
      smile = 1.1 * solved;
      smirk = 0.66 * solved;
      tilt = solved * 0.53;
      bow = 0.89 * busy - 1.11 * solved;
      brow = 1.04 * solved;
      joy = 0.91 * solved;
      break;
    }
    // lagrange
    case 10: {
      const watch = between(0.045, 0.094, 0.72, 0.81);
      x = -Math.sin(u * tau * 3) * watch;
      y = 0.82 * watch;
      bow = 0.36 * follow + 0.84 * between(0.375, 0.429, 0.45, 0.524);
      left = right = 0.32 * watch;
      brow = -0.39 * watch;
      smile = 0.36 * reply;
      break;
    }
    // agnesi
    case 11: {
      const read = between(0.032, 0.097, 0.498, 0.595),
        kind = between(0.551, 0.66, 0.779, 0.841);
      x = read * (-1 + gate(u, 0.15, 0.414) * 1.3) - kind * 0.16;
      y = read;
      bow = 1.14 * between(0.11, 0.235, 0.469, 0.606);
      left = right = blink(0.53, 1.58);
      brow = 0.71 * kind;
      smile = kind;
      tilt = 0.75 * kind;
      joy = kind;
      break;
    }
    // gauss
    case 12: {
      const again = between(0.628, 0.666, 0.776, 0.829),
        check = between(0.212, 0.28, 0.416, 0.477) + again;
      x = -check;
      y = 0.33 * check;
      left = check;
      right = 0.49 * check;
      tilt = -0.74 * check;
      bow = 0.57 * check;
      smile = -0.83 * check + 0.66 * between(0.467, 0.5, 0.56, 0.612);
      arch = 0.69 * again;
      break;
    }
    // legendre
    case 13:
      down(focus);
      x += focus * gate(u, 0.15, 0.425) * 1.34 + reply;
      arch = 1.04 * reply;
      tilt = 0.83 * reply;
      smirk = 0.94 * reply;
      left = right = 0.4 * focus;
      break;
    // nightingale
    case 14: {
      const check = between(0.082, 0.154, 0.396, 0.47),
        safe = between(0.49, 0.575, 0.684, 0.767);
      x = -0.88 * check - 0.41 * safe;
      y = check;
      brow = -0.49 * check + 0.74 * safe;
      left = right = 0.27 * check + blink(0.459, 1.25);
      smile = 0.91 * safe - 0.64 * check;
      bow = follow + 0.95 * between(0.566, 0.626, 0.652, 0.714);
      tilt = 0.39 * safe;
      break;
    }
    // wright
    case 15: {
      const look = between(0.084, 0.145, 0.538, 0.61),
        answer = between(0.374, 0.407, 0.447, 0.503);
      x = -0.84 * look;
      y = look;
      left = right = answer;
      joy = answer;
      arch = 0.58 * follow;
      smile = between(0.313, 0.41, 0.6, 0.73);
      bow = 1.26 * follow;
      tilt = -0.47 * reply;
      break;
    }
    // snow
    case 16: {
      const map = between(0.06, 0.13, 0.523, 0.594);
      y = map;
      x = map * (gate(u, 0.11, 0.474) * 1.72 - 0.93) - 1.04 * reply;
      bow = 1.14 * follow;
      tilt = -0.81 * reply;
      arch = reply;
      smile = -0.61 * map;
      brow = -0.49 * map;
      break;
    }
    // alhaytham
    case 17:
      x = -focus - 0.98 * reply;
      y = 0.48 * focus + 0.34 * reply;
      left = between(0.157, 0.22, 0.448, 0.5);
      right = between(0.525, 0.563, 0.676, 0.747);
      bow = 0.75 * follow;
      tilt = (left - right) * 0.87;
      arch = left * 0.97 - right * 0.8;
      brow = reply * 0.57;
      break;
  }
  // Vary the blink timing and nod between successive performances.
  const second = cycle === 1 ? blink(0.042, 0.78) : cycle === 2 ? blink(0.906, 0.69) : 0;
  const flutter = Math.max(spontaneous, second);
  left = Math.max(left, flutter);
  right = Math.max(right, flutter);
  const amount = cycle === 2 ? 0.8 : 1;
  if (direction === 'idle-left' || direction === 'idle-right') {
    // Meet the traveller's gaze between actions. The scientist looks
    // back down at their own instrument during the gesture.
    const attention = 1 - between(0.01, 0.075, 0.74, 0.86);
    x -= attention * 0.94;
    tilt -= attention * 0.55;
    // Preserve the winking eye when the whole three-quarter pose is mirrored.
    if (direction === 'idle-right' && (i === 2 || i === 6)) [left, right] = [right, left];
  }
  return {
    left,
    right,
    x,
    y,
    brow,
    arch,
    smile,
    smirk,
    joy,
    tilt: tilt * amount,
    bow: bow * amount + 0.08 * flutter,
  };
}
