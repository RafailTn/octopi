// Shared drawing helpers for the geometric widgets (linmap, contour, icons):
// arrows in pixel space, a width-aware mount, and a reduced-motion-aware ticker.
// Nothing here runs at import time, so the widget modules stay importable in Node.

import { s } from '../runtime/dom.js';

// An arrow from (x1, y1) to (x2, y2) in SVG pixels. The head is a filled triangle
// (no <marker>, so colour and opacity always follow the shaft).
export function arrow(g, x1, y1, x2, y2, { color = 'var(--foreground)', width = 2.5, dash = '', opacity = 1, head = 9, cls = '' } = {}) {
  const node = s('g', { class: `arrow ${cls}`.trim(), opacity });
  if (![x1, y1, x2, y2].every(Number.isFinite)) return g.appendChild(node);
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 0.5) {
    node.append(s('circle', { cx: x1, cy: y1, r: width + 0.5, fill: color }));
    return g.appendChild(node);
  }
  const ux = (x2 - x1) / len, uy = (y2 - y1) / len, hl = Math.min(head, len * 0.6), hw = hl * 0.42;
  const bx = x2 - ux * hl, by = y2 - uy * hl;
  node.append(
    s('line', { x1, y1, x2: bx, y2: by, stroke: color, 'stroke-width': width, 'stroke-dasharray': dash, 'stroke-linecap': 'round' }),
    s('path', { d: `M${x2} ${y2}L${bx - uy * hw} ${by + ux * hw}L${bx + uy * hw} ${by - ux * hw}Z`, fill: color, stroke: color, 'stroke-width': 1, 'stroke-linejoin': 'round' }));
  return g.appendChild(node);
}

// A text label pushed away from an anchor point along (dx, dy) (pixel direction),
// with the anchor side chosen so that the text grows away from the mark.
export function labelAt(g, x, y, str, { dx = 0, dy = -1, gap = 12, cls = 'mark-label' } = {}) {
  const d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
  const anchor = ux > 0.35 ? 'start' : ux < -0.35 ? 'end' : 'middle';
  return g.appendChild(s('text', { class: cls, 'data-ax': x, 'data-ay': y, x: x + ux * gap, y: y + uy * gap + 4 + (uy > 0.35 ? 5 : 0), 'text-anchor': anchor }, str));
}

export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// Calls build(width) now and again whenever the host's width changes enough to
// matter, so the viewBox tracks the real size (text and 24px targets keep their size
// from 360px to 700px). Returns a function that stops observing.
export function responsive(host, build, { min = 300, max = 700 } = {}) {
  const measure = () => Math.round(Math.min(max, Math.max(min, host.clientWidth || 640)));
  let width = measure();
  build(width);
  if (typeof ResizeObserver !== 'function') return () => {};
  // Rebuild on the next frame, not inside the observer callback: rebuilding there changes the
  // observed size again and the browser reports a ResizeObserver loop.
  let raf = 0;
  const ro = new ResizeObserver(() => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const w = measure();
      if (Math.abs(w - width) < 12) return;
      width = w;
      build(w);
    });
  });
  ro.observe(host);
  return () => { cancelAnimationFrame(raf); ro.disconnect(); };
}

// A pausable animation loop. `tick(dt)` returns false when it has finished.
export function ticker(tick, onStop) {
  let raf = 0, last = 0, running = false;
  const frame = now => {
    if (!running) return;
    const dt = last ? Math.min(100, now - last) : 16;
    last = now;
    if (tick(dt) === false) { stop(); return; }
    raf = requestAnimationFrame(frame);
  };
  const stop = () => { if (!running) return; running = false; cancelAnimationFrame(raf); onStop?.(); };
  return {
    get running() { return running; },
    start() { if (running) return; running = true; last = 0; raf = requestAnimationFrame(frame); },
    stop,
  };
}

// A draggable point on a Plot, focusable and movable with the arrow keys
// (Shift for a larger step). Unlike Plot.handle, snapping applies only to the
// learner's input, so a value set from state is shown exactly, and `constrain`
// can keep the point on a curve. The hit circle is 32px across.
export function dragHandle(plot, { x = 0, y = 0, color = 'var(--accent)', label = 'drag handle', snap = 0, clampX, clampY, onDrag, constrain, describe }) {
  plot.svg.setAttribute('role', 'group');
  const g = s('g', { class: 'handle handle-xy', tabindex: 0, role: 'slider', 'aria-label': label });
  const hit = s('circle', { class: 'hit', r: 16, fill: 'transparent' });
  const knob = s('circle', { r: 6.5, fill: color, stroke: 'var(--background)', 'stroke-width': 2 });
  g.append(hit, knob);
  const state = { x, y };
  const draw = () => {
    const X = plot.sx(state.x), Y = plot.sy(state.y);
    for (const c of [hit, knob]) { c.setAttribute('cx', X); c.setAttribute('cy', Y); }
    g.setAttribute('aria-valuemin', (clampX || plot.xd)[0]);
    g.setAttribute('aria-valuemax', (clampX || plot.xd)[1]);
    g.setAttribute('aria-valuenow', state.x);
    g.setAttribute('aria-valuetext', describe ? describe(state.x, state.y) : `${Number(state.x.toFixed(2))}, ${Number(state.y.toFixed(2))}`);
  };
  const input = (nx, ny) => {
    const cx = clampX || plot.xd, cy = clampY || plot.yd;
    if (snap) { nx = Math.round(nx / snap) * snap; ny = Math.round(ny / snap) * snap; }
    nx = Math.min(cx[1], Math.max(cx[0], nx)); ny = Math.min(cy[1], Math.max(cy[0], ny));
    if (constrain) [nx, ny] = constrain(nx, ny, state.x, state.y);
    if (!Number.isFinite(nx) || !Number.isFinite(ny)) return;
    state.x = nx; state.y = ny;
    draw();
    onDrag?.(nx, ny);
  };
  g.addEventListener('pointerdown', e => {
    g.setPointerCapture(e.pointerId);
    g.focus({ preventScroll: true });   // so the arrow keys carry on from where the pointer left off
    g.classList.add('dragging');
    const move = ev => { const q = plot.pointer(ev); input(q.x, q.y); };
    const up = () => { g.classList.remove('dragging'); g.removeEventListener('pointermove', move); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up); };
    g.addEventListener('pointermove', move);
    g.addEventListener('pointerup', up);
    g.addEventListener('pointercancel', up);
    move(e);
    e.preventDefault();
  });
  g.addEventListener('keydown', e => {
    const m = e.shiftKey ? 5 : 1;
    const stepX = (snap || (plot.xd[1] - plot.xd[0]) / 100) * m, stepY = (snap || (plot.yd[1] - plot.yd[0]) / 100) * m;
    const k = e.key;
    if (k === 'ArrowLeft') input(state.x - stepX, state.y);
    else if (k === 'ArrowRight') input(state.x + stepX, state.y);
    else if (k === 'ArrowUp') input(state.x, state.y + stepY);
    else if (k === 'ArrowDown') input(state.x, state.y - stepY);
    else return;
    e.preventDefault();
  });
  draw();
  plot.top.append(g);
  return {
    el: g,
    set(nx, ny) { state.x = nx; state.y = ny; draw(); },
    show(on) { g.style.display = on ? '' : 'none'; },
    get x() { return state.x; }, get y() { return state.y; },
  };
}
