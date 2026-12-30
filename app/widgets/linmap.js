// linmap: the plane under a 2x2 linear map, plus two plain-vector modes.
//
// params: {
//   mode: 'transform' | 'vectors' | 'project',
//   range: 4,                           the view shows y in [-range, range] with equal units on both axes
//   controls: [...], readout(state, info) -> markdown, out(state, info) -> extra derived values
//
//   mode 'transform'
//   matrix: [[a, b], [c, d]],           columns are the images of î and ĵ
//   editable: true, snap: 0.25,         drag the tips of the two columns (only at t = 1)
//   showGhost: true,                    faint original grid behind the transformed one
//   showDet: true,                      shade the image of the unit square and print its signed area
//   showEigen: false,                   real eigen-lines with their eigenvalues (nothing if complex)
//   showUnitCircle: false, showSvd: false,   image of the unit circle; with showSvd its semi-axes (singular values)
//   vectors: [{ id, value: [x, y], label, color, draggable }],   input vectors; each is drawn with its image
//   t: 1, animate: true,                t interpolates identity -> matrix; slider plus Play/Pause and Step
//
//   mode 'vectors'                      vectors default to u = (2, 1), v = (1, 2), both draggable
//   showSum, showDiff, showAngle, showDot, showScaled (draws k·u; k from a control with id 'k', else params.k)
//
//   mode 'project'                      vectors default to b = (2, 3) and a = (3, 1), both draggable
//   line: [x, y]                        fixes the direction a instead (not draggable)
// }
// state:   { matrix, t, <vector id>: [x, y], ...control values }
// derived: { det, trace, rank, eigen: { real, values, vectors }, singular: [s1, s2], columns: [[a, c], [b, d]],
//            images: { id: [x, y] }, sum, diff, dot, angleDeg, normU, normV,
//            projection: { p, coef, residual, residualNorm } }

import { Plot, frame, color } from './plot.js';
import { buildControls, controlDefaults, resolve } from './base.js';
import { arrow, labelAt, dragHandle, responsive, ticker, reducedMotion } from './draw2d.js';
import { s, h, clear, slider, button } from '../runtime/dom.js';
import { renderMd, num } from '../runtime/md.js';

// ---- 2x2 maths (local on purpose; pure) ----
const I2 = [[1, 0], [0, 1]];
const mv = (M, v) => [M[0][0] * v[0] + M[0][1] * v[1], M[1][0] * v[0] + M[1][1] * v[1]];
const lerpM = (M, t) => [[1 + t * (M[0][0] - 1), t * M[0][1]], [t * M[1][0], 1 + t * (M[1][1] - 1)]];
const det2 = M => M[0][0] * M[1][1] - M[0][1] * M[1][0];
const dot2 = (a, b) => a[0] * b[0] + a[1] * b[1];
const norm2 = a => Math.hypot(a[0], a[1]);
const copyM = M => [[Number(M[0][0]), Number(M[0][1])], [Number(M[1][0]), Number(M[1][1])]];

function unit(v) {
  const n = norm2(v);
  let [x, y] = [v[0] / n, v[1] / n];
  if (x < -1e-12 || (Math.abs(x) <= 1e-12 && y < 0)) { x = -x; y = -y; }   // fixed sign: x > 0, or straight up
  return [x + 0, y + 0];
}

// Eigenvalues and unit eigenvectors. Complex pairs come back as [re, im] and no vectors.
export function eigen2(M) {
  const [[a, b], [c, d]] = M, tr = a + d, dt = det2(M), half = tr / 2;
  const disc = half * half - dt, scale = Math.max(1, Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d)), eps = 1e-12 * scale * scale;
  if (disc < -eps) { const im = Math.sqrt(-disc); return { real: false, values: [[half, im], [half, -im]], vectors: [] }; }
  const r = Math.sqrt(Math.max(0, disc)), values = [half + r, half - r];
  if (Math.abs(b) <= 1e-12 * scale && Math.abs(c) <= 1e-12 * scale && Math.abs(a - d) <= 1e-12 * scale) return { real: true, values, vectors: [[1, 0], [0, 1]] };   // k·I: every direction
  const vecFor = l => { const p = [b, l - a], q = [l - d, c]; return unit(norm2(p) >= norm2(q) ? p : q); };
  if (r <= Math.sqrt(eps)) return { real: true, values, vectors: [vecFor(half)] };   // repeated, one direction only
  return { real: true, values, vectors: values.map(vecFor) };
}

// Singular values and the left singular vectors (the semi-axes of the image of the unit circle).
export function svd2(M) {
  const [[a, b], [c, d]] = M, p = a * a + b * b, q = a * c + b * d, r = c * c + d * d;
  const mid = (p + r) / 2, rad = Math.hypot((p - r) / 2, q), th = 0.5 * Math.atan2(2 * q, p - r);
  return { s: [Math.sqrt(Math.max(0, mid + rad)), Math.sqrt(Math.max(0, mid - rad))], u: [[Math.cos(th), Math.sin(th)], [-Math.sin(th), Math.cos(th)]] };
}

const modeOf = p => p.mode || 'transform';
function vecSpecs(p) {
  const mode = modeOf(p);
  if (mode === 'vectors') return p.vectors || [{ id: 'u', value: [2, 1], label: 'u', draggable: true }, { id: 'v', value: [1, 2], label: 'v', draggable: true }];
  if (mode === 'project') return p.vectors || [{ id: 'b', value: [2, 3], label: 'b', draggable: true }, { id: 'a', value: p.line || [3, 1], label: 'a', draggable: !p.line }];
  return p.vectors || [];
}
// The two vectors a mode talks about: by id if present, else the first two.
function pair(p, st, idA, idB) {
  const specs = vecSpecs(p), ids = specs.map(v => v.id);
  const ka = ids.includes(idA) ? idA : ids[0], kb = ids.includes(idB) ? idB : ids.find(i => i !== ka);
  return [ka, kb].map(k => (k !== undefined && Array.isArray(st[k]) ? st[k] : null));
}

function defaults(p) {
  const st = { ...controlDefaults(p.controls) };
  if (modeOf(p) === 'transform') { st.matrix = copyM(p.matrix || I2); st.t = p.t ?? 1; }
  for (const v of vecSpecs(p)) st[v.id] = [Number(v.value[0]), Number(v.value[1])];
  return st;
}

function info(p, st) {
  const mode = modeOf(p), M = copyM(st.matrix || p.matrix || I2), sv = svd2(M), dt = det2(M);
  const out = {
    matrix: M, det: dt, trace: M[0][0] + M[1][1], eigen: eigen2(M), singular: sv.s, singularVectors: sv.u,
    rank: sv.s.filter(x => x > 1e-9 * Math.max(1, sv.s[0])).length, columns: [[M[0][0], M[1][0]], [M[0][1], M[1][1]]],
    images: {}, sum: null, diff: null, dot: null, angleDeg: null, normU: null, normV: null, projection: null,
  };
  if (mode === 'transform') for (const v of vecSpecs(p)) if (Array.isArray(st[v.id])) out.images[v.id] = mv(M, st[v.id]);
  if (mode === 'vectors') {
    const [u, v] = pair(p, st, 'u', 'v');
    if (u && v) {
      const nu = norm2(u), nv = norm2(v), d = dot2(u, v);
      Object.assign(out, { sum: [u[0] + v[0], u[1] + v[1]], diff: [u[0] - v[0], u[1] - v[1]], dot: d, normU: nu, normV: nv, angleDeg: nu > 0 && nv > 0 ? (Math.acos(Math.max(-1, Math.min(1, d / (nu * nv)))) * 180) / Math.PI : NaN });
      const k = st.k ?? p.k;
      if (k !== undefined) out.scaled = [k * u[0], k * u[1]];
    }
  }
  if (mode === 'project') {
    const [b, a] = pair(p, st, 'b', 'a');
    if (a && b) {
      const aa = dot2(a, a), coef = aa > 0 ? dot2(a, b) / aa : NaN, pr = [coef * a[0], coef * a[1]], res = [b[0] - pr[0], b[1] - pr[1]];
      out.projection = { p: pr, coef, residual: res, residualNorm: norm2(res), pNorm: norm2(pr), bNorm: norm2(b) };
    }
  }
  return out;
}

function derive(p, st) {
  const i = info(p, st);
  const { matrix, singularVectors, ...d } = i;
  return p.out ? { ...d, ...p.out(st, i) } : d;
}

// ---- text ----
const n2 = x => String(Number((Number.isFinite(x) ? x : 0).toFixed(2)) + 0).replace('-', '−');
const pt = v => `(${n2(v[0])}, ${n2(v[1])})`;
const DASH = ['', '6 4', '2 3', '8 3 2 3'];

function defaultReadout(p, st, i) {
  const mode = modeOf(p);
  if (mode === 'vectors') {
    if (i.dot === null) return '';
    const bits = [`$|u|$ = ${num(i.normU, 2)}`, `$|v|$ = ${num(i.normV, 2)}`];
    if (p.showDot) bits.push(`$u \\cdot v$ = **${num(i.dot, 2)}**`);
    if (p.showAngle) bits.push(Number.isFinite(i.angleDeg) ? `angle = **${num(i.angleDeg, 1)}°**` : 'angle undefined (zero vector)');
    if (p.showSum) bits.push(`$u + v$ = ${pt(i.sum)}`);
    if (p.showDiff) bits.push(`$u - v$ = ${pt(i.diff)}`);
    return bits.join(' · ');
  }
  if (mode === 'project') {
    const q = i.projection;
    if (!q || !Number.isFinite(q.coef)) return 'The direction $a$ is the zero vector, so there is no line to project onto.';
    return `$p$ = ${num(q.coef, 2)} $a$ = **${pt(q.p)}** · $|p|$ = ${num(q.pNorm, 2)} · residual $b - p$ = ${pt(q.residual)}, length **${num(q.residualNorm, 2)}** · $|b|$ = ${num(q.bNorm, 2)}`;
  }
  const M = i.matrix, bits = [`$${p.matrixName || 'M'} = \\begin{pmatrix} ${n2(M[0][0])} & ${n2(M[0][1])} \\\\ ${n2(M[1][0])} & ${n2(M[1][1])} \\end{pmatrix}$`.replace(/−/g, '-')];
  if (p.showDet !== false) bits.push(`det = **${num(i.det, 2)}**${i.det < -1e-9 ? ' (orientation flipped)' : Math.abs(i.det) <= 1e-9 ? ' (the plane is squashed flat)' : ''}`);
  if (p.showEigen) bits.push(i.eigen.real ? `eigenvalues ${i.eigen.values.map(v => num(v, 2)).join(' and ')}${i.eigen.vectors.length === 1 ? ' (one eigen-line only)' : ''}` : `eigenvalues ${num(i.eigen.values[0][0], 2)} ± ${num(i.eigen.values[0][1], 2)}i: no real eigen-lines`);
  if (p.showUnitCircle && p.showSvd) bits.push(`singular values ${num(i.singular[0], 2)} and ${num(i.singular[1], 2)}`);
  return bits.join(' · ');
}

function create(el, p, api) {
  const st = defaults(p), mode = modeOf(p), R = p.range || 4, specs = vecSpecs(p);
  const editable = mode === 'transform' && p.editable !== false, snap = p.snap ?? 0.25;
  const f = frame(el, 'linmap');
  // A fixed circle comparison is about the input and its image. The two
  // matrix columns are optional here, but always visible when draggable.
  const extraColumns = mode === 'transform' && p.showUnitCircle && !editable && p.showDet === false;
  let gridVisible = !(extraColumns || p.showEigen);
  let plot = null, handles = {}, playBtn = null, tSlider = null;

  const inView = (X, Y) => X >= plot.m.left - 2 && X <= plot.o.width - plot.m.right + 2 && Y >= plot.m.top - 2 && Y <= plot.o.height - plot.m.bottom + 2;
  const P = v => [plot.sx(v[0]), plot.sy(v[1])];
  const layer = (name, clip = true) => { const g = plot.layer(name); if (clip) g.setAttribute('clip-path', `url(#${plot.clipId})`); return g; };
  // arrow from the origin (or `from`) to v in data units; label pushed past the tip
  // `away` (data vector) makes the label lean to the side facing away from it, clear of the shaft's own line
  const vec = (g, gl, v, { from = [0, 0], col, dash = '', width = 2.6, opacity = 1, label, side = 0, gap = 16, away } = {}) => {
    const [x1, y1] = P(from), [x2, y2] = P(v);
    arrow(g, x1, y1, x2, y2, { color: col, dash, width, opacity });
    if (label && inView(x2, y2)) {
      let dx = x2 - x1, dy = y2 - y1;
      const n = Math.hypot(dx, dy);
      if (n < 1) { dx = 0; dy = -1; } else { dx /= n; dy /= n; }
      let px = -dy, py = dx;
      if (away) { const [ax, ay] = P(away), [ox, oy] = P([0, 0]); if (px * (ax - ox) + py * (ay - oy) > 0) { px = -px; py = -py; } }
      else if (py > 0 || (py === 0 && px < 0)) { px = -px; py = -py; }
      if (side) { dx = px * side; dy = py * side; }   // perpendicular instead of straight on
      else { dx += 0.8 * px; dy += 0.8 * py; }
      labelAt(gl, x2, y2, label, { dx, dy, gap });
    }
  };

  const drawBase = (g, ghost) => {
    const [xa, xb] = plot.xd, step = R <= 5 ? 1 : R <= 10 ? 2 : 5;
    const ox = plot.sx(0), oy = plot.sy(0);
    g.append(s('path', {class:'axis', fill:'none', d:`M${ox} ${plot.sy(-R)}V${plot.sy(R)}M${plot.sx(xa)} ${oy}H${plot.sx(xb)}`}));
    let ticks = '', guides = '';
    for (let k = Math.ceil(xa); k <= xb; k++) if (k) {
      ticks += `M${plot.sx(k)} ${oy-3}v6`;
      guides += `M${plot.sx(k)} ${plot.sy(-R)}V${plot.sy(R)}`;
    }
    for (let k = -Math.floor(R); k <= R; k++) if (k) {
      ticks += `M${ox-3} ${plot.sy(k)}h6`;
      guides += `M${plot.sx(xa)} ${plot.sy(k)}H${plot.sx(xb)}`;
    }
    g.append(s('path', {class:'axis', fill:'none', d:ticks}));
    if (gridVisible) g.append(s('path', {class:'grid', d:guides, fill:'none',
      'stroke-dasharray':ghost ? '1 4' : '1 5', 'stroke-linecap':'round'}));
    if (ghost) return;
    for (let k = Math.ceil(xa / step) * step; k <= xb; k += step) if (k !== 0) g.append(s('text', { class: 'tick', x: plot.sx(k), y: plot.sy(0) + 13, 'text-anchor': 'middle' }, String(k).replace('-', '−')));
    for (let k = -Math.floor(R / step) * step; k <= R; k += step) if (k !== 0 && Math.abs(k) < R) g.append(s('text', { class: 'tick', x: plot.sx(0) - 6, y: plot.sy(k) + 3.5, 'text-anchor': 'end' }, String(k).replace('-', '−')));
  };

  const drawGrid = (gg, M, ci, cj, dT) => {
    // Keep consecutive unit lines on each side of the origin. A nearly
    // singular map may squeeze dozens of them into just a few pixels.
    // Narrow the patch of graph paper, never change the unit spacing.
    const K = Math.ceil(R * 3);
    const spacing = Math.abs(dT) * (plot.sx(1) - plot.sx(0)) / Math.max(1e-9, norm2(ci), norm2(cj));
    const extent = dT === 0 ? 0 : Math.min(K, Math.max(2, Math.ceil(spacing / 4)));
    const fam = [['', ''], ['', '']];
    for (let k = -extent; k <= extent; k++) {
      const a1 = P(mv(M, [k, -K])), a2 = P(mv(M, [k, K])), b1 = P(mv(M, [-K, k])), b2 = P(mv(M, [K, k])), z = k === 0 ? 1 : 0;
      fam[z][0] += `M${a1[0].toFixed(1)} ${a1[1].toFixed(1)}L${a2[0].toFixed(1)} ${a2[1].toFixed(1)}`;
      fam[z][1] += `M${b1[0].toFixed(1)} ${b1[1].toFixed(1)}L${b2[0].toFixed(1)} ${b2[1].toFixed(1)}`;
    }
    gg.append(s('path', { class: 'lm-grid', d: fam[0][0] + fam[0][1], fill: 'none', stroke: 'var(--s2)', 'stroke-width': 1, opacity: 0.38 }),
      s('path', { class: 'lm-grid lm-axes', d: fam[1][0] + fam[1][1], fill: 'none', stroke: 'var(--s2)', 'stroke-width': 1.6, opacity: 0.7 }));
  };

  const drawTransform = i => {
    const t = Math.max(0, Math.min(1, st.t ?? 1)), M = lerpM(i.matrix, t), ci = [M[0][0], M[1][0]], cj = [M[0][1], M[1][1]], dT = det2(M);
    const gb = layer('base');
    if (p.showGhost !== false) drawBase(gb, true);
    const gg = layer('grid');
    if (gridVisible) drawGrid(gg, M, ci, cj, dT);
    const gs = layer('shapes'), gl = layer('labels', false);
    if (p.showDet !== false) {
      const c = [P([0, 0]), P(ci), P([ci[0] + cj[0], ci[1] + cj[1]]), P(cj)];
      gs.append(s('polygon', { class: 'lm-det', points: c.map(q => q.map(v => v.toFixed(1)).join(',')).join(' '), fill: 'var(--s3)', 'fill-opacity': 0.26, stroke: 'var(--s3)', 'stroke-width': 1.5, 'stroke-dasharray': dT < 0 ? '5 3' : '' }));
    }
    if (p.showUnitCircle) {
      let d0 = '', d1 = '';
      for (let k = 0; k <= 96; k++) {
        const a = (2 * Math.PI * k) / 96, c0 = P([Math.cos(a), Math.sin(a)]), c1 = P(mv(M, [Math.cos(a), Math.sin(a)]));
        d0 += `${k ? 'L' : 'M'}${c0[0].toFixed(1)} ${c0[1].toFixed(1)}`; d1 += `${k ? 'L' : 'M'}${c1[0].toFixed(1)} ${c1[1].toFixed(1)}`;
      }
      if (p.showGhost !== false) gs.append(s('path', { class:'lm-unit', d: d0, fill: 'none', stroke: 'var(--text-soft)', 'stroke-width': 1.4, 'stroke-dasharray': '3 4' }));
      gs.append(s('path', { class: 'lm-ellipse', d: d1, fill: 'none', stroke: 'var(--s4)', 'stroke-width': 2.2 }));
      if (p.showSvd) {
        const sv = svd2(M);
        sv.s.forEach((sg, k) => {
          const tip = [sv.u[k][0] * sg, sv.u[k][1] * sg], [x0, y0] = P([0, 0]), [x1, y1] = P(tip);
          gs.append(s('line', { class:'lm-semi', x1: x0, y1: y0, x2: x1, y2: y1, stroke: 'var(--s4)', 'stroke-width': 2.2, 'stroke-dasharray': '2 3', 'stroke-linecap': 'round' }));
          if (inView(x1, y1)) labelAt(gl, x1, y1, `σ${'₁₂'[k]} = ${n2(sg)}`, { dx: x1 - x0 || 1, dy: y1 - y0, gap: 12 });
        });
      }
    }
    if (p.showEigen && i.eigen.real && i.eigen.vectors.length < 3) {
      const ge = layer('eigen'), scalar = Math.abs(i.matrix[0][1]) < 1e-12 && Math.abs(i.matrix[1][0]) < 1e-12 && Math.abs(i.matrix[0][0] - i.matrix[1][1]) < 1e-12;
      if (!scalar) i.eigen.vectors.forEach((e, k) => {
        const far = R * 4, a = P([-e[0] * far, -e[1] * far]), b = P([e[0] * far, e[1] * far]);
        ge.append(s('line', { class: 'lm-eigen', x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: 'var(--foreground)', 'stroke-width': 1.6, 'stroke-dasharray': '8 3 2 3' }));
        // label near the edge of the view, on the upper end of the line
        const reach = 0.8 * Math.min(R / Math.max(1e-9, Math.abs(e[1])), plot.xd[1] / Math.max(1e-9, Math.abs(e[0]))), sgn = e[1] < 0 ? -1 : 1;
        const [lx, ly] = P([e[0] * reach * sgn, e[1] * reach * sgn]);
        const lam = i.eigen.vectors.length === 1 ? i.eigen.values[0] : i.eigen.values[k];
        labelAt(gl, lx, ly, `λ = ${n2(lam)}${i.eigen.vectors.length === 1 ? ' (repeated)' : ''}`, { dx: e[1] * sgn, dy: e[0] * sgn, gap: 11 });
      });
    } else layer('eigen');
    const gv = layer('vectors');
    if (p.showDet !== false) {
      const c = P([(ci[0] + cj[0]) / 2, (ci[1] + cj[1]) / 2]);
      const txt = `area ${n2(dT)}${dT < -1e-9 ? ' (flipped)' : ''}`, unitPx = plot.sx(1) - plot.sx(0), ang = Math.abs(dT) / Math.max(1e-9, norm2(ci) * norm2(cj));
      // inside the parallelogram when it is roomy enough, otherwise in the corner of the plot
      if (inView(c[0], c[1]) && Math.abs(dT) * unitPx * unitPx > 4200 && ang > 0.45) gl.append(s('text', { class: 'mark-label lm-area', x: c[0], y: c[1] + 4, 'text-anchor': 'middle' }, txt));
      else gl.append(s('text', { class: 'mark-label lm-area', x: plot.m.left + 6, y: plot.o.height - plot.m.bottom - 8, 'text-anchor': 'start' }, `shaded ${txt}`));
    }
    // A vector can coincide with a column or its own image. Keep the
    // shafts and handles distinct, but draw one label at the shared tip.
    const rays = [];
    const addRay = (tip, name, style) => {
      const same = name && rays.find(r => r.name && Math.hypot(r.tip[0] - tip[0], r.tip[1] - tip[1]) < 1e-9);
      if (same) same.name += ' = ' + name;
      rays.push({ tip, name: same ? '' : name, style });
    };
    specs.forEach((v, k) => {
      const val = st[v.id], col = color(v.color ?? k + 2), name = v.label ?? v.id, image = mv(M, val);
      if (t > 0.02 || p.showGhost !== false) addRay(val, t > 0.02 ? name : '', { col, dash: '2 3', width: 1.8, opacity: 0.8, away: image });
      addRay(image, t > 0.02 ? `${p.matrixName || 'M'}${name}` : name, { col, away: t > 0.02 ? val : undefined });
    });
    if (!extraColumns || gridVisible) {
      addRay(ci, p.columnLabels?.[0] ?? 'î', { col: 'var(--s1)', away: cj });
      addRay(cj, p.columnLabels?.[1] ?? 'ĵ', { col: 'var(--s5)', dash: '7 3', away: ci });
    }
    for (const { tip, name, style } of rays) vec(gv, gl, tip, { ...style, label: name && `${name} ${pt(tip)}` });
    if (editable) {
      handles.i?.set(i.matrix[0][0], i.matrix[1][0]); handles.j?.set(i.matrix[0][1], i.matrix[1][1]);
      handles.i?.show(t >= 1 - 1e-9); handles.j?.show(t >= 1 - 1e-9);
    }
    specs.forEach(v => handles[v.id]?.set(st[v.id][0], st[v.id][1]));
  };

  const angleMark = (g, gl, u, v, deg) => {
    const [ox, oy] = P([0, 0]), d1 = [u[0], -u[1]], d2 = [v[0], -v[1]], n1 = Math.hypot(...d1), n2v = Math.hypot(...d2);
    if (!(n1 > 0 && n2v > 0)) return;
    const a = [d1[0] / n1, d1[1] / n1], b = [d2[0] / n2v, d2[1] / n2v], r = 30;
    if (Math.abs(deg - 90) < 1e-6) {
      const q = 11;
      g.append(s('path', { d: `M${ox + a[0] * q} ${oy + a[1] * q}L${ox + (a[0] + b[0]) * q} ${oy + (a[1] + b[1]) * q}L${ox + b[0] * q} ${oy + b[1] * q}`, fill: 'none', stroke: 'var(--foreground)', 'stroke-width': 1.5 }));
    } else {
      const sweep = a[0] * b[1] - a[1] * b[0] > 0 ? 1 : 0;
      g.append(s('path', { d: `M${ox + a[0] * r} ${oy + a[1] * r}A${r} ${r} 0 0 ${sweep} ${ox + b[0] * r} ${oy + b[1] * r}`, fill: 'none', stroke: 'var(--foreground)', 'stroke-width': 1.5 }));
    }
    let m = [a[0] + b[0], a[1] + b[1]];
    if (Math.hypot(...m) < 1e-6) m = [-a[1], a[0]];
    labelAt(gl, ox, oy, `${n2(Number(deg.toFixed(1)))}°`, { dx: m[0], dy: m[1], gap: r + 13 });
  };

  const drawVectors = i => {
    drawBase(layer('base'), false);
    const g = layer('vectors'), gl = layer('labels', false);
    const ids = specs.map(v => v.id), ku = ids.includes('u') ? 'u' : ids[0], kv = ids.includes('v') ? 'v' : ids.find(k => k !== ku);
    const u = st[ku], v = kv !== undefined ? st[kv] : null;
    if (u && v) {
      if (p.showScaled || st.k !== undefined || p.k !== undefined) {
        const k = st.k ?? p.k ?? 2, su = [k * u[0], k * u[1]];
        vec(g, gl, su, { col: 'var(--s5)', width: 6, opacity: 0.45, label: `${n2(k)}u ${pt(su)}`, away: v });
      }
      if (p.showDot && norm2(u) > 0) {
        const c = dot2(u, v) / dot2(u, u), foot = [c * u[0], c * u[1]], [fx, fy] = P(foot), [vx, vy] = P(v), [ox, oy] = P([0, 0]);
        g.append(s('line', { x1: ox, y1: oy, x2: fx, y2: fy, stroke: 'var(--s3)', 'stroke-width': 7, opacity: 0.45, 'stroke-linecap': 'round' }),
          s('line', { x1: vx, y1: vy, x2: fx, y2: fy, stroke: 'var(--muted)', 'stroke-width': 1.5, 'stroke-dasharray': '3 3' }));
        if (inView(fx, fy)) labelAt(gl, fx, fy, `shadow of v: ${n2(c * norm2(u))}`, { dx: fx - vx, dy: fy - vy, gap: 14 });
      }
      if (p.showSum) {
        const sm = i.sum, [sx, sy] = P(sm), [ux, uy] = P(u), [vx, vy] = P(v);
        g.append(s('path', { d: `M${ux} ${uy}L${sx} ${sy}L${vx} ${vy}`, fill: 'none', stroke: 'var(--muted)', 'stroke-width': 1.4, 'stroke-dasharray': '4 4' }));
        vec(g, gl, sm, { col: 'var(--s3)', dash: '8 3 2 3', label: `u + v ${pt(sm)}`, gap: 12 });
      }
      if (p.showDiff) {
        vec(g, null, u, { from: v, col: 'var(--s4)', dash: '2 3' });
        const [mx, my] = P([(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]), [ux, uy] = P(u), [vx, vy] = P(v);
        const [ox, oy] = P([0, 0]), sgn = (mx - ox) * -(uy - vy) + (my - oy) * (ux - vx) >= 0 ? 1 : -1;   // on the side away from the origin
        if (inView(mx, my)) labelAt(gl, mx, my, `u − v ${pt(i.diff)}`, { dx: -(uy - vy) * sgn, dy: (ux - vx) * sgn, gap: 12 });
      }
      if (p.showAngle && Number.isFinite(i.angleDeg)) angleMark(g, gl, u, v, i.angleDeg);
    }
    specs.forEach((sp, k) => {
      vec(g, gl, st[sp.id], { col: color(sp.color ?? k), dash: DASH[k % DASH.length], label: `${sp.label ?? sp.id} ${pt(st[sp.id])}`, away: sp.id === ku ? v : sp.id === kv ? u : undefined });
      handles[sp.id]?.set(st[sp.id][0], st[sp.id][1]);
    });
  };

  const drawProject = i => {
    drawBase(layer('base'), false);
    const g = layer('vectors'), gl = layer('labels', false);
    const ids = specs.map(v => v.id), kb = ids.includes('b') ? 'b' : ids[0], ka = ids.includes('a') ? 'a' : ids.find(k => k !== kb);
    const b = st[kb], a = st[ka], q = i.projection, na = norm2(a);
    if (na > 0) {
      const far = R * 4, e = [a[0] / na, a[1] / na], l1 = P([-e[0] * far, -e[1] * far]), l2 = P([e[0] * far, e[1] * far]);
      g.append(s('line', { class: 'lm-span', x1: l1[0], y1: l1[1], x2: l2[0], y2: l2[1], stroke: 'var(--muted)', 'stroke-width': 1.5 }));
      const reach = 0.86 * Math.min(R / Math.max(1e-9, Math.abs(e[1])), plot.xd[1] / Math.max(1e-9, Math.abs(e[0])));
      // the far end, on the side away from a's own label
      const [lx, ly] = P([-e[0] * reach, -e[1] * reach]), sideB = e[0] * b[1] - e[1] * b[0] >= 0 ? 1 : -1;
      labelAt(gl, lx, ly, 'line through a', { dx: -e[1] * sideB * -1, dy: -e[0] * sideB * -1, gap: 12 });
      if (q && Number.isFinite(q.coef)) {
        const [px, py] = P(q.p), [bx, by] = P(b);
        vec(g, null, q.p, { col: 'var(--s3)', width: 6.5, opacity: 0.6 });
        g.append(s('line', { class: 'lm-resid', x1: px, y1: py, x2: bx, y2: by, stroke: 'var(--s4)', 'stroke-width': 2.2, 'stroke-dasharray': '2 4', 'stroke-linecap': 'round' }));
        const rl = Math.hypot(bx - px, by - py);
        if (rl > 16) {   // right-angle mark at the foot
          const rx = (bx - px) / rl, ry = (by - py) / rl, [ox, oy] = P([0, 0]), pl = Math.hypot(ox - px, oy - py);
          const ax = pl > 1 ? (ox - px) / pl : -e[0], ay = pl > 1 ? (oy - py) / pl : e[1], m = 9;
          g.append(s('path', { class: 'lm-right', d: `M${px + ax * m} ${py + ay * m}L${px + (ax + rx) * m} ${py + (ay + ry) * m}L${px + rx * m} ${py + ry * m}`, fill: 'none', stroke: 'var(--foreground)', 'stroke-width': 1.4 }));
          const [mx, my] = [(px + bx) / 2, (py + by) / 2];
          // residual label beside the segment, on the side away from the origin
          const sgn = (mx - ox) * -ry + (my - oy) * rx >= 0 ? 1 : -1;
          if (inView(mx, my)) labelAt(gl, mx, my, `b − p, length ${n2(q.residualNorm)}`, { dx: -ry * sgn, dy: rx * sgn, gap: 10 });
        }
        if (inView(px, py)) labelAt(gl, px, py, `p ${pt(q.p)}`, { dx: px - bx, dy: py - by, gap: 15 });
      }
    }
    vec(g, gl, a, { col: 'var(--s2)', dash: '6 4', label: `a ${pt(a)}`, away: b });
    vec(g, gl, b, { col: 'var(--s1)', label: `b ${pt(b)}`, away: a });
    specs.forEach(sp => {
      if (sp.id !== ka && sp.id !== kb) vec(g, gl, st[sp.id], { col: color(sp.color ?? 4), dash: '8 3 2 3', label: `${sp.label ?? sp.id} ${pt(st[sp.id])}` });
      handles[sp.id]?.set(st[sp.id][0], st[sp.id][1]);
    });
  };

  const render = () => {
    if (!plot) return;
    const i = info(p, st);
    if (mode === 'vectors') drawVectors(i); else if (mode === 'project') drawProject(i); else drawTransform(i);
    plot.placeAnnotations();
    const msg = p.readout ? resolve(p.readout, st, i) : defaultReadout(p, st, i);
    f.readout.innerHTML = msg ? renderMd(msg) : '';
    plot.svg.setAttribute('aria-label', mode === 'transform' ? `the plane under the matrix with columns ${pt(i.columns[0])} and ${pt(i.columns[1])}, determinant ${n2(i.det)}` : mode === 'project' ? 'projection of b onto the line through a' : `vectors ${specs.map(v => `${v.label ?? v.id} ${pt(st[v.id])}`).join(', ')}`);
  };
  const emit = () => api?.emit({ ...st, ...derive(p, st) });
  const changed = () => { render(); emit(); };

  const build = W => {
    clear(f.plot);
    const H = Math.round(Math.max(270, Math.min(470, W * 0.74))), m = 8, xr = (R * (W - 2 * m)) / (H - 2 * m);
    plot = new Plot(f.plot, { width: W, height: H, x: [-xr, xr], y: [-R, R], xAxis: false, yAxis: false, margin: { top: m, right: m, bottom: m, left: m }, title: 'plane' });
    plot.svg.classList.add('linmap-plot');
    handles = {};
    const lim = Math.floor(xr / (snap || 1)) * (snap || 1) || xr;
    if (editable) {
      const mk = (key, col, name, colIdx) => dragHandle(plot, {
        x: st.matrix[0][colIdx], y: st.matrix[1][colIdx], color: col, snap, clampX: [-lim, lim], clampY: [-R, R],
        label: `tip of the image of ${name} (matrix column ${colIdx + 1})`,
        onDrag: (x, y) => { st.matrix = copyM(st.matrix); st.matrix[0][colIdx] = x; st.matrix[1][colIdx] = y; changed(); },
      });
      handles.i = mk('i', 'var(--s1)', 'î', 0);
      handles.j = mk('j', 'var(--s5)', 'ĵ', 1);
    }
    specs.forEach((v, k) => {
      if (v.draggable === false || (mode === 'transform' && !v.draggable)) return;
      handles[v.id] = dragHandle(plot, {
        x: st[v.id][0], y: st[v.id][1], color: mode === 'project' ? (v.id === 'a' ? 'var(--s2)' : 'var(--s1)') : color(v.color ?? (mode === 'transform' ? k + 2 : k)),
        snap: v.snap ?? snap, clampX: [-lim, lim], clampY: [-R, R], label: `vector ${v.label ?? v.id}`,
        onDrag: (x, y) => { st[v.id] = [x, y]; changed(); },
      });
    });
    render();
  };

  const ctl = buildControls(f.controls, p.controls, st, changed);
  const syncT = () => { tSlider?.set(st.t); if (playBtn) { playBtn.textContent = anim.running ? 'Pause' : 'Play'; playBtn.setAttribute('aria-pressed', String(anim.running)); } };
  const anim = ticker(dt => {
    st.t = Math.min(1, st.t + dt / (p.duration || 1800));
    syncT(); changed();
    return st.t < 1;
  }, () => syncT());
  if (mode === 'transform' && p.animate !== false) {
    if (!(p.controls || []).some(c => c.id === 't')) {
      tSlider = slider({ label: 't', min: 0, max: 1, step: 0.01, value: st.t, format: v => v.toFixed(2), onInput: v => { anim.stop(); st.t = v; changed(); } });
      tSlider.input.dataset.ctl = 't';
      tSlider.input.setAttribute('aria-label', 't: 0 is the untouched plane, 1 is the full map');
      f.controls.append(tSlider.el);
    }
    playBtn = button('Play', () => {
      if (anim.running) { anim.stop(); return; }
      if (reducedMotion()) { st.t = st.t >= 1 ? 0 : 1; syncT(); changed(); return; }   // no motion: jump between before and after
      if (st.t >= 1) st.t = 0;
      anim.start(); syncT(); changed();
    }, 'small primary');
    playBtn.dataset.act = 'play';
    const stepBtn = button('Step', () => { anim.stop(); st.t = st.t >= 1 ? 0 : Math.min(1, Math.round((st.t + 0.25) * 4 + 1e-9) / 4); syncT(); changed(); }, 'small');
    stepBtn.dataset.act = 'step';
    f.controls.append(h('span', { class: 'w-buttons' }, playBtn, stepBtn));
  }
  if (editable || Object.values(specs).some(v => v.draggable)) {
    const reset = button('Reset', () => { anim.stop(); Object.assign(st, defaults(p)); ctl.sync(); syncT(); changed(); }, 'small');
    reset.dataset.act = 'reset';
    f.controls.append(reset);
  }
  if (mode === 'transform') {
    const caption = () => (gridVisible ? 'Hide' : 'Show') + (extraColumns ? ' grid and columns' : ' grid');
    const toggle = button(caption(), () => {
      gridVisible = !gridVisible;
      toggle.textContent = caption();
      render();
    }, 'small ghost');
    toggle.dataset.act = 'grid';
    f.controls.append(toggle);
  }
  const stopResize = responsive(f.plot, build);
  emit();
  return {
    getState: () => ({ ...st, ...derive(p, st) }),
    setState(patch) {
      anim.stop();
      for (const [k, v] of Object.entries(patch || {})) st[k] = k === 'matrix' ? copyM(v) : Array.isArray(v) ? v.slice() : v;
      ctl.sync(); syncT(); changed();
    },
    destroy() { anim.stop(); stopResize(); },
  };
}

export default { name: 'linmap', defaults, derive, create };
