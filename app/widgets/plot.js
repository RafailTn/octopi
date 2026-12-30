// Plot core: an SVG with margins, linear/log scales, recessive axes, mark
// helpers and draggable handles. Colours are CSS variables, so every plot
// follows the Omarchy theme live without redrawing.

import { s, h, clear } from '../runtime/dom.js';
import { responsive } from './draw2d.js';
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

// Break only at word boundaries. Measure the actual typeface, including
// mathematical symbols, in the SVG's own units.
function wrapLabel(node, room, centred = true) {
  const value = node.textContent;
  if (!node.isConnected || value.length * 10 < room || !node.getSubStringLength ||
      node.getComputedTextLength() <= room) return 1;
  const lines = [];
  let start = 0, end = 0;
  for (const word of value.matchAll(/\S+/gu)) {
    const next = word.index + word[0].length;
    if (end > start && node.getSubStringLength(start, next - start) > room) {
      lines.push(value.slice(start, word.index));
      start = word.index;
    }
    end = next;
  }
  lines.push(value.slice(start));
  const x = node.getAttribute('x') || 0;
  node.replaceChildren(...lines.map((line,i) => s('tspan', { x, dy: i ? 14 : centred ? -7 * (lines.length - 1) : 0 }, line)));
  return lines.length;
}

// Resize the drawing in its own coordinate system. Repaint the same sample,
// controls and handles without dispatching a widget change or losing focus.
export function fitPlots(host, render, ...plots) {
  const sheets = plots.filter(Boolean).map(plot => ({
    plot, width: plot.o.width, height: plot.o.height, left: plot.m.left, ratio: plot.hgt / plot.w,
  }));
  return responsive(host, available => {
    for (const {plot, width, height, left, ratio} of sheets) {
      const o = plot.o;
      o.width = Math.min(width, available);
      if (o.yTickFormat && !o.fixedAspect) plot.m.left = Math.min(left, Math.floor(o.width * 0.46));
      const compact = Math.max(0, Math.min(1, (width - o.width) / 340));
      // Preserve calibrated geometry such as a unit circle. Ordinary plots
      // retain more vertical space for observations, intervals and labels.
      o.height = o.fixedAspect ? plot.m.top + plot.m.bottom + plot.w * ratio
        : height - compact * Math.max(0, Math.min(54, height - 240));
      if (!o.fixedAspect && o.yLabel) o.height = Math.max(o.height,
        Math.min(310, 6.5 * o.yLabel.length) + plot.m.top + plot.m.bottom);
      plot.drawAxes();
    }
    render();
  }, { min: 240, max: Math.max(...sheets.map(s => s.width)) });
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

  ticksFor(dom, log, custom, count) {
    if (custom) return custom;
    if (!log) return niceTicks(dom[0], dom[1], Math.max(2, Math.min(6, count)));
    const out = [];
    for (let e = Math.ceil(Math.log10(dom[0]) - 1e-9); e <= Math.floor(Math.log10(dom[1]) + 1e-9); e++) out.push(10 ** e);
    return out;
  }

  drawAxes() {
    clear(this.axes);
    this.svg.setAttribute('viewBox', '0 0 ' + this.o.width + ' ' + this.o.height);
    for (const [k, v] of Object.entries({ x: this.m.left - 2, y: this.m.top - 2, width: this.w + 4, height: this.hgt + 4 })) this.clipRect.setAttribute(k, v);
    const o = this.o;
    if (o.yAxis) {
      const ticks = this.ticksFor(this.yd, o.yLog, o.yTicks, Math.floor(this.hgt / 25));
      const stride = Math.ceil(ticks.length / 5);
      const origin = Math.max(0, ticks.indexOf(0));
      for (const [i,t] of ticks.entries()) {
        const y = this.sy(t);
        if (o.grid) {
          // Keep the entire scale. Only the major guides run across the data.
          const major = (i-origin) % stride === 0 && !(o.xAxis && Math.abs(y-this.y0) < 1);
          this.axes.append(s('line', { class: major ? 'grid' : 'axis', x1: this.x0 - 4, x2: this.x0 + (major ? this.w : 0), y1: y, y2: y }));
        }
        const tick = s('text', { class: 'tick', x: this.x0 - 7, y: y + 3.5, 'text-anchor': 'end' }, o.yTickFormat ? o.yTickFormat(t) : tickLabel(t));
        this.axes.append(tick);
        if (o.yTickFormat) wrapLabel(tick, this.x0 - 10);
      }
      if (o.yLabel) {
        const label = s('text', { class: 'axis-label', 'text-anchor': 'middle' }, o.yLabel);
        this.axes.append(label);
        const lines = wrapLabel(label, this.hgt + 12);
        label.setAttribute('transform', `translate(${lines > 1 ? 18 : 14} ${this.m.top + this.hgt / 2}) rotate(-90)`);
      }
    }
    if (o.xAxis) {
      this.axes.append(s('line', { class: 'axis', x1: this.x0, x2: this.x0 + this.w, y1: this.y0, y2: this.y0 }));
      const ticks = this.ticksFor(this.xd, o.xLog, o.xTicks, Math.floor(this.w / 43));
      // Stagger close categorical and custom ticks instead of dropping
      // assigned names or rounding a supplied coordinate.
      const ends = [];
      const labels = ticks.map((t, i) => ({ x: this.sx(t), label: String(o.xTickFormat ? o.xTickFormat(t, i) : tickLabel(t)) }));
      labels.sort((a,b) => a.x - b.x);
      for (const {x, label} of labels) {
        this.axes.append(s('line', { class: 'axis', x1: x, x2: x, y1: this.y0, y2: this.y0 + 4 }));
        const half = label.length * 3.6;
        const tx = Math.max(half + 2, Math.min(o.width - half - 2, x));
        let row = 0;
        while (row < ends.length && tx - half < ends[row] + 4) row++;
        ends[row] = tx + half;
        this.axes.append(s('text', { class: 'tick', x: tx, y: this.y0 + 20 + 14 * row, 'text-anchor': 'middle' }, label));
      }
      let extra = Math.max(0, ends.length - 1) * 14;
      if (o.xLabel) {
        const centre = o.xLabel.length * 7 > this.w ? o.width / 2 : this.x0 + this.w / 2;
        const label = s('text', { class: 'axis-label', x: centre, y: o.height + extra - 8, 'text-anchor': 'middle' }, o.xLabel);
        this.axes.append(label);
        extra += (wrapLabel(label, o.width - 10, false) - 1) * 14;
      }
      this.svg.setAttribute('viewBox', '0 0 ' + o.width + ' ' + (o.height + extra));
    }
  }

  placeAnnotations() {
    const svg = this.svg;
    if (!svg.isConnected || !svg.querySelector('.mark-label') || !svg.clientWidth) return;
    svg.querySelectorAll('.annotation-leader').forEach(e => e.remove());
    const occupied = [...svg.querySelectorAll('.tick, .handle circle:not(.hit), .ct-current, .ct-mark, .arrow path, .draggable')].map(e => e.getBBox());
    // Keep the labelled vectors, residuals and right-angle witnesses visible.
    // Sample boundedly: a diverging descent step may end far off the sheet.
    for (const shaft of svg.querySelectorAll('.arrow line, .lm-resid, .lm-right, .lm-ellipse, .lm-unit, .lm-semi')) {
      const length = shaft.getTotalLength(), samples = Math.min(64, Math.ceil(length / 8));
      for (let i = 1; i < samples; i++) {
        const {x,y} = shaft.getPointAtLength(i * length / samples);
        occupied.push({x:x-1, y:y-1, width:2, height:2});
      }
    }
    const space = { l: this.o.yAxis ? this.x0 : 4, r: this.o.width - 4,
      t: 3, b: this.o.xAxis ? this.y0 : this.o.height - 3 };
    // Always start from the original position, including on static contour
    // layers that survive a drag. Measure before writing any transforms.
    const labels = [...svg.querySelectorAll('.mark-label')].map(e => {
      if (!e.firstElementChild) wrapLabel(e, space.r - space.l - 5);
      return {e, box: e.getBBox()};
    });
    for (const {e, box} of labels) {
      const w = box.width, h = box.height;
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      const ax = Number(e.getAttribute('data-ax') ?? e.getAttribute('x'));
      const ay = Number(e.getAttribute('data-ay') ?? e.getAttribute('y'));
      let best;
      function consider(left, top) {
        const x = clamp(left, Math.max(2, Math.min(space.l, space.r - w)), space.r - w);
        const y = clamp(top, space.t, space.b - h);
        let score = Math.hypot(x - box.x, y - box.y);
        for (const b of occupied) {
          const dx = Math.min(x + w, b.x + b.width) - Math.max(x, b.x) + 3;
          const dy = Math.min(y + h, b.y + b.height) - Math.max(y, b.y) + 2;
          if (dx > 0 && dy > 0) score += 200 + dx * dy;
        }
        if (!best || score < best.score) best = { x, y, score };
      }
      consider(box.x, box.y);
      if (best.score > 0) {
        for (const gap of [10, 18, 28, 46, 64]) {
          for (const x of [ax - w / 2, ax + 8, ax - w - 8]) {
            consider(x, ay - gap - h);
            consider(x, ay + gap);
          }
          consider(ax + gap, ay - h / 2);
          consider(ax - gap - w, ay - h / 2);
          if (best.score < 100) break;
        }
      }
      occupied.push({x:best.x, y:best.y, width:w, height:h});
      e.setAttribute('transform', 'translate(' + (best.x - box.x) + ' ' + (best.y - box.y) + ')');
      const x = clamp(ax, best.x, best.x + w), y = clamp(ay, best.y, best.y + h);
      if (Math.hypot(ax - x, ay - y) > 20 && Math.hypot(best.x - box.x, best.y - box.y) > 8) {
        e.before(s('line', {class:'annotation-leader', x1:ax, y1:ay, x2:x, y2:y}));
      }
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
    return g.appendChild(s('text', { class: cls, 'data-ax': this.sx(x), 'data-ay': this.sy(y), x: this.sx(x) + dx, y: this.sy(y) + dy, 'text-anchor': anchor }, str));
  }

  // Legend drawn as HTML under the plot (keeps text in text ink).
  static legend(container, items) {
    const el = h('div', { class: 'legend' }, items.map(it => h('span', { class: 'legend-item' },
      typeof it.dash === 'string'
        ? s('svg', { width: 28, height: 10, 'aria-hidden': 'true' }, s('path', { d: 'M0 5H28', stroke: color(it.color), 'stroke-width': 2, 'stroke-dasharray': it.dash }))
        : h('span', { class: `swatch ${it.kind || 'line'}`, style: { '--c': color(it.color ?? 0), '--dash': it.dash ? 'dashed' : 'solid' } }),
      h('span', { html: it.label }))));
    container.append(el);
    return el;
  }

  pointer(evt) {
    const r = this.svg.getBoundingClientRect();
    const px = ((evt.clientX - r.left) / r.width) * this.o.width, py = ((evt.clientY - r.top) / r.height) * this.svg.viewBox.baseVal.height;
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

// A local viewing aid for ensembles. Change the emphasis of existing marks
// without sampling, emitting a widget change, or rerunning the simulation.
export function lineFocus(frame) {
  const input = h('input', {type:'range', min:0, step:1, value:0});
  const label = h('span'), value = h('span');
  const all = h('button', {type:'button', class:'btn small ghost'}, 'All');
  const row = h('div', {class:'plot-follow', hidden:true}, h('label', {}, label, input, value), all);
  const ends = s('g', {class:'pair-ends', 'aria-hidden':'true', 'pointer-events':'none'});
  let groups = [], noun;
  const highlight = () => {
    const n = Number(input.value);
    value.textContent = (n || '–') + ' / ' + groups.length;
    all.disabled = !n;
    input.setAttribute('aria-valuetext', n ? noun + ' ' + n + ' of ' + groups.length : 'All');
    groups.forEach((marks, i) => {
      for (const el of marks) {
        el.classList.toggle('followed', n === i + 1);
        el.classList.toggle('receding', n > 0 && n !== i + 1);
      }
    });
    // The pair can be shorter than the surrounding dots. Ring both actual
    // endpoints above the point cloud, leaving every observation in place.
    ends.remove();
    if (n && noun === 'pair') {
      const link = groups[n-1][0];
      clear(ends);
      for (const k of [1,2]) {
        const cx = link.getAttribute('x'+k), cy = link.getAttribute('y'+k);
        ends.append(s('circle', {cx,cy,r:5.5,fill:'none',stroke:'var(--well)','stroke-width':4}),
          s('circle', {cx,cy,r:5.5,fill:'none',stroke:'var(--text-strong)','stroke-width':1.8}));
      }
      link.ownerSVGElement.append(ends);
    }
  };
  input.oninput = highlight;
  all.onclick = () => { input.value = 0; highlight(); input.focus({preventScroll:true}); };
  return (lines, kind = 'line') => {
    if (kind !== noun || groups.length !== lines.length) input.value = 0;
    groups = lines;
    noun = kind;
    if (!groups.length) { ends.remove(); row.hidden = true; return; }
    if (!row.parentNode) frame.plot.after(row);
    row.hidden = false;
    label.textContent = 'Follow ' + noun;
    input.setAttribute('aria-label', label.textContent);
    input.max = groups.length;
    highlight();
  };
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
