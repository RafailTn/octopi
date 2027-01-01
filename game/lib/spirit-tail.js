import { CELL, canvas } from './spirit-art.js';
import { gate, tau } from './spirit-poses.js';

// Leave space for the curl to swing beyond the original cell.
export const FRAME_SIZE = CELL + 32;

// The waist swings first, then the end of the spiral catches up. Bind only
// the trailing cloth and mist. Sleeves, the beard and Nightingale's lantern
// must stay still even where they extend below the waist.
export function makeTail(body, tx, ty, profile = false) {
  const waistX = tx - 55, waistY = ty - 52;
  const left = waistX - 100, top = waistY - 30;
  const width = FRAME_SIZE - left, height = FRAME_SIZE - top;
  const source = body.getContext('2d');
  const pixels = source.getImageData(left, top, width, height);
  const original = new Uint32Array(pixels.data.buffer);
  source.clearRect(left, top, width, height);
  const layer = canvas(width, height);
  const ink = layer.getContext('2d');
  const cel = ink.createImageData(width, height);
  const out = new Uint32Array(cel.data.buffer);
  const waist = Float32Array.from({ length: width }, (_, x) => gate(left + x, left, waistX));
  const curl = Float32Array.from({ length: width }, (_, x) => gate(left + x, tx - 45, tx + 10));
  let lastWave, tip;

  function swing(wave) {
    const angle = wave === null ? 0 : 0.19 * Math.sin(tau * wave) - (profile ? 0.12 : 0);
    const bend = wave === null ? 0 : 0.28 * Math.sin(tau * wave - 1.6);
    const a = Math.sin(angle), b = Math.cos(angle) - 1;
    const d = Math.sin(bend), e = Math.cos(bend) - 1;
    // Inverse rotations keep the pixel-art outline continuous between joints.
    for (let y = top, k = 0; y < FRAME_SIZE; y++) {
      const base = gate(y, top, ty), end = gate(y, top, ty - 20);
      for (let x = left; x < FRAME_SIZE; x++, k++) {
        const w = base * waist[x - left], f = end * curl[x - left];
        const u = x + w * ((x - waistX) * b + (y - waistY) * a);
        const v = y + w * ((y - waistY) * b - (x - waistX) * a);
        const sx = Math.round(u + f * ((u - tx) * e + (v - ty - 25) * d)) - left;
        const sy = Math.round(v + f * ((v - ty - 25) * e - (u - tx) * d)) - top;
        out[k] = sx >= 0 && sx < width && sy >= 0 && sy < height ? original[sy * width + sx] : 0;
      }
    }
    ink.putImageData(cel, 0, 0);
    tip = [tx - (ty - waistY) * a + 25 * d, ty + (tx - waistX) * a];
    lastWave = wave;
  }

  return function paintTail(c, wave) {
    if (wave !== lastWave) swing(wave);
    c.drawImage(layer, left, top);
    return tip;
  };
}
