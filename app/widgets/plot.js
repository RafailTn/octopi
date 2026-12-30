// Plot core: an SVG with margins, linear/log scales, recessive axes, mark
// helpers and draggable handles. Colours are CSS variables, so every plot
// follows the Omarchy theme live without redrawing.

import { s, h, clear } from '../runtime/dom.js';
import { num } from '../runtime/md.js';

// Fixed categorical order (never cycled). Themes can be muted, so every
// multi-series chart also carries a legend or direct labels and a dash pattern.
export const SERIES = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)', 'var(--s6)'];
export const DASHES = ['', '6 4', '2 3', '8 3 2 3', '', '6 4'];
export const color = c => (typeof c === 'number' ? SERIES[c % SERIES.length] : c || SERIES[0]);
// The same series colour, darkened or lightened enough to be read as text.
export const textColor = c => { const m = /^var\(--s([1-6])\)$/.exec(color(c)); return m ? `var(--s${m[1]}-text)` : 'var(--text)'; };

export function niceTicks(lo, hi, count = 6) {
  if (!(hi > lo)) return [lo];
  const span = hi - lo;
  const step0 = Math.pow(10, Math.floor(Math.log10(span / count)));
  const err = (span / count) / step0;
  const step = step0 * (err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1);
  const ticks = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-9; v += step) ticks.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return ticks;
}

export function tickLabel(v) {
  const a = Math.abs(v);
  if (a === 0) return '0';
  if (a >= 1e5 || a < 1e-3) return v.toExponential(0).replace('e+', 'e');
  if (a >= 1000) return v.toLocaleString('en-US', { maximumFractionDigits: 0 });
  return String(Number(v.toPrecision(4)));
}

let tipEl = null;
export function showTip(evt, html) {
  if (!tipEl) { tipEl = h('div', { class: 'tip', role: 'tooltip' }); document.body.append(tipEl); }
  tipEl.innerHTML = html;
  tipEl.style.display = 'block';
  const pad = 12, r = tipEl.getBoundingClientRect();
  let x = evt.clientX + pad, y = evt.clientY + pad;
  if (x + r.width > innerWidth - 4) x = evt.clientX - r.width - pad;
  if (y + r.height > innerHeight - 4) y = evt.clientY - r.height - pad;
  tipEl.style.left = `${Math.max(4, x)}px`;
  tipEl.style.top = `${Math.max(4, y)}px`;
}
export function hideTip() { if (tipEl) tipEl.style.display = 'none'; }
export function tip(node, html) {
  node.addEventListener('pointermove', e => showTip(e, typeof html === 'function' ? html() : html));
  node.addEventListener('pointerleave', hideTip);
  return node;
}

export class Plot {
  static count = 0;
  constructor(container, opts = {}) {
    this.o = { width: 640, height: 300, x: [0, 1], y: [0, 1], xLabel: '', yLabel: '', xLog: false, yLog: false, yAxis: true, xAxis: true, grid: true, ...opts };
    this.m = { top: 14, right: 18, bottom: this.o.xLabel ? 46 : 30, left: this.o.yAxis ? (this.o.yLabel ? 58 : 44) : 14, ...(opts.margin || {}) };
    this.svg = s('svg', { class: 'plot', viewBox: `0 0 ${this.o.width} ${this.o.height}`, role: 'img', 'aria-label': this.o.title || this.o.xLabel || 'plot' });
    this.axes = s('g', { class: 'axes' });
    this.root = s('g', { class: 'marks' });
    this.top = s('g', { class: 'handles' });
    this.clipId = `clip-${++Plot.count}`;
    this.clipRect = s('rect', {});
    this.svg.append(s('defs', {}, s('clipPath', { id: this.clipId }, this.clipRect)), this.axes, this.root, this.top);
    this.layers = new Map();
    container.append(this.svg);
    this.xd = this.o.x.slice();
    this.yd = this.o.y.slice();
    this.drawAxes();
  }

  get w() { return this.o.width - this.m.left - this.m.right; }
  get hgt() { return this.o.height - this.m.top - this.m.bottom; }
  get x0() { return this.m.left; }
  get y0() { return this.m.top + this.hgt; }

  sx(v) {
    const [a, b] = this.xd;
    const t = this.o.xLog ? (Math.log(v) - Math.log(a)) / (Math.log(b) - Math.log(a)) : (v - a) / (b - a);
    return this.m.left + t * this.w;
  }
  sy(v) {
    const [a, b] = this.yd;
    const t = this.o.yLog ? (Math.log(v) - Math.log(a)) / (Math.log(b) - Math.log(a)) : (v - a) / (b - a);
    return this.m.top + (1 - t) * this.hgt;
  }
  ix(px) {
    const t = (px - this.m.left) / this.w, [a, b] = this.xd;
    return this.o.xLog ? Math.exp(Math.log(a) + t * (Math.log(b) - Math.log(a))) : a + t * (b - a);
  }
  iy(px) {
    const t = 1 - (px - this.m.top) / this.hgt, [a, b] = this.yd;
    return this.o.yLog ? Math.exp(Math.log(a) + t * (Math.log(b) - Math.log(a))) : a + t * (b - a);
  }

  setDomain({ x, y } = {}) {
    let changed = false;
    if (x && (x[0] !== this.xd[0] || x[1] !== this.xd[1])) { this.xd = x.slice(); changed = true; }
    if (y && (y[0] !== this.yd[0] || y[1] !== this.yd[1])) { this.yd = y.slice(); changed = true; }
    if (changed) this.drawAxes();
  }

  setLabels({ xLabel, yLabel } = {}) {
    if (xLabel !== undefined) this.o.xLabel = xLabel;
    if (yLabel !== undefined) this.o.yLabel = yLabel;
    this.drawAxes();
  }

  ticksFor(dom, log, custom) {
    if (custom) return custom;
    if (!log) return niceTicks(dom[0], dom[1], 6);
    const out = [];
    for (let e = Math.ceil(Math.log10(dom[0]) - 1e-9); e <= Math.floor(Math.log10(dom[1]) + 1e-9); e++) out.push(10 ** e);
    return out;
  }

  drawAxes() {
    clear(this.axes);
    for (const [k, v] of Object.entries({ x: this.m.left - 2, y: this.m.top - 2, width: this.w + 4, height: this.hgt + 4 })) this.clipRect.setAttribute(k, v);
    const o = this.o;
    if (o.yAxis) {
      for (const t of this.ticksFor(this.yd, o.yLog, o.yTicks)) {
        const y = this.sy(t);
        if (o.grid) this.axes.append(s('line', { class: 'grid', x1: this.x0, x2: this.x0 + this.w, y1: y, y2: y }));
        this.axes.append(s('text', { class: 'tick', x: this.x0 - 7, y: y + 3.5, 'text-anchor': 'end' }, o.yTickFormat ? o.yTickFormat(t) : tickLabel(t)));
      }
      if (o.yLabel) this.axes.append(s('text', { class: 'axis-label', transform: `translate(14 ${this.m.top + this.hgt / 2}) rotate(-90)`, 'text-anchor': 'middle' }, o.yLabel));
    }
    if (o.xAxis) {
      this.axes.append(s('line', { class: 'axis', x1: this.x0, x2: this.x0 + this.w, y1: this.y0, y2: this.y0 }));
      const ticks = this.ticksFor(this.xd, o.xLog, o.xTicks);
      ticks.forEach((t, i) => {
        const x = this.sx(t);
        this.axes.append(s('line', { class: 'axis', x1: x, x2: x, y1: this.y0, y2: this.y0 + 4 }));
        const label = o.xTickFormat ? o.xTickFormat(t, i) : tickLabel(t);
        this.axes.append(s('text', { class: 'tick', x, y: this.y0 + 17, 'text-anchor': 'middle' }, label));
      });
      if (o.xLabel) this.axes.append(s('text', { class: 'axis-label', x: this.x0 + this.w / 2, y: this.o.height - 8, 'text-anchor': 'middle' }, o.xLabel));
    }
  }

  layer(name) {
    if (!this.layers.has(name)) {
      const g = s('g', { 'data-layer': name });
      this.layers.set(name, g);
      this.root.append(g);
    }
    return clear(this.layers.get(name));
  }

  path(xs, ys) {
    let d = '', pen = false;
    for (let i = 0; i < xs.length; i++) {
      const X = this.sx(xs[i]), Y = this.sy(ys[i]);
      if (!Number.isFinite(X) || !Number.isFinite(Y)) { pen = false; continue; }
      d += `${pen ? 'L' : 'M'}${X.toFixed(1)} ${Math.max(-50, Math.min(this.o.height + 50, Y)).toFixed(1)}`;
      pen = true;
    }
    return d;
  }

  line(g, xs, ys, { color: c = 0, width = 2, dash = '', opacity = 1, cls = '' } = {}) {
    return g.appendChild(s('path', { class: `line ${cls}`, 'clip-path': `url(#${this.clipId})`, d: this.path(xs, ys), stroke: color(c), 'stroke-width': width, 'stroke-dasharray': dash, opacity, fill: 'none' }));
  }

  area(g, xs, ys, { base = 0, color: c = 0, opacity = 0.14 } = {}) {
    if (!xs.length) return null;
    const b = Array.isArray(base) ? base : xs.map(() => base);
    let d = this.path(xs, ys);
    for (let i = xs.length - 1; i >= 0; i--) d += `L${this.sx(xs[i]).toFixed(1)} ${this.sy(b[i]).toFixed(1)}`;
    return g.appendChild(s('path', { class: 'area', 'clip-path': `url(#${this.clipId})`, d: d + 'Z', fill: color(c), opacity, stroke: 'none' }));
  }

  // Columns: xs are centres (data units), hs heights, width in data units.
  bars(g, xs, hs, { width = 1, color: c = 0, opacity = 1, gap = 2, base = 0, maxPx = 40, tipFn } = {}) {
    const out = [];
    for (let i = 0; i < xs.length; i++) {
      if (!(Math.abs(hs[i] - base) > 0)) { out.push(null); continue; }
      let x1 = this.sx(xs[i] - width / 2), x2 = this.sx(xs[i] + width / 2);
      let wpx = Math.max(1, x2 - x1 - gap);
      if (wpx > maxPx) wpx = maxPx;
      const cx = (x1 + x2) / 2, ytop = this.sy(Math.max(hs[i], base)), ybot = this.sy(Math.min(hs[i], base));
      const r = Math.min(3, wpx / 2, (ybot - ytop) / 2);
      const col = Array.isArray(c) ? color(c[i]) : color(c);
      const node = s('path', {
        class: 'bar', fill: col, opacity: Array.isArray(opacity) ? opacity[i] : opacity,
        d: `M${cx - wpx / 2} ${ybot}V${ytop + r}Q${cx - wpx / 2} ${ytop} ${cx - wpx / 2 + r} ${ytop}H${cx + wpx / 2 - r}Q${cx + wpx / 2} ${ytop} ${cx + wpx / 2} ${ytop + r}V${ybot}Z`,
      });
      if (tipFn) tip(node, () => tipFn(i));
      g.append(node);
      out.push(node);
    }
    return out;
  }

  dots(g, xs, ys, { r = 4, color: c = 0, opacity = 1, ring = true, tipFn, cls = '' } = {}) {
    const out = [];
    for (let i = 0; i < xs.length; i++) {
      const X = this.sx(xs[i]), Y = this.sy(ys[i]);
      if (!Number.isFinite(X) || !Number.isFinite(Y)) { out.push(null); continue; }
      const node = s('circle', {
        class: `dot ${cls}`, cx: X.toFixed(1), cy: Y.toFixed(1), r: Array.isArray(r) ? r[i] : r,
        fill: Array.isArray(c) ? color(c[i]) : color(c), opacity: Array.isArray(opacity) ? opacity[i] : opacity,
        stroke: ring ? 'var(--background)' : 'none', 'stroke-width': ring ? 1.5 : 0,
      });
      if (tipFn) tip(node, () => tipFn(i));
      g.append(node);
      out.push(node);
    }
    return out;
  }

  // Stacked dots: each value becomes one dot, binned along x and piled up.
  // With 20 to 50 quantiles of a distribution this is a quantile dotplot:
  // "7 of 20 dots lie beyond the line" is read by counting, not by judging area.
  dotstack(g, values, { bins = 30, color: c = 1, mark = null, markColor = 'var(--accent-mark)', r: rMax = 9, tipFn, base = null, height = null, measure = false } = {}) {
    // `base` (a y value) lifts the stack off the bottom edge; `height` (in y units) is the room it may fill.
    const floor = base == null ? this.y0 : this.sy(base);
    const room = base != null && height != null ? Math.abs(this.sy(base) - this.sy(base + height)) : floor - (this.y0 - this.hgt);
    const [a, b] = this.xd, bw = (b - a) / bins;
    const stacks = new Map();
    const placed = values.filter(v => Number.isFinite(v) && v >= a && v <= b).sort((x, y) => x - y).map(v => {
      const k = Math.min(bins - 1, Math.floor((v - a) / bw));
      const level = stacks.get(k) || 0;
      stacks.set(k, level + 1);
      return { v, k, level };
    });
    const tallest = Math.max(1, ...stacks.values());
    const r = Math.max(2, Math.min(rMax, (this.w / bins) / 2 - 0.5, room / (2 * tallest)));
    if (measure) return r;   // the radius this stack would use, without drawing: lets several stacks share one size
    for (const d of placed) {
      const on = mark ? mark(d.v) : false;
      const node = s('circle', { class: `dot stackdot${on ? ' marked' : ''}`, cx: this.sx(a + (d.k + 0.5) * bw).toFixed(1), cy: (floor - r - d.level * 2 * r).toFixed(1), r: (r - 0.8).toFixed(1), fill: on ? markColor : color(c), stroke: on ? 'var(--text-strong)' : 'none', 'stroke-width': on ? 1.5 : 0 });
      if (tipFn) tip(node, () => tipFn(d.v));
      g.append(node);
    }
    return { r, tallest, n: placed.length };
  }

  vline(g, x, { color: c = 'var(--foreground)', dash = '', width = 1.5, label, labelY = 0, anchor } = {}) {
    const X = this.sx(x);
    g.append(s('line', { class: 'rule', x1: X, x2: X, y1: this.m.top, y2: this.y0, stroke: color(c), 'stroke-width': width, 'stroke-dasharray': dash }));
    if (label) {
      const right = anchor ? anchor === 'start' : X < this.x0 + this.w * 0.75;
      g.append(s('text', { class: 'mark-label', x: X + (right ? 5 : -5), y: this.m.top + 11 + labelY * 14, 'text-anchor': right ? 'start' : 'end' }, label));
    }
  }

  hline(g, y, { color: c = 'var(--foreground)', dash = '', width = 1.5, label } = {}) {
    const Y = this.sy(y);
    g.append(s('line', { class: 'rule', x1: this.x0, x2: this.x0 + this.w, y1: Y, y2: Y, stroke: color(c), 'stroke-width': width, 'stroke-dasharray': dash }));
    if (label) g.append(s('text', { class: 'mark-label', x: this.x0 + this.w - 4, y: Y - 5, 'text-anchor': 'end' }, label));
  }

  segment(g, x1, y1, x2, y2, { color: c = 0, width = 2, dash = '', opacity = 1 } = {}) {
    return g.appendChild(s('line', { 'clip-path': `url(#${this.clipId})`, x1: this.sx(x1), y1: this.sy(y1), x2: this.sx(x2), y2: this.sy(y2), stroke: color(c), 'stroke-width': width, 'stroke-dasharray': dash, opacity, 'stroke-linecap': 'round' }));
  }

  band(g, x1, x2, { color: c = 0, opacity = 0.14 } = {}) {
    const a = this.sx(Math.max(x1, this.xd[0])), b = this.sx(Math.min(x2, this.xd[1]));
    if (b <= a) return null;
    return g.appendChild(s('rect', { x: a, y: this.m.top, width: b - a, height: this.hgt, fill: color(c), opacity }));
  }

  rect(g, x1, y1, x2, y2, attrs = {}) {
    const X1 = this.sx(x1), X2 = this.sx(x2), Y1 = this.sy(y1), Y2 = this.sy(y2);
    return g.appendChild(s('rect', { x: Math.min(X1, X2), y: Math.min(Y1, Y2), width: Math.abs(X2 - X1), height: Math.abs(Y2 - Y1), ...attrs }));
  }

  text(g, x, y, str, { anchor = 'start', dx = 0, dy = 0, cls = 'mark-label' } = {}) {
    return g.appendChild(s('text', { class: cls, x: this.sx(x) + dx, y: this.sy(y) + dy, 'text-anchor': anchor }, str));
  }

  // Legend drawn as HTML under the plot (keeps text in text ink).
  static legend(container, items) {
    const el = h('div', { class: 'legend' }, items.map(it => h('span', { class: 'legend-item' },
      h('span', { class: `swatch ${it.kind || 'line'}`, style: { '--c': color(it.color ?? 0), '--dash': it.dash ? 'dashed' : 'solid' } }), h('span', { html: it.label }))));
    container.append(el);
    return el;
  }

  pointer(evt) {
    const r = this.svg.getBoundingClientRect();
    const px = ((evt.clientX - r.left) / r.width) * this.o.width, py = ((evt.clientY - r.top) / r.height) * this.o.height;
    return { px, py, x: this.ix(px), y: this.iy(py) };
  }

  // A draggable handle. axis: 'x' (vertical rule you slide sideways), 'y', or 'xy' (a point).
  handle({ axis = 'x', x = 0, y = 0, color: c = 'var(--accent)', label = '', onDrag, clampX, clampY, snap }) {
    const g = s('g', { class: `handle handle-${axis}`, tabindex: 0, role: 'slider', 'aria-label': label || 'drag handle' });
    this.svg.setAttribute('role', 'group'); // expose the handles to assistive technology
    const state = { x, y };
    const draw = () => {
      clear(g);
      const value = axis === 'y' ? state.y : state.x;
      const bounds = axis === 'y' ? clampY || this.yd : clampX || this.xd;
      g.setAttribute('aria-valuemin', bounds[0]);
      g.setAttribute('aria-valuemax', bounds[1]);
      g.setAttribute('aria-valuenow', value);
      if (axis === 'xy') g.setAttribute('aria-valuetext', 'x ' + num(state.x, 3) + ', y ' + num(state.y, 3));
      const X = this.sx(state.x), Y = this.sy(state.y);
      if (axis === 'x') {
        g.append(s('line', { x1: X, x2: X, y1: this.m.top, y2: this.y0, stroke: color(c), 'stroke-width': 2 }),
          s('rect', { class: 'hit', x: X - 12, y: this.m.top, width: 24, height: this.hgt, fill: 'transparent' }),
          s('rect', { x: X - 5, y: this.m.top + this.hgt / 2 - 14, width: 10, height: 28, rx: 4, fill: color(c), stroke: 'var(--background)', 'stroke-width': 2 }));
      } else if (axis === 'y') {
        g.append(s('line', { x1: this.x0, x2: this.x0 + this.w, y1: Y, y2: Y, stroke: color(c), 'stroke-width': 2 }),
          s('rect', { class: 'hit', x: this.x0, y: Y - 12, width: this.w, height: 24, fill: 'transparent' }),
          s('rect', { x: this.x0 + this.w / 2 - 14, y: Y - 5, width: 28, height: 10, rx: 4, fill: color(c), stroke: 'var(--background)', 'stroke-width': 2 }));
      } else {
        g.append(s('circle', { class: 'hit', cx: X, cy: Y, r: 16, fill: 'transparent' }),
          s('circle', { cx: X, cy: Y, r: 7, fill: color(c), stroke: 'var(--background)', 'stroke-width': 2 }));
      }
    };
    const set = (nx, ny, fire = true) => {
      const cx = clampX || this.xd, cy = clampY || this.yd;
      if (axis !== 'y') { let v = Math.min(cx[1], Math.max(cx[0], nx)); if (snap) v = Math.round(v / snap) * snap; state.x = v; }
      if (axis !== 'x') { let v = Math.min(cy[1], Math.max(cy[0], ny)); if (snap) v = Math.round(v / snap) * snap; state.y = v; }
      draw();
      if (fire) onDrag?.(state.x, state.y);
    };
    g.addEventListener('pointerdown', e => {
      g.focus({ preventScroll: true });
      g.setPointerCapture(e.pointerId);
      g.classList.add('dragging');
      const move = ev => { const p = this.pointer(ev); set(p.x, p.y); };
      const up = () => { g.classList.remove('dragging'); g.removeEventListener('pointermove', move); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up); };
      g.addEventListener('pointermove', move);
      g.addEventListener('pointerup', up);
      g.addEventListener('pointercancel', up);
      move(e);
      e.preventDefault();
    });
    g.addEventListener('keydown', e => {
      const scale = e.shiftKey ? 5 : 1;
      const stepX = scale * (snap || (this.xd[1] - this.xd[0]) / 100);
      const stepY = scale * (snap || (this.yd[1] - this.yd[0]) / 100);
      const k = e.key;
      if (k === 'ArrowLeft') set(state.x - stepX, state.y);
      else if (k === 'ArrowRight') set(state.x + stepX, state.y);
      else if (k === 'ArrowUp') set(state.x, state.y + stepY);
      else if (k === 'ArrowDown') set(state.x, state.y - stepY);
      else return;
      e.preventDefault();
    });
    draw();
    this.top.append(g);
    return { el: g, set: (nx, ny = state.y) => set(nx, ny, false), get x() { return state.x; }, get y() { return state.y; }, redraw: draw, remove: () => g.remove() };
  }
}

// Shared scaffold: a widget root with a controls row, a plot area and a readout line.
export function frame(el, cls = '') {
  const root = h('div', { class: `w ${cls}`.trim() });
  const controls = h('div', { class: 'w-controls' });
  const plot = h('div', { class: 'w-plot' });
  const readout = h('div', { class: 'w-readout', 'aria-live': 'polite' });
  root.append(plot, controls, readout);
  el.append(root);
  return { root, controls, plot, readout };
}
