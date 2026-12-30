// fnplot: the general-purpose chart. The lesson supplies `view(state)` returning
// marks (curves, points, bars, intervals, rules, bands, text) plus an optional
// readout and `out` values; sliders, selects, buttons and draggable handles
// feed the state. Covers power curves, link functions, scatter + fit, forest
// plots, model comparison, time series.
//
// params: { controls, handles: [{id, axis:'x'|'y'|'xy', value, label, color, clamp, snap}],
//           view(state) -> { x, y, xLabel, yLabel, curves, points, bars, intervals, vlines, hlines,
//                            bands, texts, readout, out, xCats, yCats },
//           width, height, xLog, yLog }

import { fitPlots, Plot, frame, color, textColor, DASHES, tip, lineFocus } from './plot.js';
import { buildControls, controlDefaults } from './base.js';
import { renderMd, num } from '../runtime/md.js';
import { h, s } from '../runtime/dom.js';

function defaults(p) {
  const st = controlDefaults(p.controls);
  for (const hd of p.handles || []) st[hd.id] = Array.isArray(hd.value) ? hd.value.slice() : hd.value;
  if (p.points) st.points = p.points.map(pt => ({ ...pt }));
  return st;
}

function derive(p, st) {
  const v = p.view(st) || {};
  return v.out || {};
}

function curveXY(c, xd, xLog) {
  if (c.x && c.y) return [c.x, c.y];
  const n = c.n || 240, xs = [], ys = [];
  const [a, b] = c.domain || xd;
  for (let i = 0; i < n; i++) {
    const x = xLog ? Math.exp(Math.log(a) + ((Math.log(b) - Math.log(a)) * i) / (n - 1)) : a + ((b - a) * i) / (n - 1);
    xs.push(x); ys.push(c.fn(x));
  }
  return [xs, ys];
}

// Where to write each curve's name: the spot along it with most room above or below,
// away from the other curves and from labels already placed. Returns null if any curve has no clear spot.
function placeLabels(plot, curves) {
  const yAt = (c, px) => {
    let best = null, d = Infinity;
    for (let i = 0; i < c.xs.length; i++) { const X = plot.sx(c.xs[i]); if (Math.abs(X - px) < d && Number.isFinite(c.ys[i])) { d = Math.abs(X - px); best = plot.sy(c.ys[i]); } }
    return d < plot.w / 20 ? best : null;
  };
  const placed = [], out = [];
  for (const c of curves) {
    const wpx = 7 * String(c.label).length + 8;
    let pick = null;
    for (let k = 1; k <= 17; k++) {
      const px = plot.x0 + (plot.w * k) / 18;
      const y = yAt(c, px);
      if (y === null || y < plot.m.top + 4 || y > plot.y0 - 4) continue;
      for (const side of [-1, 1]) {
        const py = y + (side < 0 ? -9 : 17);
        if (py < plot.m.top + 11 || py > plot.y0 - 4) continue;
        const anchor = px > plot.x0 + plot.w * 0.6 ? 'end' : 'start';
        const x1 = anchor === 'end' ? px - wpx : px, x2 = x1 + wpx;
        if (x1 < plot.x0 || x2 > plot.x0 + plot.w) continue;
        let room = Infinity;
        for (const o of curves) {
          if (o === c) continue;
          for (const q of [x1, (x1 + x2) / 2, x2]) { const oy = yAt(o, q); if (oy !== null) room = Math.min(room, Math.abs(oy - (py - 4))); }
        }
        for (const q of [x1, (x1 + x2) / 2, x2]) { const own = yAt(c, q); if (own !== null) room = Math.min(room, Math.abs(own - (py - 4)) + 6); }
        for (const b of placed) if (x1 < b.x2 + 6 && x2 > b.x1 - 6) room = Math.min(room, Math.abs(b.py - py));
        if (!pick || room > pick.room) pick = { px, py, anchor, room, x1, x2 };
      }
    }
    if (!pick || pick.room < 13) return null;
    placed.push(pick);
    out.push({ ...pick, col: c.col, label: c.label });
  }
  return out;
}

// Keep the same SVG nodes through refits so the active point retains both
// keyboard focus and pointer capture. The HTML controls also reach coincident dots.
function pointControls(plot, container, st, onChange) {
  const layer = plot.layer('dragpoints');
  plot.svg.setAttribute('role', 'group');
  const axes = plot.o.yTicks?.length === 0 && !plot.o.yLabel ? ['x'] : ['x', 'y'];
  const domain = axis => axis === 'x' ? plot.xd : plot.yd;
  let active = 0, drag = null;

  function move(i, values) {
    for (const axis of axes) {
      const [lo, hi] = domain(axis);
      if (Number.isFinite(values[axis])) st.points[i][axis] = Math.min(hi, Math.max(lo, values[axis]));
    }
    onChange();
  }

  function nudge(i, axis, steps) {
    const [lo, hi] = domain(axis);
    move(i, { [axis]: st.points[i][axis] + steps * (hi - lo) / 100 });
  }

  function stop() {
    if (drag?.dot.hasPointerCapture(drag.id)) drag.dot.releasePointerCapture(drag.id);
    drag = null;
  }

  const dots = st.points.map((_, i) => {
    const dot = s('circle', { class: 'dot draggable', r: 6, stroke: 'var(--background)', 'stroke-width': 1.5, tabindex: 0 });
    dot.addEventListener('focus', () => { active = i; sync(); });
    dot.addEventListener('keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const axis = { ArrowLeft: 'x', ArrowRight: 'x', ArrowUp: 'y', ArrowDown: 'y' }[e.key];
      if (!axes.includes(axis)) return;
      e.preventDefault();
      nudge(i, axis, (e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 1) * (e.shiftKey ? 10 : 1));
      // Only follow the point when it is the control being operated. Keep the
      // separate coordinate buttons and sliders in view when they move it.
      dot.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    dot.addEventListener('pointerdown', e => {
      if (drag || e.button !== 0) return;
      e.preventDefault();
      dot.focus({ preventScroll: true });
      dot.setPointerCapture(e.pointerId);
      drag = { dot, id: e.pointerId };
    });
    dot.addEventListener('pointermove', e => {
      if (drag?.dot === dot && drag.id === e.pointerId) move(i, plot.pointer(e));
    });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      dot.addEventListener(event, e => { if (drag?.id === e.pointerId && drag.dot === dot) stop(); });
    }
    layer.append(dot);
    return dot;
  });

  const picker = h('select', { 'aria-label': 'Point to move', onChange: e => { active = e.target.selectedIndex; sync(); } },
    dots.map((_, i) => h('option', {}, `Point ${i + 1}`)));
  // Enter confirms a choice in the native menu, not an assessment submission.
  picker.addEventListener('keydown', e => { if (e.key === 'Enter') e.stopPropagation(); });
  if (dots.length > 1) container.append(h('span', { class: 'ctl point-picker' }, picker));
  const controls = axes.map(axis => {
    const input = h('input', { type: 'range', step: 'any', 'aria-label': `${axis} coordinate`,
      onInput: () => move(active, { [axis]: Number(input.value) }) });
    const output = h('output');
    const key = dir => h('button', { type: 'button', class: 'btn small',
      'aria-label': `${dir < 0 ? 'Decrease' : 'Increase'} ${axis}`, onClick: () => nudge(active, axis, dir) }, dir < 0 ? '−' : '+');
    container.append(h('div', { class: 'ctl point-axis' }, output, key(-1), input, key(1)));
    return () => {
      [input.min, input.max] = domain(axis);
      input.value = st.points[active][axis];
      output.textContent = `${axis} ${num(st.points[active][axis], 2)}`;
    };
  });

  function sync() {
    dots.forEach((dot, i) => {
      const pt = st.points[i];
      dot.setAttribute('cx', plot.sx(pt.x));
      dot.setAttribute('cy', plot.sy(pt.y));
      dot.setAttribute('fill', color(pt.color ?? 0));
      dot.setAttribute('aria-label', `Point ${i + 1}, ${axes.map(a => a + ' ' + num(pt[a], 2)).join(', ')}. Use arrow keys to move. Hold Shift for larger steps.`);
      dot.classList.toggle('selected', dots.length > 1 && i === active);
    });
    picker.selectedIndex = active;
    controls.forEach(update => update());
  }
  return { sync, stop };
}

function create(el, p, api) {
  const st = defaults(p);
  const f = frame(el, 'fnplot');
  const first = p.view(st) || {};
  const diagram = p.grid === false && p.xTicks?.length === 0 && p.yTicks?.length === 0;
  const plot = new Plot(f.plot, {
    xAxis: !diagram, yAxis: !diagram,
    fixedAspect: !!(p.width && p.height), width: p.width || 640, height: p.height || 300, x: first.x || [0, 1], y: first.y || [0, 1],
    xLabel: first.xLabel || p.xLabel || '', yLabel: first.yLabel || p.yLabel || '', xLog: p.xLog, yLog: p.yLog,
    xTicks: first.xCats ? first.xCats.map((_, i) => i) : p.xTicks, xTickFormat: first.xCats ? (t => first.xCats[t] ?? '') : p.xTickFormat,
    yTicks: first.yCats ? first.yCats.map((_, i) => i) : p.yTicks, yTickFormat: first.yCats ? (t => first.yCats[t] ?? '') : p.yTickFormat,
    margin: p.margin || (first.yCats ? { left: Math.min(200, 16 + 7 * Math.max(...first.yCats.map(c => String(c).length))) } : undefined),
    grid: p.grid ?? !first.yCats,
  });
  const legendEl = h('div', { class: 'legend' });
  f.plot.append(legendEl);
  const follow = lineFocus(f);
  const handles = {};
  let points;

  const render = () => {
    const v = p.view(st) || {};
    let x = v.x;
    // A standalone network has no numeric axes. Fit the nodes at equal
    // scale on phones rather than compressing a pentagon into a narrow strip.
    // Leave paired diagrams and any accompanying matrix in their own layout.
    if (diagram && v.points?.length && v.points.length === v.texts?.length &&
        v.points.every(pt => Number.isFinite(pt.x)) && x && v.y) {
      const xs = v.points.map(pt => pt.x), mid = (x[0] + x[1]) / 2;
      const span = Math.max((v.y[1]-v.y[0]) * plot.w / plot.hgt, 2 * Math.max(...xs.map(a => Math.abs(a-mid))) + 56);
      if (span < x[1]-x[0]) x = [mid - span/2, mid + span/2];
    }
    if (x || v.y) plot.setDomain({ x, y: v.y });
    if ((v.xLabel && v.xLabel !== plot.o.xLabel) || (v.yLabel && v.yLabel !== plot.o.yLabel)) plot.setLabels({ xLabel: v.xLabel ?? plot.o.xLabel, yLabel: v.yLabel ?? plot.o.yLabel });
    const g = plot.layer('main');
    const legend = [];
    for (const b of v.bands || []) plot.band(g, b.x1, b.x2, { color: b.color ?? 0, opacity: b.opacity ?? 0.14 });
    for (const b of v.rects || []) plot.rect(g, b.x1, b.y1, b.x2, b.y2, { fill: color(b.color ?? 0), opacity: b.opacity ?? 0.14 });
    if (v.bars) for (const b of Array.isArray(v.bars) ? v.bars : [v.bars]) {
      plot.bars(g, b.xs, b.hs, { width: b.width ?? 1, color: b.color ?? 0, opacity: b.opacity ?? 1, base: b.base ?? 0, tipFn: b.tip || (i => `${v.xCats ? v.xCats[b.xs[i]] ?? num(b.xs[i]) : num(b.xs[i])}: <b>${num(b.hs[i], 3)}</b>`) });
      if (b.label) legend.push({ label: b.label, color: Array.isArray(b.color) ? b.color[0] : b.color ?? 0, kind: 'box' });
    }
    // Stacks in one figure share the smallest radius any of them needs, so a dot means the same in every lane.
    const dotR = Math.min(9, ...(v.dotplots || []).map(dp => plot.dotstack(g, dp.values, { bins: dp.bins ?? 30, base: dp.base ?? null, height: dp.height ?? null, measure: true })));
    for (const dp of v.dotplots || []) plot.dotstack(g, dp.values, { r: dotR, bins: dp.bins ?? 30, color: dp.color ?? 1, mark: dp.mark, tipFn: dp.tip, base: dp.base ?? null, height: dp.height ?? null });
    // Repeated samples form a light background. Keep the mean, the current
    // draw, labelled comparisons and interval boundaries at their own weight.
    const labelled = [], sampleLines = [], traces = [], curves = v.curves || [];
    const samples = curves.filter(c => !c.noLine && !c.label && !c.dash && !c.band && (c.width ?? 2) <= 2);
    const ensemble = samples.length >= 8 ? new Set(samples) : null;
    const references = new Set(curves.filter(c => c.color === 'var(--muted)' && !c.dash && !c.noLine));
    const chains = curves.length > 1 && curves.every((c,i) => c.label === 'chain ' + (i+1));
    curves.forEach((c, i) => {
      const [xs, ys] = curveXY(c, plot.xd, p.xLog);
      const col = c.color ?? i;
      if (c.label) labelled.push({ xs, ys, col, label: c.label, dash: Boolean(c.dash) });
      if (c.area) plot.area(g, xs, ys, { color: col, base: c.base ?? 0, opacity: c.areaOpacity ?? 0.14 });
      if (c.band) plot.area(g, c.band.x || xs, c.band.hi, { base: c.band.lo, color: col, opacity: c.band.opacity ?? 0.23 });
      if (!c.noLine) {
        const sample = ensemble?.has(c);
        const reference = references.size >= 4 && references.has(c);
        // A stepper may single out the latest sample with a dashed or
        // stronger stroke. Preserve that distinction and include it in Follow.
        const latest = ensemble && samples.length + 1 === st.draw && c.dash && !c.label && samples.some(q => q.color === c.color);
        const faint = sample && !(c.opacity >= .8);
        const width = faint || reference ? Math.min(1.1, c.width ?? 2) : c.width ?? 2;
        const opacity = faint ? Math.min(c.opacity ?? 1, 1.65 / Math.sqrt(ensemble.size))
          : c.opacity ?? (reference ? .58 : chains ? .72 : 1);
        const mark = plot.line(g, xs, ys, { color: col, width, dash: c.dash === true ? '6 4' : c.dash || '', opacity });
        if (sample || reference || latest) sampleLines.push([mark]);
        if (chains) traces.push([mark]);
      }
    });
    // Label each curve on the plot, where it stands clear of the others; fall back to a legend when there is no clear spot.
    const direct = p.directLabels !== false && !v.legend && labelled.length > 1 && placeLabels(plot, labelled);
    if (direct) for (const l of direct) g.append(s('text', { class: 'mark-label curve-label', x: l.px, y: l.py, 'text-anchor': l.anchor, style: `fill:${textColor(l.col)}` }, l.label));
    else for (const l of labelled) legend.push({ label: l.label, color: l.col, dash: l.dash });
    const segments = v.segments || [];
    const pairs = segments.length >= 100 && segments.every(s => s.opacity < 1) && v.points?.length === 2;
    const pairLines = [];
    for (const sg of segments) {
      // Only separate network links. Intersections on numeric plots denote
      // genuine equalities and must remain visible.
      if (diagram && !sg.dash && Math.hypot(plot.sx(sg.x2)-plot.sx(sg.x1), plot.sy(sg.y2)-plot.sy(sg.y1)) > 30) {
        const gap = plot.segment(g, sg.x1, sg.y1, sg.x2, sg.y2, {color:'var(--well)', width:(sg.width ?? 1.5) + 4});
        gap.setAttribute('aria-hidden', 'true');
      }
      const mark = plot.segment(g, sg.x1, sg.y1, sg.x2, sg.y2, { color: sg.color ?? 'var(--muted)', width: sg.width ?? 1.5, dash: sg.dash || '', opacity: pairs ? sg.opacity * .6 : sg.opacity ?? 1 });
      if (pairs) pairLines.push([mark]);
    }
    if (pairs) follow(pairLines, 'pair');
    else if (chains) follow(traces, 'chain');
    else follow(sampleLines);
    for (const it of v.intervals || []) {
      const col = it.color ?? 0;
      if (it.lo2 !== undefined) plot.segment(g, it.lo2, it.y, it.hi2, it.y, { color: col, width: 1.9, opacity: 0.88 });
      plot.segment(g, it.lo, it.y, it.hi, it.y, { color: col, width: it.width ?? 4, opacity: it.opacity ?? 0.9 });
      if (it.mid !== undefined) {
        const d = plot.dots(g, [it.mid], [it.y], { r: it.r ?? 5, color: col })[0];
        if (d) tip(d, `${it.label ? `${it.label}<br>` : ''}<b>${num(it.mid, 3)}</b> [${num(it.lo, 3)}, ${num(it.hi, 3)}]`);
      }
    }
    for (const pt of v.points || []) {
      if (pt.xs) {
        plot.dots(g, pt.xs, pt.ys, { r: pt.r ?? 4, color: pt.color ?? 0, opacity: pt.opacity ?? 0.85, ring: pt.ring ?? pt.xs.length < 400, tipFn: pt.tip || (i => `${num(pt.xs[i], 3)}, ${num(pt.ys[i], 3)}`) });
        if (pt.label) legend.push({ label: pt.label, color: pt.color ?? 0, kind: 'dot' });
      } else {
        const d = plot.dots(g, [pt.x], [pt.y], { r: pt.r ?? 5, color: pt.color ?? 0, opacity: pt.opacity ?? 1 })[0];
        if (d && (pt.tip || pt.label)) tip(d, pt.tip || pt.label);
        if (pt.text) plot.text(g, pt.x, pt.y, pt.text, { dx: 8, dy: 4 });
      }
    }
    (v.vlines || []).forEach((l, i) => plot.vline(g, l.x, { color: l.color ?? 'var(--foreground)', dash: l.dash === true ? '5 4' : l.dash || '', label: l.label, labelY: l.labelY ?? i % 3, width: l.width ?? 1.5 }));
    for (const l of v.hlines || []) plot.hline(g, l.y, { color: l.color ?? 'var(--foreground)', dash: l.dash === true ? '5 4' : l.dash || '', label: l.label, width: l.width ?? 1.5 });
    for (const t of v.texts || []) plot.text(g, t.x, t.y, t.text, { anchor: t.anchor || 'start', dx: t.dx || 0, dy: t.dy || 0 });

    if (st.points?.length && p.draggablePoints !== false) {
      points ??= pointControls(plot, f.controls, st, () => { render(); emit(); });
      points.sync();
    }
    legendEl.replaceChildren();
    if (legend.length > 1 || (direct && legend.length) || v.legend) Plot.legend(legendEl, v.legend || legend);
    for (const hd of p.handles || []) {
      const val = st[hd.id];
      if (Array.isArray(val)) handles[hd.id]?.set(val[0], val[1]); else if (hd.axis === 'y') handles[hd.id]?.set(0, val); else handles[hd.id]?.set(val);
      handles[hd.id]?.redraw();
    }
    f.readout.innerHTML = v.readout ? renderMd(v.readout) : '';
    plot.placeAnnotations();
    return v;
  };

  const emit = () => api?.emit({ ...st, ...derive(p, st) });
  const ctl = buildControls(f.controls, p.controls, st, () => { render(); emit(); });
  render();
  for (const hd of p.handles || []) {
    const init = st[hd.id];
    handles[hd.id] = plot.handle({
      axis: hd.axis || 'x', label: hd.label, color: hd.color, snap: hd.snap, clampX: hd.clamp || hd.clampX, clampY: hd.clampY || (hd.axis === 'y' ? hd.clamp : undefined),
      x: Array.isArray(init) ? init[0] : hd.axis === 'y' ? 0 : init, y: Array.isArray(init) ? init[1] : hd.axis === 'y' ? init : 0,
      onDrag: (x, y) => { st[hd.id] = hd.axis === 'xy' ? [x, y] : hd.axis === 'y' ? y : x; render(); emit(); },
    });
  }
  const stopResize = fitPlots(f.plot, render, plot);
  emit();
  return {
    getState: () => ({ ...st, ...derive(p, st) }),
    setState(patch) {
      points?.stop();
      Object.assign(st, patch);
      if (patch.points) st.points = patch.points.map(pt => ({ ...pt }));
      ctl.sync(); render(); emit();
    },
    destroy() { stopResize(); points?.stop(); },
  };
}

export default { name: 'fnplot', defaults, derive, create };
