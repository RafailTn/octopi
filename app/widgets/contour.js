// contour: level curves of a function of two variables, with a gradient-descent
// path the learner can start anywhere, and an optional constraint curve.
//
// params: {
//   f: (x, y) => number,
//   grad: (x, y) => [gx, gy],            optional; central differences otherwise
//   x: [lo, hi], y: [lo, hi], xLabel: 'x', yLabel: 'y',
//   aspect: 'equal' | 'fill',            'equal' (default) gives both axes the same scale, so gradients look perpendicular to contours
//   levels: 12 | [v1, v2, ...],          a count picks levels at quantiles of the grid values
//   start: [x, y],                       draggable start point
//   lr: 0.1, momentum: 0, steps: 0, maxSteps: 200,    controls with ids lr, momentum, steps override these
//   divergeAt: 50,                       the path counts as diverged once it is this many plot-widths from the centre (or not finite)
//   controls: [...],
//   optimizer: true,                     false hides the path, start point and step buttons (default false when showLagrange is set)
//   showGradient: true,                  uphill arrow at the current point and the step -lr * grad
//   showLoss: true,                      linked plot of f along the path
//   constraint: { g: (x, y) => number, grad, label, start: [x, y] },   draws g = 0
//   showLagrange: false,                 a point that slides along g = 0 with grad f and grad g drawn at it
//   marks: [{ x, y, label }],
//   readout(state, derived) -> markdown, out(state, derived) -> extra derived values
// }
// state:   { start: [x, y], lr, momentum, steps, c: [x, y] (constraint point), ...control values }
// derived: { path, x, y, value, gradNorm, diverged, converged, outside, stepsTaken,
//            lagrange: { x, y, value, gradF, gradG, lambda, angleDeg, parallel } }
// The path is recomputed from start, lr, momentum and steps, so the same state always shows the same path.

import { Plot, frame } from './plot.js';
import { buildControls, controlDefaults, resolve } from './base.js';
import { arrow, labelAt, dragHandle, responsive, ticker, reducedMotion } from './draw2d.js';
import { s, h, clear, button } from '../runtime/dom.js';
import { renderMd, num } from '../runtime/md.js';

// ---- pure maths ----
const span = p => [p.x[1] - p.x[0], p.y[1] - p.y[0]];
function gradOf(f, given, p) {
  if (given) return (x, y) => { const g = given(x, y); return [Number(g[0]), Number(g[1])]; };
  const [sx, sy] = span(p), hx = 1e-5 * sx, hy = 1e-5 * sy;
  return (x, y) => [(f(x + hx, y) - f(x - hx, y)) / (2 * hx), (f(x, y + hy) - f(x, y - hy)) / (2 * hy)];
}

// Gradient descent with (heavy-ball) momentum. Stops, rather than throws, when the
// iterates stop being finite or run more than `divergeAt` (50) plot-widths from the centre.
export function descend(p, st) {
  const f = p.f, g = gradOf(f, p.grad, p), [sx, sy] = span(p), cx = (p.x[0] + p.x[1]) / 2, cy = (p.y[0] + p.y[1]) / 2;
  const lr = Number(st.lr ?? p.lr ?? 0.1), mom = Number(st.momentum ?? p.momentum ?? 0), maxSteps = p.maxSteps || 200;
  const far = p.divergeAt || 50, steps = Math.max(0, Math.min(maxSteps, Math.round(Number(st.steps ?? p.steps ?? 0)) || 0));
  const s0 = st.start || p.start || [cx, cy];
  let pos = [Number(s0[0]), Number(s0[1])], vel = [0, 0], diverged = false;
  const path = [pos], values = [f(pos[0], pos[1])];
  for (let k = 0; k < steps; k++) {
    const gr = g(pos[0], pos[1]);
    vel = [mom * vel[0] - lr * gr[0], mom * vel[1] - lr * gr[1]];
    const nxt = [pos[0] + vel[0], pos[1] + vel[1]], val = f(nxt[0], nxt[1]);
    if (!Number.isFinite(nxt[0]) || !Number.isFinite(nxt[1]) || !Number.isFinite(val) || Math.abs(nxt[0] - cx) > far * sx || Math.abs(nxt[1] - cy) > far * sy) { diverged = true; break; }
    pos = nxt; path.push(pos); values.push(val);
  }
  const gr = g(pos[0], pos[1]), gradNorm = Math.hypot(gr[0], gr[1]);
  return { path, values, grad: gr, gradNorm, diverged, steps, lr, momentum: mom, stepsTaken: path.length - 1 };
}

// Nearest point on g = 0 by repeated Newton steps along grad g.
export function onCurve(p, pt) {
  const c = p.constraint, gg = gradOf(c.g, c.grad, p);
  let [x, y] = pt;
  for (let k = 0; k < 30; k++) {
    const v = c.g(x, y), [gx, gy] = gg(x, y), n = gx * gx + gy * gy;
    if (!(n > 0) || !Number.isFinite(v)) break;
    x -= (v * gx) / n; y -= (v * gy) / n;
    if (Math.abs(v) < 1e-12) break;
  }
  return Number.isFinite(x) && Number.isFinite(y) ? [x, y] : pt;
}

const usesOptimizer = p => p.optimizer ?? !p.showLagrange;
const usesLagrange = p => Boolean(p.constraint && p.showLagrange);

function defaults(p) {
  const st = { start: (p.start || [(p.x[0] + p.x[1]) / 2, (p.y[0] + p.y[1]) / 2]).slice(), lr: p.lr ?? 0.1, momentum: p.momentum ?? 0, steps: p.steps ?? 0, ...controlDefaults(p.controls) };
  if (usesLagrange(p)) st.c = onCurve(p, p.constraint.start || st.start);
  return st;
}

function info(p, st) {
  const r = descend(p, st), last = r.path[r.path.length - 1];
  const d = {
    path: r.path, values: r.values, x: last[0], y: last[1], value: r.values[r.values.length - 1], grad: r.grad, gradNorm: r.gradNorm,
    diverged: r.diverged, converged: !r.diverged && r.gradNorm < 1e-3, stepsTaken: r.stepsTaken, lr: r.lr, momentum: r.momentum,
    outside: last[0] < p.x[0] || last[0] > p.x[1] || last[1] < p.y[0] || last[1] > p.y[1],
  };
  if (usesLagrange(p)) {
    const c = onCurve(p, st.c || p.constraint.start || st.start), gf = gradOf(p.f, p.grad, p)(c[0], c[1]), gg = gradOf(p.constraint.g, p.constraint.grad, p)(c[0], c[1]);
    const nf = Math.hypot(...gf), ng = Math.hypot(...gg), cos = nf > 0 && ng > 0 ? (gf[0] * gg[0] + gf[1] * gg[1]) / (nf * ng) : NaN;
    const sin = nf > 0 && ng > 0 ? Math.abs(gf[0] * gg[1] - gf[1] * gg[0]) / (nf * ng) : 0;
    d.lagrange = { x: c[0], y: c[1], value: p.f(c[0], c[1]), gradF: gf, gradG: gg, lambda: ng > 0 ? (gf[0] * gg[0] + gf[1] * gg[1]) / (ng * ng) : NaN, angleDeg: Number.isFinite(cos) ? (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI : NaN, parallel: sin < 0.02 };
  }
  return d;
}

function derive(p, st) {
  const { values, grad, lr, momentum, ...d } = info(p, st);
  return p.out ? { ...d, ...p.out(st, { ...d, values, grad }) } : d;
}

// Marching squares: line segments [x1, y1, x2, y2] of {fn = level} on an n x n grid.
function gridValues(fn, p, n) {
  const V = [], [sx, sy] = span(p);
  for (let j = 0; j <= n; j++) { const row = new Float64Array(n + 1); for (let i = 0; i <= n; i++) row[i] = fn(p.x[0] + (sx * i) / n, p.y[0] + (sy * j) / n); V.push(row); }
  return V;
}
function isoline(V, p, n, level) {
  const segs = [], [sx, sy] = span(p), X = i => p.x[0] + (sx * i) / n, Y = j => p.y[0] + (sy * j) / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = V[j][i], b = V[j][i + 1], c = V[j + 1][i + 1], d = V[j + 1][i];   // a: lower left, then anticlockwise
    if (!Number.isFinite(a + b + c + d)) continue;
    const code = (a > level ? 1 : 0) | (b > level ? 2 : 0) | (c > level ? 4 : 0) | (d > level ? 8 : 0);
    if (code === 0 || code === 15) continue;
    const t = (u, v) => (level - u) / (v - u);
    const B = () => [X(i + t(a, b)), Y(j)], Rt = () => [X(i + 1), Y(j + t(b, c))], T = () => [X(i + t(d, c)), Y(j + 1)], L = () => [X(i), Y(j + t(a, d))];
    const add = (q, r) => segs.push([q[0], q[1], r[0], r[1]]);
    switch (code) {
      case 1: case 14: add(L(), B()); break;
      case 2: case 13: add(B(), Rt()); break;
      case 3: case 12: add(L(), Rt()); break;
      case 4: case 11: add(Rt(), T()); break;
      case 6: case 9: add(B(), T()); break;
      case 7: case 8: add(L(), T()); break;
      case 5: case 10: {   // saddle cell: decide by the centre value
        const mid = (a + b + c + d) / 4 > level;
        if ((code === 5) === mid) { add(L(), T()); add(B(), Rt()); } else { add(L(), B()); add(Rt(), T()); }
      }
    }
  }
  return segs;
}
function pickLevels(V, levels) {
  if (Array.isArray(levels)) return levels.slice().sort((a, b) => a - b);
  const all = [];
  for (const row of V) for (const v of row) if (Number.isFinite(v)) all.push(v);
  all.sort((a, b) => a - b);
  const k = Math.max(1, Math.round(levels || 12)), out = [];
  // each level sits between two neighbouring grid values, never exactly on one
  for (let i = 0; i < k; i++) { const at = Math.min(all.length - 2, Math.floor(((i + 0.5) / k) * all.length)), v = all.length > 1 ? (all[at] + all[at + 1]) / 2 : all[0]; if (v !== undefined && (!out.length || v - out[out.length - 1] > 1e-12 * Math.max(1, Math.abs(v)))) out.push(v); }
  return out;
}

const sig = (v, d = 3) => (Number.isFinite(v) ? String(Number(v.toPrecision(d))).replace('-', '−') : '–');
const pt = v => `(${sig(v[0])}, ${sig(v[1])})`;

function defaultReadout(p, d) {
  const bits = [];
  if (usesOptimizer(p)) {
    bits.push(`step **${d.stepsTaken}** · $(x, y)$ = ${pt([d.x, d.y])} · $f$ = **${sig(d.value, 4)}** · $|\\nabla f|$ = ${sig(d.gradNorm)}`);
    if (d.diverged) bits.push(`**diverged**: the steps kept growing and the path left the plane after ${d.stepsTaken} steps`);
    else if (d.converged) bits.push('**converged** (gradient below 0.001)');
    else if (d.outside) bits.push('the current point is outside the plotted region');
  }
  if (d.lagrange) {
    const l = d.lagrange;
    bits.push(`on the constraint at ${pt([l.x, l.y])} · $f$ = **${sig(l.value, 4)}** · angle between $\\nabla f$ and $\\nabla g$ = ${l.angleDeg < 0.05 ? 0 : Number(l.angleDeg.toFixed(1))}°${l.parallel ? ` · **parallel**: $\\nabla f = \\lambda \\nabla g$ with $\\lambda$ = ${sig(l.lambda)}` : ''}`);
  }
  return bits.join(' · ');
}

function create(el, p, api) {
  const st = defaults(p), maxSteps = p.maxSteps || 200, N = p.grid || 96;
  const optimizer = usesOptimizer(p), lagrange = usesLagrange(p);
  const f = frame(el, 'contourw');
  // contours never change with the state, so they are computed once
  const V = gridValues(p.f, p, N), levels = pickLevels(V, p.levels ?? 12);
  const iso = levels.map(lv => isoline(V, p, N, lv));
  const gSegs = p.constraint ? isoline(gridValues(p.constraint.g, p, N), p, N, 0) : null;
  let lowest = [p.x[0], p.y[0]], lowV = Infinity;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) if (V[j][i] < lowV) { lowV = V[j][i]; lowest = [p.x[0] + ((p.x[1] - p.x[0]) * i) / N, p.y[0] + ((p.y[1] - p.y[0]) * j) / N]; }
  let plot = null, loss = null, hStart = null, hC = null, runBtn = null;

  const segPath = segs => { let d = ''; for (const q of segs) d += `M${plot.sx(q[0]).toFixed(1)} ${plot.sy(q[1]).toFixed(1)}L${plot.sx(q[2]).toFixed(1)} ${plot.sy(q[3]).toFixed(1)}`; return d; };
  const clipped = name => { const g = plot.layer(name); g.setAttribute('clip-path', `url(#${plot.clipId})`); return g; };
  const inside = (X, Y, pad = 0) => X >= plot.x0 + pad && X <= plot.x0 + plot.w - pad && Y >= plot.m.top + pad && Y <= plot.y0 - pad;
  const px = v => Math.max(-1e5, Math.min(1e5, v));

  const drawStatic = () => {
    const g = clipped('contours'), gl = plot.layer('levels');
    const every = Math.max(1, Math.ceil(levels.length / 5));
    const major = k => k % every === Math.floor(every / 2) % every;
    iso.forEach((segs, k) => g.append(s('path', { class: 'ct-level', d: segPath(segs), fill: 'none',
      stroke: 'var(--foreground)', 'stroke-width': major(k) ? 1.3 : 1, opacity: major(k) ? .52 : .24 })));
    // direct labels on a few levels, along a ray from the lowest point towards the farthest corner
    const [ox, oy] = [plot.sx(lowest[0]), plot.sy(lowest[1])];
    const corner = [[plot.x0, plot.m.top], [plot.x0 + plot.w, plot.m.top], [plot.x0, plot.y0], [plot.x0 + plot.w, plot.y0]].sort((a, b) => Math.hypot(b[0] - ox, b[1] - oy) - Math.hypot(a[0] - ox, a[1] - oy))[0];
    const rl = Math.hypot(corner[0] - ox, corner[1] - oy) || 1, rx = (corner[0] - ox) / rl, ry = (corner[1] - oy) / rl;
    let lastAlong = -Infinity;
    iso.forEach((segs, k) => {
      if (!major(k)) return;
      let best = null, bestD = Infinity;
      for (const q of segs) {
        const mx = plot.sx((q[0] + q[2]) / 2), my = plot.sy((q[1] + q[3]) / 2), along = (mx - ox) * rx + (my - oy) * ry, off = Math.abs((mx - ox) * ry - (my - oy) * rx);
        if (along > 4 && off < bestD && inside(mx, my, 16)) { bestD = off; best = [mx, my, along]; }
      }
      if (!best || bestD > 12 || best[2] - lastAlong < 26) return;
      lastAlong = best[2];
      gl.append(s('text', { class: 'mark-label ct-level-label', x: best[0], y: best[1] + 3.5, 'text-anchor': 'middle' }, sig(levels[k], 2)));
    });
    const gc = clipped('constraint');
    if (gSegs) {
      gc.append(s('path', { class: 'ct-constraint', d: segPath(gSegs), fill: 'none', stroke: 'var(--s2)', 'stroke-width': 2.6, 'stroke-linecap': 'round' }));
      let top = null;
      for (const q of gSegs) { const mx = plot.sx((q[0] + q[2]) / 2), my = plot.sy((q[1] + q[3]) / 2); if (inside(mx, my, 22) && (!top || my < top[1])) top = [mx, my]; }
      if (top) labelAt(plot.layer('constraint-label'), top[0], top[1], p.constraint.label || 'g = 0', { dx: 0, dy: -1, gap: 12 });
    }
    const gm = plot.layer('marks');
    for (const m of p.marks || []) {
      const X = plot.sx(m.x), Y = plot.sy(m.y);
      if (!inside(X, Y)) continue;
      gm.append(s('path', { class: 'ct-mark', d: `M${X - 5} ${Y - 5}L${X + 5} ${Y + 5}M${X - 5} ${Y + 5}L${X + 5} ${Y - 5}`, stroke: 'var(--foreground)', 'stroke-width': 2, 'stroke-linecap': 'round' }));
      if (m.label) labelAt(gm, X, Y, m.label, { dx: X > plot.x0 + plot.w * 0.7 ? -1 : 1, dy: 0.9, gap: 10 });
    }
  };

  const render = () => {
    if (!plot) return;
    const d = info(p, st);
    const g = clipped('path'), gl = plot.layer('labels');
    const kx = plot.w / (plot.xd[1] - plot.xd[0]), ky = plot.hgt / (plot.yd[1] - plot.yd[0]);
    if (optimizer) {
      const P = d.path.map(q => [px(plot.sx(q[0])), px(plot.sy(q[1]))]), [cx, cy] = P[P.length - 1];
      if (P.length > 1) g.append(s('path', { class: 'ct-path', d: P.map((q, k) => `${k ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(''), fill: 'none', stroke: 'var(--s1)', 'stroke-width': 1.8, 'stroke-linejoin': 'round' }));
      if (P.length <= 120) for (const q of P.slice(1, -1)) g.append(s('circle', { cx: q[0], cy: q[1], r: 2.6, fill: 'var(--s1)' }));
      const gn = d.gradNorm;
      if (p.showGradient !== false && !d.diverged && gn >= 1e-3 && Number.isFinite(gn) && inside(cx, cy)) {
        // uphill: the gradient direction in screen space (perpendicular to the contour when the axes share a scale)
        const ux = d.grad[0] * kx, uy = -d.grad[1] * ky, ul = Math.hypot(ux, uy) || 1;
        // Only the schematic direction arrow is shortened. The descent
        // segment below retains the calculated step length.
        const L = Math.max(0, Math.min(44,
          ux ? ((ux > 0 ? plot.x0 + plot.w : plot.x0) - cx) * ul / ux : Infinity,
          uy ? ((uy > 0 ? plot.y0 : plot.m.top) - cy) * ul / uy : Infinity));
        arrow(g, cx, cy, cx + (ux / ul) * L, cy + (uy / ul) * L, { color: 'var(--foreground)', dash: '5 3', width: 2 });
        labelAt(gl, cx + (ux / ul) * L, cy + (uy / ul) * L, 'uphill ∇f', { dx: ux, dy: uy, gap: 10 });
        const ex = px(cx - d.lr * d.grad[0] * kx), ey = px(cy + d.lr * d.grad[1] * ky);
        arrow(g, cx, cy, ex, ey, { color: 'var(--s1)', width: 2.8 });
        if (inside(ex, ey) && Math.hypot(ex - cx, ey - cy) > 14) labelAt(gl, ex, ey, 'step −η∇f', { dx: -ux, dy: -uy, gap: 10 });
      }
      if (P.length > 1 && inside(cx, cy)) g.append(s('circle', { class: 'ct-current', cx, cy, r: 5.5, fill: 'var(--background)', stroke: 'var(--s1)', 'stroke-width': 2.5 }));
      if (!inside(cx, cy) && P.length > 1) {
        const X = Math.max(plot.x0 + 4, Math.min(plot.x0 + plot.w - 4, cx)), Y = Math.max(plot.m.top + 12, Math.min(plot.y0 - 6, cy));
        gl.append(s('text', { class: 'mark-label', x: X, y: Y, 'text-anchor': X > plot.x0 + plot.w / 2 ? 'end' : 'start' }, d.diverged ? 'diverged, off the plot' : 'off the plot'));
      }
      hStart?.set(st.start[0], st.start[1]);
      const [sx0, sy0] = P[0];
      if (inside(sx0, sy0)) if (p.pointLabel ?? !p.probe) labelAt(gl, sx0, sy0, p.pointLabel || 'start', { dx: 0, dy: 1, gap: 14 });
    }
    if (lagrange && d.lagrange) {
      const l = d.lagrange, X = plot.sx(l.x), Y = plot.sy(l.y), L = 64;   // ∇g is drawn longer and dashed so both stay visible when they line up
      const dir = v => { const a = v[0] * kx, b = -v[1] * ky, n = Math.hypot(a, b); return n > 0 ? [a / n, b / n] : null; };
      const df = dir(l.gradF), dg = dir(l.gradG);
      if (dg) { arrow(g, X, Y, X + dg[0] * L, Y + dg[1] * L, { color: 'var(--s2)', dash: '6 4', width: 2.4 }); labelAt(gl, X + dg[0] * L, Y + dg[1] * L, '∇g', { dx: dg[0] - dg[1] * 0.6, dy: dg[1] + dg[0] * 0.6, gap: 11 }); }
      if (df) { arrow(g, X, Y, X + df[0] * L * 0.6, Y + df[1] * L * 0.6, { color: 'var(--s1)', width: 2.8 }); labelAt(gl, X + df[0] * L * 0.6, Y + df[1] * L * 0.6, '∇f', { dx: df[0] + df[1] * 0.6, dy: df[1] - df[0] * 0.6, gap: 11 }); }
      hC?.set(l.x, l.y);
    }
    if (loss) {
      const vals = d.values, fin = vals.filter(Number.isFinite), lo = Math.min(...fin), f0 = vals[0];
      let hi = Math.max(...fin);
      const cap = f0 + 3 * Math.max(f0 - lo, 0.5 * Math.abs(f0), 1e-9);
      if (hi > cap) hi = cap;
      if (!(hi > lo)) hi = lo + Math.max(1e-6, Math.abs(lo) * 0.1);
      const pad = (hi - lo) * 0.08;
      loss.setDomain({ x: [0, Math.max(10, d.stepsTaken)], y: [lo - pad, hi + pad] });
      const gt = loss.layer('loss');
      loss.line(gt, vals.map((_, k) => k), vals, { color: 0, width: 1.8 });
      const k = vals.length - 1, Y = loss.sy(vals[k]);
      if (Y >= loss.m.top - 2 && Y <= loss.y0 + 2) gt.append(s('circle', { cx: loss.sx(k), cy: Y, r: 4.5, fill: 'var(--background)', stroke: 'var(--s1)', 'stroke-width': 2.5 }));
      gt.append(s('text', { class: 'mark-label', x: loss.x0 + loss.w - 4, y: loss.m.top + 11, 'text-anchor': 'end' }, d.diverged ? `diverged after ${d.stepsTaken} steps` : `f = ${sig(vals[k], 4)} after ${k} step${k === 1 ? '' : 's'}`));
    }
    plot.placeAnnotations();
    loss?.placeAnnotations();
    const { values, grad, ...pub } = d;
    const msg = p.readout ? resolve(p.readout, st, pub) : defaultReadout(p, d);
    f.readout.innerHTML = msg ? renderMd(msg) : '';
    if (runBtn && !run.running) runBtn.disabled = d.diverged || d.converged || d.stepsTaken >= maxSteps;
  };
  const emit = () => api?.emit({ ...st, ...derive(p, st) });
  const changed = () => { render(); emit(); };

  const build = W => {
    clear(f.plot);
    const [sx, sy] = span(p), xLabel = p.xLabel ?? 'x', yLabel = p.yLabel ?? 'y';
    const m = { top: 10, right: 16, bottom: xLabel ? 46 : 30, left: yLabel ? 58 : 44 };
    let iw = W - m.left - m.right, ih;
    const maxH = Math.min(W * 0.86, 500);
    if (p.aspect === 'fill') ih = Math.min(maxH, W * 0.62);
    else {
      ih = (iw * sy) / sx;
      if (ih > maxH) { ih = maxH; const w2 = (ih * sx) / sy, extra = iw - w2; m.left += extra / 2; m.right += extra / 2; iw = w2; }
    }
    plot = new Plot(f.plot, { width: W, height: Math.round(ih + m.top + m.bottom), x: p.x, y: p.y, xLabel, yLabel, margin: m, grid: false, title: p.title || 'contour plot' });
    plot.svg.classList.add('contour-plot');
    drawStatic();
    for (const name of ['path', 'labels']) plot.layer(name);
    hStart = hC = null;
    if (optimizer) hStart = dragHandle(plot, {
      x: st.start[0], y: st.start[1], color: 'var(--s1)', label: 'start point of the descent', snap: p.snap || 0,
      onDrag: (x, y) => { run.stop(); st.start = [x, y]; changed(); },
    });
    if (lagrange) hC = dragHandle(plot, {
      x: st.c[0], y: st.c[1], color: 'var(--s2)', label: `point on the constraint ${p.constraint.label || 'g = 0'}`,
      constrain: (x, y) => { const q = onCurve(p, [x, y]); return q[0] >= p.x[0] && q[0] <= p.x[1] && q[1] >= p.y[0] && q[1] <= p.y[1] ? q : [NaN, NaN]; },
      onDrag: (x, y) => { st.c = [x, y]; changed(); },
    });
    loss = optimizer && !p.probe && p.showLoss !== false ? new Plot(f.plot, { width: W, height: 185, x: [0, 10], y: [0, 1], xLabel: 'iteration', yLabel: 'f', margin: { left: m.left, right: m.right, top: 8 }, title: 'f along the path' }) : null;
    render();
  };

  const ctl = buildControls(f.controls, p.controls, st, id => { if (id !== 'steps') run.stop(); changed(); });
  const setSteps = n => { st.steps = Math.max(0, Math.min(maxSteps, n)); ctl.sync(); changed(); };
  const syncRun = () => { if (runBtn) { runBtn.textContent = run.running ? 'Pause' : 'Run'; runBtn.setAttribute('aria-pressed', String(run.running)); } };
  let acc = 0;
  const run = ticker(dt => {
    acc += dt;
    const every = p.stepMs || 70;
    if (acc < every) return true;
    acc = 0;
    setSteps(st.steps + 1);
    const d = info(p, st);
    return !(d.diverged || d.converged || st.steps >= maxSteps);
  }, () => { syncRun(); render(); });
  if (optimizer && !p.probe) {
    const add = (label, act, fn, cls = 'small') => { const b = button(label, fn, cls); b.dataset.act = act; return b; };
    runBtn = add('Run', 'run', () => {
      if (run.running) { run.stop(); return; }
      if (reducedMotion()) {   // no motion: go straight to where the run would stop
        const full = descend(p, { ...st, steps: maxSteps }), g = gradOf(p.f, p.grad, p);
        let n = full.stepsTaken;
        for (let k = st.steps + 1; k <= full.stepsTaken; k++) if (Math.hypot(...g(full.path[k][0], full.path[k][1])) < 1e-3) { n = k; break; }
        setSteps(full.diverged ? Math.min(maxSteps, full.stepsTaken + 1) : n);
        return;
      }
      acc = 0; run.start(); syncRun();
    });
    f.controls.append(h('span', { class: 'w-buttons' },
      add('+1', 'step1', () => { run.stop(); setSteps(st.steps + 1); }, 'small primary'),
      add('+10', 'step10', () => { run.stop(); setSteps(st.steps + 10); }),
      runBtn,
      add('Reset', 'reset', () => { run.stop(); setSteps(0); })));
  }
  const stopResize = responsive(f.plot, build);
  emit();
  return {
    getState: () => ({ ...st, ...derive(p, st) }),
    setState(patch) {
      run.stop();
      for (const [k, v] of Object.entries(patch || {})) st[k] = Array.isArray(v) ? v.slice() : v;
      if (lagrange && patch && patch.c) st.c = onCurve(p, st.c);
      ctl.sync(); changed();
    },
    destroy() { run.stop(); stopResize(); },
  };
}

export default { name: 'contour', defaults, derive, create };
