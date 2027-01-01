import { canvas } from './spirit-art.js';

// Orthographic projection in Pascal's native 418 px sprite coordinates.
// The positive X, Y, Z faces are 1, 4 and 2. Their opposites sum to seven.
const values = [1, 4, 2];
const spots = [
  [],
  [[0, 0]],
  [[-1, 1], [1, -1]],
  [[-1, 1], [0, 0], [1, -1]],
  [[-1, 1], [-1, -1], [1, 1], [1, -1]],
  [[-1, 1], [-1, -1], [0, 0], [1, 1], [1, -1]],
  [[-1, 1], [-1, 0], [-1, -1], [1, 1], [1, 0], [1, -1]],
];

const q = Math.SQRT1_2, h = Math.sqrt(3) / 2;
const rest = [[q, -q / 2, q * h], [0, h, 0.5], [-q, -q / 2, q * h]];
const [ax, ay, az] = [3, -2, -1].map(n => n / Math.sqrt(14));

// Rotate the three basis vectors about one fixed axis, then project onto
// the canvas. Each face and all its pips use the same local coordinates.
function axes(angle) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return rest.map(([x, y, z]) => {
    const d = (1 - c) * (ax * x + ay * y + az * z);
    return [
      c * x + s * (ay * z - az * y) + d * ax,
      c * y + s * (az * x - ax * z) + d * ay,
      c * z + s * (ax * y - ay * x) + d * az,
    ];
  });
}

function rose(light) {
  const r = Math.round(149 + 46 * light);
  return `rgb(${r},${r - 53},${r - 35})`;
}

// Match the soft ink of the original sprite. Leave room for every corner
// through the tumble, and reuse the resting cel between throws.
const size = 88, resolution = 62;
let still, spin;
export function drawDie(c, angle) {
  const atRest = angle === 0 || angle === 2 * Math.PI;
  if (atRest) still ??= paint(0);
  else spin = paint(angle, spin);
  const tile = atRest ? still : spin;
  c.drawImage(tile, -size / 2, -size / 2, size, size);
}

function paint(angle, tile = canvas(resolution)) {
  const c = tile.getContext('2d');
  c.clearRect(0, 0, tile.width, tile.height);
  c.save();
  c.translate(tile.width / 2, tile.height / 2);
  c.scale(tile.width / size, tile.height / size);
  const basis = axes(angle);
  const faces = basis.map(([x, y, z], i) => {
    const side = z >= 0 ? 1 : -1;
    const u = basis[(i + 1) % 3], v = basis[(i + 2) % 3];
    const transform = [u[0], -u[1], v[0], -v[1], 18 * x * side, -18 * y * side];
    const path = new Path2D();
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      path.lineTo(transform[4] + 18 * (a * u[0] + b * v[0]), transform[5] - 18 * (a * u[1] + b * v[1]));
    }
    path.closePath();
    const light = side * (-0.44 * x + 0.79 * y + 0.39 * z);
    const shade = c.createLinearGradient(-18, -30, 17, 30);
    shade.addColorStop(0, rose(light + 0.33));
    shade.addColorStop(1, rose(light - 0.29));
    return {path, transform, shade, light, depth: Math.abs(z), value: side > 0 ? values[i] : 7 - values[i]};
  }).sort((a, b) => a.depth - b.depth);

  // The ink and rounded outer bevel sit behind every face, including
  // those seen nearly edge-on. Never stroke across a neighboring pip.
  c.lineJoin = 'round';
  c.strokeStyle = '#231322';
  c.lineWidth = 17;
  for (const {path} of faces) c.stroke(path);
  c.lineWidth = 6;
  for (const {path, shade} of faces) {
    c.strokeStyle = shade;
    c.stroke(path);
  }
  for (const {path, transform, depth, value, shade, light} of faces) {
    if (depth < 0.001) continue;
    c.fillStyle = shade;
    c.fill(path);
    c.save();
    c.clip(path);
    c.strokeStyle = light > 0.25 ? '#ffd6bd4b' : '#f2b4c327';
    c.lineWidth = 2.2;
    c.stroke(path);
    c.transform(...transform);
    const r = value === 1 ? 6.3 : value <= 3 ? 4.65 : 3.95;
    for (const [a, b] of spots[value]) {
      const px = a * 9.5, py = b * (value === 6 ? 10.6 : 9.5);
      const pit = c.createRadialGradient(px, py, 1, px, py, r + 0.9);
      pit.addColorStop(0, '#1c0f1c');
      pit.addColorStop(0.7, '#2b1625');
      pit.addColorStop(0.87, '#4d2639');
      pit.addColorStop(1, '#6d395000');
      c.beginPath();
      c.arc(px, py, r + 0.9, 0, Math.PI * 2);
      c.fillStyle = pit;
      c.fill();
    }
    c.restore();
  }
  c.restore();
  return tile;
}
